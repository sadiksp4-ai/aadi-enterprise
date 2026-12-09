/**
 * The downloaded CC0 equipment used by the GLB showroom.
 *
 * Source: https://3dassets.dev/packs/restaurant-kitchen-and-dining
 * Licence: CC0 1.0 Universal. Metres, +Y up, equipment front faces +Z.
 *
 * These are generic models. No model here is presented as a branded product;
 * brand names stay in the image hotspots and the catalogue panel only where
 * the actual product identity is verified.
 */
export interface ShowroomModel {
  id: string;
  name: string;
  /** Index into LAYERS. */
  layer: number;
  /** Path under public/models/showroom. */
  file: string;
  /** Position in metres, resting on the floor unless a y offset is set. */
  position: [number, number, number];
  /** Rotation around Y in radians. */
  rotation?: number;
  /** Footprint [width, depth] in metres, used for the selection ring. */
  footprint: [number, number];
  /** Small table settings are decorative, not individual selection targets. */
  selectable?: boolean;
  /** Suppress the floor ring for wall-mounted pieces. */
  ring?: boolean;
  /** Existing products route for this equipment type. */
  href?: string;
}

const R = Math.PI / 2;

export const SHOWROOM_MODELS: ShowroomModel[] = [
  // Hot kitchen and bakery: the back cooking line under two wall canopies.
  { id: 'combi-oven', name: 'Combi oven', layer: 0, file: 'kitchen/combi-oven.glb', position: [-4.9, 0, -3.45], footprint: [0.96, 1] },
  { id: 'convection-oven', name: 'Convection oven', layer: 0, file: 'kitchen/convection-oven.glb', position: [-3.9, 0, -3.45], footprint: [0.83, 0.9] },
  { id: 'six-burner-range', name: 'Six-burner range', layer: 0, file: 'kitchen/six-burner-range.glb', position: [-3.0, 0, -3.45], footprint: [0.91, 0.94] },
  { id: 'solid-top-range', name: 'Solid-top range', layer: 0, file: 'kitchen/solid-top-range.glb', position: [-2.05, 0, -3.45], footprint: [0.91, 0.93] },
  { id: 'twin-basket-fryer', name: 'Twin-basket fryer', layer: 0, file: 'kitchen/twin-basket-fryer.glb', position: [-1.35, 0, -3.45], footprint: [0.45, 0.91] },
  { id: 'chargrill', name: 'Chargrill', layer: 0, file: 'kitchen/chargrill.glb', position: [-0.75, 0, -3.45], footprint: [0.61, 0.86] },
  { id: 'bain-marie', name: 'Bain-marie', layer: 0, file: 'kitchen/bain-marie.glb', position: [0.35, 0, -3.45], footprint: [1.21, 0.79] },
  { id: 'salamander-grill', name: 'Salamander grill', layer: 0, file: 'kitchen/salamander-grill.glb', position: [1.55, 0, -3.45], footprint: [0.75, 0.58] },
  { id: 'hot-pass', name: 'Hot pass', layer: 0, file: 'kitchen/hot-pass.glb', position: [3.3, 0, -3.45], footprint: [1.8, 0.81] },
  { id: 'extraction-canopy-west', name: 'Extraction canopy', layer: 0, file: 'kitchen/wall-extraction-canopy.glb', position: [-4.35, 2.05, -3.75], footprint: [2, 1.07], ring: false },
  { id: 'extraction-canopy-east', name: 'Extraction canopy', layer: 0, file: 'kitchen/wall-extraction-canopy.glb', position: [-2.2, 2.05, -3.75], footprint: [2, 1.07], ring: false },

  // Preparation and processing: a central island plus a wall shelf.
  { id: 'prep-table', name: 'Stainless prep table', layer: 1, file: 'preparation/prep-table.glb', position: [-1.7, 0, -0.7], footprint: [1.21, 0.71] },
  { id: 'prep-table-drawer', name: 'Prep table with drawer', layer: 1, file: 'preparation/prep-table-drawer.glb', position: [-0.2, 0, -0.7], footprint: [1.51, 0.74] },
  { id: 'prep-sink', name: 'Prep sink', layer: 1, file: 'preparation/prep-sink.glb', position: [1.05, 0, -0.7], footprint: [0.71, 0.71] },
  { id: 'chopping-station', name: 'Chopping station', layer: 1, file: 'preparation/chopping-station.glb', position: [2.15, 0, -0.7], footprint: [1.21, 0.71] },
  { id: 'mobile-prep-bench', name: 'Mobile prep bench', layer: 1, file: 'preparation/mobile-prep-bench.glb', position: [3.6, 0, -0.4], footprint: [1.1, 0.6] },
  { id: 'planetary-mixer', name: 'Planetary mixer', layer: 1, file: 'preparation/planetary-mixer.glb', position: [-1.7, 1.03, -0.7], footprint: [0.47, 0.58] },
  { id: 'gravity-slicer', name: 'Gravity-feed slicer', layer: 1, file: 'preparation/gravity-slicer.glb', position: [-0.2, 1.03, -0.7], footprint: [0.63, 0.5] },
  { id: 'gastronorm-rack', name: 'Mobile gastronorm rack', layer: 1, file: 'preparation/gastronorm-rack.glb', position: [-2.85, 0, 0.3], footprint: [0.48, 0.67] },
  { id: 'wall-shelf', name: 'Stainless wall shelf', layer: 1, file: 'preparation/wall-shelf.glb', position: [1.2, 1.55, -4.42], footprint: [1.24, 0.36], ring: false },

  // Warewashing: the right-hand run, facing into the room.
  { id: 'dishwash-table-dirty', name: 'Dishwash table, dirty side', layer: 2, file: 'warewashing/dishwash-table-dirty.glb', position: [5.05, 0, -2.19], rotation: -R, footprint: [1.21, 0.71] },
  { id: 'pass-through-dishwasher', name: 'Pass-through dishwasher', layer: 2, file: 'warewashing/pass-through-dishwasher.glb', position: [5.05, 0, -1.2], rotation: -R, footprint: [0.72, 0.82] },
  { id: 'dishwash-table-clean', name: 'Dishwash table, clean side', layer: 2, file: 'warewashing/dishwash-table-clean.glb', position: [5.05, 0, -0.235], rotation: -R, footprint: [1.21, 0.71] },
  { id: 'pot-wash-sink', name: 'Double pot-wash sink', layer: 2, file: 'warewashing/pot-wash-sink.glb', position: [5.05, 0, 1.275], rotation: -R, footprint: [1.81, 0.76] },
  { id: 'glass-washer', name: 'Undercounter glass washer', layer: 2, file: 'warewashing/glass-washer.glb', position: [5.05, 0, 2.425], rotation: -R, footprint: [0.49, 0.64] },
  { id: 'hand-wash-basin', name: 'Hand-wash basin', layer: 2, file: 'warewashing/hand-wash-basin.glb', position: [5.05, 0, 2.89], rotation: -R, footprint: [0.44, 0.39] },

  // Refrigeration and cold chain: the left-hand wall plus a freestanding ice machine.
  { id: 'upright-refrigerator', name: 'Upright refrigerator', layer: 3, file: 'refrigeration/upright-refrigerator.glb', position: [-5.05, 0, -2.1], rotation: R, footprint: [1.41, 0.91] },
  { id: 'upright-freezer', name: 'Upright freezer', layer: 3, file: 'refrigeration/upright-freezer.glb', position: [-5.05, 0, -1.015], rotation: R, footprint: [0.76, 0.93] },
  { id: 'undercounter-fridge', name: 'Undercounter fridge', layer: 3, file: 'refrigeration/undercounter-fridge.glb', position: [-5.05, 0, 0.005], rotation: R, footprint: [1.28, 0.8] },
  { id: 'blast-chiller', name: 'Blast chiller', layer: 3, file: 'refrigeration/blast-chiller.glb', position: [-5.05, 0, 1.055], rotation: R, footprint: [0.82, 0.94] },
  { id: 'chest-freezer', name: 'Chest freezer', layer: 3, file: 'refrigeration/chest-freezer.glb', position: [-5.05, 0, 2.115], rotation: R, footprint: [1.3, 0.72] },
  { id: 'ice-machine', name: 'Ice machine', layer: 3, file: 'refrigeration/ice-machine.glb', position: [-4.0, 0, 3.55], footprint: [0.78, 0.8] },

  // Tableware and buffet: servery modules, a dressed table and seating.
  { id: 'servery-counter-a', name: 'Servery counter', layer: 4, file: 'buffet/servery-counter.glb', position: [-1.8, 0, 2.55], footprint: [0.61, 0.78] },
  { id: 'servery-counter-b', name: 'Servery counter', layer: 4, file: 'buffet/servery-counter.glb', position: [-1.15, 0, 2.55], footprint: [0.61, 0.78] },
  { id: 'servery-counter-c', name: 'Servery counter', layer: 4, file: 'buffet/servery-counter.glb', position: [-0.5, 0, 2.55], footprint: [0.61, 0.78] },
  { id: 'hot-cupboard', name: 'Mobile hot cupboard', layer: 4, file: 'buffet/hot-cupboard.glb', position: [0.6, 0, 2.55], footprint: [1.3, 0.87] },
  { id: 'plate-warmer', name: 'Mobile plate warmer', layer: 4, file: 'buffet/plate-warmer.glb', position: [1.45, 0, 2.55], footprint: [0.51, 0.66] },
  { id: 'six-cover-table', name: 'Six-cover table', layer: 4, file: 'buffet/six-cover-table.glb', position: [2.9, 0, 1.9], footprint: [1.6, 0.8] },
  { id: 'dining-chair-near-left', name: 'Upholstered dining chair', layer: 4, file: 'buffet/dining-chair.glb', position: [2.5, 0, 1.15], footprint: [0.46, 0.48] },
  { id: 'dining-chair-near-right', name: 'Upholstered dining chair', layer: 4, file: 'buffet/dining-chair.glb', position: [3.3, 0, 1.15], footprint: [0.46, 0.48] },
  { id: 'dining-chair-far-left', name: 'Upholstered dining chair', layer: 4, file: 'buffet/dining-chair.glb', position: [2.5, 0, 2.65], rotation: Math.PI, footprint: [0.46, 0.48] },
  { id: 'dining-chair-far-right', name: 'Upholstered dining chair', layer: 4, file: 'buffet/dining-chair.glb', position: [3.3, 0, 2.65], rotation: Math.PI, footprint: [0.46, 0.48] },
  { id: 'plate-near-left', name: 'Dinner plate', layer: 4, file: 'buffet/dinner-plate.glb', position: [2.5, 0.76, 1.66], footprint: [0.29, 0.29], selectable: false },
  { id: 'plate-near-right', name: 'Dinner plate', layer: 4, file: 'buffet/dinner-plate.glb', position: [3.3, 0.76, 1.66], footprint: [0.29, 0.29], selectable: false },
  { id: 'plate-far-left', name: 'Dinner plate', layer: 4, file: 'buffet/dinner-plate.glb', position: [2.5, 0.76, 2.14], footprint: [0.29, 0.29], selectable: false },
  { id: 'plate-far-right', name: 'Dinner plate', layer: 4, file: 'buffet/dinner-plate.glb', position: [3.3, 0.76, 2.14], footprint: [0.29, 0.29], selectable: false },
  { id: 'glass-near-left', name: 'Wine glass', layer: 4, file: 'buffet/wine-glass.glb', position: [2.68, 0.76, 1.56], footprint: [0.09, 0.09], selectable: false },
  { id: 'glass-near-right', name: 'Wine glass', layer: 4, file: 'buffet/wine-glass.glb', position: [3.48, 0.76, 1.56], footprint: [0.09, 0.09], selectable: false },
  { id: 'glass-far-left', name: 'Wine glass', layer: 4, file: 'buffet/wine-glass.glb', position: [2.68, 0.76, 2.04], footprint: [0.09, 0.09], selectable: false },
  { id: 'glass-far-right', name: 'Wine glass', layer: 4, file: 'buffet/wine-glass.glb', position: [3.48, 0.76, 2.04], footprint: [0.09, 0.09], selectable: false },
  { id: 'cutlery-near-left', name: 'Place setting cutlery', layer: 4, file: 'buffet/cutlery-set.glb', position: [2.32, 0.76, 1.56], footprint: [0.13, 0.2], selectable: false },
  { id: 'cutlery-near-right', name: 'Place setting cutlery', layer: 4, file: 'buffet/cutlery-set.glb', position: [3.12, 0.76, 1.56], footprint: [0.13, 0.2], selectable: false },
  { id: 'cutlery-far-left', name: 'Place setting cutlery', layer: 4, file: 'buffet/cutlery-set.glb', position: [2.32, 0.76, 2.04], footprint: [0.13, 0.2], selectable: false },
  { id: 'cutlery-far-right', name: 'Place setting cutlery', layer: 4, file: 'buffet/cutlery-set.glb', position: [3.12, 0.76, 2.04], footprint: [0.13, 0.2], selectable: false },
  { id: 'table-vase', name: 'Table vase', layer: 4, file: 'buffet/table-vase.glb', position: [2.9, 0.76, 1.9], footprint: [0.1, 0.1], selectable: false },

  // Facility and floor care: drainage, wash-down and waste handling.
  { id: 'waste-station', name: 'Waste and recycling station', layer: 5, file: 'facility/waste-station.glb', position: [4.5, 0, 3.7], rotation: -R, footprint: [1.5, 0.55] },
  { id: 'washdown-hose', name: 'Wash-down hose reel', layer: 5, file: 'facility/washdown-hose.glb', position: [-5.88, 1.2, 3.8], rotation: R, footprint: [0.37, 0.36], ring: false },
  { id: 'floor-gully', name: 'Floor gully', layer: 5, file: 'facility/floor-gully.glb', position: [1.0, 0.02, 0.85], footprint: [0.9, 0.35], ring: false },
  { id: 'grease-trap', name: 'Under-sink grease trap', layer: 5, file: 'facility/grease-trap.glb', position: [4.3, 0, 1.35], footprint: [0.6, 0.41] },
];

export function modelsForLayer(layer: number): ShowroomModel[] {
  return SHOWROOM_MODELS.filter((model) => model.layer === layer);
}

export function findShowroomModel(id: string): ShowroomModel | undefined {
  return SHOWROOM_MODELS.find((model) => model.id === id);
}
