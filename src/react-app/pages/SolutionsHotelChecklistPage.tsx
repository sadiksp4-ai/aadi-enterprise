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

const PATH = SOLUTION_PATHS.hotelChecklist;

interface ChecklistItem {
  readonly title: string;
  readonly text: string;
}

interface ChecklistDepartment {
  readonly index: string;
  readonly title: string;
  readonly intro: string;
  readonly items: readonly ChecklistItem[];
}

const DEPARTMENTS: readonly ChecklistDepartment[] = [
  {
    index: "01",
    title: "Front Office & Guestroom OS&E",
    intro:
      "Guestroom and arrival-area items shape the first impression and the daily housekeeping routine. Confirm quantities by room type, suites and public areas, and align finishes with the interior design specification.",
    items: [
      {
        title: "Minibars & in-room beverage",
        text: "Minibar refrigerators sized to the room joinery, quiet operation for sleeping areas, and beverage trays or kettles coordinated with the electrical layout.",
      },
      {
        title: "Safes & security",
        text: "In-room laptop safes or built-in safes with clear guest instructions, a front-office override process and spare keys.",
      },
      {
        title: "Kettle setups & amenities",
        text: "Electric kettles, trays, cups, spoons, tea and coffee sachets, and welcome amenities. Check voltage, plug type and housekeeping replenishment par levels.",
      },
      {
        title: "Waste bins & room accessories",
        text: "Bathroom and bedroom bins, tissue boxes, hangers, shoe kits, laundry bags and stationery matched to the guestroom tier.",
      },
      {
        title: "Luggage carts & arrival equipment",
        text: "Bell-desk luggage carts, umbrella stands, lobby planters, queue barriers and concierge accessories planned around lobby clearances and lift sizes.",
      },
      {
        title: "Lighting",
        text: "Bedside and reading lamps, cordless table lamps for suites, mirror lights and emergency torches. Confirm charging standards, dimming and spare bulbs.",
      },
    ],
  },
  {
    index: "02",
    title: "Commercial Kitchen & Bakery Equipment",
    intro:
      "The back-of-house engine of the property. Walk the kitchen consultant's layout with the menu in hand, confirm electrical, gas, water, drainage and extraction provisions, and phase deliveries around site readiness.",
    items: [
      {
        title: "Cooking ranges & hot kitchen",
        text: "Ranges, griddles, fryers, bratt pans, tandoor and steam cooking equipment sized to restaurant covers and banquet peaks.",
      },
      {
        title: "Combi, convection & bakery ovens",
        text: "Combi ovens for multi-mode production, convection ovens for hotel bakeries and pastries, and deck or rotary rack ovens where fresh bread and bakery volume justify them.",
      },
      {
        title: "Refrigeration & cold chain",
        text: "Walk-in chillers and freezers, reach-in and undercounter refrigeration, blast chillers, ice machines and cold-room shelving.",
      },
      {
        title: "Warewashing",
        text: "Hood-type or conveyor dishwashers, glasswashers, sinks, pre-rinse sprays, sorting tables and drying racks matched to covers and wash cycles.",
      },
      {
        title: "Food preparation & small equipment",
        text: "Prep tables, mixers, slicers, blenders, food processors, vacuum packers, scales, utensils and stainless-steel shelving.",
      },
    ],
  },
  {
    index: "03",
    title: "F&B Tabletop & Buffet Solutions",
    intro:
      "Tabletop and buffet items complete the guest-facing dining experience. Choose a coherent collection per outlet, then calculate par levels from seat count, turns, washing cycles and a breakage buffer.",
    items: [
      {
        title: "Chafing dishes & buffet display",
        text: "Chafing dishes, induction warmers, live counters, display risers, salad bars, dessert displays and buffet signage.",
      },
      {
        title: "Cutlery & flatware",
        text: "Table and dessert cutlery, serving spoons and tongs, steak knives and specialised pieces coordinated with the menu and outlet style.",
      },
      {
        title: "Glassware",
        text: "Water, wine, beer, cocktail and juice glassware. Consider durability, stacking and replacement availability for high-turnover venues.",
      },
      {
        title: "Serviceware & porcelain",
        text: "Dinner, side and bread plates, bowls, cups and saucers, serving platters and room-service trays.",
      },
      {
        title: "Cordless tabletop lamps",
        text: "Rechargeable table lamps for restaurants, bars and suites. Plan charging stations, spare units and dimming levels for ambience.",
      },
    ],
  },
  {
    index: "04",
    title: "Housekeeping & Laundry Systems",
    intro:
      "Housekeeping and laundry equipment keeps rooms turning and linen available. Plan service lifts, storage rooms, laundry workflows and charging points before specifying machine sizes.",
    items: [
      {
        title: "Housekeeping trolleys & carts",
        text: "Room attendant trolleys, maid carts, recyclable waste sorting carts, amenity carts and public-area cleaning trolleys.",
      },
      {
        title: "Floor care machines",
        text: "Scrubber driers for lobbies and banquet areas, sweepers for parking and driveways, single-disc machines for detail work and wet or dry vacuums for daily cleaning.",
      },
      {
        title: "Vacuum cleaners",
        text: "Dry vacuums for guestrooms and corridors, wet and dry vacuums for spills and service areas, and carpet extractors for upholstery and carpets.",
      },
      {
        title: "Linen carts & laundry handling",
        text: "Soiled and clean linen trolleys, sorting bins, ironing tables, garment rails and laundry baskets. Confirm cart widths against service lifts and doorways.",
      },
      {
        title: "Consumables & guest supplies",
        text: "Toiletries, tissues, slippers, shoe-shine kits, laundry bags, minibar consumables and housekeeping chemicals with par levels based on occupancy and reorder lead time.",
      },
    ],
  },
];

