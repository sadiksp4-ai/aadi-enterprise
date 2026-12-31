/**
 * Catalogue metadata shared by the React app and the build-time static shell
 * generator. Kept dependency-free so vite.config.ts can import it directly
 * when baking Open Graph tags into dist/catalog/**.html shells.
 */

export type CatalogOrientation = "landscape" | "portrait";

export type CatalogCategory =
  | "Hospitality & Tableware"
  | "Corporate & Facility"
  | "Corporate & Hospitality";

/** Who publishes the catalogue: Aadi Enterprises or an original brand. */
export type CatalogPublisherType = "aadi" | "brand";

/** Primary commercial sector, used by the /catalogs sector filters. */
export type CatalogSector =
  | "Company & Corporate"
  | "Tableware & Glassware"
  | "Hot Kitchen & Bakery"
  | "Housekeeping & Floor Care"
  | "In-Room & Amenities";

export type CatalogEntry = {
  /** Folder name under `public/catalogs/` and the `/catalog/:slug` route param. */
  slug: string;
  title: string;
  /** Compact name for breadcrumbs and tight card layouts. */
  shortTitle: string;
  subtitle: string;
  category: CatalogCategory;
  pageCount: number;
  /** Cover thumbnail shown on `/catalogs`; usually the first rendered page. */
  coverImage: string;
  /** Intrinsic size of `coverImage`, so the card reserves the right box. */
  coverWidth?: number;
  coverHeight?: number;
  /** Overrides the hub-card format caption (defaults to orientation wording). */
  formatLabel?: string;
  orientation: CatalogOrientation;
  description: string;
  /** Aadi's own solution decks vs. an original brand catalogue. */
  publisherType: CatalogPublisherType;
  /** Brand name for publisherType === "brand". */
  brandName?: string;
  /**
   * True only for the authorized partner brands: Zafferano Italia,
   * Salva Spain, Tramontina Brazil, Shapes Cutlery, Origami and Kärcher.
   */
  isAuthorizedPartner?: boolean;
  /** Primary sector used by the hub filters. */
  sector: CatalogSector;
  /** Unique item codes indexed from the catalogue, when available. */
  skuCount?: number;
  /** Lead card at the top of the Aadi section. */
  featured?: boolean;
  /** Extra searchable keywords beyond title/subtitle/brand/sector. */
  tags?: readonly string[];
  /** Optional version appended to index/cover URLs to bypass stale caches. */
  cacheBust?: string;
  /** Optional downloadable PDF; exposed in the viewer only after unlock. */
  pdf?: string;
};

/**
 * The single source of truth for the `/catalogs` hub and the viewer.
 *
 * To publish a new catalogue:
 *   1. `python scripts/extract-catalog.py --slug <slug>` (or `--all`)
 *   2. Add one entry below.
 */
export const CATALOGS: readonly CatalogEntry[] = [
  {
    slug: "company-profile-business-deck",
    title: "Aadi Enterprises — Company Profile & Business Deck",
    shortTitle: "Company Profile",
    subtitle:
      "Hospitality Solutions. Thoughtfully Delivered. | Complete Institutional & B2B Overview",
    category: "Corporate & Hospitality",
    pageCount: 36,
    coverImage:
      "/catalogs/company-profile-business-deck/pages/page-001.webp?v=20261225",
    orientation: "landscape",
    description:
      "Our complete 36-page company profile covering Aadi Enterprises' authorized global brand partners, product categories, ISO 9001:2015, GeM, FSSAI & IEC credentials, institutional client network, and end-to-end hospitality and facility solutions. Share directly with new clients and procurement teams.",
    publisherType: "aadi",
    sector: "Company & Corporate",
    featured: true,
    tags: [
      "company profile",
      "business deck",
      "credentials",
      "iso 9001:2015",
      "gem",
      "fssai",
      "iec",
      "clients",
      "procurement",
      "b2b",
    ],
    cacheBust: "20261225",
  },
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
    publisherType: "brand",
    brandName: "Tramontina Brazil",
    isAuthorizedPartner: true,
    sector: "Tableware & Glassware",
    skuCount: 354,
    tags: ["cookware", "knives", "utensils", "professional kitchen"],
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
    publisherType: "aadi",
    sector: "Company & Corporate",
    tags: [
      "workplace",
      "corporate facility",
      "pantry",
      "office dining",
      "housekeeping",
      "access equipment",
    ],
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
    publisherType: "aadi",
    sector: "Company & Corporate",
    tags: ["executive", "business deck", "overview", "brands"],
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
    publisherType: "aadi",
    sector: "In-Room & Amenities",
    tags: [
      "hospitality",
      "hotels",
      "restaurants",
      "front office",
      "banquet",
      "laundry",
    ],
  },
  {
    slug: "shapes-cutlery-2026",
    title: "Shapes Cutlery — Product Catalogue 2026",
    shortTitle: "Shapes Cutlery",
    subtitle: "Because Every Table Makes a Statement",
    category: "Hospitality & Tableware",
    pageCount: 108,
    // Page 1 is a back + front cover spread; the extractor crops the front
    // cover for the card while the viewer keeps the full spread.
    coverImage: "/catalogs/shapes-cutlery-2026/cover.webp",
    coverWidth: 720,
    coverHeight: 1024,
    formatLabel: "Landscape spreads",
    orientation: "landscape",
    description:
      "The complete Shapes 2026 cutlery and tabletop range: Oraya fine-dining collections, everyday stainless steel, buffet and serving ware, plus the KOKO housekeeping line. Search 450+ item codes and enquire from any page.",
    publisherType: "brand",
    brandName: "Shapes Cutlery",
    isAuthorizedPartner: true,
    sector: "Tableware & Glassware",
    skuCount: 452,
    tags: ["cutlery", "tabletop", "buffet", "serveware", "koko"],
  },
] satisfies readonly CatalogEntry[];

export const CATALOG_CATEGORIES: readonly CatalogCategory[] = [
  "Hospitality & Tableware",
  "Corporate & Facility",
  "Corporate & Hospitality",
];

export const CATALOG_SECTORS: readonly CatalogSector[] = [
  "Company & Corporate",
  "Tableware & Glassware",
  "Hot Kitchen & Bakery",
  "Housekeeping & Floor Care",
  "In-Room & Amenities",
];

export const PUBLISHER_FILTERS = [
  "All",
  "Aadi Enterprises",
  "Original Brands",
] as const;

export type PublisherFilter = (typeof PUBLISHER_FILTERS)[number];

/** Legacy category filter, retained for callers that still import it. */
export const CATALOG_FILTERS = ["All", ...CATALOG_CATEGORIES] as const;

export type CatalogFilter = (typeof CATALOG_FILTERS)[number];

export function getCatalog(slug: string | undefined): CatalogEntry | undefined {
  if (!slug) return undefined;
  return CATALOGS.find((catalog) => catalog.slug === slug);
}
