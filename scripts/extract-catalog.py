"""
Render an interactive catalogue PDF into WebP page images plus a JSON index.

The script is catalogue-agnostic: pass a PDF, a slug, a title and a subtitle,
or run it against the catalogue config list below (``--all`` or ``--slug``).

Usage:
    # Render every catalogue in CONFIGS
    python scripts/extract-catalog.py --all

    # Render one catalogue from CONFIGS by slug
    python scripts/extract-catalog.py --slug corporate-facility-solutions

    # Explicit arguments
    python scripts/extract-catalog.py \
        --pdf "../gitignore/Some Catalogue.pdf" \
        --slug some-catalogue \
        --title "Some Catalogue" \
        --subtitle "Season 2026"

    # Tune output size (defaults: cap width 1960px, WebP quality 75)
    python scripts/extract-catalog.py --slug some-catalogue --max-width 1920 --quality 76

    # Rebuild index.json only (keeps existing page images)
    python scripts/extract-catalog.py --slug tramontina --reuse-images

Per-catalogue config keys (CONFIGS):
    pdf            path, or a list of paths tried in order
    title          catalogue title stored in index.json
    subtitle       catalogue subtitle stored in index.json
    dpi            render DPI for this catalogue
    max_width      downscale cap for rendered pages
    quality        WebP quality for this catalogue
    sku_profile    "default" (Tramontina numeric codes) or "shapes" (alphanumeric)
    items_profile  "none" (codes only), "generic" (captioned products) or
                   "shapes" (also pairs cutlery series titles with finishes)
    cover_focus    "left" | "right": crop that half of page 1 into cover.webp
                   for the /catalogs card, while the viewer keeps full spreads
    cache_bust     optional version string appended as ?v=... to page/cover
                   image URLs so returning visitors bypass stale caches

Each page in index.json stores its `skus` plus an `items` array of named
products/series ({label, kind, sku?}), which the Enquire panel offers next to
the codes.

Outputs (relative to the repo root):
    public/catalogs/<slug>/pages/page-001.webp, page-002.webp, ...
    public/catalogs/<slug>/cover.webp   (only when cover_focus is set)
    public/catalogs/<slug>/index.json
"""

import argparse
import json
import re
from pathlib import Path

import pymupdf
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parent.parent
DPI = 150
# Widescreen slides are rendered above this width so they stay crisp at 2x zoom,
# then capped here to keep each WebP page small enough for fast page turns.
MAX_PAGE_WIDTH = 1960
WEBP_QUALITY = 75

