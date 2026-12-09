import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ClipboardList,
  Package,
  Wrench,
  HeartHandshake,
} from 'lucide-react';
import './HomePage.css';
import InstagramFeed from '../components/InstagramFeed/InstagramFeed';
import { getAssetUrl } from '../utils';
import {
  WHATSAPP_DISPLAY_NUMBER,
  getGeneralEnquiryMessage,
  getWhatsAppUrl,
} from '../utils/whatsapp';
import WhatsAppIcon from '../components/WhatsAppIcon';
import { MagneticCTA } from '../components/motion/MagneticCTA';
import { SpotlightCard } from '../components/ui/spotlight-card';
import { PeekCard } from '../components/ui/peek-card';
import { RevealCard } from '../components/ui/reveal-card';
import { StoryCards } from '../components/ui/story-card';
import { useIsMobileViewport } from '../lib/use-media-query';
import { usePrefersReducedMotion } from '../lib/use-reduced-motion';
import ZafferanoVideo from '../components/Home/ZafferanoVideo';
import KitchenShowroom3D from '../components/KitchenShowroom3D';
import catalog from '../../../aadi-info.json';

const solutionsData = [
  {
    id: '01',
    tag: 'CULINARY',
    title: 'Commercial Kitchen Solutions',
    desc: 'High-performance cooking ranges, refrigeration, combi ovens, and custom stainless prep stations.',
    href: '/products?group=kitchen',
    peekCategory: 'commercial-kitchen',
    image: getAssetUrl('images/solutions/commercial-kitchen.webp'),
    alt: 'Professional commercial kitchen with stainless steel equipment',
  },
  {
    id: '02',
    tag: 'DINING',
    title: 'Food & Beverage Service',
    desc: 'Porcelain tableware, premium glassware, cutlery, and modular buffet presentation systems.',
    href: '/products?group=fnb',
    peekCategory: 'fnb-service',
    image: getAssetUrl('images/solutions/food-beverage.webp'),
    alt: 'Premium tabletop and buffet presentation setup',
  },
  {
    id: '03',
    tag: 'HOUSEKEEPING',
    title: 'Housekeeping & Floor Care',
    desc: 'Commercial ride-on and walk-behind scrubbers, high-pressure washers, wet/dry vacuums, and janitorial carts.',
    href: '/products?group=hk',
    peekCategory: 'housekeeping-solutions',
    image: getAssetUrl('images/solutions/housekeeping-scrubbers.webp'),
    alt: 'Commercial floor scrubbers and cleaning machines in a shopping mall',
  },
  {
    id: '04',
    tag: 'GUEST ROOMS',
    title: 'Guest Room & In-Room Amenities',
    desc: 'Designer hospitality lighting, in-room safes, kettles, minibar units, and premium guest accessories.',
    href: '/products?group=guest',
    peekCategory: 'in-room-amenities',
    image: getAssetUrl('images/solutions/guestroom-amenities.webp'),
    alt: 'Housekeeper preparing a premium hotel guest room',
  },
  {
    id: '05',
    tag: 'LAUNDRY',
    title: 'Commercial Laundry Solutions',
    desc: 'Industrial washers, dryers, ironers, and complete linen care systems for high-throughput operations.',
    href: '/products?group=laundry',
    peekCategory: 'laundry-solutions',
    image: getAssetUrl('images/solutions/commercial-laundry.webp'),
    alt: 'Commercial laundry solutions for hospitality linen operations',
  },
  {
    id: '06',
    tag: 'BANQUET',
    title: 'Banquet Operations',
    desc: 'Mobile buffet stations, display risers, chafing dishes, and event service equipment for seamless delivery.',
    href: '/products?group=fnb',
    peekCategory: 'fnb-service',
    image: getAssetUrl('images/solutions/banquet-operations.webp'),
    alt: 'Banquet display risers and food presentation equipment',
  },
];

const CAPABILITIES = [
  {
    icon: ClipboardList,
    title: 'Consulting & Planning',
    description: 'Layout planning and equipment sizing for new and existing properties.',
  },
  {
    icon: Package,
    title: 'Product Sourcing',
    description: 'Equipment and tableware sourced from global hospitality brands.',
  },
  {
    icon: Wrench,
    title: 'Installation & Commissioning',
    description: 'Professional on-site installation and commissioning support.',
  },
  {
    icon: HeartHandshake,
    title: 'After-Sales Support',
    description: 'Reliable service to keep operations running smoothly.',
  },
];

