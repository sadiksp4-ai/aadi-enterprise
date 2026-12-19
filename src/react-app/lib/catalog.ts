/**
 * Shared types and helpers for the interactive catalogue viewer.
 *
 * Every catalogue lives under `/public/catalogs/<slug>/` and is described by an
 * `index.json` produced by `scripts/extract-catalog.py`. The viewer reads that
 * index at runtime, so adding a catalogue never requires a code change here.
 */

import { SITE_URL } from "../components/Seo/Seo";

export type CatalogOrientation = "landscape" | "portrait";

/**
 * A named product or cutlery series printed on a page, optionally with its
 * item code. Used by the Enquire panel alongside the page's `skus`, so buyers
 * can pick uncoded items like "ALASKA – Titanium Gold Finish" or
 * "3 Tier Risers" that have no code to search for.
 */
export type CatalogItem = {
  label: string;
  sku?: string;
  kind?: "series" | "product";
};

export type CatalogPage = {
  page: number;
  image: string;
  skus: string[];
  /** Named products/series extracted from the page text layer. */
  items?: CatalogItem[];
  text: string;
  /** Rendered image width in pixels, when the index provides it. */
  width?: number;
  height?: number;
  orientation?: CatalogOrientation;
  /** Human label from the PDF outline, used for non-SKU enquiries. */
  label?: string;
};

export type CatalogIndex = {
  totalPages: number;
  title?: string;
  subtitle?: string;
  slug?: string;
  orientation?: CatalogOrientation;
  /** Optional hub-card cover thumbnail (e.g. a front-cover crop of page 1). */
  cover?: string;
  pages: CatalogPage[];
};

export type CatalogSearchResult = {
  page: number;
  matchedSkus: string[];
  snippet: string;
  label?: string;
};

/** Public URL of a catalogue's generated index, optionally cache-busted. */
export function catalogIndexUrl(slug: string, version?: string): string {
  const url = `/catalogs/${slug}/index.json`;
  return version ? `${url}?v=${encodeURIComponent(version)}` : url;
}

/** Route prefix of the interactive viewer, e.g. `/catalog/tramontina`. */
export function catalogBasePath(slug: string): string {
  return `/catalog/${slug}`;
}

export function catalogPagePath(slug: string, page: number): string {
  return `${catalogBasePath(slug)}/page/${page}`;
}

export function catalogPageUrl(slug: string, page: number): string {
  return `${SITE_URL}${catalogPagePath(slug, page)}`;
}

export function clampPage(page: number, total: number): number {
  if (!Number.isFinite(page)) return 1;
  return Math.min(Math.max(Math.trunc(page), 1), Math.max(total, 1));
}

/**
 * Left page (1-based) of the two-page spread that contains a 0-based flipbook index.
 * The front cover (index 0) sits alone; after it spreads are [1,2], [3,4], ...
 * so every spread starts on an even page number.
 */
export function spreadLeftPage(index: number): number {
  if (index <= 0) return 1;
  const leftIndex = index % 2 === 1 ? index : index - 1;
  return leftIndex + 1;
}

/**
 * Landscape catalogues (presentation slides, widescreen brochures) must be
 * shown one page at a time on every viewport. Portrait catalogues keep the
 * classic two-page spread on desktop.
 */
export function isLandscapeCatalog(index: CatalogIndex | null): boolean {
  if (!index) return false;
  if (index.orientation) return index.orientation === "landscape";
  const first = index.pages[0];
  if (first?.orientation) return first.orientation === "landscape";
  if (first?.width && first?.height) return first.width > first.height;
  return false;
}

/** Height / width ratio of the catalogue page, used to size the stage. */
export function catalogPageRatio(index: CatalogIndex | null): number | null {
  const first = index?.pages[0];
  if (first?.width && first?.height && first.width > 0) {
    return first.height / first.width;
  }
  return null;
}

export function searchCatalog(
  index: CatalogIndex,
  query: string,
  limit = 30,
): { results: CatalogSearchResult[]; total: number } {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return { results: [], total: 0 };

  const tokens = normalized.split(/\s+/).filter(Boolean);
  const skuMatches: CatalogSearchResult[] = [];
  const textMatches: CatalogSearchResult[] = [];

  for (const entry of index.pages) {
    const haystack = `${entry.label ?? ""}\n${entry.text}`.toLowerCase();
    const matchedSkus = entry.skus.filter((sku) => sku.toLowerCase().includes(normalized));
    const textHit = tokens.every((token) => haystack.includes(token));

    if (!matchedSkus.length && !textHit) continue;

    const result: CatalogSearchResult = {
      page: entry.page,
      matchedSkus,
      label: entry.label || undefined,
      snippet: buildSnippet(entry.text, entry.text.toLowerCase().indexOf(tokens[0])),
    };

    if (matchedSkus.length) skuMatches.push(result);
    else textMatches.push(result);
  }

  const all = [...skuMatches, ...textMatches];
  return { results: all.slice(0, limit), total: all.length };
}

function buildSnippet(text: string, position: number): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (!flat) return "";
  if (position < 0) return flat.slice(0, 120);
  const start = Math.max(0, position - 50);
  const end = Math.min(flat.length, position + 90);
  return `${start > 0 ? "…" : ""}${flat.slice(start, end).trim()}${end < flat.length ? "…" : ""}`;
}