# Catalogue defaults. Adding a catalogue is one entry here, then:
#   python scripts/extract-catalog.py --slug <slug>
CONFIGS = {
    "tramontina": {
        "pdf": "../gitignore/Tramontina Catalougue May.pdf",
        "title": "Tramontina Hospitality Catalogue",
        "subtitle": "Cookware & Knives – May 2026",
        # Every product is coded, and the surrounding text is spec copy.
        "items_profile": "none",
    },
    "corporate-facility-solutions": {
        "pdf": "../gitignore/Aadi Enterprises Facility & Workplace Solution.pdf.pdf",
        "title": "Aadi Enterprises — Corporate Facility & Workplace Solutions",
        "subtitle": "From Entrance to Employee Experience – One Partner",
        "items_profile": "generic",
    },
    "executive-business-deck-2026": {
        "pdf": "../gitignore/Aadi Executive Business Deck 26.pdf",
        "title": "Aadi Enterprises — Executive Business Deck 2026",
        "subtitle": "Hospitality Solutions. Thoughtfully Delivered.",
        "items_profile": "none",
    },
    "hospitality-product-catalogue-2026": {
        "pdf": "../gitignore/Aadi Enterprises Product Catalogue Dec 26.pdf",
        "title": "Aadi Enterprises — Complete Hospitality Solutions",
        "subtitle": "Your Single Sourcing Partner for Hotels, Restaurants, Cafés, Banquets & Resorts",
        # Dense product grids: render at 120 DPI so the seven pages total under 1 MB.
        "dpi": 120,
        "items_profile": "generic",
    },
    "shapes-cutlery-2026": {
        # The Google Drive copy is preferred when mounted; the gitignored copy is
        # the fallback so the build still works on a machine without the Drive.
        "pdf": [
            "G:/My Drive/Marketing/Catalogue/Shapes/Shapes-2026- Final-compressed.pdf",
            "../gitignore/Shapes-2026- Final-compressed.pdf",
        ],
        "title": "Shapes Cutlery — Product Catalogue 2026",
        "subtitle": "Because Every Table Makes a Statement",
        # All 108 PDF pages are already wide two-page spreads (back + front cover
        # on page 1). 1650 px keeps the finest cutlery detail crisp at 2x zoom
        # while the whole folder stays around 8 MB.
        "dpi": 115,
        "max_width": 1650,
        "quality": 72,
        "sku_profile": "shapes",
        "items_profile": "shapes",
        # Page 1 is back cover (left) + front cover (right); the hub card uses a
        # right-half crop so the front cover art leads.
        "cover_focus": "right",
    },
    "company-profile-business-deck": {
        "pdf": "../gitignore/Redesigned Aadi enteprises Business Deck.pdf",
        "title": "Aadi Enterprises — Company Profile & Business Deck",
        "subtitle": "Hospitality Solutions. Thoughtfully Delivered. | Complete Institutional & B2B Overview",
        # 36-page widescreen deck: 115 DPI capped at 1600 px keeps slides sharp
        # at 1.5x/2x zoom while the full folder stays compact (~3-5 MB).
        "dpi": 115,
        "max_width": 1600,
        "quality": 70,
        "items_profile": "generic",
        # Bump when the source PDF changes so cached page images and index.json
        # are re-fetched by returning visitors.
        "cache_bust": "20261225",
    },
}

# Tramontina product codes appear in the PDF text layer in two formats:
#   - 8 digits, e.g. 98051029 or 24000103 (cookware, knives, utensils)
#   - 5/3 digits with a slash, e.g. 22902/105 (legacy/other lines)
# 6-digit numbers printed beside "7891112" are EAN-13 barcode suffixes, not SKUs.
SKU_PATTERNS = [
    re.compile(r"(?<![\d/])\d{8}(?![\d/])"),
    re.compile(r"(?<![\d/])\d{5}/\d{3}(?![\d/])"),
]

# Shapes mixes cutlery series names with alphanumeric item codes in the text
# layer: SCCD85INRG, SCSW94SS, SCBDPE2618, KKWBB20TNG, PMU07, Cd05, plus
# capacity-prefixed labels such as "7LTR-SCCDM01B", "8cm-SCAT03TNG" and short
# space-separated codes such as "CD 44". The capacity prefix is stripped so the
# Enquire dropdown lists the code that is printed on the product.
SHAPES_SKU_PATTERNS = [
    # Slash codes, e.g. SC/MXB/34CM, SC/MXB/28CM.
    re.compile(r"(?<![A-Za-z0-9/])([A-Za-z]{2,}(?:/[A-Za-z0-9]+)+)(?![A-Za-z0-9/])"),
    # Letter-first codes, optionally prefixed by a capacity/size label:
    # 7LTR-SCCDM01B, 8cm-SCAT03TNG, SCCD85INRG, KKWBB20TNG, PMU07, Cd05.
    re.compile(
        r"(?<![A-Za-z0-9-])"
        r"(?:\d{1,4}(?:LTRS?|CM|ML|MM|L)-)?"
        r"([A-Za-z]{2,8}\d[A-Za-z0-9-]{0,19}[A-Za-z0-9])"
        r"(?![A-Za-z0-9-])",
        re.IGNORECASE,
    ),
    # Short space-separated codes, e.g. "CD 45", "CD 46".
    re.compile(r"(?<![A-Za-z0-9-])([A-Z]{2,4} \d{1,3})(?![A-Za-z0-9-])"),
    # Underscore codes used on the KOKO bar pages, e.g. KK_BM_01HR.
    re.compile(r"(?<![A-Za-z0-9_])([A-Za-z]{2,}(?:_[A-Za-z0-9]+)+)(?![A-Za-z0-9_])"),
]