const PAR_NOTES = [
  {
    department: "Front Office & Guestrooms",
    itemGroup: "Kettle & beverage setups",
    basis: "One per room or suite plus a spare buffer",
    note: "Confirm plug and socket standard; coordinate trays and welcome amenities with housekeeping par levels.",
  },
  {
    department: "Front Office & Guestrooms",
    itemGroup: "Minibars",
    basis: "One per room or suite where specified",
    note: "Check ventilation, joinery dimensions, noise level and electrical load.",
  },
  {
    department: "Front Office",
    itemGroup: "Luggage carts",
    basis: "Based on keys, lobby peaks and bell-desk workflow",
    note: "Verify lobby clearance, lift size and storage location.",
  },
  {
    department: "Kitchen & Bakery",
    itemGroup: "Ovens & cooking equipment",
    basis: "Based on menu, covers and production peaks",
    note: "Lock electrical, gas, water, drainage and extraction requirements before ordering.",
  },
  {
    department: "F&B Tabletop",
    itemGroup: "Cutlery, glassware & porcelain",
    basis: "Covers per outlet × turns plus a breakage buffer",
    note: "Confirm washing cycle, replacement availability and outlet concept.",
  },
  {
    department: "F&B Buffet",
    itemGroup: "Chafing dishes & display",
    basis: "Based on live stations and buffet layout",
    note: "Confirm heating type — electric, induction or fuel — and counter dimensions.",
  },
  {
    department: "Housekeeping",
    itemGroup: "Floor care machines",
    basis: "Based on cleanable area, surface type and shift hours",
    note: "Choose walk-behind or ride-on after a site walk; plan charging and storage.",
  },
  {
    department: "Housekeeping & Laundry",
    itemGroup: "Linen & housekeeping carts",
    basis: "Based on room count, laundry cycle and linen par",
    note: "Check door and lift widths, and keep soiled and clean linen separated in service areas.",
  },
] as const;

const RESOURCE_LINKS = [
  {
    to: "/catalog/executive-business-deck-2026",
    eyebrow: "6-page overview",
    title: "Executive Business Deck 2026",
    description:
      "A six-slide executive overview of Aadi Enterprises: tableware and glassware, buffet and banquet, housekeeping and commercial laundry.",
    catalogue: {
      name: "Aadi Enterprises — Executive Business Deck 2026",
      slug: "executive-business-deck-2026",
    },
  },
  {
    to: "/catalog/hospitality-product-catalogue-2026",
    eyebrow: "7-page sourcing guide",
    title: "Complete Hospitality Solutions",
    description:
      "A seven-page sourcing guide across accommodation, front office, housekeeping, food and beverage, kitchens, banquet operations and laundry.",
    catalogue: {
      name: "Aadi Enterprises — Complete Hospitality Solutions",
      slug: "hospitality-product-catalogue-2026",
    },
  },
  {
    to: "/catalog/tramontina",
    eyebrow: "72-page brand catalogue",
    title: "Tramontina Hospitality Catalogue",
    description:
      "The complete Tramontina cookware, knives and utensils range for hotel and institutional kitchens, searchable by product code.",
    catalogue: {
      name: "Tramontina Hospitality Catalogue",
      slug: "tramontina",
    },
  },
  {
    to: "/contact",
    eyebrow: "Quote",
    title: "Request a consolidated BOQ quote",
    description:
      "Send your department-wise list or BOQ with quantities and delivery locations for a 24-hour consolidated quotation.",
  },
] as const;