const caseStudies = [
  {
    id: 'cs-01',
    client: '5-Star Business Hotel & Convention Centre',
    location: 'Pune, Maharashtra',
    category: 'Turnkey Kitchen & Cold Storage',
    title: 'High-Volume Main Kitchen & Cold Room Execution',
    description:
      'End-to-end AutoCAD workflow design, stainless steel custom cooking ranges, combi steamers, and modular cold room integration for a 600-cover simultaneous banquet facility.',
    specs: [
      'Custom 304 SS Worktables & Hoods',
      'Modular Walk-In Cold Room',
      'Combi Ovens & Fryer Batteries',
    ],
    image: getAssetUrl('images/installations/convention-centre-kitchen.webp'),
    alt: 'Stainless steel commercial kitchen with cooking ranges, ovens and prep stations',
  },
  {
    id: 'cs-02',
    client: 'Luxury Shopping & Entertainment Mall',
    location: 'Pune MIDC / Wakad',
    category: 'Mechanized Housekeeping Fleet',
    title: 'Automated Facility Cleaning Fleet Deployment',
    description:
      'Supply and AMC commissioning of Kärcher ride-on scrubber-driers and industrial wet/dry vacuum fleets covering 1.2M sq. ft. of commercial floor space.',
    specs: [
      'Ride-on Floor Scrubbers',
      'Walk-Behind Scrubbers',
      'Preventive Maintenance SLA',
    ],
    image: getAssetUrl('images/installations/mall-cleaning-fleet.webp'),
    alt: 'Fleet of ride-on scrubbers and wet/dry vacuums deployed in a shopping mall',
  },
  {
    id: 'cs-03',
    client: 'Premium Fine-Dining & Rooftop Lounge',
    location: 'Koregaon Park, Pune',
    category: 'Tableware & Banquet Fit-Out',
    title: 'Artisanal Porcelain & Barware Curation',
    description:
      'Complete dining room tabletop package featuring Turkish fine porcelain, crystal lead-free glassware, and cordless architectural table lighting.',
    specs: [
      'Kütahya Porcelain Lines',
      'Curated Lead-Free Glassware',
      'Rechargeable Table Lamps',
    ],
    image: getAssetUrl('images/installations/fine-dining-tabletop.webp'),
    alt: 'Fine dining table setting with porcelain, glassware and silver cutlery',
  },
];