# Unit words that look like a short code ("CM 20" in "SIZE IN CM- CM 20") or a
# dimension ("X100 MM DEEP"); never treat these as item codes.
SHAPES_UNIT_TOKENS = {
    "CM", "MM", "ML", "LTR", "LTRS", "L", "KG", "GM", "G", "IN", "INCH",
    "PC", "PCS", "SET", "MMDEEP", "X",
    # Measurement / prose words that precede a number, e.g. "SET OF 3",
    # "BASTING PAN 30 CM", "GN PAN 1/6".
    "OF", "PAN", "GN", "SIZE",
}

SKU_PROFILES = {
    "default": SKU_PATTERNS,
    "shapes": SHAPES_SKU_PATTERNS,
}

# The Shapes PDF outline is auto-generated ("Page 1", "Page 2", ...), which is
# redundant with the page number already shown in the viewer.
GENERIC_PAGE_LABEL = re.compile(r"^page\s+\d+$", re.IGNORECASE)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Render a catalogue PDF into WebP pages and index.json.",
    )
    parser.add_argument("--pdf", help="Path to the source PDF (relative to the repo root or absolute)")
    parser.add_argument("--slug", help="Output folder name under public/catalogs/")
    parser.add_argument("--title", help="Catalogue title stored in index.json")
    parser.add_argument("--subtitle", default="", help="Catalogue subtitle stored in index.json")
    parser.add_argument(
        "--dpi",
        type=int,
        default=None,
        help=f"Render DPI (default: catalogue config, else {DPI})",
    )
    parser.add_argument(
        "--max-width",
        type=int,
        default=None,
        help=(
            "Downscale pages wider than this many pixels "
            f"(default: catalogue config, else {MAX_PAGE_WIDTH})"
        ),
    )
    parser.add_argument(
        "--quality",
        type=int,
        default=None,
        help=f"WebP quality, 0-100 (default: catalogue config, else {WEBP_QUALITY})",
    )
    parser.add_argument(
        "--reuse-images",
        action="store_true",
        help="Keep existing page images and only rebuild index.json metadata",
    )
    parser.add_argument(
        "--all",
        action="store_true",
        help="Render every catalogue defined in CONFIGS",
    )
    return parser.parse_args()


def resolve_pdf(pdf_arg: str | list[str]) -> Path:
    """First existing path from a single path or a preference-ordered list."""
    candidates = [pdf_arg] if isinstance(pdf_arg, str) else pdf_arg
    resolved = [
        Path(candidate) if Path(candidate).is_absolute() else (REPO_ROOT / candidate).resolve()
        for candidate in candidates
    ]
    for path in resolved:
        if path.exists():
            return path
    listed = "\n  ".join(str(path) for path in resolved)
    raise SystemExit(f"PDF not found. Looked for:\n  {listed}")


def page_label_map(doc: pymupdf.Document) -> dict[int, str]:
    """First PDF outline entry per page, used as a label for non-SKU pages."""
    labels: dict[int, str] = {}
    for _level, title, page_number in doc.get_toc():
        title = title.strip()
        # Auto-generated outlines ("Page 12") add nothing to the viewer; the
        # page number is already displayed beside the label.
        if not title or GENERIC_PAGE_LABEL.match(title):
            continue
        # get_toc() page numbers are 1-based; 0 means "no destination".
        if page_number > 0 and page_number not in labels:
            labels[page_number] = title
    return labels


def slug_to_title(slug: str) -> str:
    return " ".join(part.capitalize() for part in slug.replace("_", "-").split("-"))


def find_skus(text: str, patterns: list[re.Pattern[str]]) -> list[str]:
    """All SKU-like tokens matched by the profile, in stable sorted order."""
    found: set[str] = set()
    for pattern in patterns:
        for match in pattern.finditer(text):
            value = (match.group(1) if match.groups() else match.group(0)).strip(" -")
            if value and not is_unit_token(value):
                found.add(value)
    return sorted(found)


