import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, PointerEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PageFlip } from "page-flip";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  LayoutGrid,
  Lock,
  Maximize,
  Minimize,
  Search,
  X,
} from "lucide-react";
import Seo, { SITE_URL } from "../components/Seo/Seo";
import WhatsAppIcon from "../components/WhatsAppIcon";
import { useCatalogueGate } from "../components/CatalogueGate";
import { getAssetUrl } from "../utils";
import { getWhatsAppUrl } from "../utils/whatsapp";
import { trackCatalogueEnquiryClick } from "../lib/analytics";
import { CATALOGUE_GATE_CONFIG } from "../lib/catalogue-config";
import { useCatalogueAccess } from "../lib/catalogue-access";
import { useIsMobileViewport } from "../lib/use-media-query";
import {
  catalogIndexUrl,
  catalogPagePath,
  catalogPageRatio,
  catalogPageUrl,
  clampPage,
  isLandscapeCatalog,
  searchCatalog,
  spreadLeftPage,
} from "../lib/catalog";
import type { CatalogIndex } from "../lib/catalog";
import { getCatalog } from "../data/catalogs";
import "./CatalogViewerPage.css";

type ZoomLevel = 1 | 1.5 | 2;

/** One row in the Enquire dropdown: a named item/series or a bare item code. */
type EnquiryChoice = {
  value: string;
  label: string;
  kind: "series" | "product" | "sku";
  sku?: string;
};

const ZOOM_LEVELS: ZoomLevel[] = [1, 1.5, 2];
const DEFAULT_PAGE_RATIO = 1.414;
const FLIP_DURATION_MS = 700;