const RELATED_LINKS = [
  {
    to: SOLUTION_PATHS.salva,
    eyebrow: "Bakery equipment",
    title: "Salva Bakery Equipment in India",
    description:
      "Commercial convection ovens, Sirocco rotary rack ovens, modular deck ovens, mixers and sheeters for hotel bakeries and patisseries.",
  },
  {
    to: SOLUTION_PATHS.karcher,
    eyebrow: "Cleaning & floor care",
    title: "Kärcher Commercial Cleaning Machines — Pune & Pan-India",
    description:
      "Scrubber driers, sweepers, NT wet and dry vacuums, carpet extractors and pressure washers for housekeeping and facility teams.",
  },
] as const;

function SolutionsHotelChecklistPage() {
  return (
    <div className="px sol">
      <SolutionHero
        breadcrumbs={[
          { label: "Home", to: "/" },
          { label: "Products", to: "/products" },
          { label: "Hotel Pre-Opening Checklist" },
        ]}
        eyebrow="Hotel OS&E · Pre-Opening Planning"
        title="Hotel Pre-Opening Equipment & OS&E Checklist for India & Resort Markets"
        lead="A practical, department-wise procurement checklist for hotel owners, general managers and procurement teams opening or renovating properties in India, Maldives and Sri Lanka."
        facts={[
          {
            label: "Scope",
            value: "Front office · kitchen · F&B · housekeeping",
          },
          { label: "Markets", value: "India · Maldives · Sri Lanka" },
          {
            label: "Support",
            value: "Single consolidated BOQ across brands",
          },
        ]}
        image={getAssetUrl("/images/solutions/guestroom-amenities.webp")}
        imageAlt="Housekeeping attendant preparing a hotel guestroom bed with fresh linen"
        imageCaption="Guestroom and OS&E setup · Aadi Enterprises"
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
                  source: "solutions_hotel_checklist",
                })
              }
            >
              Browse Catalogues
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <TrackedWhatsAppLink
              message="Hello Aadi Enterprises! I would like help with a hotel pre-opening equipment and OS&E BOQ."
              label="Hotel checklist hero WhatsApp quote"
              productContext="Hotel pre-opening OS&E checklist"
            >
              WhatsApp OS&E Team
            </TrackedWhatsAppLink>
          </>
        }
      />

      <section
        className="px-section px-section--alt"
        aria-labelledby="checklist-overview-title"
      >
        <div className="px-shell">
          <div className="px-section-head">
            <div>
              <p className="px-eyebrow">Pre-opening guide</p>
              <h2 id="checklist-overview-title" className="px-section-title">
                Plan every department before the first guest arrives
              </h2>
            </div>
            <p className="px-lead">
              Opening a hotel involves hundreds of line items across front
              office, food and beverage, kitchens, housekeeping and laundry.
              Locking the OS&E list late compresses shipping, installation and
              snagging into the final weeks before opening.
            </p>
          </div>
          <div className="sol-intro-copy">
            <p>
              This guide groups the main procurement blocks so owners, GMs and
              procurement managers can assign owners, collect sizes and
              quantities, and build a consolidated BOQ. Use it as a working
              checklist alongside your architect, interior designer, kitchen
              consultant and pre-opening team.
            </p>
            <p>
              Aadi Enterprises can review your list, suggest suitable models
              across brands and quote multiple categories together. We supply
              projects across India — including Pune, Mumbai and Goa — as well
              as Maldives and Sri Lanka, with 200+ active clients across
              hospitality, healthcare, corporate and institutional sectors.
            </p>
            <div className="sol-intro-links">
              <Link to="/contact" className="px-link">
                Send your BOQ for a quote
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link to="/catalogs" className="px-link">
                Browse hospitality catalogues
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="px-section" aria-labelledby="checklist-departments-title">
        <div className="px-shell">
          <div className="px-section-head">
            <div>
              <p className="px-eyebrow">Department checklist</p>
              <h2 id="checklist-departments-title" className="px-section-title">
                Four departments to plan before opening
              </h2>
            </div>
            <p className="px-lead">
              Work through each department with the relevant head of
              department, then consolidate quantities into one BOQ for
              multi-brand quoting.
            </p>
          </div>

          <div className="sol-dept-list">
            {DEPARTMENTS.map((department) => (
              <article className="sol-dept" key={department.index}>
                <div className="sol-dept-aside">
                  <p className="sol-category-index" aria-hidden="true">
                    {department.index}
                  </p>
                  <h2 className="sol-dept-title">{department.title}</h2>
                </div>
                <div className="sol-dept-body">
                  <p className="sol-copy">{department.intro}</p>
                  <div className="sol-item-grid">
                    {department.items.map((item) => (
                      <div className="sol-item" key={item.title}>
                        <h3 className="sol-item-title">{item.title}</h3>
                        <p className="sol-item-text">{item.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="px-section px-section--alt"
        aria-labelledby="par-table-title"
      >
        <div className="px-shell">
          <div className="px-section-head">
            <div>
              <p className="px-eyebrow">Quick procurement reference</p>
              <h2 id="par-table-title" className="px-section-title">
                Par Level &amp; Planning Notes
              </h2>
            </div>
            <p className="px-lead">
              Use these starting points to structure your BOQ, then confirm
              final par levels with your operator and housekeeping team.
            </p>
          </div>

          <p className="sol-table-hint">
            On smaller screens, swipe the table sideways to view all four
            columns.
          </p>
          <div
            className="sol-table-wrap"
            role="region"
            aria-label="Par Level & Planning Notes table"
            tabIndex={0}
          >
            <table className="sol-table" aria-labelledby="par-table-title">
              <thead>
                <tr>
                  <th scope="col">Department</th>
                  <th scope="col">Item group</th>
                  <th scope="col">Par level basis</th>
                  <th scope="col">Planning note</th>
                </tr>
              </thead>
              <tbody>
                {PAR_NOTES.map((row) => (
                  <tr key={`${row.department}-${row.itemGroup}`}>
                    <th scope="row">{row.department}</th>
                    <td>{row.itemGroup}</td>
                    <td>{row.basis}</td>
                    <td>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="sol-table-note">
            Par levels are planning starting points, not fixed standards.
            Final quantities depend on room count, outlet concept, occupancy
            forecast, laundry turnaround and replacement policy.
          </p>
        </div>
      </section>

      <section
        className="px-shell sol-links-section"
        aria-labelledby="checklist-catalogues-title"
      >
        <div className="px-section-head">
          <div>
            <p className="px-eyebrow">Catalogues &amp; quote</p>
            <h2 id="checklist-catalogues-title" className="px-section-title">
              2026 catalogue deck and consolidated BOQ
            </h2>
          </div>
          <p className="px-lead">
            Explore the 2026 decks for tabletop, buffet, housekeeping and
            kitchens, or send your BOQ directly to our team.
          </p>
        </div>
        <SolutionLinkGrid
          links={RESOURCE_LINKS}
          source="solutions_hotel_checklist"
        />
      </section>

      <SolutionFaqSection
        path={PATH}
        faqs={SOLUTION_FAQS[PATH]}
        eyebrow="Buyer questions"
        title="Hotel pre-opening procurement — frequently asked questions"
        intro="Timing OS&E orders, shipping to Goa, Mumbai, Maldives and Sri Lanka, consolidated multi-brand BOQs, and requesting the 2026 catalogue deck."
      />

      <section
        className="px-shell sol-links-section"
        aria-labelledby="checklist-related-title"
      >
        <div className="px-section-head">
          <div>
            <p className="px-eyebrow">Related buyer guides</p>
            <h2 id="checklist-related-title" className="px-section-title">
              Equipment guides for your new property
            </h2>
          </div>
        </div>
        <SolutionLinkGrid
          links={RELATED_LINKS}
          source="solutions_hotel_checklist"
        />
      </section>

      <SolutionCta
        title="Turn your pre-opening list into a consolidated quote."
        text="Send your department-wise BOQ or item list with quantities and delivery locations. Our Pune team will review specifications, suggest alternatives where needed and prepare a 24-hour quote."
        whatsappMessage="Hello Aadi Enterprises! I would like help with a hotel pre-opening equipment and OS&E BOQ."
        whatsappLabel="Hotel checklist closing WhatsApp quote"
        productContext="Hotel pre-opening OS&E checklist"
      />
    </div>
  );
}

export default SolutionsHotelChecklistPage;