def is_unit_token(value: str) -> bool:
    """True for size/unit labels ("CM 20", "34CM") that only look like codes."""
    head = re.split(r"[\s/]", value, maxsplit=1)[0].upper()
    if head in SHAPES_UNIT_TOKENS:
        return True
    # A pure dimension such as 34CM, 176MM or 1500ML is not a product code.
    return bool(re.fullmatch(r"\d+(?:\.\d+)?(?:CM|MM|ML|LTRS?|L)", value, re.IGNORECASE))


# ---------------------------------------------------------------------------
# Named products and series
# ---------------------------------------------------------------------------
#
# Not every product carries a code. Cutlery is sold by series name + finish
# ("RION", "ALASKA – Titanium Gold Finish") and buffet/serveware cards are
# captioned with a product title ("3 Tier Risers", "Ice Housing IHD102B").
# These become `items` so the Enquire panel can offer them next to the SKUs.

# A finish subtitle under a cutlery series, e.g. "STAINLESS STEEL MIRROR FINISH".
# Some blocks print the series inline: "HAMMER TITANIUM COPPER FINISH".
FINISH_START_WORDS = {
    "STAINLESS", "TITANIUM", "ROSE", "GOLD", "COPPER", "BLACK", "LASER",
    "MIRROR", "ANTIQUE", "SATIN", "PVD", "MATT", "MATTE", "BRUSHED",
    "HAMMERED", "RAINBOW", "SILVER", "WHITE",
}

# Series titles are short all-caps names: RION, DIVA, ALASKA, MAHARAJA ANTIQUE.
SERIES_TITLE = re.compile(r"^[A-Z][A-Z&'’.\- ]{2,28}$")

# Product nouns that can begin a caption when a PDF text block wraps mid-title
# ("Black Round Anti-skid" + "Tray ..." -> "Black Round Anti-skid Tray").
PRODUCT_NOUNS = {
    "tray", "bowl", "plate", "stand", "riser", "jug", "mug", "cup", "glass",
    "server", "dispenser", "basket", "bucket", "spoon", "fork", "knife", "pan",
    "pot", "jar", "board", "cruet", "shaker", "holder", "rack", "box",
}

# Lines that are never product names: dimensions, specs, brand taglines,
# address blocks, page furniture and prose.
ITEM_LINE_REJECTS = [
    re.compile(r"\b(?:THICKNESS|GRADE|CAPACITY|DIMENSION|DEEP|PRODUCT RANGE|SIZE IN)\b", re.I),
    re.compile(r"\bCODE\s*:", re.I),
    re.compile(r"\d+\s*(?:MM|CM|ML|LTRS?|LTR|GM|KG)\b", re.I),
    re.compile(r"\d+\s*[X×]\s*\d+", re.I),
    re.compile(r"@|www\.|https?:", re.I),
    # A caption that wrapped before its noun ("... LID WITH", "WITH STAND").
    re.compile(r"^(?:WITH|AND|OR)\s", re.I),
    re.compile(r"\b(?:WITH|AND|OR|&)$", re.I),
    re.compile(r"^(?:MM|CM|ML|LTRS?|KG)\b", re.I),
]

# Colours that finish a wrapped caption ("PERFORATED DUSTBIN" + "ROSE GOLD").
COLOUR_ONLY = re.compile(
    r"^(?:ROSE GOLD|GOLD|BLACK|SILVER|COPPER|WHITE|MATT BLACK|ANTIQUE)$",
    re.IGNORECASE,
)

# "Product Range Includes:" lines: "Dessert Fork / Dinner Fork, Dinner Knife",
# "Table Fork", "Baby Spoon Baby Fork".
UTENSIL_LIST = re.compile(
    r"^(?:(?:Dessert|Dinner|Table|Tea|Baby|Soda|Soup|Coffee|Serving|Salad)\s+)?"
    r"(?:Spoon|Fork|Knife)(?:\s+(?:Spoon|Fork|Knife))*$",
    re.IGNORECASE,
)

ITEM_LINE_STOPLIST = (
    "spoonful of happiness",
    "koko - by shapes",
    "shapes - a spoonful",
    "shapes products",
    "product catalogue",
    "product range includes",
    "corporate office",
    "factory / showroom",
    "what is shapes",
    "where our story",
    "our story",
    "contents",
)

