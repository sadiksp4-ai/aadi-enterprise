import type { CatalogOrientation } from "../lib/catalog";

export type CatalogCategory = "Hospitality & Tableware" | "Corporate & Facility";

export type CatalogEntry = {
  /** Folder name under `public/catalogs/` and the `/catalog/:slug` route param. */
  slug: string;
  title: string;
  /** Compact name for breadcrumbs and tight card layouts. */
  shortTitle: string;
  subtitle: string;
  category: CatalogCategory;
  pageCount: number;
  /** Always the first rendered page of the catalogue. */
  coverImage: string;
  orientation: CatalogOrientation;
  description: string;
};

/**
 * The single source of truth for the `/catalogs` hub and the viewer.
 *
 * To publish a new catalogue:
 *   1. `python scripts/extract-catalog.py --slug <slug>` (or `--all`)
 *   2. Add one entry below.
 */
export const CATALOGS = [
  {
    slug: "tramontina",
    title: "Tramontina Hospitality Catalogue",
    shortTitle: "Tramontina",
    subtitle: "Cookware & Knives – May 2026",
    category: "Hospitality & Tableware",
    pageCount: 72,
    coverImage: "/catalogs/tramontina/pages/page-001.webp",
    orientation: "portrait",
    description:
      "The complete Tramontina cookware, knives and utensils range for hotels, restaurants and institutional kitchens. Search by product code and enquire from any spread.",
  },
  {
    slug: "corporate-facility-solutions",
    title: "Aadi Enterprises — Corporate Facility & Workplace Solutions",
    shortTitle: "Corporate Facility & Workplace",
    subtitle: "From Entrance to Employee Experience – One Partner",
    category: "Corporate & Facility",
    pageCount: 26,
    coverImage: "/catalogs/corporate-facility-solutions/pages/page-001.webp",
    orientation: "landscape",
    description:
      "A 26-page walkthrough of workplace solutions: smart pantry and beverage technology, office dining, advanced cooking, housekeeping, access equipment and cost efficiency.",
  },
] as const satisfies readonly CatalogEntry[];

export const CATALOG_CATEGORIES: readonly CatalogCategory[] = [
  "Hospitality & Tableware",
  "Corporate & Facility",
];

export const CATALOG_FILTERS = ["All", ...CATALOG_CATEGORIES] as const;

export type CatalogFilter = (typeof CATALOG_FILTERS)[number];

export function getCatalog(slug: string | undefined): CatalogEntry | undefined {
  if (!slug) return undefined;
  return CATALOGS.find((catalog) => catalog.slug === slug);
}
