import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import {
  SolutionCta,
  SolutionFaqSection,
  SolutionHero,
  SolutionLinkGrid,
  TrackedWhatsAppLink,
} from "../components/Solutions/SolutionBlocks";
import { getAssetUrl } from "../utils";
import { SOLUTION_FAQS, SOLUTION_PATHS } from "../data/solutions-faqs";
import { trackCatalogueOpen } from "../lib/analytics";

const PATH = SOLUTION_PATHS.salva;

interface SalvaCategoryCopy {
  readonly index: string;
  readonly label: string;
  readonly title: string;
  readonly paragraphs: readonly string[];
  readonly points: readonly string[];
  readonly linkLabel?: string;
  readonly linkTo?: string;
}

const SALVA_CATEGORIES: readonly SalvaCategoryCopy[] = [
  {
    index: "01",
    label: "Hotel & banquet baking",
    title: "Convection Ovens — Kwik-Co Series for Hotel Bakeries",
    paragraphs: [
      "Salva's Kwik-Co convection ovens suit hotel bakeries, banquet kitchens and QSR back-of-house where consistent baking, roasting and regeneration need to run on a compact footprint. They work well alongside a deck oven when a property needs both flexible daily production and higher-volume batch baking.",
    ],
    points: [
      "For hotels, banquet kitchens, cafés and QSR operations",
      "Bakes pastries, breads and savouries, and supports roasting and regeneration",
      "Pairs with Salva proofing and fermentation cabinets for controlled dough work",
      "Electrical load, tray size and extraction are confirmed against the current datasheet at quotation",
    ],
    linkLabel: "Explore the Salva brand page",
    linkTo: "/products/brand/salva",
  },
  {
    index: "02",
    label: "High-volume production",
    title: "Rotary Rack Ovens — Sirocco Series for High-Volume Production",
    paragraphs: [
      "The Salva Sirocco rotary rack oven range is designed for high-volume bakeries, central kitchens and large hotel operations that bake in rack loads. Rack-based loading simplifies movement between proofing and the oven, helping teams maintain a steady production rhythm across breakfast, banquet and retail service.",
    ],
    points: [
      "High-volume rack baking for hotels, central bakeries and production kitchens",
      "Rack loading supports batch production and standardised recipes",
      "Plan ceiling height, extraction, floor loading and power supply early in the kitchen layout",
      "Combine with a retarder proofer or fermentation cabinet for controlled proofing",
    ],
  },
  {
    index: "03",
    label: "Artisan bread & pastry",
    title: "Modular Deck Ovens for Artisan Bread & Pastry",
    paragraphs: [
      "Salva modular deck ovens are the core of many artisan bakeries and pastry kitchens. Independent chambers let bakers run different temperatures and steam settings at the same time, while stackable modules allow capacity to grow with demand.",
      "Models documented in our Salva range include the E-3009 V3 S435 — three E-20+V modules, nine 60 × 40 cm trays and 27.06 kW total power — and the E-ADV+3+VSC3-EST with three pastry decks, a 20 cm chamber height, steam generator and composite stone soles.",
    ],
    points: [
      "Independent chambers for mixed bread, pastry and savoury production",
      "Steam options for crusty breads and laminated pastry",
      "Stackable configurations for phased expansion",
      "Datasheet specifications and model details are published on our Salva brand page",
    ],
    linkLabel: "View verified Salva oven specifications",
    linkTo: "/products/brand/salva",
  },
  {
    index: "04",
    label: "Boutique & dough prep",
    title: "Boutique Front-of-House Ovens, Dough Mixers & Sheeters",
    paragraphs: [
      "For patisseries, café counters and boutique hotels, Salva's front-of-house ovens support visible baking and fresh-service concepts, while the mixer and sheeter range covers dough preparation from small batches to production floors.",
      "Our documented range includes BM planetary mixers with 20, 40, 60 and 80 litre bowls, AE spiral mixers with 25–125 kg flour capacity, L500 table-top and L600 floor-standing dough sheeters with 500 mm and 600 mm mat widths, plus DB divider rounders and FCX-20 or AR-22 proofing cabinets.",
    ],
    points: [
      "Front-of-house baking for patisseries, cafés and boutique hotels",
      "Planetary mixers for creams, batters and pastry; spiral mixers for bread doughs",
      "L500 and L600 sheeters for lamination and pastry work",
      "Complete the line with a divider rounder, retarder proofer and fermentation cabinet",
    ],
    linkLabel: "See the full Salva equipment collection",
    linkTo: "/products/brand/salva",
  },
];

