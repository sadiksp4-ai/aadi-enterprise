/** The static kitchen visual. The delivered WebP files are 1600 x 900 and 960 x 540. */
export const SHOWROOM_IMAGE = {
  base: 'images/showroom/commercial-kitchen-showroom',
  width: 1600,
  height: 900,
  alt: 'Commercial kitchen layout with a combi oven, exhaust hood, cooking range, refrigeration and dishwasher.',
} as const;

export interface ShowroomHotspot {
  id: string;
  name: string;
  /** Index into LAYERS. Hotspots are active only while this layer is switched on. */
  layer: number;
  /** Position as a percentage of the image width and height. */
  x: number;
  y: number;
  /**
   * Verified or authorised brand. Shown on its own; the optional record only
   * adds catalogue copy when an exact name match exists.
   */
  brand?: string;
  record?: string;
  /** Neutral category photograph. Brand logos are deliberately not used here. */
  image: string;
  imageAlt: string;
  /** Existing products route for this equipment type. */
  href: string;
}

export const HOTSPOTS: ShowroomHotspot[] = [
  {
    id: 'combi-oven',
    name: 'Combi Oven',
    layer: 0,
    x: 24,
    y: 45,
    // The generic showroom model is illustrative. The published Salva brand
    // collection documents the verified bakery and pastry range; no model name
    // or specification is attached to this generic combi-oven hotspot.
    brand: 'Salva',
    image: 'images/showroom/panel/combi-oven.webp',
    imageAlt: 'Stainless-steel combi oven in a commercial kitchen',
    href: '/products/brand/salva',
  },
  {
    id: 'exhaust-hood',
    name: 'Exhaust Hood',
    layer: 0,
    x: 47,
    y: 25,
    image: 'images/showroom/panel/exhaust-hood.webp',
    imageAlt: 'Stainless-steel extraction hood above a cooking line',
    href: '/products?group=kitchen',
  },
  {
    id: 'cooking-range',
    name: 'Cooking Range',
    layer: 0,
    x: 48,
    y: 51,
    image: 'images/showroom/panel/cooking-range.webp',
    imageAlt: 'Multi-burner commercial cooking range',
    href: '/products?group=kitchen',
  },
  {
    id: 'refrigeration',
    name: 'Refrigeration',
    layer: 3,
    x: 71,
    y: 34,
    brand: 'Ice Make',
    record: 'Ice Make',
    image: 'images/showroom/panel/refrigeration.webp',
    imageAlt: 'Glass-door commercial refrigeration cabinets',
    href: '/products?group=cold',
  },
  {
    id: 'dishwasher',
    name: 'Dishwasher',
    layer: 2,
    x: 79,
    y: 47,
    brand: 'Winterhalter',
    record: 'Winterhalter Commercial Dishwashers',
    image: 'images/showroom/panel/dishwasher.webp',
    imageAlt: 'Commercial warewashing area in a professional kitchen',
    href: '/products?group=kitchen',
  },
];
