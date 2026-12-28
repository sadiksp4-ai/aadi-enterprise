/**
 * Shared route metadata for the browser head manager (Seo.tsx) and the
 * post-build static shell generator (vite.config.ts).
 *
 * Kept dependency-free so Node can import it while building the static GitHub
 * Pages route shells, and so social crawlers see the same title/description
 * that the client-side app applies after hydration.
 */

export interface PageMeta {
  title: string;
  description: string;
}

/**
 * Production origin for canonical URLs. Source: README.md live-site entry
 * (https://www.aadienterprisespune.com), consistent with the contact email
 * domain and the custom-domain `base: "/"` in vite.config.ts.
 */
export const SITE_URL = "https://www.aadienterprisespune.com";

/** Absolute URL of the social-sharing image: branded Aadi Enterprises hotel
 *  lobby (1709x920 ≈ 1.86:1, 221 KB), the closest existing asset to the
 *  recommended 1200x630 social aspect ratio. Served from the site root. */
export const OG_IMAGE_URL = `${SITE_URL}/about-hero.jpg`;

/**
 * Verified business facts reused in metadata and structured data. Phone and
 * email match the contact page and WhatsApp helpers.
 */
export const BUSINESS_FACTS = {
  name: "Aadi Enterprises",
  phone: "+91-9076304428",
  email: "contact@aadienterprisespune.com",
  city: "Pune",
  region: "Maharashtra",
  country: "IN",
  addressLines: [
    "Parage Chowk, Ashirwad Complex",
    "Barane Rd, Mangalwar Peth",
    "Pune, Maharashtra 411011",
  ],
} as const;

export const HOME_META: PageMeta = {
  title: "Aadi Enterprises | Hospitality Solutions Pune & India",
  description:
    "Hospitality equipment and hotel supplies for 200+ active clients across India, Maldives & Sri Lanka. Authorized partner for leading global hospitality brands.",
};

export const PRODUCTS_META: PageMeta = {
  title: "Hotel & Restaurant Equipment | Aadi Enterprises Pune",
  description:
    "Explore professional kitchen, F&B, housekeeping, laundry, cold chain and guest amenity products supplied by Aadi Enterprises to hotels and restaurants across India.",
};

export const ROUTE_META: Record<string, PageMeta> = {
  "/": HOME_META,
  "/about": {
    title: "About Aadi Enterprises | Hospitality Partner in Pune",
    description:
      "Aadi Enterprises is a Pune-based hospitality solutions partner serving 200+ hotels, restaurants and institutions across India, Maldives and Sri Lanka.",
  },
  "/products": PRODUCTS_META,
  "/catalogs": {
    title: "Interactive Hospitality Catalogues | Aadi Enterprises",
    description:
      "Browse interactive hospitality catalogues from Aadi Enterprises and partner brands — Tramontina, Shapes Cutlery, company profile and corporate facility decks. Search by product code and enquire on WhatsApp.",
  },
  "/products/brands": {
    title: "Hospitality Equipment Brands | Aadi Enterprises Pune",
    description:
      "Explore confirmed Aadi Enterprises brand partners across professional kitchens, food and beverage, housekeeping, laundry, guest amenities and commercial refrigeration.",
  },
  "/clients": {
    title: "Our Clients | 200+ Hotels & Institutions | Aadi Enterprises",
    description:
      "Hotels, restaurants, healthcare, corporate and institutional organizations across India, Maldives and Sri Lanka rely on Aadi Enterprises for hospitality solutions.",
  },
  "/partners": {
    title: "Hospitality Partner Brands | Aadi Enterprises Pune",
    description:
      "Discover the authorized hospitality equipment and solution partners Aadi Enterprises represents across kitchen, F&B, housekeeping, hygiene and guest experience categories.",
  },
  "/contact": {
    title: "Contact Aadi Enterprises | Request a 24-Hour Quote",
    description:
      "Contact Aadi Enterprises in Pune for hospitality equipment and hotel supply quotes. Call +91 90763 04428, WhatsApp or email contact@aadienterprisespune.com.",
  },
  "/solutions/salva-bakery-equipment-india": {
    title: "Salva Bakery Equipment India | Commercial Ovens & Mixers",
    description:
      "Authorized Salva (Spain) bakery equipment partner in India, Maldives and Sri Lanka — convection ovens, rotary rack ovens, deck ovens, mixers and sheeters.",
  },
  "/solutions/karcher-cleaning-machines-pune": {
    title: "Kärcher Cleaning Machines Pune | Commercial Floor Care & Vacuums",
    description:
      "Authorized Kärcher commercial cleaning machines in Pune and across India — scrubber driers, sweepers, NT wet/dry vacuums, carpet cleaners and pressure washers.",
  },
  "/solutions/hotel-pre-opening-equipment-checklist": {
    title: "Hotel Pre-Opening Equipment & OS&E Checklist | India & Resorts",
    description:
      "Hotel pre-opening equipment and OS&E checklist for India, Maldives and Sri Lanka: guestrooms, commercial kitchens, F&B tabletop, housekeeping and laundry.",
  },
  // Legacy alias redirects to /products; keep its metadata in sync.
  "/brands": PRODUCTS_META,
};
