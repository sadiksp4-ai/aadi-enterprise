/**
 * FAQ content for the three SEO solution landing pages.
 *
 * Kept dependency-free so the post-build static-shell generator
 * (vite.config.ts) can bake the matching FAQPage JSON-LD into each route's
 * HTML shell as well as the React page rendering it on the client.
 */

export const SOLUTION_PATHS = {
  salva: "/solutions/salva-bakery-equipment-india",
  karcher: "/solutions/karcher-cleaning-machines-pune",
  hotelChecklist: "/solutions/hotel-pre-opening-equipment-checklist",
} as const;

export interface SolutionFaq {
  readonly question: string;
  readonly answer: string;
}

export const SOLUTION_FAQS: Record<string, readonly SolutionFaq[]> = {
  [SOLUTION_PATHS.salva]: [
    {
      question: "Which regions do you deliver Salva bakery equipment to?",
      answer:
        "Aadi Enterprises supplies Salva equipment across India from our Pune base and supports projects in Maldives and Sri Lanka. Share your site city, delivery port and target timeline with your enquiry so we can confirm the logistics plan with your quotation.",
    },
    {
      question: "Do you provide installation and commissioning guidance?",
      answer:
        "Yes. Aadi coordinates installation and commissioning guidance with your project team and the manufacturer documentation. The exact scope, including site-readiness checks, electrical requirements and handover, is confirmed in your quotation so responsibilities are clear before dispatch.",
    },
    {
      question: "How are warranty and after-sales support handled?",
      answer:
        "Warranty terms follow Salva's manufacturer documentation and are confirmed in writing with your quote. Aadi Enterprises coordinates after-sales support, service requests and spare-part enquiries for the Salva equipment we supply.",
    },
    {
      question: "How do I request a BOQ quote for multiple Salva machines?",
      answer:
        "Send your equipment list or BOQ to contact@aadienterprisespune.com or WhatsApp +91 90763 04428 with model names, quantities, site location and target timeline. If you only have production or capacity requirements, tell us your menu and expected output and our team will help shortlist the right models.",
    },
  ],
  [SOLUTION_PATHS.karcher]: [
    {
      question: "How do I size a scrubber drier for hotel floors?",
      answer:
        "Start with the cleanable floor area, surface type (marble, tile, vinyl, concrete or carpet), aisle widths, obstacle density and the hours housekeeping has for the task. Walk-behind scrubbers suit tighter corridors and smaller lobbies, while ride-on scrubbers make sense for large banquet floors, convention centres and parking decks. Share a floor plan or area schedule and our team will recommend the right cleaning width, tank capacity and power type.",
    },
    {
      question: "Do you deliver Kärcher machines in Pune and across Maharashtra?",
      answer:
        "Yes. Aadi Enterprises is based in Pune and dispatches Kärcher cleaning machines across Pune, Maharashtra and pan-India. Delivery timelines and freight are confirmed with your quotation based on the model, quantity and delivery address.",
    },
    {
      question: "Can you supply Kärcher equipment outside Maharashtra and to Maldives or Sri Lanka?",
      answer:
        "Yes. Aadi supplies hospitality projects across India as well as Maldives and Sri Lanka. Share the delivery port or site address, required quantities and project timeline so we can include logistics and documentation in the quote.",
    },
    {
      question: "How do I request a site-specific machine recommendation?",
      answer:
        "Send your floor plan or area schedule, surface types, current cleaning method, shift pattern and any access constraints to contact@aadienterprisespune.com or WhatsApp +91 90763 04428. Our team will shortlist suitable Kärcher models and prepare a quotation for your site.",
    },
  ],
  [SOLUTION_PATHS.hotelChecklist]: [
    {
      question: "When should we lock OS&E procurement before a hotel opening?",
      answer:
        "Start building the OS&E schedule as soon as the room count, outlet mix and design intent are fixed, and place orders early enough to allow for sample approvals, production, shipping, site handover and installation. Imported and custom-made items usually need the longest lead time, so lock those first and phase the rest around the opening calendar and snagging period.",
    },
    {
      question: "Do you ship hotel OS&E to Goa, Mumbai, Maldives and Sri Lanka?",
      answer:
        "Yes. Aadi Enterprises dispatches across India, including Pune, Mumbai, Goa and other cities, and supplies projects in Maldives and Sri Lanka. Share the delivery addresses, port or site access details and required documentation at the quotation stage so logistics can be planned correctly.",
    },
    {
      question: "Can you quote a multi-brand consolidated BOQ?",
      answer:
        "Yes. Send your BOQ or item list with descriptions, quantities and preferred brands or specifications. Aadi Enterprises consolidates products across kitchen, F&B, housekeeping, laundry and guest amenities into a single quotation, highlighting alternatives where a specified item is unavailable.",
    },
    {
      question: "How do I request the 2026 catalogue deck?",
      answer:
        "Ask via WhatsApp on +91 90763 04428 or email contact@aadienterprisespune.com, or request a quote through our contact page. We can share the Executive Business Deck 2026, the Complete Hospitality Solutions catalogue and relevant brand catalogues such as Tramontina.",
    },
  ],
};

export function faqSchemaId(path: string): string {
  return `faq-jsonld-${path
    .replace(/^\/+|\/+$/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .toLowerCase()}`;
}

export function buildFaqSchema(
  faqs: readonly SolutionFaq[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}