# Feature/spec bullets that sit next to a product photo but are not products.
SPEC_LINE_STOPLIST = (
    "dishwasher safe",
    "oven safe",
    "freezer safe",
    "heat resistant",
    "heat treated",
    "easy to",
    "non-stick",
    "nonstick",
    "stainless steel",
    "ceramic glass",
    "spare parts",
    "available in",
    "product image",
    "general information",
    "packaging",
    "measurements and weights",
    "certificate of origin",
    "self-basting",
    "tempered glass",
    "ergonomic",
    "impact resistant",
    "soft close",
    "extra large",
    "bpa free",
)

# Completion items are added on top of the SKUs found on the page.
MAX_ITEMS_PER_PAGE = 16


def clean_finish(finish: str) -> str:
    """Title-case a finish subtitle, keeping common acronyms intact."""
    words = []
    for word in finish.title().split():
        words.append({"Pvd": "PVD", "Ss": "SS"}.get(word, word))
    return " ".join(words)


def is_series_title(line: str) -> bool:
    if not SERIES_TITLE.match(line):
        return False
    if "FINISH" in line or line.lower() in {"shapes", "koko"}:
        return False
    if any(stop in line.lower() for stop in ITEM_LINE_STOPLIST):
        return False
    return True


def parse_finish_line(line: str) -> tuple[str | None, str] | None:
    """Split a finish line into (inline series title, finish) when applicable.

    "STAINLESS STEEL MIRROR FINISH"      -> (None, "STAINLESS STEEL MIRROR FINISH")
    "HAMMER TITANIUM COPPER FINISH"      -> ("HAMMER", "TITANIUM COPPER FINISH")
    """
    words = line.split()
    if len(words) < 2 or words[-1].upper() != "FINISH":
        return None
    if not re.fullmatch(r"[A-Z][A-Z ]*", line):
        return None
    for index, word in enumerate(words):
        if word in FINISH_START_WORDS:
            prefix = " ".join(words[:index])
            return (prefix or None, " ".join(words[index:]))
    return (None, line)


def series_items(lines: list[str]) -> list[tuple[str, list[int]]]:
    """Pair cutlery series titles with their finish subtitle.

    Returns (label, [line indexes]) triples. Most blocks read TITLE / FINISH,
    but some print the finish first and the title after the range list, so a
    second pass picks up unused finish lines.
    """
    title_indexes = [i for i, line in enumerate(lines) if is_series_title(line)]
    finishes = {
        i: parse_finish_line(line)
        for i, line in enumerate(lines)
        if parse_finish_line(line) is not None
    }

    pairs: list[tuple[str, list[int]]] = []
    used_finish: set[int] = set()
    used_title: set[int] = set()

    # Inline "HAMMER TITANIUM COPPER FINISH" carries its own series name.
    for finish_index, (inline_title, finish) in finishes.items():
        if inline_title:
            pairs.append((f"{inline_title} – {clean_finish(finish)}", [finish_index]))
            used_finish.add(finish_index)

    # Pass 1: a finish printed directly under its title.
    for finish_index in finishes:
        if finish_index in used_finish:
            continue
        for offset in (1, 2, 3):
            title_index = finish_index - offset
            if title_index in title_indexes and title_index not in used_title:
                pairs.append(
                    (
                        f"{lines[title_index].strip()} – {clean_finish(finishes[finish_index][1])}",
                        [title_index, finish_index],
                    )
                )
                used_title.add(title_index)
                used_finish.add(finish_index)
                break

    # Pass 2: title whose finish was printed above it (RION on page 14).
    for title_index in title_indexes:
        if title_index in used_title:
            continue
        candidates = [f for f in finishes if f not in used_finish]
        if not candidates:
            continue
        nearest = min(candidates, key=lambda f: abs(f - title_index))
        if abs(nearest - title_index) <= 20:
            pairs.append(
                (
                    f"{lines[title_index].strip()} – {clean_finish(finishes[nearest][1])}",
                    [title_index, nearest],
                )
            )
            used_title.add(title_index)
            used_finish.add(nearest)

    pairs.sort(key=lambda pair: pair[1][0])
    return pairs