function parsePageParam(value: string | null | undefined): number | null {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export default function CatalogViewerPage() {
  const { slug: slugParam, pageNumber } = useParams<{
    slug: string;
    pageNumber?: string;
  }>();
  const slug = slugParam ?? "";
  const meta = getCatalog(slug);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isMobile = useIsMobileViewport();
  const { openGate } = useCatalogueGate();
  const access = useCatalogueAccess();
  const locked = CATALOGUE_GATE_CONFIG.gateEnabled && access === null;

  const requestedPage = parsePageParam(pageNumber ?? searchParams.get("page"));

  const [catalog, setCatalog] = useState<CatalogIndex | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [pageRatio, setPageRatio] = useState(DEFAULT_PAGE_RATIO);
  const [current, setCurrent] = useState(() => (locked ? 1 : requestedPage ?? 1));
  const currentRef = useRef(current);
  const [zoom, setZoom] = useState<ZoomLevel>(1);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [thumbsOpen, setThumbsOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [catalogLinkCopied, setCatalogLinkCopied] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [jumpValue, setJumpValue] = useState("");
  const [inquiryChoice, setInquiryChoice] = useState("");
  const [inquiryQty, setInquiryQty] = useState("1");
  const [inquiryNote, setInquiryNote] = useState("");

  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const bookHostRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<PageFlip | null>(null);

  const pages = catalog?.pages;
  /** While locked only page 1 is ever mounted in the viewer canvas. */
  const displayPages = useMemo(
    () => (locked && pages ? pages.slice(0, 1) : pages),
    [locked, pages],
  );
  const total = catalog?.totalPages ?? 0;
  const gatedPageCount = meta?.pageCount ?? total;
  const catalogTitle = meta?.title ?? catalog?.title ?? "Interactive Catalogue";
  const shortTitle = meta?.shortTitle ?? catalogTitle;
  const isLandscape = isLandscapeCatalog(catalog);
  /** Landscape slides and mobile portrait catalogues show one page at a time. */
  const singlePage = isMobile || isLandscape;

  const commitPage = useCallback((page: number) => {
    currentRef.current = page;
    setCurrent(page);
  }, []);

  const pageFromIndex = useCallback(
    (index: number) => (singlePage ? index + 1 : spreadLeftPage(index)),
    [singlePage],
  );

  // Reset the surface when the route slug changes.
  useEffect(() => {
    setCatalog(null);
    setLoadFailed(false);
    setPageRatio(DEFAULT_PAGE_RATIO);
    setThumbsOpen(false);
    setInquiryOpen(false);
    setQuery("");
    setSearchOpen(false);
    setZoom(1);
    setInquiryChoice("");
    setInquiryNote("");
    const initial = locked ? 1 : requestedPage ?? 1;
    currentRef.current = initial;
    setCurrent(initial);
    // requestedPage/locked are intentionally read only for the new slug's initial page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  // Deep links open the gate once; closing it leaves the persistent unlock bar.
  const autoOpenedSlugRef = useRef<string | null>(null);
  useEffect(() => {
    if (!locked) {
      autoOpenedSlugRef.current = null;
      return;
    }
    if (!meta) return;
    if (autoOpenedSlugRef.current === meta.slug) return;
    autoOpenedSlugRef.current = meta.slug;
    openGate({ catalogue: meta, source: "catalogue_viewer" });
  }, [locked, meta, openGate]);

  // Locked deep links always show page 1 regardless of the requested page.
  useEffect(() => {
    if (locked && currentRef.current !== 1) commitPage(1);
  }, [locked, commitPage]);

  useEffect(() => {
    if (!meta) {
      setLoadFailed(true);
      return;
    }
    let cancelled = false;
    fetch(catalogIndexUrl(slug, meta.cacheBust))
      .then((response) => {
        if (!response.ok) throw new Error(`Catalogue index HTTP ${response.status}`);
        return response.json() as Promise<CatalogIndex>;
      })
      .then((data) => {
        if (!cancelled) setCatalog(data);
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, meta]);

  useEffect(() => {
    const fromIndex = catalogPageRatio(catalog);
    if (fromIndex) {
      setPageRatio(fromIndex);
      return;
    }
    if (!pages?.length) return;
    const probe = new Image();
    probe.onload = () => {
      if (probe.naturalWidth > 0) setPageRatio(probe.naturalHeight / probe.naturalWidth);
    };
    probe.src = pages[0].image;
  }, [catalog, pages]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let timer: number | undefined;
    const measure = () => setStageSize({ width: el.clientWidth, height: el.clientHeight });
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(measure, 150);
    });
    observer.observe(el);
    measure();
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  const layout = useMemo(() => {
    const availableWidth = Math.max(stageSize.width - 32, 0);
    const availableHeight = Math.max(stageSize.height - 24, 0);
    const basePageWidth = singlePage
      ? Math.min(availableWidth, availableHeight / pageRatio)
      : Math.min(availableWidth / 2, availableHeight / pageRatio);
    const pageWidth = Math.floor(basePageWidth * zoom);
    const pageHeight = Math.floor(pageWidth * pageRatio);
    return {
      pageWidth,
      pageHeight,
      bookWidth: singlePage ? pageWidth : pageWidth * 2,
    };
  }, [stageSize, singlePage, pageRatio, zoom]);

  const ready =
    !!displayPages?.length &&
    stageSize.width > 0 &&
    stageSize.height > 0 &&
    layout.pageWidth > 0;

  // Both orientations use the page-flip engine. Landscape catalogue slides run
  // in portrait (single-page) mode by sizing the book to one page, so each wide
  // 16:9 slide gets the same curl, corner fold and shadow as a Tramontina page.
  // Portrait catalogues keep two-page spreads on desktop and single pages on
  // mobile.
  useEffect(() => {
    const host = bookHostRef.current;
    if (!ready || !host || !displayPages) return;

    const book = document.createElement("div");
    book.className = "cv-book";
    book.style.width = `${layout.bookWidth}px`;
    book.style.height = `${layout.pageHeight}px`;
    host.appendChild(book);

    const pageNodes = displayPages.map((entry) => {
      const node = document.createElement("div");
      node.className = "cv-page";
      const img = document.createElement("img");
      img.src = entry.image;
      img.alt = `${catalogTitle}, page ${entry.page}`;
      img.loading = "lazy";
      img.decoding = "async";
      img.draggable = false;
      node.appendChild(img);
      return node;
    });

    const flip = new PageFlip(book, {
      width: layout.pageWidth,
      height: layout.pageHeight,
      size: "fixed",
      showCover: !isLandscape,
      usePortrait: true,
      autoSize: false,
      startPage: locked ? 0 : Math.max(0, currentRef.current - 1),
      flippingTime: FLIP_DURATION_MS,
      drawShadow: true,
      maxShadowOpacity: 0.35,
      mobileScrollSupport: true,
      useMouseEvents: true,
      swipeDistance: 30,
      showPageCorners: true,
    });

    let active = true;
    flip.loadFromHTML(pageNodes);
    flip.on("flip", () => {
      if (!active) return;
      commitPage(pageFromIndex(flip.getCurrentPageIndex()));
    });
    flipRef.current = flip;
    commitPage(locked ? 1 : pageFromIndex(Math.max(0, currentRef.current - 1)));

    return () => {
      active = false;
      flip.destroy();
      flipRef.current = null;
      book.remove();
    };
  }, [
    ready,
    isLandscape,
    displayPages,
    layout,
    pageFromIndex,
    commitPage,
    catalogTitle,
    locked,
  ]);

  const goToPage = useCallback(
    (requested: number) => {
      if (locked || !total) return;
      const page = clampPage(requested, total);
      const flip = flipRef.current;
      if (!flip) {
        commitPage(singlePage ? page : spreadLeftPage(page - 1));
        return;
      }
      const targetIndex = singlePage ? page - 1 : spreadLeftPage(page - 1) - 1;
      if (flip.getCurrentPageIndex() === targetIndex) return;
      // flip() animates to the requested spread; the 'flip' event commits the
      // final page and syncs the URL once the animation finishes.
      flip.flip(targetIndex);
    },
    [locked, total, singlePage, commitPage],
  );

  useEffect(() => {
    if (locked || !total) return;
    const target = clampPage(requestedPage ?? 1, total);
    if (target !== currentRef.current) goToPage(target);
    // Runs when the URL page or lock state changes; flips write the URL below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedPage, total, locked]);

  useEffect(() => {
    if (locked || !total || !slug) return;
    const expected = requestedPage ?? 1;
    if (current !== expected) {
      navigate(catalogPagePath(slug, current), { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, total, slug, locked]);

  useEffect(() => {
    if (locked || !current) return;
    const warm = [current, current + 1, current + 2, current + 3];
    warm.forEach((page) => {
      const entry = pages?.[page - 1];
      if (entry) new Image().src = entry.image;
    });
  }, [current, pages, locked]);

  useEffect(() => {
    // A product chosen on one page must not follow the reader to the next page.
    setInquiryChoice("");
  }, [current]);

  const rightPage = !singlePage && current > 1 && current + 1 <= total ? current + 1 : null;
  const spreadPages = rightPage ? [current, rightPage] : [current];

  /**
   * Everything a buyer can enquire about on the visible spread: named products
   * and cutlery series first, then any item codes that are not already covered
   * by a named item. Pages with neither fall back to a page-level enquiry.
   */
  const enquiryChoices = useMemo<EnquiryChoice[]>(() => {
    if (!pages) return [];
    const choices: EnquiryChoice[] = [];
    const seen = new Set<string>();
    const coveredSkus = new Set<string>();

    const add = (label: string, kind: EnquiryChoice["kind"], sku?: string) => {
      const clean = label.trim();
      const key = clean.toLowerCase();
      if (!clean || seen.has(key)) return;
      seen.add(key);
      choices.push({ value: `choice-${choices.length}`, label: clean, kind, sku });
      if (sku) coveredSkus.add(sku.toLowerCase());
    };

    spreadPages.forEach((page) => {
      pages[page - 1]?.items?.forEach((item) =>
        add(item.label, item.kind ?? "product", item.sku),
      );
    });
    spreadPages.forEach((page) => {
      pages[page - 1]?.skus?.forEach((sku) => {
        if (!coveredSkus.has(sku.toLowerCase())) add(sku, "sku", sku);
      });
    });

    return choices;
    // spreadPages is derived from current/rightPage
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages, current, rightPage]);

  const hasEnquiryChoices = enquiryChoices.length > 0;
  const selectedChoice =
    enquiryChoices.find((choice) => choice.value === inquiryChoice) ?? null;

  const spreadSkus = useMemo(() => {
    if (!pages) return [];
    const set = new Set<string>();
    spreadPages.forEach((page) => pages[page - 1]?.skus.forEach((sku) => set.add(sku)));
    return Array.from(set);
    // spreadPages is derived from current/rightPage
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages, current, rightPage]);

  const spreadItemLabels = useMemo(
    () =>
      enquiryChoices
        .filter((choice) => choice.kind !== "sku")
        .map((choice) => choice.label),
    [enquiryChoices],
  );

  const pageEntry = pages?.[current - 1];
  const pageLabel = pageEntry?.label?.trim() || "";
  const indicator = rightPage ? `${current}–${rightPage}` : `${current}`;
  const pageReference = pageLabel
    ? `${catalogTitle} — ${pageLabel} (page ${indicator})`
    : `${catalogTitle} — page ${indicator}`;

  const pageUrl = catalogPageUrl(slug, current);
  const seoTitle = `${catalogTitle} – Page ${indicator} | Aadi Enterprises`;
  const seoDescription = [
    `Browse page ${indicator} of the ${catalogTitle}.`,
    pageLabel ? `${pageLabel}.` : null,
    spreadSkus.length ? `Product codes: ${spreadSkus.slice(0, 6).join(", ")}.` : null,
    !spreadSkus.length && spreadItemLabels.length
      ? `Products: ${spreadItemLabels.slice(0, 4).join(", ")}.`
      : null,
    "Search by product, series or code, and enquire on WhatsApp.",
  ]
    .filter(Boolean)
    .join(" ");

  const flipNext = useCallback(() => {
    if (locked || current >= total) return;
    if (flipRef.current) {
      flipRef.current.flipNext("top");
    } else {
      goToPage(current + 1);
    }
  }, [locked, current, total, goToPage]);

  const flipPrev = useCallback(() => {
    if (locked || current <= 1) return;
    if (flipRef.current) {
      flipRef.current.flipPrev("top");
    } else {
      goToPage(current - 1);
    }
  }, [locked, current, goToPage]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) {
        return;
      }
      if (event.key === "ArrowRight") flipNext();
      if (event.key === "ArrowLeft") flipPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipNext, flipPrev]);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    if (locked) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
      return;
    }
    void rootRef.current?.requestFullscreen().catch(() => undefined);
  };

  const searchState = useMemo(() => {
    if (!catalog || locked) return { results: [], total: 0 };
    return searchCatalog(catalog, query);
  }, [catalog, query, locked]);

  const onSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    const first = searchState.results[0];
    if (first) selectSearchResult(first.page);
  };

  const selectSearchResult = (page: number) => {
    goToPage(page);
    setSearchOpen(false);
  };

  const onJumpSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = parsePageParam(jumpValue);
    if (parsed) goToPage(parsed);
    setJumpValue("");
  };

  const copyPageLink = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const copyCatalogueLink = async () => {
    try {
      await navigator.clipboard.writeText(`${SITE_URL}/catalog/${slug}`);
      setCatalogLinkCopied(true);
      window.setTimeout(() => setCatalogLinkCopied(false), 1800);
    } catch {
      setCatalogLinkCopied(false);
    }
  };

  const shareWhatsAppUrl = getWhatsAppUrl(
    `${catalogTitle}, page ${indicator}: ${pageUrl}`,
  );

  const enquiryMessage = [
    `Hello Aadi Enterprises! I'm looking at ${pageReference}.`,
    `Link: ${pageUrl}`,
    hasEnquiryChoices
      ? selectedChoice
        ? `Product / Series: ${selectedChoice.label}`
        : "Product / Series: see note"
      : "No product code or product name on this page — please advise on this solution.",
    selectedChoice?.sku &&
    !selectedChoice.label.toLowerCase().includes(selectedChoice.sku.toLowerCase())
      ? `SKU: ${selectedChoice.sku}`
      : null,
    hasEnquiryChoices ? `Quantity: ${inquiryQty || "1"}` : null,
    inquiryNote.trim() ? `Note: ${inquiryNote.trim()}` : null,
    hasEnquiryChoices
      ? "Please share pricing and availability."
      : "Please share details and availability for this solution.",
  ]
    .filter(Boolean)
    .join("\n");

  const enquiryWhatsAppUrl = getWhatsAppUrl(enquiryMessage);

  const stickyEnquiryMessage = [
    `Hello Aadi Enterprises! I'm interested in the ${catalogTitle}, page ${indicator}.`,
    `Link: ${pageUrl}`,
    "Please share pricing and availability for this page.",
  ].join("\n");
  const stickyEnquiryUrl = getWhatsAppUrl(stickyEnquiryMessage);

  const trackEnquiryClick = (label: string, source: string) => {
    trackCatalogueEnquiryClick({
      catalogue: catalogTitle,
      catalogueSlug: slug,
      pageNumber: current,
      displayPage: indicator,
      label,
      source,
    });
  };

  const panRef = useRef<{ id: number; x: number; y: number; left: number; top: number } | null>(null);

  const onPanStart = (event: PointerEvent<HTMLDivElement>) => {
    if (locked || zoom <= 1 || event.pointerType !== "mouse" || event.button !== 0) return;
    const el = event.currentTarget;
    panRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: el.scrollLeft,
      top: el.scrollTop,
    };
    el.setPointerCapture(event.pointerId);
    el.dataset.panning = "true";
  };

  const onPanMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = panRef.current;
    if (!start || start.id !== event.pointerId) return;
    const el = event.currentTarget;
    el.scrollLeft = start.left - (event.clientX - start.x);
    el.scrollTop = start.top - (event.clientY - start.y);
  };

  const onPanEnd = (event: PointerEvent<HTMLDivElement>) => {
    const start = panRef.current;
    if (!start || start.id !== event.pointerId) return;
    panRef.current = null;
    const el = event.currentTarget;
    if (el.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId);
    delete el.dataset.panning;
  };

  const canPrev = current > 1;
  const canNext = current < total;

  const bookWrapWidth = Math.max(stageSize.width, layout.bookWidth);
  const bookWrapHeight = Math.max(stageSize.height, layout.pageHeight);

  if (!meta) {
    return (
      <section className="cv-root cv-root--missing" aria-label="Catalogue not found">
        <div className="cv-missing">
          <p className="cv-missing-kicker">Catalogue not found</p>
          <h1 className="cv-missing-title">This catalogue is not published yet.</h1>
          <p className="cv-missing-text">
            Browse the interactive catalogues that are currently available, or ask us for a
            copy on WhatsApp.
          </p>
          <div className="cv-missing-actions">
            <Link to="/catalogs" className="cv-wa-primary">
              Browse catalogues
            </Link>
            <a
              className="cv-wa-secondary"
              href={getWhatsAppUrl("Hello Aadi Enterprises! I'm looking for a catalogue.")}
              target="_blank"
              rel="noopener noreferrer"
              data-analytics-label="Missing catalogue WhatsApp"
              data-analytics-product="Catalogues"
            >
              <WhatsAppIcon size={16} />
              Ask on WhatsApp
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={rootRef}
      className={`cv-root${isFullscreen ? " is-fullscreen" : ""}${zoom > 1 ? " is-zoomed" : ""}${
        isLandscape ? " cv-slide-mode" : ""
      }${locked ? " cv-root--locked" : ""}`}
      aria-label={catalogTitle}
    >
      <Seo title={seoTitle} description={seoDescription} canonicalPath={catalogPagePath(slug, current)} />
      <header className="cv-bar">
        <div className="cv-bar-group cv-bar-brand">
          <Link to="/" className="cv-back">
            <ChevronLeft size={16} aria-hidden="true" />
            Back to website
          </Link>
          <nav className="cv-crumbs" aria-label="Breadcrumb">
            <Link to="/catalogs">Catalogues</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{shortTitle}</span>
          </nav>
          <h1 className="cv-title">{catalogTitle}</h1>
        </div>

        <div className="cv-bar-group cv-bar-search">
          <form className="cv-search" role="search" onSubmit={onSearchSubmit}>
            <Search size={16} aria-hidden="true" className="cv-search-icon" />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => window.setTimeout(() => setSearchOpen(false), 150)}
              aria-label="Search catalogue by keyword or SKU"
              aria-controls="cv-search-results"
              aria-expanded={searchOpen && query.trim().length > 0}
              className="cv-search-input"
              disabled={!catalog || locked}
              placeholder={
                locked ? "Unlock to search the catalogue…" : "Search keyword or SKU…"
              }
            />
            {query && (
              <button
                type="button"
                className="cv-icon-btn cv-search-clear"
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </form>
          {searchOpen && query.trim() && (
            <div id="cv-search-results" className="cv-search-results" role="listbox">
              {searchState.results.length === 0 && <p className="cv-muted">No matches found.</p>}
              {searchState.results.length > 0 && (
                <p className="cv-muted cv-results-count">
                  {searchState.total} page{searchState.total === 1 ? "" : "s"} found
                </p>
              )}
              {searchState.results.map((result) => (
                <button
                  key={result.page}
                  type="button"
                  className="cv-result"
                  role="option"
                  aria-selected={false}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectSearchResult(result.page)}
                >
                  <span className="cv-result-page">Page {result.page}</span>
                  {result.matchedSkus.length > 0 && (
                    <span className="cv-result-skus">{result.matchedSkus.join(", ")}</span>
                  )}
                  <span className="cv-result-snippet">{result.label ?? result.snippet}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="cv-bar-group cv-bar-controls">
          <p className="cv-indicator" aria-live="polite">
            Page <strong>{indicator}</strong> of {total || "—"}
          </p>
          <form className="cv-jump" onSubmit={onJumpSubmit}>
            <label htmlFor="cv-jump-input" className="cv-sr-only">
              Jump to page
            </label>
            <input
              id="cv-jump-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={total || undefined}
              value={jumpValue}
              onChange={(event) => setJumpValue(event.target.value)}
              placeholder="Go to"
              className="cv-jump-input"
              disabled={!total || locked}
            />
          </form>
          <div className="cv-zoom" role="group" aria-label="Zoom">
            {ZOOM_LEVELS.map((level) => (
              <button
                key={level}
                type="button"
                className={`cv-zoom-btn${zoom === level ? " is-active" : ""}`}
                aria-pressed={zoom === level}
                disabled={locked}
                onClick={() => setZoom(level)}
              >
                {level}x
              </button>
            ))}
          </div>
          <button
            type="button"
            className={`cv-icon-btn${thumbsOpen ? " is-active" : ""}`}
            aria-label={thumbsOpen ? "Hide thumbnails" : "Show thumbnails"}
            aria-pressed={thumbsOpen}
            disabled={locked}
            onClick={() => setThumbsOpen((open) => !open)}
          >
            <LayoutGrid size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="cv-icon-btn"
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            disabled={locked}
            onClick={toggleFullscreen}
          >
            {isFullscreen ? <Minimize size={18} aria-hidden="true" /> : <Maximize size={18} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="cv-icon-btn"
            aria-label={catalogLinkCopied ? "Catalogue link copied" : "Copy catalogue link"}
            title="Copy catalogue link"
            onClick={() => void copyCatalogueLink()}
          >
            {catalogLinkCopied ? (
              <Check size={18} aria-hidden="true" />
            ) : (
              <Copy size={18} aria-hidden="true" />
            )}
          </button>
          {meta.pdf ? (
            locked ? (
              <button
                type="button"
                className="cv-download"
                disabled
                aria-label="Download catalogue PDF (unlock to enable)"
                title="Unlock to download the PDF"
              >
                <Download size={16} aria-hidden="true" />
                <span className="cv-download-label">PDF</span>
              </button>
            ) : (
              <a
                className="cv-download"
                href={getAssetUrl(meta.pdf)}
                download
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Download ${catalogTitle} PDF`}
              >
                <Download size={16} aria-hidden="true" />
                <span className="cv-download-label">PDF</span>
              </a>
            )
          ) : null}
          <button
            type="button"
            className={`cv-enquire${inquiryOpen ? " is-active" : ""}`}
            aria-expanded={inquiryOpen}
            disabled={locked}
            onClick={() => {
              if (!inquiryOpen) trackEnquiryClick("Enquire CTA", "toolbar");
              setInquiryOpen((open) => !open);
            }}
          >
            <WhatsAppIcon size={16} />
            Enquire
          </button>
        </div>
      </header>

      <div className="cv-stage" ref={stageRef}>
        {!catalog && !loadFailed && <p className="cv-status">Loading catalogue…</p>}
        {loadFailed && (
          <p className="cv-status">
            The catalogue could not be loaded. Please{" "}
            <a
              href={getWhatsAppUrl(`Hello Aadi Enterprises! I need the ${catalogTitle}.`)}
              target="_blank"
              rel="noopener noreferrer"
              data-analytics-label="Catalogue load failed WhatsApp"
              data-analytics-product={catalogTitle}
            >
              message us on WhatsApp
            </a>{" "}
            for a copy.
          </p>
        )}

        {catalog && (
          <div
            className="cv-scroll"
            onPointerDown={onPanStart}
            onPointerMove={onPanMove}
            onPointerUp={onPanEnd}
            onPointerCancel={onPanEnd}
          >
            <div
              className="cv-book-wrap"
              style={
                zoom > 1
                  ? { width: bookWrapWidth, height: bookWrapHeight }
                  : undefined
              }
            >
              <div ref={bookHostRef} className="cv-book-host" />
            </div>
          </div>
        )}

        {catalog && !locked && (
          <>
            <button
              type="button"
              className="cv-nav cv-nav-prev"
              aria-label="Previous page"
              onClick={flipPrev}
              disabled={!canPrev}
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="cv-nav cv-nav-next"
              aria-label="Next page"
              onClick={flipNext}
              disabled={!canNext}
            >
              <ChevronRight size={22} aria-hidden="true" />
            </button>
          </>
        )}

        {thumbsOpen && pages && !locked && (
          <aside className="cv-thumbs" aria-label="Page thumbnails">
            <div className="cv-thumbs-head">
              <span>All pages</span>
              <button
                type="button"
                className="cv-icon-btn"
                aria-label="Close thumbnails"
                onClick={() => setThumbsOpen(false)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="cv-thumbs-grid">
              {pages.map((entry) => {
                const active = spreadPages.includes(entry.page);
                return (
                  <button
                    key={entry.page}
                    type="button"
                    className={`cv-thumb${active ? " is-active" : ""}`}
                    aria-current={active ? "page" : undefined}
                    onClick={() => goToPage(entry.page)}
                  >
                    <img
                      src={entry.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      style={{ aspectRatio: `1 / ${pageRatio}` }}
                    />
                    <span>{entry.page}</span>
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        {inquiryOpen && catalog && !locked && (
          <div className="cv-inquiry" role="dialog" aria-label="Enquire about this page">
            <div className="cv-inquiry-head">
              <h2>
                Enquire about {pageLabel ? `“${pageLabel}”` : `page ${indicator}`}
              </h2>
              <button
                type="button"
                className="cv-icon-btn"
                aria-label="Close enquiry"
                onClick={() => setInquiryOpen(false)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="cv-inquiry-body">
              {hasEnquiryChoices ? (
                <>
                  <label className="cv-field">
                    <span>Product / Series</span>
                    <select
                      value={inquiryChoice}
                      onChange={(event) => setInquiryChoice(event.target.value)}
                    >
                      <option value="">Select a product or SKU on this page</option>
                      {enquiryChoices.map((choice) => (
                        <option key={choice.value} value={choice.value}>
                          {choice.label}
                        </option>
                      ))}
                      <option value="other">Not listed / other</option>
                    </select>
                  </label>

                  <label className="cv-field">
                    <span>Quantity</span>
                    <input
                      type="number"
                      min={1}
                      value={inquiryQty}
                      onChange={(event) => setInquiryQty(event.target.value)}
                    />
                  </label>
                </>
              ) : (
                <div className="cv-page-ref">
                  <span className="cv-page-ref-label">Enquiring about</span>
                  <strong className="cv-page-ref-title">
                    {pageLabel || catalogTitle}
                  </strong>
                  <span className="cv-page-ref-page">
                    Page {indicator} of {total || "—"}
                  </span>
                  <p className="cv-page-ref-note">
                    This cover or intro page lists no products. Your WhatsApp message will name
                    this exact page so our team can respond with the right solution.
                  </p>
                </div>
              )}

              <label className="cv-field">
                <span>Note (optional)</span>
                <textarea
                  rows={3}
                  value={inquiryNote}
                  onChange={(event) => setInquiryNote(event.target.value)}
                  placeholder={
                    hasEnquiryChoices
                      ? "Finish, size, or any other detail"
                      : "Site, capacity, quantity or any requirement detail"
                  }
                />
              </label>
            </div>

            <div className="cv-inquiry-footer">
              <a
                className="cv-wa-primary"
                href={enquiryWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-analytics-label="Catalogue enquiry panel WhatsApp"
                data-analytics-product={catalogTitle}
                onClick={() => trackEnquiryClick("Send enquiry on WhatsApp", "inquiry_panel")}
              >
                <WhatsAppIcon size={16} />
                Send enquiry on WhatsApp
              </a>

              <div className="cv-inquiry-actions">
                <a
                  className="cv-wa-secondary"
                  href={shareWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-analytics-label="Share catalogue page"
                  data-analytics-product={catalogTitle}
                >
                  <WhatsAppIcon size={14} />
                  Share page
                </a>
                <button type="button" className="cv-wa-secondary" onClick={copyPageLink}>
                  {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  {copied ? "Link copied" : "Copy page link"}
                </button>
              </div>
            </div>
          </div>
        )}

        {catalog && !locked && (
          <a
            className="cv-float-enquiry"
            href={stickyEnquiryUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Request a quote for ${catalogTitle}, page ${indicator}, on WhatsApp`}
            data-analytics-label="Catalogue sticky WhatsApp"
            data-analytics-product={catalogTitle}
            onClick={() => trackEnquiryClick("Request Quote for This Page", "sticky_button")}
          >
            <WhatsAppIcon size={18} />
            <span className="cv-float-enquiry-text">Request Quote for This Page</span>
          </a>
        )}

        {locked ? (
          <div className="cv-locked-overlay">
            <button
              type="button"
              className="cv-locked-bar"
              onClick={() =>
                openGate({ catalogue: meta, source: "catalogue_viewer" })
              }
            >
              <Lock size={15} aria-hidden="true" />
              Unlock to browse all {gatedPageCount} pages — free, one-time.
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
