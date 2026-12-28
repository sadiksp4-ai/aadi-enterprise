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

const PATH = SOLUTION_PATHS.karcher;

interface KarcherCategoryCopy {
  readonly index: string;
  readonly label: string;
  readonly title: string;
  readonly paragraphs: readonly string[];
  readonly points: readonly string[];
}

const KARCHER_CATEGORIES: readonly KarcherCategoryCopy[] = [
  {
    index: "01",
    label: "Lobbies, banquets & parking",
    title: "Scrubber Driers & Sweepers for Lobby, Banquet & Parking Upkeep",
    paragraphs: [
      "Scrubber driers and sweepers keep large public areas presentable while reducing manual mopping. Kärcher offers walk-behind and ride-on scrubber driers, battery-powered models, single-disc machines, walk-behind sweepers and autonomous cleaning robots.",
      "Models documented in our Kärcher range include the BR 30/4, BD 50/50 C Bp Classic and BD 90/160 R scrubber driers, the BDS 43/165 C Classic single-disc machine, the KM 70/20 C walk-behind sweeper and the KIRA B 50 cleaning robot.",
    ],
    points: [
      "Walk-behind scrubber driers for lobbies, corridors, banquet halls and dining areas",
      "Ride-on scrubber driers for large convention floors, malls and parking decks",
      "Walk-behind sweepers for forecourts, driveways and back-of-house areas",
      "Autonomous cleaning robots for scheduled overnight or low-traffic runs",
    ],
  },
  {
    index: "02",
    label: "Daily housekeeping",
    title: "Wet & Dry Commercial Vacuums — NT Series for Daily Housekeeping",
    paragraphs: [
      "The Kärcher NT series wet and dry vacuums are built for daily housekeeping and engineering tasks, handling dry dust, spills and wet debris in guestrooms, corridors, kitchens and service areas.",
      "Documented models include the NT 22/1 Ap L, NT 40/1 Ap L and NT 75/2 Tact² Me wet and dry vacuums, alongside dry vacuums such as the CV 38/2 Adv, battery-powered BVL 5/1 Bp and T 11/1 Classic HEPA Re!Plast.",
    ],
    points: [
      "NT 22/1 Ap L, NT 40/1 Ap L and NT 75/2 Tact² Me for wet and dry pickup",
      "Dry and battery-powered vacuums for guestrooms, corridors and public areas",
      "HEPA-filtered dry vacuum options for sensitive areas",
      "Match tank size, cable or battery setup to shift length and floor area",
    ],
  },
  {
    index: "03",
    label: "Carpets & upholstery",
    title: "Spray Extraction & Carpet Cleaners",
    paragraphs: [
      "Carpets and upholstered surfaces in guestrooms, banquet halls and lounges need deep cleaning between regular vacuuming. Kärcher spray extraction cleaners inject cleaning solution and extract it together with dissolved dirt, helping housekeeping teams maintain soft furnishings without taking them out of service for long.",
      "The Puzzi 8/1 and Puzzi 10/1 spray extraction cleaners are documented in our Kärcher range.",
    ],
    points: [
      "Puzzi 8/1 and Puzzi 10/1 for carpet and upholstery deep cleaning",
      "Suitable for guestroom carpets, runners, banquette seating and lounge chairs",
      "Pair with wet and dry vacuums for spot spills and high-traffic areas",
      "Confirm hose length, hand tools and accessory set for your room mix",
    ],
  },
  {
    index: "04",
    label: "Kitchen & exterior sanitation",
    title: "High-Pressure Washers & Steam Cleaners for Kitchen & Exterior Sanitation",
    paragraphs: [
      "Kärcher high-pressure washers and steam cleaners support kitchen deep cleans, bin and dock areas, exteriors and engineering maintenance. The documented Kärcher range includes cold-water HD models — HD 5/12 C, HD 8/18-4M, HD 10/25-4 S and HD 5/11 Cage — the hot-water HDS 10/21-4 M and the SG 4/4 steam cleaner.",
    ],
    points: [
      "Cold and hot-water pressure washers for kitchen and exterior cleaning",
      "Steam cleaning for grease, grout and detail work with low water use",
      "Consider hot water and steam where sanitisation and shift turnaround matter",
      "Confirm water supply, drainage and electrical requirements before ordering",
    ],
  },
];

