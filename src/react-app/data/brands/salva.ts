/**
 * Salva bakery and pastry equipment (Phase 7A).
 *
 * Every model, specification and feature below is taken from the nine official
 * Salva datasheets held in `Product Data/Sources/Salva/`. Values are reproduced
 * in the manufacturer's original units. Where a datasheet is internally
 * incomplete or ambiguous, the record keeps the printed value and adds a
 * `sourceNote` instead of filling the gap.
 *
 * Nothing in this file is inferred: prices, availability, delivery, warranties,
 * certifications, company history and service claims are deliberately absent.
 */

export type SalvaCategoryId =
  | "modular-ovens"
  | "planetary-mixers"
  | "spiral-mixers"
  | "divider-rounders"
  | "dough-sheeters"
  | "retarder-proofers"
  | "fermentation-cabinets";

export type SalvaVerificationStatus =
  | "verified"
  | "verified-with-source-note";

export interface SalvaSpec {
  readonly label: string;
  readonly value: string;
}

export interface SalvaImage {
  readonly src: string;
  readonly srcSet: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
  readonly background: "transparent" | "black";
}

export interface SalvaVariant {
  readonly id: string;
  readonly model: string;
  readonly code?: string;
  readonly specs: readonly SalvaSpec[];
  readonly sourceDocument: string;
  readonly sourcePage: number;
  readonly verificationStatus: SalvaVerificationStatus;
  readonly sourceNote?: string;
}

export interface SalvaProduct {
  readonly id: string;
  readonly categoryId: SalvaCategoryId;
  readonly name: string;
  readonly description: string;
  readonly features: readonly string[];
  readonly image: SalvaImage;
  readonly imageCaption: string;
  readonly variants: readonly SalvaVariant[];
  readonly sourceDocument: string;
  readonly sourcePage: number;
  readonly verificationStatus: SalvaVerificationStatus;
  readonly sourceNote?: string;
}

export interface SalvaCategory {
  readonly id: SalvaCategoryId;
  readonly name: string;
  readonly shortName: string;
  readonly description: string;
  readonly products: readonly SalvaProduct[];
}

/* -------------------------------------------------------------------------
 * Source documents
 * ---------------------------------------------------------------------- */

export const SALVA_SOURCE_DOCUMENTS = [
  "E-3009 V3 S435_(ENG).pdf",
  "E-3009 V3 +H With Proffer.pdf",
  "BM-Planetary Mixers  Updated sheet 25.pdf",
  "New Spiral Kneader datasheet_AE_(EN)260325.pdf",
  "DB-30 Updates Sheet.pdf",
  "L500_english. New.pdf",
  "L600_english.new.pdf",
  "FCX-20_(EN).pdf",
  "AR-22_(ENG).pdf",
] as const;

/* -------------------------------------------------------------------------
 * Image helpers
 * ---------------------------------------------------------------------- */

const IMAGE_ROOT = "/images/brands/salva";

function image(
  slug: string,
  widths: readonly number[],
  defaultWidth: number,
  height: number,
  alt: string,
  background: SalvaImage["background"]
): SalvaImage {
  return {
    src: `${IMAGE_ROOT}/${slug}-${defaultWidth}.webp`,
    srcSet: widths
      .map((width) => `${IMAGE_ROOT}/${slug}-${width}.webp ${width}w`)
      .join(", "),
    width: defaultWidth,
    height,
    alt,
    background,
  };
}

/* -------------------------------------------------------------------------
 * Shared spec fragments
 * ---------------------------------------------------------------------- */

const DB_ELECTRICAL: SalvaSpec = {
  label: "Electrical data",
  value: "0.75 kW (3+N+T), 230/400 V, 4.2/2.4 A",
};

const DB_PIECE_MIN = (value: string): SalvaSpec => ({
  label: "Piece weight min",
  value,
});

const DB_PIECE_MAX = (value: string): SalvaSpec => ({
  label: "Piece weight max",
  value,
});

const DB_DIMENSIONS: SalvaSpec = {
  label: "Dimensions (A × B × C × D)",
  value: "610 × 680 × 1500 × 2050 mm",
};

const DB_WEIGHT: SalvaSpec = {
  label: "Weight",
  value: "180 kg",
};

/* -------------------------------------------------------------------------
 * Catalogue
 * ---------------------------------------------------------------------- */

