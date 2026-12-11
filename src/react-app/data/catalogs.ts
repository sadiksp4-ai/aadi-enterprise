import type { CatalogOrientation } from "../lib/catalog";

export type CatalogCategory = "Hospitality & Tableware" | "Corporate & Facility" | "Corporate & Hospitality";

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
  {
    slug: "executive-business-deck-2026",
    title: "Aadi Enterprises — Executive Business Deck 2026",
    shortTitle: "Executive Business Deck",
    subtitle: "Hospitality Solutions. Thoughtfully Delivered.",
    category: "Corporate & Hospitality",
    pageCount: 6,
    coverImage: "/catalogs/executive-business-deck-2026/pages/page-001.webp",
    orientation: "landscape",
    description:
      "A six-slide executive overview of Aadi Enterprises: tableware and glassware, buffet and banquet, housekeeping and commercial laundry, and the brands behind every solution.",
  },
  {
    slug: "hospitality-product-catalogue-2026",
    title: "Aadi Enterprises — Complete Hospitality Solutions",
    shortTitle: "Complete Hospitality Solutions",
    subtitle:
      "Your Single Sourcing Partner for Hotels, Restaurants, Cafés, Banquets & Resorts",
    category: "Hospitality & Tableware",
    pageCount: 7,
    coverImage: "/catalogs/hospitality-product-catalogue-2026/pages/page-001.webp",
    orientation: "landscape",
    description:
      "A seven-page sourcing guide across accommodation, front office, housekeeping, food and beverage, professional kitchens, banquet operations and commercial laundry.",
  },
] as const satisfies readonly CatalogEntry[];

export const CATALOG_CATEGORIES: readonly CatalogCategory[] = [
  "Hospitality & Tableware",
  "Corporate & Facility",
  "Corporate & Hospitality",
];

export const CATALOG_FILTERS = ["All", ...CATALOG_CATEGORIES] as const;

export type CatalogFilter = (typeof CATALOG_FILTERS)[number];

export function getCatalog(slug: string | undefined): CatalogEntry | undefined {
  if (!slug) return undefined;
  return CATALOGS.find((catalog) => catalog.slug === slug);
}