const RESOURCE_LINKS = [
  {
    to: "/products/brand/karcher",
    eyebrow: "Brand page",
    title: "Kärcher products & ranges",
    description:
      "Explore the Kärcher ranges documented on our brand page, including floor scrubbers, sweepers, vacuums, carpet extractors and pressure washers.",
  },
  {
    to: "/partners",
    eyebrow: "Authorizations",
    title: "Authorized brand partnerships",
    description:
      "See the brand partnerships behind Aadi Enterprises, including Kärcher, Salva, Tramontina, Zafferano, Shapes and Origami.",
  },
  {
    to: "/catalog/corporate-facility-solutions",
    eyebrow: "Facility catalogue",
    title: "Corporate Facility & Workplace Solutions",
    description:
      "A 26-page walkthrough of workplace solutions covering pantry, office dining, housekeeping, access equipment and cost efficiency.",
    catalogue: {
      name: "Aadi Enterprises — Corporate Facility & Workplace Solutions",
      slug: "corporate-facility-solutions",
    },
  },
  {
    to: "/contact",
    eyebrow: "Quote",
    title: "Request a site-specific quote",
    description:
      "Share your floor plan, surface types, shift pattern and delivery location for a 24-hour quotation.",
  },
] as const;

const RELATED_LINKS = [
  {
    to: SOLUTION_PATHS.salva,
    eyebrow: "Bakery equipment",
    title: "Salva Bakery Equipment in India",
    description:
      "Commercial convection ovens, Sirocco rotary rack ovens, modular deck ovens, mixers and sheeters for hotels and bakeries.",
  },
  {
    to: SOLUTION_PATHS.hotelChecklist,
    eyebrow: "Hotel OS&E",
    title: "Hotel Pre-Opening Equipment & OS&E Checklist",
    description:
      "Department-wise procurement guide for guestrooms, commercial kitchens, F&B tabletop and housekeeping setup in India and resort markets.",
  },
] as const;