def caption_without_skus(line: str, patterns: list[re.Pattern[str]]) -> str:
    """Strip codes, numbers and units, leaving the readable words of a caption."""
    stripped = line
    for pattern in patterns:
        stripped = pattern.sub(" ", stripped)
    stripped = re.sub(r"[\d\s\-–—/|.,:()\[\]]+", " ", stripped)
    return stripped.strip()


def looks_like_caption(line: str, patterns: list[re.Pattern[str]]) -> bool:
    if not (3 <= len(line) <= 64):
        return False
    if line.endswith((".", ",", ";", ":", "?", "&")):
        return False
    if "," in line or " / " in line:
        return False
    if ". " in line:
        return False
    if UTENSIL_LIST.match(line):
        return False
    if any(reject.search(line) for reject in ITEM_LINE_REJECTS):
        return False
    if any(stop in line.lower() for stop in ITEM_LINE_STOPLIST):
        return False
    if any(stop in line.lower() for stop in SPEC_LINE_STOPLIST):
        return False
    if re.fullmatch(r"[\d\W]+", line):
        return False
    if line.count("(") != line.count(")"):
        return False
    # Captions may start with a number ("3 Tier Risers"), never lowercase prose.
    if not (line[0].isupper() or line[0].isdigit()):
        return False
    words = line.split()
    if len(words) > 9:
        return False
    # Prose in intro spreads ("Oraya was born from this belief that") is mostly
    # lowercase words; product captions are capitalised or all caps.
    if len(words) >= 4:
        lowercase = sum(1 for word in words if word[:1].islower())
        if lowercase / len(words) >= 0.5:
            return False
    # A line that is only a code (plus capacity) is already covered by `skus`.
    if len(caption_without_skus(line, patterns).split()) < 2:
        return False
    return True


def extract_items(
    text: str,
    patterns: list[re.Pattern[str]],
    profile: str,
    *,
    has_skus: bool = False,
) -> list[dict[str, str]]:
    """Named products and series found on one page, in reading order."""
    lines = [re.sub(r"\s+", " ", line).strip() for line in text.splitlines()]
    lines = [line for line in lines if line]

    if profile == "none":
        return []

    # A contents page lists sections, not sellable products.
    if any(line.strip().lower() == "contents" for line in lines):
        return []

    items: list[dict[str, str]] = []
    seen: set[str] = set()
    consumed: set[int] = set()

    def push(label: str, *, sku: str | None = None, kind: str = "product") -> None:
        label = label.strip(" -–—,;:")
        label = re.sub(r"\s+", " ", label)
        key = label.lower()
        if not label or key in seen:
            return
        # "COMBI OVENS" following "Combi ovens (steam" is the same card.
        flattened = re.sub(r"[^a-z0-9]", "", key)
        if any(
            len(flattened) >= 6
            and (
                re.sub(r"[^a-z0-9]", "", other.lower()).startswith(flattened)
                or flattened.startswith(re.sub(r"[^a-z0-9]", "", other.lower()))
            )
            for other in seen
        ):
            return
        seen.add(key)
        entry: dict[str, str] = {"label": label, "kind": kind}
        if sku:
            entry["sku"] = sku
        items.append(entry)
    if profile == "shapes":
        for label, indexes in series_items(lines):
            push(label, kind="series")
            consumed.update(indexes)

    for index, line in enumerate(lines):
        if index in consumed or not looks_like_caption(line, patterns):
            continue
        sku = next(
            (value for value in find_skus(line, patterns) if value in line),
            None,
        )
        label = line
        # Repair a caption that wrapped mid-title: "Black Round Anti-skid" +
        # "Tray Black Rectangle Anti-skid" -> keep "Tray" with the tray above.
        first_word, _, rest = label.partition(" ")
        if (
            items
            and first_word.lower() in PRODUCT_NOUNS
            and rest
            and not items[-1]["label"].endswith((".", "!", "?"))
        ):
            previous = items[-1]["label"]
            items[-1]["label"] = f"{previous} {first_word}"
            # The wrapped caption usually describes a sibling product with the
            # same suffix ("... Anti-skid"), so keep the noun there too.
            if rest.split()[-1].lower() == previous.split()[-1].lower():
                rest = f"{rest} {first_word}"
            if not looks_like_caption(rest, patterns):
                continue
            label = rest
        # A colour printed on its own line finishes the caption above.
        if items and COLOUR_ONLY.match(label) and len(items[-1]["label"].split()) >= 2:
            items[-1]["label"] = f"{items[-1]['label']} {label}"
            continue
        push(label, sku=sku)

    # A single stray heading on a cover or intro page is not a product choice;
    # on a coded product page it is still a useful enquiry option.
    if len(items) < 2 and not (has_skus and items):
        return []
    return items[:MAX_ITEMS_PER_PAGE]


