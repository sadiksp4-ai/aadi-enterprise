/** Partner logos for the strip under the showroom. Mirrors the homepage partner grid. */
export const SHOWROOM_PARTNERS: Array<{ name: string; logo: string; invert?: boolean }> = [
  { name: 'Tramontina', logo: 'assets/brands/tramontina.png' },
  { name: 'Zafferano', logo: 'assets/brands/zafferano-wordmark.png' },
  { name: 'Salva', logo: 'assets/brands/salva.png' },
  { name: 'Kärcher', logo: 'assets/brands/karcher.png' },
  { name: 'Steelite', logo: 'assets/brands/steelite.png' },
  { name: 'Paşabahçe', logo: 'assets/brands/pasabahce.png' },
  { name: 'Artevo', logo: 'new/brand_partners/Artevo_New.png' },
  { name: 'Dolphy', logo: 'assets/brands/dolphy.png' },
  { name: 'Winterhalter', logo: 'assets/brands/winterhalter.png' },
];

export interface ShowroomLayer {
  id: string;
  title: string;
  brands: string[];
  href: string;
  /** Floor anchor for the layer's equipment, [x, z] in metres. */
  anchor: [number, number];
}

/**
 * The six operational layers. Shared by the control column, the image
 * hotspots, the original blueprint scene and the GLB kitchen, so each switch
 * drives the same equipment in every mode.
 */
export const LAYERS: ShowroomLayer[] = [
  {
    id: 'hot-kitchen',
    title: 'Hot Kitchen & Bakery',
    brands: ['Salva'],
    href: '/products?group=kitchen',
    anchor: [-3.5, -2.2],
  },
  {
    id: 'preparation',
    title: 'Preparation & Processing',
    brands: ['Robot Coupe'],
    href: '/products?group=kitchen',
    anchor: [0, 0],
  },
  {
    id: 'warewashing',
    title: 'Warewashing & Hygiene',
    brands: ['Winterhalter'],
    href: '/products?group=kitchen',
    anchor: [-3.5, 2.4],
  },
  {
    id: 'cold-chain',
    title: 'Refrigeration & Cold Chain',
    brands: ['Ice Make'],
    href: '/products?group=cold',
    anchor: [0, 4.8],
  },
  {
    id: 'tableware',
    title: 'Tableware & Buffet',
    brands: ['Kütahya Porselen', 'Steelite', 'Tramontina', 'Paşabahçe', 'Zafferano'],
    href: '/catalog/tramontina',
    anchor: [3.5, -2.2],
  },
  {
    id: 'floor-care',
    title: 'Facility & Floor Care',
    brands: ['Kärcher'],
    href: '/products?group=hk',
    anchor: [3.5, 2.4],
  },
];

export interface ShowroomEquipment {
  id: string;
  /** Index into LAYERS. */
  layer: number;
  name: string;
}

/** Individually selectable equipment pieces inside the original blueprint layer. */
export const EQUIPMENT: ShowroomEquipment[] = [
  { id: 'hood', layer: 0, name: 'Extraction hood' },
  { id: 'range', layer: 0, name: 'Multi-burner range' },
  { id: 'fryer', layer: 0, name: 'Fryer' },
  { id: 'oven', layer: 0, name: 'Convection oven' },
  { id: 'prep', layer: 0, name: 'Prep table' },
  { id: 'prep-table', layer: 1, name: 'Stainless prep table' },
  { id: 'prep-sink', layer: 1, name: 'Prep sink' },
  { id: 'mixer', layer: 1, name: 'Planetary mixer' },
  { id: 'dishwasher', layer: 2, name: 'Pass-through dishwasher' },
  { id: 'tabling', layer: 2, name: 'Stainless tabling' },
  { id: 'sink', layer: 2, name: 'Sink bay' },
  { id: 'chiller', layer: 3, name: 'Reach-in chiller' },
  { id: 'freezer', layer: 3, name: 'Chest freezer' },
  { id: 'chafing', layer: 4, name: 'Chafing dishes' },
  { id: 'plates', layer: 4, name: 'Porcelain stacks' },
  { id: 'glassware', layer: 4, name: 'Stemware' },
  { id: 'scrubber', layer: 5, name: 'Walk-behind scrubber' },
];