const partnerBrands = [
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

/* Range previews for the solution-card PeekCard hovers — read from the
   single product catalogue source (aadi-info.json), never duplicated. */
interface PeekCatalogBrand {
  name: string;
}

interface PeekCatalogCategory {
  id: string;
  title: string;
  brands: PeekCatalogBrand[];
}

const peekCatalog = (
  catalog as { productCategories: PeekCatalogCategory[] }
).productCategories;

const peekCategoryById = new Map(
  peekCatalog.map((category) => [category.id, category])
);

/* Mobile-only brand carousel input (<md viewport; desktop keeps the tile
   grid). Logos reuse the exact approved tile treatment via the tile
   variant. */
const partnerBrandTiles = partnerBrands.map((brand) => ({
  id: brand.name,
  title: brand.name,
  image: getAssetUrl(brand.logo),
  imageAlt: `${brand.name} logo`,
}));

const ICON_PROPS = { size: 24, strokeWidth: 1.5 } as const;

function HomePage() {
  const navigate = useNavigate();
  const whatsappUrl = getWhatsAppUrl(getGeneralEnquiryMessage());
  const isMobileViewport = useIsMobileViewport();
  const prefersReducedMotion = usePrefersReducedMotion();
  const heroVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return;
    video.muted = true;

    if (prefersReducedMotion) {
      video.pause();
      return;
    }

    void video.play().catch(() => {
      // Poster remains if the browser blocks background playback.
    });
  }, [prefersReducedMotion]);

  return (
    <div
      className="hx bg-[#080808] text-white"
      style={{ backgroundColor: '#080808', color: '#ffffff' }}
    >
      {/* Cinematic hero */}
      <section
        className="hx-hero bg-[#080808] text-white"
        style={{ backgroundColor: '#080808', color: '#ffffff' }}
        aria-label="Aadi Enterprises hospitality solutions"
      >
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <video
            ref={heroVideoRef}
            autoPlay={!prefersReducedMotion}
            loop
            muted
            playsInline
            preload={prefersReducedMotion ? "none" : "auto"}
            className="h-full w-full object-cover"
            poster="/images/hero-fallback.jpg"
            aria-hidden="true"
          >
            <source src="/Videos/hero-hospitality.mp4" type="video/mp4" />
            {/* Fallback if folder was renamed to lowercase */}
            <source src="/videos/hero-hospitality.mp4" type="video/mp4" />
          </video>
          {/* Subtle cinematic overlay keeps the ivory headline legible while
              leaving the hospitality footage dominant. */}
          <div className="hx-hero-overlay" aria-hidden="true" />
        </div>
        <div className="hx-hero-inner">
          <div className="hx-hero-copy">
            <h1 className="hx-hero-title">
              Everything for exceptional hospitality.
            </h1>
            <div className="hx-hero-actions">
              <MagneticCTA type="button" onClick={() => navigate('/products')}>
                Explore Solutions
                <ArrowRight size={20} aria-hidden="true" />
              </MagneticCTA>
            </div>
          </div>
        </div>
      </section>

      {/* Solution areas */}
      <section
        className="hx-solutions bg-[#080808] text-white"
        style={{ backgroundColor: '#080808', color: '#ffffff' }}
        aria-labelledby="hx-solutions-title"
      >
        <div className="hx-solutions-inner">
          <header className="hx-solutions-head">
            <p className="hx-solutions-eyebrow">SOLUTIONS</p>
            <h2 id="hx-solutions-title" className="hx-solutions-title">
              Complete Solutions to Equip Your Hospitality Property
            </h2>
            <p className="hx-solutions-subtitle">
              From high-volume commercial kitchens to guest room comfort, explore our
              end-to-end equipment, tableware, and facility care lines.
            </p>
          </header>
          <ul className="hx-solutions-grid">
            {solutionsData.map((solution) => (
              <li
                key={solution.id}
                className="hx-solution-card bg-[#121214] text-white border border-white/10"
                style={{ backgroundColor: '#121214', color: '#ffffff' }}
              >
                {/* EasyUI spotlight: cursor-following border illumination.
                    Visuals stay on the approved .hx-solution-link below —
                    the wrapper is fully transparent (EasyUI hexes overridden). */}
                <SpotlightCard
                  className="h-full rounded-[0.35rem] border-transparent bg-transparent p-0 hover:border-transparent overflow-visible"
                >
                  <Link
                    to={solution.href}
                    className="hx-solution-link"
                    aria-label={`Explore ${solution.title}`}
                  >
                    <div className="hx-solution-media">
                      <img
                        src={solution.image}
                        alt={solution.alt}
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="hx-solution-meta" aria-hidden="true">
                        <span className="hx-solution-id">{solution.id}</span>
                        <span className="hx-solution-tag">{solution.tag}</span>
                      </div>
                    </div>
                    <div className="hx-solution-body">
                      <h3 className="hx-solution-title">{solution.title}</h3>
                      <p className="hx-solution-text">{solution.desc}</p>
                      {/* EasyUI peek: hover/focus preview of the range behind
                          this card. Clicks still navigate through the link. */}
                      <PeekCard
                        className="mt-auto"
                        renderContent={() => {
                          const category = peekCategoryById.get(
                            solution.peekCategory
                          );
                          const brands = category?.brands ?? [];
                          return (
                            <div className="space-y-2.5">
                              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-text-muted">
                                Range preview
                              </p>
                              <p className="text-sm font-medium text-foreground">
                                {category?.title ?? solution.title}
                              </p>
                              {brands.length > 0 && (
                                <ul className="space-y-1.5">
                                  {brands.slice(0, 4).map((brand) => (
                                    <li
                                      key={brand.name}
                                      className="flex items-center gap-2 text-xs text-text-secondary"
                                    >
                                      <span
                                        className="h-1 w-1 rounded-full bg-accent"
                                        aria-hidden="true"
                                      />
                                      {brand.name}
                                    </li>
                                  ))}
                                </ul>
                              )}
                              {brands.length > 4 && (
                                <p className="text-[11px] text-text-muted">
                                  + {brands.length - 4} more in this range
                                </p>
                              )}
                            </div>
                          );
                        }}
                      >
                        <span className="hx-solution-cta" aria-hidden="true">
                          Explore Solutions
                          <ArrowRight size={15} />
                        </span>
                      </PeekCard>
                    </div>
                  </Link>
                </SpotlightCard>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Interactive 3D commercial kitchen showroom */}
      <KitchenShowroom3D />

      {/* Featured Zafferano — large image-led split layout */}
      <section
        className="hx-feature bg-[#080808] text-white"
        style={{ backgroundColor: '#080808', color: '#ffffff' }}
        aria-labelledby="hx-feature-title"
      >
        <div className="hx-feature-inner">
          <div className="hx-feature-media">
            <ZafferanoVideo />
          </div>
          <div className="hx-feature-copy">
            <p className="hx-eyebrow">Featured</p>
            <h2 id="hx-feature-title" className="hx-feature-title">
              Zafferano — Designed for Hospitality
            </h2>
            <p className="hx-feature-text">
              Cordless, rechargeable and made to move. Zafferano portable lamps bring
              adaptable colour and warmth to restaurant tables, hotel rooms and lounges.
            </p>
            <MagneticCTA
              type="button"
              onClick={() => navigate('/products?group=guest')}
            >
              Explore Tabletop Lighting
              <ArrowRight size={20} aria-hidden="true" />
            </MagneticCTA>
          </div>
        </div>
      </section>

      {/* Tramontina interactive catalogue */}
      <section
        className="hx-feature bg-[#080808] text-white"
        style={{ backgroundColor: '#080808', color: '#ffffff' }}
        aria-labelledby="hx-catalog-title"
      >
        <div className="hx-feature-inner">
          <div className="hx-feature-media">
            <img
              src={getAssetUrl('catalogue-heroes/aadi-tramontina-cookware-catalogue-hero.webp')}
              alt="Aadi Enterprises and Tramontina professional cookware collection"
              width={1200}
              height={900}
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="hx-feature-copy">
            <p className="hx-eyebrow">Tramontina · May 2026</p>
            <h2 id="hx-catalog-title" className="hx-feature-title">
              Tramontina Hospitality Catalogue
            </h2>
            <p className="hx-feature-text">
              Browse the full cookware, knives and utensils range page by page. Search by
              product code and enquire on WhatsApp from any page.
            </p>
            <MagneticCTA type="button" onClick={() => navigate('/catalog/tramontina')}>
              View Interactive Catalogue
              <ArrowRight size={20} aria-hidden="true" />
            </MagneticCTA>
          </div>
        </div>
      </section>

      {/* Capabilities — editorial layout */}
      <section
        className="hx-capabilities bg-[#080808] text-white"
        style={{ backgroundColor: '#080808', color: '#ffffff' }}
        aria-labelledby="hx-capabilities-title"
      >
        <div className="hx-section-inner">
          <div className="hx-capabilities-intro">
            <p className="hx-eyebrow">How we work</p>
            <h2 id="hx-capabilities-title" className="hx-section-title">
              One partner. Multiple hospitality solutions.
            </h2>
            <p className="hx-section-text">
              From planning to post-sales support, we help properties source, install and
              maintain the right equipment across every operational area.
            </p>
          </div>
          <ul className="hx-capabilities-list">
            {CAPABILITIES.map(({ icon: Icon, title, description }) => (
              <li
                key={title}
                className="hx-capability group flex items-start gap-4 p-5 rounded-xl border border-white/10 bg-[#121214] transition-all duration-300 hover:border-teal-500/30 hover:bg-[#1a1a1e]"
                style={{ backgroundColor: '#121214', color: '#ffffff' }}
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-teal-500/20 bg-teal-500/10 text-teal-400"
                  aria-hidden="true"
                >
                  <Icon {...ICON_PROPS} />
                </span>
                <div>
                  <h3 className="text-base font-medium text-white">{title}</h3>
                  <p className="text-sm text-zinc-400 mt-1 leading-relaxed">
                    {description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Case studies — balanced B2B installation grid */}
      <section
        className="hx-cases bg-[#080808] text-white"
        style={{ backgroundColor: '#080808', color: '#ffffff' }}
        aria-labelledby="hx-cases-title"
      >
        <div className="hx-cases-inner">
          <header className="hx-cases-head">
            <p className="hx-cases-eyebrow">PROVEN FIT-OUTS</p>
            <h2 id="hx-cases-title" className="hx-cases-title">
              Recent Hospitality &amp; Commercial Installations
            </h2>
            <p className="hx-cases-subtitle">
              Explore real turnkey commercial kitchen deployments, automated housekeeping
              fleets, and banquet fit-outs delivered across leading hospitality properties.
            </p>
          </header>

          <div className="hx-cases-grid">
            {caseStudies.map((project) => (
              /* EasyUI reveal: gentle 6° hover tilt with an ivory glare.
                 The approved .hx-case-card visuals stay on the article —
                 the motion wrapper is fully transparent (hexes overridden). */
              <RevealCard
                key={project.id}
                maxTilt={6}
                className="h-full rounded-md border-transparent bg-transparent p-0 hover:border-transparent"
              >
                <article
                  className="hx-case-card bg-[#121214] text-white border border-white/10"
                  style={{ backgroundColor: '#121214', color: '#ffffff' }}
                >
                  <div className="hx-case-media">
                    <img
                      src={project.image}
                      alt={project.alt}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="hx-case-badge">{project.category}</span>
                  </div>
                  <p className="hx-case-meta">
                    <span className="hx-case-client">{project.client}</span>
                    {' · '}
                    <span className="hx-case-location">{project.location}</span>
                  </p>
                  <h3 className="hx-case-title">{project.title}</h3>
                  <p className="hx-case-text">{project.description}</p>
                  <ul className="hx-case-specs">
                    {project.specs.map((spec) => (
                      <li key={spec}>{spec}</li>
                    ))}
                  </ul>
                </article>
              </RevealCard>
            ))}
          </div>
        </div>
      </section>

      {/* Brand partners — unified monochrome tile grid */}
      <section
        className="hx-brands bg-[#080808] text-white"
        style={{ backgroundColor: '#080808', color: '#ffffff' }}
        aria-labelledby="hx-brands-title"
      >
        <div className="hx-brands-inner">
          <header className="hx-brands-head text-center">
            <span className="font-mono text-xs uppercase tracking-wider text-teal-400">
              CURATED BRAND ECOSYSTEM
            </span>
            <h3
              id="hx-brands-title"
              className="text-3xl md:text-4xl font-light text-white tracking-tight mt-1"
            >
              Premium Brands We Supply &amp; Support
            </h3>
            <p className="text-zinc-400 text-sm max-w-2xl mx-auto text-center mt-2 mb-10">
              Supplying industry-benchmark culinary equipment, fine porcelain, glassware,
              and commercial machinery from leading global manufacturers.
            </p>
          </header>
          {/* EasyUI story cards: mobile-only (<md) brand carousel in the
              approved tile treatment. Desktop keeps the unchanged grid. */}
          {isMobileViewport ? (
            <StoryCards
              variant="tile"
              itemLabel="Brand"
              title=""
              subtitle=""
              aria-label="Brand partners"
              enableWheelScroll={false}
              cards={partnerBrandTiles}
            />
          ) : (
            <div className="mx-auto grid max-w-5xl grid-cols-2 gap-4 sm:grid-cols-3 md:gap-6">
              {partnerBrands.map((brand) => (
                <div
                  key={brand.name}
                  className="group flex items-center justify-center p-4 rounded-xl bg-white shadow-sm border border-white/10 transition-all duration-300 hover:scale-[1.03] hover:shadow-lg hover:shadow-black/60 h-20 sm:h-24"
                >
                  <img
                    src={getAssetUrl(brand.logo)}
                    alt={brand.name}
                    className="max-h-10 sm:max-h-12 w-auto max-w-[85%] object-contain transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Instagram */}
      <InstagramFeed />

      {/* Contact CTA — deep petrol */}
      <section
        className="hx-cta bg-[#121214] text-white"
        style={{ backgroundColor: '#121214', color: '#ffffff' }}
        aria-labelledby="hx-cta-title"
      >
        <div className="hx-cta-inner">
          <h2 id="hx-cta-title" className="hx-cta-title">
            Ready to equip your property?
          </h2>
          <p className="hx-cta-text">
            Talk to our team about planning, sourcing and installing the right
            hospitality solutions.
          </p>
          <div className="hx-cta-actions">
            <MagneticCTA type="button" onClick={() => navigate('/contact')}>
              Request a Consultation
              <ArrowRight size={20} aria-hidden="true" />
            </MagneticCTA>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hx-btn hx-btn-outline"
            >
              <WhatsAppIcon size={20} />
              WhatsApp ({WHATSAPP_DISPLAY_NUMBER})
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
