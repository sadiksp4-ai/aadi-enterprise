export interface ShowroomLayer {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  metric: string;
  brands: string[];
  href: string;
  /** Floor anchor for the layer's equipment, [x, z] in metres. */
  anchor: [number, number];
}

/**
 * The four operational layers. Shared by the control column and the WebGL
 * scene so each toggle drives the same equipment it describes.
 */
export const LAYERS: ShowroomLayer[] = [
  {
    id: 'hot-kitchen',
    index: '01',
    title: 'Hot Kitchen & Bakery',
    subtitle: 'Ranges, combi ovens, fryers & extraction hoods',
    metric: 'Salva',
    brands: ['Salva'],
    href: '/products',
    anchor: [-3.9, -2.2],
  },
  {
    id: 'tableware',
    index: '02',
    title: 'Tableware & Buffet',
    subtitle: 'Porcelain dinnerware, cutlery & glassware',
    metric: '354 SKUs',
    brands: ['Kütahya Porselen', 'Steelite', 'Tramontina', 'Paşabahçe'],
    href: '/catalog/tramontina',
    anchor: [3.9, -2.2],
  },
  {
    id: 'warewashing',
    index: '03',
    title: 'Warewashing & Hygiene',
    subtitle: 'Hood-type dishwashers & stainless tabling',
    metric: 'Winterhalter',
    brands: ['Winterhalter'],
    href: '/products',
    anchor: [-3.9, 2.4],
  },
  {
    id: 'floor-care',
    index: '04',
    title: 'Facility & Floor Care',
    subtitle: 'Walk-behind scrubber-driers & vacuums',
    metric: 'Kärcher',
    brands: ['Kärcher'],
    href: '/products',
    anchor: [3.9, 2.4],
  },
];