function SolutionsKarcherPage() {
  return (
    <div className="px sol">
      <SolutionHero
        breadcrumbs={[
          { label: "Home", to: "/" },
          { label: "Products", to: "/products" },
          { label: "Kärcher Cleaning Machines" },
        ]}
        eyebrow="Kärcher · Cleaning & Floor Care"
        title="Kärcher Commercial Cleaning Machines & Floor Care — Pune & Pan-India"
        lead="Aadi Enterprises is an authorized partner for Kärcher, supplying commercial cleaning machines and floor-care equipment to hotels, resorts, corporate campuses and hospitals from Pune across India, Maldives and Sri Lanka."
        facts={[
          { label: "Authorization", value: "Authorized Kärcher partner" },
          { label: "Base & dispatch", value: "Pune, Maharashtra · Pan-India" },
          {
            label: "Sectors",
            value: "Hotels · resorts · corporate campuses · hospitals",
          },
        ]}
        image={getAssetUrl("/images/installations/mall-cleaning-fleet.webp")}
        imageAlt="Fleet of Kärcher ride-on scrubbers and wet and dry vacuums deployed in a shopping mall"
        imageCaption="Mechanised housekeeping fleet · Aadi Enterprises installation"
        actions={
          <>
            <Link to="/contact" className="px-btn px-btn-primary">
              Request a 24-Hour Quote
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <TrackedWhatsAppLink
              message="Hello Aadi Enterprises! I would like a quote for Kärcher commercial cleaning machines for my property."
              label="Kärcher hero WhatsApp quote"
              productContext="Kärcher commercial cleaning machines"
            >
              WhatsApp Quote
            </TrackedWhatsAppLink>
            <Link to="/products/brand/karcher" className="px-btn px-btn-secondary">
              View Kärcher Range
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </>
        }
      />

      <section
        className="px-section px-section--alt"
        aria-labelledby="karcher-overview-title"
      >
        <div className="px-shell">
          <div className="px-section-head">
            <div>
              <p className="px-eyebrow">Authorized Kärcher partner</p>
              <h2 id="karcher-overview-title" className="px-section-title">
                Commercial cleaning machines for hotels, campuses and hospitals
              </h2>
            </div>
            <p className="px-lead">
              From a single lobby scrubber to a full housekeeping fleet, we
              help properties in Pune, across Maharashtra and pan-India select
              machines that match their floor areas, staffing and shift
              patterns.
            </p>
          </div>
          <div className="sol-intro-copy">
            <p>
              Aadi Enterprises supplies Kärcher commercial cleaning equipment
              for housekeeping, banquet, engineering and facility teams. Our
              team supports machine selection, quotation, delivery and
              after-sales coordination, drawing on Kärcher's range of scrubber
              driers and sweepers, wet and dry vacuums, spray extraction carpet
              cleaners, high-pressure washers and steam cleaners.
            </p>
            <p>
              Send us your floor area schedule or a walkthrough brief and we
              will shortlist suitable models, explain the differences between
              walk-behind, ride-on, battery and corded options, and prepare a
              24-hour quote for delivery in Pune or anywhere in India. We also
              support resort and hotel projects in Maldives and Sri Lanka.
            </p>
            <div className="sol-intro-links">
              <Link to="/products/brand/karcher" className="px-link">
                Explore the Kärcher brand page
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link
                to="/catalog/corporate-facility-solutions"
                className="px-link"
              >
                Corporate Facility Solutions catalogue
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

      <section className="px-section" aria-labelledby="karcher-range-title">
        <div className="px-shell">
          <div className="px-section-head">
            <div>
              <p className="px-eyebrow">Machine categories</p>
              <h2 id="karcher-range-title" className="px-section-title">
                Kärcher cleaning machines by application
              </h2>
            </div>
            <p className="px-lead">
              Four core groups cover public-area floor care, daily
              housekeeping, carpet maintenance and deep sanitation for kitchens
              and exteriors.
            </p>
          </div>

          <ol className="sol-category-list">
            {KARCHER_CATEGORIES.map((category) => (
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
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        className="px-shell sol-links-section"
        aria-labelledby="karcher-resources-title"
      >
        <div className="px-section-head">
          <div>
            <p className="px-eyebrow">Go deeper</p>
            <h2 id="karcher-resources-title" className="px-section-title">
              Kärcher range, facility catalogue and quotes
            </h2>
          </div>
          <p className="px-lead">
            Review the Kärcher range, open our facility solutions catalogue, or
            send your site details directly to our team.
          </p>
        </div>
        <SolutionLinkGrid links={RESOURCE_LINKS} source="solutions_karcher" />
      </section>

      <SolutionFaqSection
        path={PATH}
        faqs={SOLUTION_FAQS[PATH]}
        eyebrow="Buyer questions"
        title="Kärcher cleaning machines — frequently asked questions"
        intro="Answers on sizing scrubber driers, Pune and Maharashtra dispatch, pan-India and export supply, and requesting a site-specific recommendation."
      />

      <section
        className="px-shell sol-links-section"
        aria-labelledby="karcher-related-title"
      >
        <div className="px-section-head">
          <div>
            <p className="px-eyebrow">Related buyer guides</p>
            <h2 id="karcher-related-title" className="px-section-title">
              Equipping a wider hotel or bakery project?
            </h2>
          </div>
        </div>
        <SolutionLinkGrid links={RELATED_LINKS} source="solutions_karcher" />
      </section>

      <SolutionCta
        title="Get the right machine for your floors and shifts."
        text="Share your floor plan, surface types and cleaning schedule. Our Pune team will recommend suitable Kärcher models and prepare a 24-hour quote for Pune, Maharashtra or pan-India delivery."
        whatsappMessage="Hello Aadi Enterprises! I would like a quote for Kärcher commercial cleaning machines for my property."
        whatsappLabel="Kärcher closing WhatsApp quote"
        productContext="Kärcher commercial cleaning machines"
      />
    </div>
  );
}

export default SolutionsKarcherPage;
