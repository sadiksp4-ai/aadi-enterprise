/**
 * Equipment -> verified Aadi offering mapping (Phase 6).
 *
 * This is the single source of truth that connects the generic 3D equipment to
 * the catalogue records and brand pages that already exist on the site. The
 * viewer never hardcodes a brand, route or description; it reads this module.
 *
 * Rules followed here:
 * - A brand is only named where the site already verifies the relationship
 *   (catalogue record or partner/authorisation data).
 * - Routes are existing public routes. A brand without a published collection
 *   page links to the relevant products group instead of a dead-end page.
 * - The 3D assets are illustrative. Nothing below presents a generic model as
 *   a specific manufacturer's product.
 */

export interface EquipmentSolution {
  /** Neutral equipment category used in the panel and enquiry copy. */
  category: string;
  /** Verified Aadi brand or offering, when one exists. */
  brand?: string;
  /** Short copy taken from verified catalogue / partner data. */
  summary: string;
  /** Existing internal route. */
  href: string;
  /** Action label for the catalogue link. */
  linkLabel: string;
  /** True when the generic 3D model is not the named brand's product. */
  illustrative?: boolean;
}

/**
 * Keyed by showroom model id and by image-hotspot id. The ids overlap where
 * the same equipment appears in both views.
 */
const SOLUTIONS: Readonly<Record<string, EquipmentSolution>> = {
  'combi-oven': {
    category: 'Combi ovens',
    // The Salva brand collection is now published. It documents the verified
    // bakery and pastry range from Salva's datasheets; the generic showroom
    // model remains illustrative, so no combi-oven claim is added here.
    brand: 'Salva',
    summary: 'Salva bakery and pastry equipment, documented from source datasheets.',
    href: '/products/brand/salva',
    linkLabel: 'View Salva equipment',
    illustrative: true,
  },
  dishwasher: {
    category: 'Commercial warewashing',
    brand: 'Winterhalter',
    summary: 'Commercial dishwashers for professional kitchens.',
    href: '/products/brand/winterhalter',
    linkLabel: 'View Winterhalter range',
    illustrative: true,
  },
  'pass-through-dishwasher': {
    category: 'Commercial warewashing',
    brand: 'Winterhalter',
    summary: 'Commercial dishwashers for professional kitchens.',
    href: '/products/brand/winterhalter',
    linkLabel: 'View Winterhalter range',
    illustrative: true,
  },
  'glass-washer': {
    category: 'Commercial warewashing',
    brand: 'Winterhalter',
    summary: 'Commercial dishwashers for professional kitchens.',
    href: '/products/brand/winterhalter',
    linkLabel: 'View Winterhalter range',
    illustrative: true,
  },
  'planetary-mixer': {
    category: 'Food preparation equipment',
    // Robot Coupe is a confirmed food-preparation brand in the catalogue, but
    // its collection page is not published, so link to the kitchen group.
    brand: 'Robot Coupe',
    summary: 'Food preparation equipment for commercial kitchens.',
    href: '/products?group=kitchen',
    linkLabel: 'Browse food preparation',
    illustrative: true,
  },
  'upright-refrigerator': {
    category: 'Commercial refrigeration',
    // Ice Make is a confirmed refrigeration brand; its collection page is not
    // published, so link to the refrigeration group.
    brand: 'Ice Make',
    summary: 'Commercial refrigeration and cooling solutions.',
    href: '/products?group=cold',
    linkLabel: 'Browse refrigeration',
    illustrative: true,
  },
  refrigeration: {
    category: 'Commercial refrigeration',
    brand: 'Ice Make',
    summary: 'Commercial refrigeration and cooling solutions.',
    href: '/products?group=cold',
    linkLabel: 'Browse refrigeration',
    illustrative: true,
  },
  scrubber: {
    category: 'Professional cleaning equipment',
    brand: 'Kärcher',
    summary: 'Professional cleaning systems for intensive hospitality use.',
    href: '/products/brand/karcher',
    linkLabel: 'View Kärcher range',
    illustrative: true,
  },
  'cooking-range': {
    category: 'Commercial cooking equipment',
    summary: 'Commercial cooking equipment supplied by Aadi Enterprises.',
    href: '/products?group=kitchen',
    linkLabel: 'Browse kitchen equipment',
  },
};

/**
 * Category-level fallback for equipment without a verified brand match. The
 * category and route are still real; only the brand is omitted.
 */
const LAYER_SOLUTIONS: Readonly<Record<string, EquipmentSolution>> = {
  'hot-kitchen': {
    category: 'Commercial cooking equipment',
    summary: 'Commercial kitchen equipment supplied by Aadi Enterprises.',
    href: '/products?group=kitchen',
    linkLabel: 'Browse kitchen equipment',
  },
  preparation: {
    category: 'Food preparation equipment',
    summary: 'Food preparation equipment supplied by Aadi Enterprises.',
    href: '/products?group=kitchen',
    linkLabel: 'Browse kitchen equipment',
  },
  warewashing: {
    category: 'Commercial warewashing',
    summary: 'Commercial warewashing equipment supplied by Aadi Enterprises.',
    href: '/products?group=kitchen',
    linkLabel: 'Browse kitchen equipment',
  },
  'cold-chain': {
    category: 'Commercial refrigeration',
    summary: 'Commercial refrigeration and cold-chain equipment supplied by Aadi Enterprises.',
    href: '/products?group=cold',
    linkLabel: 'Browse refrigeration',
  },
  tableware: {
    category: 'Tableware and buffet',
    summary: 'Tableware, buffet and food-service equipment supplied by Aadi Enterprises.',
    href: '/products?group=fnb',
    linkLabel: 'Browse food & beverage',
  },
  'floor-care': {
    category: 'Facility and floor care',
    summary: 'Professional cleaning and facility-care equipment supplied by Aadi Enterprises.',
    href: '/products?group=hk',
    linkLabel: 'Browse housekeeping & hygiene',
  },
};

const FALLBACK_SOLUTION: EquipmentSolution = {
  category: 'Commercial kitchen equipment',
  summary: 'Commercial kitchen equipment supplied by Aadi Enterprises.',
  href: '/products?group=kitchen',
  linkLabel: 'Browse kitchen equipment',
};

export function getEquipmentSolution(
  equipmentId: string | null | undefined,
  layerId?: string | null,
): EquipmentSolution {
  if (equipmentId && SOLUTIONS[equipmentId]) return SOLUTIONS[equipmentId];
  if (layerId && LAYER_SOLUTIONS[layerId]) return LAYER_SOLUTIONS[layerId];
  return FALLBACK_SOLUTION;
}
