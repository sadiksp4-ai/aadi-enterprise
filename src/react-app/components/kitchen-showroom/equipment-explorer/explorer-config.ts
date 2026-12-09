/**
 * Focused equipment exploration configuration.
 *
 * Every entry below was derived from the actual GLB node hierarchy, not from
 * assumed product knowledge. Each component maps to real, independently named
 * nodes in the file; offsets are hand-tuned in metres in the model's own space.
 *
 * What the assets do NOT contain: internal engineering parts. There are no
 * racks, fans, heating elements, pumps, shelves or compressors in any of these
 * four files. The exploded view therefore separates the external assemblies
 * that genuinely exist and says so in the panel. Nothing is invented.
 */

export interface ExplorerComponent {
  id: string;
  label: string;
  /** Describes only what the geometry actually shows. */
  description: string;
  /** Node names in the GLB. Parents are matched before their children. */
  nodes: string[];
  /** Exploded offset in metres, in the model's local space. */
  explode: [number, number, number];
}

export interface ExplorerModel {
  /** Matches ShowroomModel.id in showroom-models.ts. */
  id: string;
  file: string;
  /** Neutral display name. Never a manufacturer or model number. */
  name: string;
  /** Operational layer title, reused for the enquiry message. */
  category: string;
  /** Honest statement about what the asset does and does not model. */
  note: string;
  components: ExplorerComponent[];
}

export const EXPLORER_MODELS: ExplorerModel[] = [
  {
    id: 'combi-oven',
    file: 'kitchen/combi-oven.glb',
    name: 'Combi oven',
    category: 'Hot Kitchen & Bakery',
    note: 'External assemblies only. The source model contains no racks, fans, heating elements or other internal parts.',
    components: [
      {
        id: 'casing',
        label: 'Outer casing',
        description: 'Stainless body, side panels, top and the stand that carries the oven.',
        nodes: ['combi-oven-6-grid_0'],
        explode: [0, 0, -0.1],
      },
      {
        id: 'chamber',
        label: 'Cooking chamber',
        description: 'Dark inner liner that forms the cooking cavity behind the door.',
        nodes: ['combi-oven-6-grid_1'],
        explode: [0, 0, 0.42],
      },
      {
        id: 'door',
        label: 'Oven door',
        description: 'Hinged door with a metal frame, dark inner face and viewing glass.',
        nodes: ['combi-door'],
        explode: [0, 0, 0.9],
      },
      {
        id: 'display',
        label: 'Display window',
        description: 'Glass display window set into the front panel.',
        nodes: ['combi-oven-6-grid_5'],
        explode: [0.6, 0.6, 0.46],
      },
    ],
  },
  {
    id: 'pass-through-dishwasher',
    file: 'warewashing/pass-through-dishwasher.glb',
    name: 'Pass-through dishwasher',
    category: 'Warewashing & Hygiene',
    note: 'External assemblies only. The source model contains no wash arms, pumps, baskets or internal parts.',
    components: [
      {
        id: 'cabinet',
        label: 'Cabinet',
        description: 'Lower stainless cabinet with the control panel and levelling feet.',
        nodes: ['pass-through-dishwasher_0'],
        explode: [0, 0, -0.16],
      },
      {
        id: 'hood',
        label: 'Wash hood',
        description: 'Lift-up hood that covers the wash chamber, hinged at the rear.',
        nodes: ['wash-hood'],
        explode: [0, 0.66, 0],
      },
      {
        id: 'fascia',
        label: 'Control fascia',
        description: 'Dark front plate that frames the controls.',
        nodes: ['pass-through-dishwasher_2'],
        explode: [0, 0.16, 0.4],
      },
      {
        id: 'display',
        label: 'Display window',
        description: 'Small glass display set into the control fascia.',
        nodes: ['pass-through-dishwasher_3'],
        explode: [0.3, 0.34, 0.62],
      },
    ],
  },
  {
    id: 'planetary-mixer',
    file: 'preparation/planetary-mixer.glb',
    name: 'Planetary mixer',
    category: 'Preparation & Processing',
    note: 'External assemblies only. The bowl, guard and bowl arm are one mesh in the source file, so they separate as a single part.',
    components: [
      {
        id: 'body',
        label: 'Base, column and head',
        description: 'Cast base, rear column and the upper head housing.',
        nodes: ['planetary-mixer-20l_0'],
        explode: [0, 0, -0.16],
      },
      {
        id: 'bowl',
        label: 'Bowl, guard and arm',
        description: 'Stainless bowl with its splash guard and support arm, modelled as one part.',
        nodes: ['planetary-mixer-20l_1'],
        explode: [0, 0.05, 0.4],
      },
      {
        id: 'lever',
        label: 'Side lever',
        description: 'Lever mounted beside the mixing head.',
        nodes: ['planetary-mixer-20l_2'],
        explode: [0.4, 0.12, 0.16],
      },
      {
        id: 'panel',
        label: 'Control panel',
        description: 'Dark control panel on the front of the bowl guard.',
        nodes: ['planetary-mixer-20l_3'],
        explode: [0, 0.22, 0.56],
      },
      {
        id: 'display',
        label: 'Display window',
        description: 'Glass window set into the control panel.',
        nodes: ['planetary-mixer-20l_4'],
        explode: [0.26, 0.4, 0.72],
      },
    ],
  },
  {
    id: 'upright-refrigerator',
    file: 'refrigeration/upright-refrigerator.glb',
    name: 'Upright refrigerator',
    category: 'Refrigeration & Cold Chain',
    note: 'External assemblies only. The source model contains no shelves, compressor or other internal parts.',
    components: [
      {
        id: 'casing',
        label: 'Cabinet',
        description: 'Outer casing, top panel and base frame.',
        nodes: ['upright-fridge-double_0'],
        explode: [0, 0, -0.18],
      },
      {
        id: 'plinth',
        label: 'Plinth and brackets',
        description: 'Base plinth with levelling feet and the upper mounting brackets.',
        nodes: ['upright-fridge-double_1'],
        explode: [0, 0.02, -0.58],
      },
      {
        id: 'door-left',
        label: 'Left door',
        description: 'Left-hand hinged door with a metal outer panel and dark inner face.',
        nodes: ['door-left'],
        explode: [-0.46, 0, 0.66],
      },
      {
        id: 'door-right',
        label: 'Right door',
        description: 'Right-hand hinged door, matching the left.',
        nodes: ['door-right'],
        explode: [0.46, 0, 0.66],
      },
      {
        id: 'display',
        label: 'Display window',
        description: 'Small glass display above the right-hand door.',
        nodes: ['upright-fridge-double_6'],
        explode: [0.72, 0.5, 0.6],
      },
    ],
  },
];

export function findExplorerModel(id: string | null | undefined): ExplorerModel | undefined {
  if (!id) return undefined;
  return EXPLORER_MODELS.find((model) => model.id === id);
}

export function hasExplorer(id: string | null | undefined): boolean {
  return Boolean(findExplorerModel(id));
}
