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

    # Rebuild index.json only (keeps existing page images)
    python scripts/extract-catalog.py --slug tramontina --reuse-images

Outputs (relative to the repo root):
    public/catalogs/<slug>/pages/page-001.webp, page-002.webp, ...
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
WEBP_QUALITY = 82

# Catalogue defaults. Adding a catalogue is one entry here, then:
#   python scripts/extract-catalog.py --slug <slug>
CONFIGS = {
    "tramontina": {
        "pdf": "../gitignore/Tramontina Catalougue May.pdf",
        "title": "Tramontina Hospitality Catalogue",
        "subtitle": "Cookware & Knives – May 2026",
    },
    "corporate-facility-solutions": {
        "pdf": "../gitignore/Aadi Enterprises Facility & Workplace Solution.pdf.pdf",
        "title": "Aadi Enterprises — Corporate Facility & Workplace Solutions",
        "subtitle": "From Entrance to Employee Experience – One Partner",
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


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Render a catalogue PDF into WebP pages and index.json.",
    )
    parser.add_argument("--pdf", help="Path to the source PDF (relative to the repo root or absolute)")
    parser.add_argument("--slug", help="Output folder name under public/catalogs/")
    parser.add_argument("--title", help="Catalogue title stored in index.json")
    parser.add_argument("--subtitle", default="", help="Catalogue subtitle stored in index.json")
    parser.add_argument("--dpi", type=int, default=DPI, help=f"Render DPI (default: {DPI})")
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


def resolve_pdf(pdf_arg: str) -> Path:
    path = Path(pdf_arg)
    return path if path.is_absolute() else (REPO_ROOT / path).resolve()


def page_label_map(doc: pymupdf.Document) -> dict[int, str]:
    """First PDF outline entry per page, used as a label for non-SKU pages."""
    labels: dict[int, str] = {}
    for _level, title, page_number in doc.get_toc():
        # get_toc() page numbers are 1-based; 0 means "no destination".
        if page_number > 0 and page_number not in labels:
            labels[page_number] = title.strip()
    return labels


def slug_to_title(slug: str) -> str:
    return " ".join(part.capitalize() for part in slug.replace("_", "-").split("-"))


def extract_catalog(
    *,
    pdf_arg: str,
    slug: str,
    title: str,
    subtitle: str,
    dpi: int,
    reuse_images: bool,
) -> None:
    pdf_path = resolve_pdf(pdf_arg)
    if not pdf_path.exists():
        raise SystemExit(f"PDF not found: {pdf_path}")

    out_dir = REPO_ROOT / "public" / "catalogs" / slug
    pages_dir = out_dir / "pages"
    index_path = out_dir / "index.json"
    web_base = f"/catalogs/{slug}/pages"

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

            rect = page.rect
            width = round(rect.width * scale)
            height = round(rect.height * scale)
            orientation = "landscape" if rect.width > rect.height else "portrait"
            orientations.add(orientation)

            if not (reuse_images and image_path.exists()):
                pix = page.get_pixmap(matrix=matrix, alpha=False)
                width, height = pix.width, pix.height
                img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
                img.save(image_path, "WEBP", quality=WEBP_QUALITY, method=6)

            text = page.get_text("text")
            clean_text = re.sub(r"[ \t]+", " ", text).strip()
            skus = sorted({sku for pattern in SKU_PATTERNS for sku in pattern.findall(clean_text)})

            label = labels.get(number, "")

            pages.append(
                {
                    "page": number,
                    "image": f"{web_base}/{name}",
                    "width": width,
                    "height": height,
                    "orientation": orientation,
                    "label": label,
                    "skus": skus,
                    "text": clean_text,
                }
            )

            if number % 10 == 0 or number == total:
                print(f"  {number}/{total} pages processed")

    unique_skus = {sku for entry in pages for sku in entry["skus"]}
    pages_with_skus = sum(1 for entry in pages if entry["skus"])
    print(f"SKUs: {len(unique_skus)} unique across {pages_with_skus} pages")
    if not unique_skus:
        print("Note: no numeric SKUs found in the text layer; pages keep their labels for enquiries.")

    catalog_orientation = "landscape" if orientations == {"landscape"} else "portrait"
    index_doc = {
        "slug": slug,
        "title": title,
        "subtitle": subtitle,
        "totalPages": total,
        "orientation": catalog_orientation,
        "pages": pages,
    }
    index_path.write_text(json.dumps(index_doc, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {index_path.relative_to(REPO_ROOT)}")


def resolve_config(args: argparse.Namespace) -> list[dict]:
    """Expand CLI arguments into one job per catalogue."""
    if args.all:
        jobs = []
        for slug, config in CONFIGS.items():
            jobs.append(
                {
                    "pdf_arg": config["pdf"],
                    "slug": slug,
                    "title": config.get("title") or slug_to_title(slug),
                    "subtitle": config.get("subtitle", ""),
                }
            )
        return jobs

    if args.pdf:
        if not args.slug:
            raise SystemExit("--slug is required when --pdf is passed")
        return [
            {
                "pdf_arg": args.pdf,
                "slug": args.slug,
                "title": args.title or slug_to_title(args.slug),
                "subtitle": args.subtitle,
            }
        ]

    if args.slug:
        config = CONFIGS.get(args.slug)
        if config is None:
            known = ", ".join(CONFIGS)
            raise SystemExit(f"Unknown catalogue slug '{args.slug}'. Known: {known}")
        return [
            {
                "pdf_arg": args.pdf or config["pdf"],
                "slug": args.slug,
                "title": args.title or config.get("title") or slug_to_title(args.slug),
                "subtitle": args.subtitle or config.get("subtitle", ""),
            }
        ]

    # No arguments: render the first configured catalogue (Tramontina), keeping
    # the original single-catalogue behaviour.
    slug, config = next(iter(CONFIGS.items()))
    return [
        {
            "pdf_arg": config["pdf"],
            "slug": slug,
            "title": config.get("title") or slug_to_title(slug),
            "subtitle": config.get("subtitle", ""),
        }
    ]


def main() -> None:
    args = parse_args()
    jobs = resolve_config(args)
    for job in jobs:
        extract_catalog(
            pdf_arg=job["pdf_arg"],
            slug=job["slug"],
            title=job["title"],
            subtitle=job["subtitle"],
            dpi=args.dpi,
            reuse_images=args.reuse_images,
        )


if __name__ == "__main__":
    main()
