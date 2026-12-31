/**
 * Catalogue gate configuration.
 *
 * Every editable switch/number for the catalogue lead gate lives here so the
 * feature can be paused, redirected or re-pointed without touching UI code.
 */
export const CATALOGUE_GATE_CONFIG = {
  /** Feature flag: set to false to bypass the gate immediately. */
  gateEnabled: true,
  /** When no endpoint is configured, fall back to opening a pre-filled mailto. */
  sendToMailtoFallback: true,
  contactEmail: "contact@aadienterprisespune.com",
  /** Full international WhatsApp number, digits only. */
  whatsappNumber: "919076304428",
  /** Full international phone number for tel: links. */
  phoneNumber: "+919076304428",
  /** How long a catalogue unlock persists in localStorage. */
  unlockDays: 90,
} as const;

export type CatalogueGateConfig = typeof CATALOGUE_GATE_CONFIG;

export const PROPERTY_TYPE_OPTIONS = [
  "Hotel / Resort",
  "Restaurant / Food Service",
  "Healthcare",
  "Corporate / Commercial",
  "Institution / Education",
  "Wellness & Lifestyle",
  "Other",
] as const;

export const INTEREST_OPTIONS = [
  "Professional Kitchen",
  "Food & Beverage",
  "Housekeeping & Hygiene",
  "Commercial Laundry",
  "Guest Experience",
  "Refrigeration & Cold Chain",
] as const;