export const SALVA_CATEGORIES: readonly SalvaCategory[] = [
  {
    id: "modular-ovens",
    name: "Modular Ovens",
    shortName: "Ovens",
    description:
      "Stackable electric deck ovens with independent chambers, configured to suit current and future bakery capacity.",
    products: [
      {
        id: "e3009-v3-s435",
        categoryId: "modular-ovens",
        name: "E-3009 V3 S435",
        description:
          "A three-module electric oven built from independent E-20+V chambers, each holding three 60 × 40 cm trays. The supplied configuration sits on an E-435/02 support with legs and wheels.",
        features: [
          "Three independent E-20+V baking modules",
          "Nine 60 × 40 cm trays in total",
          "Double low-emissivity glass door",
          "Rapid-recovery steam producer",
          "E-FUTURE control panel with SALVA LINK connectivity",
          "POWER MASTER CONTROL reduces operation to 33% below nominal power",
        ],
        image: image(
          "salva-e3009-v3-s435-modular-deck-oven",
          [480, 800, 1200, 1600],
          800,
          865,
          "Salva E-3009 V3 S435 three-deck modular bakery oven on a wheeled support stand",
          "transparent"
        ),
        imageCaption:
          "E-3009 V3 S435 · three E-20+V modules on an E-435/02 support",
        variants: [
          {
            id: "e3009-v3-s435",
            model: "E-3009 V3 S435",
            specs: [
              { label: "Configuration", value: "Three modules E-20+V" },
              { label: "Total capacity", value: "9 trays (60 × 40 cm)" },
              { label: "Chamber height", value: "315 mm per module" },
              {
                label: "External dimensions (X × Y × Z)",
                value: "1717 × 1053 × 1895 mm",
              },
              { label: "Weight", value: "844 kg" },
              { label: "Total power", value: "27.06 kW (III+N+T)" },
              { label: "Power per module", value: "7.8 kW + 1.4 kW (PV)" },
              {
                label: "Voltage / current",
                value: "230 V / 21.6 A · 400 V / 11.7 A",
              },
              { label: "Frequency", value: "50/60 Hz" },
              { label: "Consumption", value: "0.99 kWh/kg" },
              {
                label: "Support",
                value: "E-435/02 · legs 435 mm · wheels 200 mm",
              },
            ],
            sourceDocument: "E-3009 V3 S435_(ENG).pdf",
            sourcePage: 2,
            verificationStatus: "verified",
          },
        ],
        sourceDocument: "E-3009 V3 S435_(ENG).pdf",
        sourcePage: 2,
        verificationStatus: "verified",
      },
      {
        id: "eadv-3-vsc3-est",
        categoryId: "modular-ovens",
        name: "E-ADV+3+VSC3-EST",
        description:
          "A three-deck modular oven with pastry doors, 20 cm chamber height, a steam generator and composite stone soles. The official datasheet image shows the oven on a proofer base.",
        features: [
          "Three stackable decks with pastry doors",
          "20 cm chamber height",
          "Independent steam generator",
          "Composite stone baking sole",
          "ADVANCE touch control with 100 programmes of 10 phases",
          "Motorised, programmable damper",
          "Independent front, top and bottom heat regulation",
          "CE marked",
        ],
        image: image(
          "salva-eadv-3-vsc3-est-modular-deck-oven",
          [480, 800, 1200],
          800,
          918,
          "Salva E-ADV+3+VSC3-EST three-deck modular oven with proofer base",
          "black"
        ),
        imageCaption:
          "E-ADV+3+VSC3-EST · three decks, pastry doors, proofer base shown",
        variants: [
          {
            id: "eadv-3-vsc3-est",
            model: "E-ADV+3+VSC3-EST",
            code: "1181231300",
            specs: [
              { label: "Decks", value: "3" },
              { label: "Chamber height", value: "20 cm" },
              {
                label: "External dimensions (W × D × H)",
                value: "1717 × 1088 × 1964 mm",
              },
              { label: "Weight", value: "942 kg" },
              { label: "Door model", value: "Pastry door" },
              { label: "Steam", value: "With steam generator" },
              { label: "Baking surface", value: "Composite stone sole" },
              { label: "Voltage", value: "400 V · three-phase" },
              { label: "Current", value: "51.1 A" },
              { label: "Frequency", value: "50/60 Hz" },
              { label: "Power", value: "29.8 kW" },
              {
                label: "Control",
                value: "ADVANCE touch control · 100 programmes × 10 phases",
              },
              { label: "Manufacturer code", value: "1181231300" },
              { label: "Standard", value: "CE marked" },
            ],
            sourceDocument: "E-3009 V3 +H With Proffer.pdf",
            sourcePage: 2,
            verificationStatus: "verified",
          },
        ],
        sourceDocument: "E-3009 V3 +H With Proffer.pdf",
        sourcePage: 2,
        verificationStatus: "verified",
      },
    ],
  },
  {
    id: "planetary-mixers",
    name: "Planetary Mixers",
    shortName: "Planetary",
    description:
      "Planetary mixers for beating, mixing and kneading in bakery and pastry kitchens, with 20 to 80 litre bowls.",
    products: [
      {
        id: "bm-planetary-mixer",
        categoryId: "planetary-mixers",
        name: "BM Planetary Mixer",
        description:
          "A planetary mixer range for bakery and pastry preparations, with 304 L stainless-steel bowls from 20 to 80 litres, lever bowl lift and a horizontal-opening safety grid.",
        features: [
          "Bowl capacities of 20, 40, 60 and 80 litres",
          "304 L stainless-steel bowl",
          "Lever-operated bowl elevation",
          "Horizontal-opening safety grid",
          "Gradual and continuous speed variator",
          "Beater, dough hook and kneading paddle accessories",
          "Reduction kits available for 40, 60 and 80 litre models",
        ],
        image: image(
          "salva-bm-planetary-mixer",
          [320, 480],
          480,
          891,
          "Salva BM planetary mixer with stainless-steel bowl and safety grid",
          "transparent"
        ),
        imageCaption: "BM range · 20, 40, 60 and 80 litre bowls",
        variants: [
          {
            id: "bm-20",
            model: "BM-20",
            code: "1353/18",
            specs: [
              { label: "Bowl capacity", value: "20 L" },
              {
                label: "Dimensions (A × B × C × D × E)",
                value: "510 × 540 × 1210 × 470 × 500 mm",
              },
              { label: "Weight", value: "100 kg" },
              { label: "Power", value: "2.4 kW (I)" },
              { label: "Current", value: "10 A" },
              { label: "Supply", value: "200–240 V · 50/60 Hz" },
              { label: "Model code", value: "1353/18" },
            ],
            sourceDocument: "BM-Planetary Mixers  Updated sheet 25.pdf",
            sourcePage: 2,
            verificationStatus: "verified-with-source-note",
            sourceNote:
              "The datasheet weight column does not print a unit; kilograms are shown here as the value consistent with the machine class.",
          },
          {
            id: "bm-40",
            model: "BM-40",
            code: "1353/18",
            specs: [
              { label: "Bowl capacity", value: "40 L" },
              {
                label: "Dimensions (A × B × C × D × E)",
                value: "720 × 960 × 1440 × 650 × 900 mm",
              },
              { label: "Weight", value: "240 kg" },
              {
                label: "Power",
                value:
                  "3.57 kW (III) at 200–240 V · 4.35 kW (III) at 380–480 V",
              },
              {
                label: "Current",
                value: "14.9 A (200–240 V) · 8.7 A (380–480 V)",
              },
              { label: "Supply", value: "200–240 V or 380–480 V · 50/60 Hz" },
              { label: "Model code", value: "1353/18" },
            ],
            sourceDocument: "BM-Planetary Mixers  Updated sheet 25.pdf",
            sourcePage: 2,
            verificationStatus: "verified-with-source-note",
            sourceNote:
              "The datasheet weight column does not print a unit; kilograms are shown here as the value consistent with the machine class.",
          },
          {
            id: "bm-60",
            model: "BM-60",
            code: "1353/18",
            specs: [
              { label: "Bowl capacity", value: "60 L" },
              {
                label: "Dimensions (A × B × C × D × E)",
                value: "750 × 960 × 1440 × 650 × 900 mm",
              },
              { label: "Weight", value: "242 kg" },
              {
                label: "Power",
                value:
                  "3.57 kW (III) at 200–240 V · 4.35 kW (III) at 380–480 V",
              },
              {
                label: "Current",
                value: "14.9 A (200–240 V) · 8.7 A (380–480 V)",
              },
              { label: "Supply", value: "200–240 V or 380–480 V · 50/60 Hz" },
              { label: "Model code", value: "1353/18" },
            ],
            sourceDocument: "BM-Planetary Mixers  Updated sheet 25.pdf",
            sourcePage: 2,
            verificationStatus: "verified-with-source-note",
            sourceNote:
              "The datasheet weight column does not print a unit; kilograms are shown here as the value consistent with the machine class.",
          },
          {
            id: "bm-80",
            model: "BM-80",
            code: "1353/18",
            specs: [
              { label: "Bowl capacity", value: "80 L" },
              {
                label: "Dimensions (A × B × C × D × E)",
                value: "750 × 960 × 1600 × 650 × 900 mm",
              },
              { label: "Weight", value: "270 kg" },
              {
                label: "Power",
                value:
                  "3.57 kW (III) at 200–240 V · 4.35 kW (III) at 380–480 V",
              },
              {
                label: "Current",
                value: "14.9 A (200–240 V) · 8.7 A (380–480 V)",
              },
              { label: "Supply", value: "200–240 V or 380–480 V · 50/60 Hz" },
              { label: "Model code", value: "1353/18" },
            ],
            sourceDocument: "BM-Planetary Mixers  Updated sheet 25.pdf",
            sourcePage: 2,
            verificationStatus: "verified-with-source-note",
            sourceNote:
              "The datasheet weight column does not print a unit; kilograms are shown here as the value consistent with the machine class.",
          },
        ],
        sourceDocument: "BM-Planetary Mixers  Updated sheet 25.pdf",
        sourcePage: 2,
        verificationStatus: "verified-with-source-note",
        sourceNote:
          "The datasheet weight column does not print a unit; kilograms are shown here as the value consistent with the machine class.",
      },
    ],
  },
  {
    id: "spiral-mixers",
    name: "Spiral Mixers",
    shortName: "Spiral",
    description:
      "Spiral mixers for bakery, pastry and confectionery doughs, with flour capacities from 25 to 125 kg.",
    products: [
      {
        id: "ae-spiral-mixer",
        categoryId: "spiral-mixers",
        name: "AE Spiral Mixer",
        description:
          "A spiral mixer range for bakery, pastry and confectionery production, with AISI-304 bowls, spiral and pastry cutter, and two speeds from the AE-50 upward.",
        features: [
          "Bowl dimensions from Ø566 × 320 mm to Ø930 × 350 mm",
          "Flour capacity from 25 to 125 kg",
          "AISI-304 bowl, spiral and pastry cutter",
          "Two motors and two speeds on AE-50 to AE-125",
          "Single motor on AE-25",
          "Electronic control panel with independent kneading times per speed",
          "Welded and painted sheet-metal structure",
        ],
        image: image(
          "salva-ae-spiral-mixer",
          [480, 800, 1200],
          800,
          1294,
          "Salva AE spiral mixer with stainless-steel bowl and spiral dough hook",
          "black"
        ),
        imageCaption: "AE range · 25 to 125 kg flour capacity",
        variants: [
          {
            id: "ae-25",
            model: "AE-25",
            code: "1051/02",
            specs: [
              { label: "Bowl dimensions", value: "Ø566 × 320 mm" },
              { label: "Amount of flour", value: "25 kg" },
              { label: "Dimensions (A × B × C)", value: "1005 × 565 × 1250 mm" },
              { label: "Weight", value: "285 kg" },
              { label: "Supply", value: "230 V or 400 V · 50/60 Hz" },
              { label: "Drive", value: "One motor · one speed" },
            ],
            sourceDocument:
              "New Spiral Kneader datasheet_AE_(EN)260325.pdf",
            sourcePage: 2,
            verificationStatus: "verified-with-source-note",
            sourceNote:
              "The datasheet labels this column 'Bowl volume' but prints dimensions in millimetres; reproduced as printed.",
          },
          {
            id: "ae-50",
            model: "AE-50",
            code: "1051/02",
            specs: [
              { label: "Bowl dimensions", value: "Ø730 × 290 mm" },
              { label: "Amount of flour", value: "50 kg" },
              { label: "Dimensions (A × B × C)", value: "1185 × 730 × 1415 mm" },
              { label: "Weight", value: "460 kg" },
              { label: "Supply", value: "230 V or 400 V · 50/60 Hz" },
              { label: "Drive", value: "Two motors · two speeds" },
            ],
            sourceDocument:
              "New Spiral Kneader datasheet_AE_(EN)260325.pdf",
            sourcePage: 2,
            verificationStatus: "verified-with-source-note",
            sourceNote:
              "The datasheet labels this column 'Bowl volume' but prints dimensions in millimetres; reproduced as printed.",
          },
          {
            id: "ae-75",
            model: "AE-75",
            code: "1051/02",
            specs: [
              { label: "Bowl dimensions", value: "Ø830 × 350 mm" },
              { label: "Amount of flour", value: "75 kg" },
              { label: "Dimensions (A × B × C)", value: "1285 × 830 × 1415 mm" },
              { label: "Weight", value: "500 kg" },
              { label: "Supply", value: "230 V or 400 V · 50/60 Hz" },
              { label: "Drive", value: "Two motors · two speeds" },
            ],
            sourceDocument:
              "New Spiral Kneader datasheet_AE_(EN)260325.pdf",
            sourcePage: 2,
            verificationStatus: "verified-with-source-note",
            sourceNote:
              "The datasheet labels this column 'Bowl volume' but prints dimensions in millimetres; reproduced as printed.",
          },
          {
            id: "ae-100",
            model: "AE-100",
            code: "1051/02",
            specs: [
              { label: "Bowl dimensions", value: "Ø900 × 400 mm" },
              { label: "Amount of flour", value: "100 kg" },
              { label: "Dimensions (A × B × C)", value: "1465 × 930 × 1560 mm" },
              { label: "Weight", value: "730 kg" },
              { label: "Supply", value: "230 V or 400 V · 50/60 Hz" },
              { label: "Drive", value: "Two motors · two speeds" },
            ],
            sourceDocument:
              "New Spiral Kneader datasheet_AE_(EN)260325.pdf",
            sourcePage: 2,
            verificationStatus: "verified-with-source-note",
            sourceNote:
              "The datasheet labels this column 'Bowl volume' but prints dimensions in millimetres; reproduced as printed.",
          },
          {
            id: "ae-125",
            model: "AE-125",
            code: "1051/02",
            specs: [
              { label: "Bowl dimensions", value: "Ø930 × 350 mm" },
              { label: "Amount of flour", value: "125 kg" },
              { label: "Dimensions (A × B × C)", value: "1465 × 930 × 1560 mm" },
              { label: "Weight", value: "755 kg" },
              { label: "Supply", value: "230 V or 400 V · 50/60 Hz" },
              { label: "Drive", value: "Two motors · two speeds" },
            ],
            sourceDocument:
              "New Spiral Kneader datasheet_AE_(EN)260325.pdf",
            sourcePage: 2,
            verificationStatus: "verified-with-source-note",
            sourceNote:
              "The datasheet labels this column 'Bowl volume' but prints dimensions in millimetres; reproduced as printed.",
          },
        ],
        sourceDocument: "New Spiral Kneader datasheet_AE_(EN)260325.pdf",
        sourcePage: 2,
        verificationStatus: "verified-with-source-note",
        sourceNote:
          "The datasheet labels the bowl column 'Bowl volume' but prints dimensions in millimetres; reproduced as printed.",
      },
    ],
  },
  {
    id: "divider-rounders",
    name: "Divider Rounders",
    shortName: "Divider rounders",
    description:
      "Semi-automatic machines that divide and round pre-fermented dough pieces, with outputs from 1,800 to 4,300 pieces per hour.",
    products: [
      {
        id: "db-divider-rounder",
        categoryId: "divider-rounders",
        name: "DB Divider Rounder",
        description:
          "A semi-automatic divider rounder for pre-fermented dough pieces, with AISI-304 stainless-steel blades, a five-position control bar and hourly outputs from 1,800 to 4,300 pieces depending on model.",
        features: [
          "Divisions from 15 to 36, plus the 30S configuration",
          "Hourly capacity from 1,800 to 4,300 pieces",
          "AISI-304 stainless-steel blades",
          "Five-position control bar",
          "Easy head lift for cleaning",
          "Protected motor with safety device",
          "Silent-running mechanism",
        ],
        image: image(
          "salva-db-divider-rounder",
          [480, 800, 1200],
          800,
          2008,
          "Salva DB divider rounder with domed head and long operating lever",
          "transparent"
        ),
        imageCaption: "DB range · DB-15, DB-30, DB-36 and DB-30S",
        variants: [
          {
            id: "db-15",
            model: "DB-15",
            specs: [
              { label: "Divisions", value: "15" },
              { label: "Hourly capacity", value: "1,800 pz/h" },
              { label: "Capacity", value: "5.5 kg" },
              { label: "Head diameter", value: "400 mm" },
              DB_PIECE_MIN("150 g"),
              DB_PIECE_MAX("360 g"),
              DB_ELECTRICAL,
              DB_DIMENSIONS,
              DB_WEIGHT,
            ],
            sourceDocument: "DB-30 Updates Sheet.pdf",
            sourcePage: 2,
            verificationStatus: "verified-with-source-note",
            sourceNote:
              "Dimensions and weight are stated once for the DB range; the table does not give model-specific values.",
          },
          {
            id: "db-30",
            model: "DB-30",
            specs: [
              { label: "Divisions", value: "30" },
              { label: "Hourly capacity", value: "3,600 pz/h" },
              { label: "Capacity", value: "4 kg" },
              { label: "Head diameter", value: "400 mm" },
              DB_PIECE_MIN("40 g"),
              DB_PIECE_MAX("135 g"),
              DB_ELECTRICAL,
              DB_DIMENSIONS,
              DB_WEIGHT,
            ],
            sourceDocument: "DB-30 Updates Sheet.pdf",
            sourcePage: 2,
            verificationStatus: "verified-with-source-note",
            sourceNote:
              "Dimensions and weight are stated once for the DB range; the table does not give model-specific values.",
          },
          {
            id: "db-36",
            model: "DB-36",
            specs: [
              { label: "Divisions", value: "36" },
              { label: "Hourly capacity", value: "4,300 pz/h" },
              { label: "Capacity", value: "4 kg" },
              { label: "Head diameter", value: "400 mm" },
              DB_PIECE_MIN("34 g"),
              DB_PIECE_MAX("110 g"),
              DB_ELECTRICAL,
              DB_DIMENSIONS,
              DB_WEIGHT,
            ],
            sourceDocument: "DB-30 Updates Sheet.pdf",
            sourcePage: 2,
            verificationStatus: "verified-with-source-note",
            sourceNote:
              "Dimensions and weight are stated once for the DB range; the table does not give model-specific values.",
          },
          {
            id: "db-30s",
            model: "DB-30S",
            specs: [
              { label: "Divisions", value: "30S" },
              { label: "Hourly capacity", value: "3,600 pz/h" },
              { label: "Capacity", value: "2.7 kg" },
              { label: "Head diameter", value: "340 mm" },
              DB_PIECE_MIN("25 g"),
              DB_PIECE_MAX("90 g"),
              DB_ELECTRICAL,
              DB_DIMENSIONS,
              DB_WEIGHT,
            ],
            sourceDocument: "DB-30 Updates Sheet.pdf",
            sourcePage: 2,
            verificationStatus: "verified-with-source-note",
            sourceNote:
              "Dimensions and weight are stated once for the DB range; the table does not give model-specific values.",
          },
        ],
        sourceDocument: "DB-30 Updates Sheet.pdf",
        sourcePage: 2,
        verificationStatus: "verified-with-source-note",
        sourceNote:
          "The datasheet's page-1 text mentions a 3,000-piece hourly capacity, while the page-2 table gives 1,800–4,300 pz/h by model. This page uses the model table.",
      },
    ],
  },
  {
    id: "dough-sheeters",
    name: "Dough Sheeters",
    shortName: "Sheeters",
    description:
      "Manual sheeters for laminating pastry, in table-top and floor-standing formats with 500 mm and 600 mm mat widths.",
    products: [
      {
        id: "l500-dough-sheeter",
        categoryId: "dough-sheeters",
        name: "L500 Dough Sheeter",
        description:
          "A table-top manual sheeter with a 500 mm mat width, single speed and 35 m/min output belt. Fold-away surfaces keep the working footprint compact.",
        features: [
          "500 mm mat width",
          "Single-speed version",
          "35 m/min output belt speed",
          "Ground, chromium-plated lamination cylinders",
          "Fold-away surfaces",
          "AISI-304 stainless-steel body",
          "Quick-release scrapers",
          "Low-voltage electrical controls",
        ],
        image: image(
          "salva-l500-dough-sheeter",
          [480, 800, 1200],
          800,
          384,
          "Salva L500 table-top manual dough sheeter with fold-away surfaces",
          "black"
        ),
        imageCaption: "L500 · 700L and 1000L mat lengths",
        variants: [
          {
            id: "l500-700l",
            model: "L500 700L",
            specs: [
              { label: "Mat width", value: "500 mm" },
              { label: "Output belt speed", value: "35 m/min" },
              {
                label: "Dimensions (A × B × C × D × E × F × G)",
                value: "500 × 700 × 1520 × – × 380 × 700 × 920 mm",
              },
              { label: "Weight", value: "160 kg" },
              { label: "Power", value: "0.55 kW" },
              {
                label: "Supply",
                value: "230 V (I+N+T), 3 A · 400 V (III+N+T), 1.7 A",
              },
              { label: "Frequency", value: "50–60 Hz" },
              { label: "Version", value: "1 speed" },
              { label: "Cylinder length", value: "500 mm" },
              { label: "Cylinder diameter", value: "Ø60 mm" },
            ],
            sourceDocument: "L500_english. New.pdf",
            sourcePage: 2,
            verificationStatus: "verified",
          },
          {
            id: "l500-1000l",
            model: "L500 1000L",
            specs: [
              { label: "Mat width", value: "500 mm" },
              { label: "Output belt speed", value: "35 m/min" },
              {
                label: "Dimensions (A × B × C × D × E × F × G)",
                value: "500 × 1000 × 2370 × 2700 × 380 × 700 × 920 mm",
              },
              { label: "Weight", value: "170 kg" },
              { label: "Power", value: "0.55 kW" },
              {
                label: "Supply",
                value: "230 V (I+N+T), 3 A · 400 V (III+N+T), 1.7 A",
              },
              { label: "Frequency", value: "50–60 Hz" },
              { label: "Version", value: "1 speed" },
              { label: "Cylinder length", value: "500 mm" },
              { label: "Cylinder diameter", value: "Ø60 mm" },
            ],
            sourceDocument: "L500_english. New.pdf",
            sourcePage: 2,
            verificationStatus: "verified",
          },
        ],
        sourceDocument: "L500_english. New.pdf",
        sourcePage: 2,
        verificationStatus: "verified",
      },
      {
        id: "l600-dough-sheeter",
        categoryId: "dough-sheeters",
        name: "L600 Dough Sheeter",
        description:
          "A floor-standing manual sheeter with a 600 mm mat width and continuous variable speed from 10 to 60 m/min. Surfaces are fold-away and removable, and the machine can be controlled by pedal.",
        features: [
          "600 mm mat width",
          "Continuous variable speed, 10–60 m/min",
          "Floor-standing format",
          "Ground, chromium-plated lamination cylinders",
          "Fold-away and removable surfaces",
          "Manual control on the machine and by pedal",
          "AISI-304 stainless-steel body",
          "Optional croissant cutting equipment",
        ],
        image: image(
          "salva-l600-dough-sheeter",
          [480, 800, 1200],
          800,
          362,
          "Salva L600 floor-standing manual dough sheeter with variable speed",
          "black"
        ),
        imageCaption: "L600 · 1200L and 1400L mat lengths",
        variants: [
          {
            id: "l600-1200l",
            model: "L600 1200L",
            specs: [
              { label: "Mat width", value: "600 mm" },
              { label: "Output belt speed", value: "10–60 m/min" },
              {
                label: "Dimensions (A × B × C × D × E × F × G)",
                value: "600 × 1200 × 2770 × 3285 × 620 × 1163 × 1055 mm",
              },
              { label: "Weight", value: "260 kg" },
              { label: "Power", value: "0.75 kW" },
              {
                label: "Supply",
                value: "200 V (I+N+T), 4.2 A · 230 V (I+N+T), 3.8 A",
              },
              { label: "Frequency", value: "50–60 Hz" },
              { label: "Version", value: "Variable speed" },
              { label: "Cylinder length", value: "600 mm" },
              { label: "Cylinder diameter", value: "Ø80 mm" },
            ],
            sourceDocument: "L600_english.new.pdf",
            sourcePage: 2,
            verificationStatus: "verified",
          },
          {
            id: "l600-1400l",
            model: "L600 1400L",
            specs: [
              { label: "Mat width", value: "600 mm" },
              { label: "Output belt speed", value: "10–60 m/min" },
              {
                label: "Dimensions (A × B × C × D × E × F × G)",
                value: "600 × 1400 × 3170 × 3685 × 620 × 1163 × 1055 mm",
              },
              { label: "Weight", value: "270 kg" },
              { label: "Power", value: "0.75 kW" },
              {
                label: "Supply",
                value: "200 V (I+N+T), 4.2 A · 230 V (I+N+T), 3.8 A",
              },
              { label: "Frequency", value: "50–60 Hz" },
              { label: "Version", value: "Variable speed" },
              { label: "Cylinder length", value: "600 mm" },
              { label: "Cylinder diameter", value: "Ø80 mm" },
            ],
            sourceDocument: "L600_english.new.pdf",
            sourcePage: 2,
            verificationStatus: "verified",
          },
        ],
        sourceDocument: "L600_english.new.pdf",
        sourcePage: 2,
        verificationStatus: "verified",
      },
    ],
  },
  {
    id: "retarder-proofers",
    name: "Retarder Proofers",
    shortName: "Retarder proofers",
    description:
      "Tray retarder proofers for retarded or direct fermentation, with a working range of -2 °C to 40 °C.",
    products: [
      {
        id: "fcx-20",
        categoryId: "retarder-proofers",
        name: "FCX-20 Retarder Proofer",
        description:
          "A 20-tray retarder proofer for retarded or direct fermentation, with FC-Touch control, R134a refrigeration and a working range of -2 °C to 40 °C.",
        features: [
          "20 trays of 60 × 40 cm or 66 × 46 cm",
          "Retarded or direct fermentation",
          "FC-Touch control panel",
          "R134a refrigerant",
          "Working temperature -2 °C to 40 °C",
          "60 mm wall insulation and 40 mm floor insulation",
          "Electromagnetic door closure with manual safety opening",
          "Frontal cooling for side-by-side installation",
          "Condensate collecting tray",
        ],
        image: image(
          "salva-fcx-20-retarder-proofer",
          [320, 480, 800],
          480,
          1328,
          "Salva FCX-20 retarder proofer cabinet with glazed door",
          "transparent"
        ),
        imageCaption: "FCX-20 · 20-tray retarder proofer",
        variants: [
          {
            id: "fcx-20",
            model: "FCX-20",
            specs: [
              {
                label: "Capacity",
                value: "20 trays of 60 × 40 cm or 66 × 46 cm",
              },
              { label: "Working temperature", value: "-2 °C to 40 °C" },
              {
                label: "Dimensions (A × B × C × D × H)",
                value: "847 × 180 × 600 × 1481 × 2187 mm",
              },
              { label: "Power", value: "1.8 kW (I+N+T)" },
              { label: "Voltage", value: "230 V" },
              { label: "Current", value: "9 A at 50 Hz · 9.5 A at 60 Hz" },
              { label: "Refrigerant", value: "R134a" },
              {
                label: "Cooling power",
                value: "1.476 kW at 50 Hz · 1.593 kW at 60 Hz",
              },
              { label: "Frequency", value: "50/60 Hz" },
              { label: "Weight", value: "289 kg" },
              { label: "Control", value: "FC-Touch" },
              {
                label: "Insulation",
                value: "60 mm walls · 40 mm floor",
              },
            ],
            sourceDocument: "FCX-20_(EN).pdf",
            sourcePage: 2,
            verificationStatus: "verified-with-source-note",
            sourceNote:
              "The datasheet lists A, B, C, D and H as labelled elevations; overall width is not separately stated.",
          },
        ],
        sourceDocument: "FCX-20_(EN).pdf",
        sourcePage: 2,
        verificationStatus: "verified-with-source-note",
        sourceNote:
          "The datasheet lists A, B, C, D and H as labelled elevations; overall width is not separately stated.",
      },
    ],
  },
  {
    id: "fermentation-cabinets",
    name: "Fermentation Cabinets",
    shortName: "Fermentation",
    description:
      "Direct-fermentation cabinets with independent dry and humid heat control and glazed doors.",
    products: [
      {
        id: "ar-22",
        categoryId: "fermentation-cabinets",
        name: "AR-22 Fermentation Cabinet",
        description:
          "A 22-tray direct-fermentation cabinet with independent dry and humid heat control, a glazed door and a stainless-steel insulated structure.",
        features: [
          "22 trays, 40–46 cm wide and 76 cm long",
          "Independent dry-heat and humid-heat thermostats",
          "Stainless-steel structure with insulation",
          "Glazed door for process visibility",
          "Steam and dry heat generated independently",
          "Two control wheels for the independent thermostats",
        ],
        image: image(
          "salva-ar-22-fermentation-cabinet",
          [480, 800, 1200],
          800,
          1924,
          "Salva AR-22 fermentation cabinet with glazed door and 22 tray capacity",
          "transparent"
        ),
        imageCaption: "AR-22 · 22-tray direct-fermentation cabinet",
        variants: [
          {
            id: "ar-22",
            model: "AR-22",
            specs: [
              { label: "Tray capacity", value: "22" },
              {
                label: "Tray dimensions",
                value: "40–46 cm wide × 76 cm long",
              },
              {
                label: "Dimensions (A × B × C × D)",
                value: "558 × 1905 × 835 × 858 mm",
              },
              { label: "Power", value: "2 kW (I+N+T)" },
              { label: "Voltage", value: "230 V" },
              { label: "Current", value: "9 A" },
              { label: "Frequency", value: "50/60 Hz" },
              {
                label: "Weight",
                value: "Not stated in the datasheet ('- kg')",
              },
            ],
            sourceDocument: "AR-22_(ENG).pdf",
            sourcePage: 2,
            verificationStatus: "verified-with-source-note",
            sourceNote:
              "The datasheet leaves the weight field blank ('- kg'); no weight is inferred.",
          },
        ],
        sourceDocument: "AR-22_(ENG).pdf",
        sourcePage: 2,
        verificationStatus: "verified-with-source-note",
        sourceNote:
          "The datasheet leaves the weight field blank ('- kg'); no weight is inferred.",
      },
    ],
  },
];

/* -------------------------------------------------------------------------
 * Derived helpers
 * ---------------------------------------------------------------------- */

export const SALVA_PRODUCTS: readonly SalvaProduct[] = SALVA_CATEGORIES.flatMap(
  (category) => category.products
);

export const SALVA_MODEL_COUNT = SALVA_PRODUCTS.reduce(
  (total, product) => total + product.variants.length,
  0
);

export const SALVA_CATEGORY_COUNT = SALVA_CATEGORIES.length;
export const SALVA_SOURCE_COUNT = SALVA_SOURCE_DOCUMENTS.length;

export function getSalvaCategory(
  id: SalvaCategoryId
): SalvaCategory | undefined {
  return SALVA_CATEGORIES.find((category) => category.id === id);
}

export function getSalvaProduct(id: string): SalvaProduct | undefined {
  return SALVA_PRODUCTS.find((product) => product.id === id);
}