def write_cover_crop(
    *,
    out_dir: Path,
    slug: str,
    focus: str | None,
    quality: int,
    cache_suffix: str = "",
) -> str | None:
    """Crop the front cover out of the first spread for the `/catalogs` card.

    Returns the public URL of the generated thumbnail, or None when the
    catalogue does not need one.
    """
    if focus not in {"left", "right"}:
        return None
    first_page = out_dir / "pages" / "page-001.webp"
    if not first_page.exists():
        return None
    with Image.open(first_page) as page:
        width, height = page.size
        box = (width // 2, 0, width, height) if focus == "right" else (0, 0, width // 2, height)
        cover = page.crop(box)
        # The card never renders this larger than ~720 px wide.
        if cover.width > 720:
            cover = cover.resize(
                (720, round(cover.height * 720 / cover.width)),
                Image.LANCZOS,
            )
        cover_path = out_dir / "cover.webp"
        cover.save(cover_path, "WEBP", quality=quality, method=6)
    print(f"Wrote {cover_path.relative_to(REPO_ROOT)} ({focus} half of page 1)")
    return f"/catalogs/{slug}/cover.webp{cache_suffix}"


def extract_catalog(
    *,
    pdf_arg: str | list[str],
    slug: str,
    title: str,
    subtitle: str,
    dpi: int,
    max_width: int,
    quality: int,
    sku_patterns: list[re.Pattern[str]],
    items_profile: str = "none",
    cover_focus: str | None = None,
    cache_bust: str = "",
    reuse_images: bool = False,
) -> None:
    pdf_path = resolve_pdf(pdf_arg)

    out_dir = REPO_ROOT / "public" / "catalogs" / slug
    pages_dir = out_dir / "pages"
    index_path = out_dir / "index.json"
    web_base = f"/catalogs/{slug}/pages"
    cache_suffix = f"?v={cache_bust}" if cache_bust else ""

    pages_dir.mkdir(parents=True, exist_ok=True)
    scale = dpi / 72.0
    matrix = pymupdf.Matrix(scale, scale)

    pages = []
    orientations: set[str] = set()

    with pymupdf.open(pdf_path) as doc:
        total = doc.page_count
        labels = page_label_map(doc)
        print(f"Opened {pdf_path.name}: {total} pages -> {slug}")

        for index in range(total):
            page = doc[index]
            number = index + 1
            name = f"page-{number:03d}.webp"
            image_path = pages_dir / name

            if reuse_images and image_path.exists():
                with Image.open(image_path) as existing:
                    width, height = existing.size
            else:
                pix = page.get_pixmap(matrix=matrix, alpha=False)
                img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
                if img.width > max_width:
                    capped_height = round(img.height * max_width / img.width)
                    img = img.resize((max_width, capped_height), Image.LANCZOS)
                width, height = img.size
                img.save(image_path, "WEBP", quality=quality, method=6)
            orientation = "landscape" if width > height else "portrait"
            orientations.add(orientation)

            text = page.get_text("text")
            clean_text = re.sub(r"[ \t]+", " ", text).strip()
            skus = find_skus(clean_text, sku_patterns)
            items = extract_items(clean_text, sku_patterns, items_profile, has_skus=bool(skus))

            label = labels.get(number, "")

            pages.append(
                {
                    "page": number,
                    "image": f"{web_base}/{name}{cache_suffix}",
                    "width": width,
                    "height": height,
                    "orientation": orientation,
                    "label": label,
                    "skus": skus,
                    "items": items,
                    "text": clean_text,
                }
            )

            if number % 10 == 0 or number == total:
                print(f"  {number}/{total} pages processed")

    # A spread-first catalogue (back + front cover on page 1) needs a hub-card
    # thumbnail that shows just the front cover; the viewer always uses the
    # full pages above.
    cover_url = write_cover_crop(
        out_dir=out_dir,
        slug=slug,
        focus=cover_focus,
        quality=quality,
        cache_suffix=cache_suffix,
    )

    unique_skus = {sku for entry in pages for sku in entry["skus"]}
    pages_with_skus = sum(1 for entry in pages if entry["skus"])
    named_items = sum(len(entry["items"]) for entry in pages)
    pages_with_items = sum(1 for entry in pages if entry["items"])
    print(f"SKUs: {len(unique_skus)} unique across {pages_with_skus} pages")
    print(f"Named products/series: {named_items} across {pages_with_items} pages")
    if not unique_skus:
        print("Note: no numeric SKUs found in the text layer; pages keep their labels for enquiries.")

    catalog_orientation = "landscape" if orientations == {"landscape"} else "portrait"
    index_doc = {
        "slug": slug,
        "title": title,
        "subtitle": subtitle,
        "totalPages": total,
        "orientation": catalog_orientation,
    }
    if cover_url:
        index_doc["cover"] = cover_url
    index_doc["pages"] = pages
    index_path.write_text(json.dumps(index_doc, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {index_path.relative_to(REPO_ROOT)}")


def resolve_config(args: argparse.Namespace) -> list[dict]:
    """Expand CLI arguments into one job per catalogue."""
    def job_for(slug: str, config: dict) -> dict:
        return {
            "pdf_arg": (None if args.all else args.pdf) or config["pdf"],
            "slug": slug,
            "title": args.title or config.get("title") or slug_to_title(slug),
            "subtitle": args.subtitle or config.get("subtitle", ""),
            "dpi": args.dpi or config.get("dpi") or DPI,
            "max_width": args.max_width or config.get("max_width") or MAX_PAGE_WIDTH,
            "quality": args.quality or config.get("quality") or WEBP_QUALITY,
            "sku_patterns": SKU_PROFILES[config.get("sku_profile", "default")],
            "items_profile": config.get("items_profile", "none"),
            "cover_focus": config.get("cover_focus"),
            "cache_bust": config.get("cache_bust", ""),
        }

    if args.all:
        return [job_for(slug, config) for slug, config in CONFIGS.items()]

    if args.pdf:
        if not args.slug:
            raise SystemExit("--slug is required when --pdf is passed")
        return [
            {
                "pdf_arg": args.pdf,
                "slug": args.slug,
                "title": args.title or slug_to_title(args.slug),
                "subtitle": args.subtitle,
                "dpi": args.dpi or DPI,
                "max_width": args.max_width or MAX_PAGE_WIDTH,
                "quality": args.quality or WEBP_QUALITY,
                "sku_patterns": SKU_PATTERNS,
                "items_profile": "generic",
                "cover_focus": None,
                "cache_bust": "",
            }
        ]

    if args.slug:
        config = CONFIGS.get(args.slug)
        if config is None:
            known = ", ".join(CONFIGS)
            raise SystemExit(f"Unknown catalogue slug '{args.slug}'. Known: {known}")
        return [job_for(args.slug, config)]

    # No arguments: render the first configured catalogue (Tramontina), keeping
    # the original single-catalogue behaviour.
    slug, config = next(iter(CONFIGS.items()))
    return [job_for(slug, config)]


def main() -> None:
    args = parse_args()
    jobs = resolve_config(args)
    for job in jobs:
        extract_catalog(
            pdf_arg=job["pdf_arg"],
            slug=job["slug"],
            title=job["title"],
            subtitle=job["subtitle"],
            dpi=job["dpi"],
            max_width=job["max_width"],
            quality=job["quality"],
            sku_patterns=job["sku_patterns"],
            items_profile=job["items_profile"],
            cover_focus=job["cover_focus"],
            cache_bust=job["cache_bust"],
            reuse_images=args.reuse_images,
        )


if __name__ == "__main__":
    main()
