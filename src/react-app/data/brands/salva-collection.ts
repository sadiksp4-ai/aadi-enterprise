/**
 * Salva discovery card (Phase 7B).
 *
 * Salva has a published collection page but is not part of the curated
 * `brand-directory.ts` dataset (that directory is built from `aadi-info.json`
 * records), so it cannot appear automatically in the existing brand features.
 * This module is the single presentation record used to surface the page in
 * every discovery surface, keeping the name, count, logo and route in one
 * place instead of duplicating them per section.
 *
 * Facts only: the name, logo, product count and imagery are read from the
 * published Salva dataset and its existing assets. Nothing is invented here.
 */

import { SALVA_PRODUCTS } from "./salva";

export interface SalvaCollectionCard {
  /** Stable id, matching the route parameter. */
  readonly brandId: "salva";
  readonly slug: "salva";
  readonly displayName: string;
  /** Existing brand mark from `public/assets/brands/salva.png`. */
  readonly logo: string;
  /** Published Salva families, counted at module load. */
  readonly productCount: number;
  readonly route: string;
  /** Existing E-3009 photograph used as the collection cover. */
  readonly coverImage: string;
  readonly coverImageAlt: string;
  readonly coverImageWidth: number;
  readonly coverImageHeight: number;
}

export const SALVA_COLLECTION_CARD: SalvaCollectionCard = {
  brandId: "salva",
  slug: "salva",
  displayName: "Salva",
  logo: "/assets/brands/salva.png",
  productCount: SALVA_PRODUCTS.length,
  route: "/products/brand/salva",
  coverImage: "/images/brands/salva/salva-e3009-v3-s435-modular-deck-oven-1200.webp",
  coverImageAlt:
    "Salva E-3009 V3 S435 three-deck modular bakery oven on a wheeled support stand",
  coverImageWidth: 1200,
  coverImageHeight: 1297,
};