const RESOURCE_LINKS = [
  {
    to: "/products/brand/salva",
    eyebrow: "Brand page",
    title: "Salva bakery & pastry range",
    description:
      "Verified Salva models, datasheet specifications and product details for modular ovens, mixers, sheeters, divider rounders and proofing equipment.",
  },
  {
    to: "/catalogs",
    eyebrow: "Catalogues",
    title: "Browse all catalogues",
    description:
      "Interactive hospitality catalogues across professional kitchens, tableware, housekeeping, laundry and facility solutions.",
    catalogue: { name: "Catalogues", slug: "catalogs" },
  },
  {
    to: "/contact",
    eyebrow: "Quote",
    title: "Request a 24-hour quote",
    description:
      "Share your equipment list, site location and target timeline with our Pune team for a consolidated quotation.",
  },
] as const;

const RELATED_LINKS = [
  {
    to: SOLUTION_PATHS.karcher,
    eyebrow: "Cleaning & floor care",
    title: "Kärcher Commercial Cleaning Machines — Pune & Pan-India",
    description:
      "Scrubber driers, sweepers, NT wet and dry vacuums, carpet extractors and pressure washers for hotels, resorts and facility teams.",
  },
  {
    to: SOLUTION_PATHS.hotelChecklist,
    eyebrow: "Hotel OS&E",
    title: "Hotel Pre-Opening Equipment & OS&E Checklist",
    description:
      "Department-wise procurement guide for guestrooms, commercial kitchens, F&B tabletop and housekeeping setup in India and resort markets.",
  },
] as const;

