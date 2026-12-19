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

export const HOME_META: PageMeta = {
  title: "Aadi Enterprises | Hospitality & Hotel Solutions in India",
  description:
    "Aadi Enterprises provides professional hospitality solutions including kitchen equipment, F&B supplies, housekeeping, laundry, cold chain and guest amenities for hotels, restaurants and institutions across India.",
};

export const PRODUCTS_META: PageMeta = {
  title: "Hospitality Products & Equipment | Aadi Enterprises",
  description:
    "Explore Aadi Enterprises' range of professional hospitality products including kitchen equipment, F&B supplies, housekeeping, laundry, cold chain and guest amenities.",
};

export const ROUTE_META: Record<string, PageMeta> = {
  "/": HOME_META,
  "/about": {
    title: "About Aadi Enterprises | Hospitality Solutions Partner",
    description:
      "Learn about Aadi Enterprises, a hospitality solutions company providing professional kitchen, F&B, housekeeping, laundry, cold chain and guest experience solutions across India.",
  },
  "/products": PRODUCTS_META,
  "/catalogs": {
    title: "Interactive Catalogues | Aadi Enterprises",
    description:
      "Browse Aadi Enterprises' interactive solution decks and original brand catalogues — hospitality tableware, corporate facility, workplace and kitchen solutions. Search by product code and enquire on WhatsApp.",
  },
  "/products/brands": {
    title: "Brand Directory | Hospitality Equipment Brands | Aadi Enterprises",
    description:
      "Browse Aadi Enterprises' confirmed hospitality brand partners across professional kitchens, food and beverage, housekeeping, laundry, guest amenities and commercial refrigeration.",
  },
  "/clients": {
    title: "Our Clients | Hotels, Restaurants & Institutions | Aadi Enterprises",
    description:
      "Discover the hotels, restaurants, healthcare, corporate and institutional organizations served by Aadi Enterprises across India.",
  },
  "/partners": {
    title: "Our Partners | Hospitality Equipment Brands | Aadi Enterprises",
    description:
      "Explore Aadi Enterprises' network of professional hospitality equipment and solution partners across kitchen, F&B, housekeeping, hygiene and guest experience categories.",
  },
  "/contact": {
    title: "Contact Aadi Enterprises | Hospitality Solutions India",
    description:
      "Contact Aadi Enterprises for hospitality equipment, housekeeping, hygiene, F&B and in-room amenity solutions for your property.",
  },
  // Legacy alias redirects to /products; keep its metadata in sync.
  "/brands": PRODUCTS_META,
};