function SolutionsSalvaPage() {
  return (
    <div className="px sol">
      <SolutionHero
        breadcrumbs={[
          { label: "Home", to: "/" },
          { label: "Products", to: "/products" },
          { label: "Salva Bakery Equipment" },
        ]}
        eyebrow="Salva · Bakery & Pastry Equipment"
        title="Salva Bakery Equipment in India — Commercial Ovens, Mixers & Sheeters"
        lead="Aadi Enterprises is an authorized partner for Salva (Spain), supplying commercial bakery and pastry equipment to hotels, artisan bakeries, patisseries and QSRs across India, Maldives and Sri Lanka."
        facts={[
          { label: "Authorization", value: "Authorized Salva partner" },
          {
            label: "Supply region",
            value: "India · Maldives · Sri Lanka",
          },
          {
            label: "Applications",
            value: "Hotels · artisan bakeries · patisseries · QSRs",
          },
        ]}
        image={getAssetUrl(
          "/images/brands/salva/salva-e3009-v3-s435-modular-deck-oven-800.webp",
        )}
        imageAlt="Salva E-3009 V3 S435 three-deck modular bakery oven on a wheeled support stand"
        imageCaption="Salva E-3009 V3 S435 · three E-20+V modules on an E-435/02 support"
        imageVariant="product"
        actions={
          <>
            <Link to="/contact" className="px-btn px-btn-primary">
              Request a 24-Hour Quote
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link
              to="/catalogs"
              className="px-btn px-btn-secondary"
              onClick={() =>
                trackCatalogueOpen({
                  catalogue: "Catalogues",
                  catalogueSlug: "catalogs",
                  label: "Browse Catalogues",
                  source: "solutions_salva",
                })
              }
            >
              Browse Catalogues
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <TrackedWhatsAppLink
              message="Hello Aadi Enterprises! I would like a 24-hour quote for Salva bakery equipment for my project."
              label="Salva hero WhatsApp quote"
              productContext="Salva bakery equipment"
            >
              WhatsApp Quote
            </TrackedWhatsAppLink>
          </>
        }
      />

      <section
        className="px-section px-section--alt"
        aria-labelledby="salva-overview-title"
      >
        <div className="px-shell">
          <div className="px-section-head">
            <div>
              <p className="px-eyebrow">Authorized Salva partner</p>
              <h2 id="salva-overview-title" className="px-section-title">
                Salva bakery equipment for hotels, bakeries and patisseries in
                India
              </h2>
            </div>
            <p className="px-lead">
              From a single deck oven for a boutique patisserie to multi-deck
              and rotary rack installations for hotel bakeries, we help teams
              match capacity, utilities and workflow before they commit to a
              BOQ.
            </p>
          </div>
          <div className="sol-intro-copy">
            <p>
              Aadi Enterprises represents Salva in India, Maldives and Sri
              Lanka, combining the Spanish manufacturer's bakery and pastry
              range with local project planning, sourcing and after-sales
              coordination from our Pune head office. Salva equipment sits
              alongside our wider hospitality portfolio, so bakery ovens,
              mixers and sheeters can be quoted with kitchen, refrigeration
              and housekeeping items on one consolidated BOQ.
            </p>
            <p>
              Our team supports hotels, artisan bakeries, patisseries and QSR
              chains from initial sizing through delivery and commissioning.
              Share your menu, daily output, tray formats and available floor
              area, and we will help shortlist the right Salva models and
              confirm electrical, ventilation and water requirements with your
              consultant.
            </p>
            <div className="sol-intro-links">
              <Link to="/products/brand/salva" className="px-link">
                Explore the Salva brand page
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link to="/catalogs" className="px-link">
                Browse catalogues
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link to="/contact" className="px-link">
                Request a quote
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="px-section" aria-labelledby="salva-range-title">
        <div className="px-shell">
          <div className="px-section-head">
            <div>
              <p className="px-eyebrow">Equipment range</p>
              <h2 id="salva-range-title" className="px-section-title">
                Salva bakery ovens, mixers and sheeters
              </h2>
            </div>
            <p className="px-lead">
              Four practical equipment groups cover most hotel, patisserie and
              production bakery briefs — from front-of-house baking to
              high-volume rack production.
            </p>
          </div>

          <ol className="sol-category-list">
            {SALVA_CATEGORIES.map((category) => (
              <li className="sol-category" key={category.index}>
                <div className="sol-category-aside">
                  <p className="sol-category-index" aria-hidden="true">
                    {category.index}
                  </p>
                  <p className="sol-category-label">{category.label}</p>
                </div>
                <div className="sol-category-body">
                  <h3 className="sol-category-title">{category.title}</h3>
                  {category.paragraphs.map((paragraph) => (
                    <p className="sol-copy" key={paragraph}>
                      {paragraph}
                    </p>
                  ))}
                  <ul className="sol-points">
                    {category.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                  {category.linkTo && category.linkLabel ? (
                    <p className="sol-category-link">
                      <Link to={category.linkTo} className="px-link">
                        {category.linkLabel}
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        className="px-shell sol-links-section"
        aria-labelledby="salva-resources-title"
      >
        <div className="px-section-head">
          <div>
            <p className="px-eyebrow">Go deeper</p>
            <h2 id="salva-resources-title" className="px-section-title">
              Salva models, catalogues and quotes
            </h2>
          </div>
          <p className="px-lead">
            Review the verified Salva range, browse supporting catalogues, or
            send your requirement directly to our team.
          </p>
        </div>
        <SolutionLinkGrid links={RESOURCE_LINKS} source="solutions_salva" />
      </section>

      <SolutionFaqSection
        path={PATH}
        faqs={SOLUTION_FAQS[PATH]}
        eyebrow="Buyer questions"
        title="Salva bakery equipment — frequently asked questions"
        intro="Practical answers on delivery regions, installation guidance, warranty coordination and requesting a BOQ quote."
      />

      <section
        className="px-shell sol-links-section sol-links-section--related"
        aria-labelledby="salva-related-title"
      >
        <div className="px-section-head">
          <div>
            <p className="px-eyebrow">Related buyer guides</p>
            <h2 id="salva-related-title" className="px-section-title">
              Planning a wider hotel or facility project?
            </h2>
          </div>
        </div>
        <SolutionLinkGrid links={RELATED_LINKS} source="solutions_salva" />
      </section>

      <SolutionCta
        title="Tell us what your bakery needs to produce."
        text="Share your equipment list or production brief with our Pune team. We will review capacities, confirm model availability and prepare a 24-hour quote for India, Maldives or Sri Lanka."
        whatsappMessage="Hello Aadi Enterprises! I would like a 24-hour quote for Salva bakery equipment for my project."
        whatsappLabel="Salva closing WhatsApp quote"
        productContext="Salva bakery equipment"
      />
    </div>
  );
}

export default SolutionsSalvaPage;
