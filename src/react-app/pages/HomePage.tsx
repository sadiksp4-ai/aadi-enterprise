import { useEffect, useRef, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  type MotionProps,
} from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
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
import { StoryCards } from '../components/ui/story-card';
import { useIsMobileViewport } from '../lib/use-media-query';
import { usePrefersReducedMotion } from '../lib/use-reduced-motion';
import ZafferanoVideo from '../components/Home/ZafferanoVideo';
import KitchenShowroom3D from '../components/KitchenShowroom3D';
import { getCatalog } from '../data/catalogs';
import { trackCatalogueOpen } from '../lib/analytics';
import type { CatalogueGroupId } from '../data/catalogue.types';

/* Homepage Solutions showcase. Each item is a full-bleed photograph with
   a minimal category name and arrow link; the layout is asymmetric on
   desktop and tablet and single-column on mobile. Each card's `group` is a
   validated CatalogueGroupId, rendered through the `/products?group=` contract
   so a typo cannot silently open an unfiltered catalogue. */
interface SolutionCard {
  id: string;
  layout: string;
  title: string;
  group: CatalogueGroupId;
  image: string;
  alt: string;
}

const solutionsData: readonly SolutionCard[] = [
  {
    id: '01',
    layout: 'featured',
    title: 'Commercial Kitchen Solutions',
    group: 'kitchen',
    image: getAssetUrl('images/solutions/commercial-kitchen.webp'),
    alt: 'Professional commercial kitchen with stainless steel cooking ranges and refrigeration',
  },
  {
    id: '02',
    layout: 'fnb',
    title: 'Food & Beverage Service',
    group: 'fnb',
    image: getAssetUrl('images/solutions/food-beverage.webp'),
    alt: 'Premium tabletop, glassware and buffet presentation setup',
  },
  {
    id: '03',
    layout: 'housekeeping',
    title: 'Housekeeping & Floor Care',
    group: 'hk',
    image: getAssetUrl('images/solutions/housekeeping-scrubbers.webp'),
    alt: 'Commercial floor scrubbers and cleaning machines in a shopping mall',
  },
  {
    id: '04',
    layout: 'guest',
    title: 'Guest Room & In-Room Amenities',
    group: 'guest',
    image: getAssetUrl('images/solutions/guestroom-amenities.webp'),
    alt: 'Housekeeper preparing a premium hotel guest room',
  },
  {
    id: '05',
    layout: 'laundry',
    title: 'Commercial Laundry Solutions',
    group: 'laundry',
    image: getAssetUrl('images/solutions/commercial-laundry.webp'),
    alt: 'Commercial laundry machines for hospitality linen operations',
  },
  {
    id: '06',
    layout: 'banquet',
    title: 'Banquet Operations',
    /* No dedicated banquet group exists in CATALOGUE_GROUPS. The buffet and
       banquet display records in aadi-info.json live in fnb-service, so the
       card uses that real group rather than an invented `banquet` id. */
    group: 'fnb',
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

const partnerBrands = [
  { name: 'Tramontina', logo: 'assets/brands/tramontina.png' },
  { name: 'Zafferano', logo: 'assets/brands/zafferano-wordmark.png' },
  { name: 'Salva', logo: 'assets/brands/salva.png' },
  { name: 'Kärcher', logo: 'assets/brands/karcher.png' },
  { name: 'Shapes', logo: 'shapes.png' },
  { name: 'Paşabahçe', logo: 'assets/brands/pasabahce.png' },
  { name: 'Artevo', logo: 'new/brand_partners/Artevo_New.png' },
  { name: 'Dolphy', logo: 'assets/brands/dolphy.png' },
  { name: 'Winterhalter', logo: 'assets/brands/winterhalter.png' },
];

/* Mobile-only brand carousel input (<md viewport; desktop keeps the tile
   grid). Logos reuse the exact approved tile treatment via the tile
   variant. */
const partnerBrandTiles = partnerBrands.map((brand) => ({
  id: brand.name,
  title: brand.name,
  image: getAssetUrl(brand.logo),
  imageAlt: `${brand.name} logo`,
}));

/* Top-performing interactive catalogues surfaced directly below the hero.
   Labels follow the requested order; cover, page count and route come from
   the verified CATALOGS directory so no catalogue facts are duplicated. */
const FEATURED_CATALOGUE_LINKS = [
  { slug: 'company-profile-business-deck', label: 'Company Profile & Business Deck' },
  { slug: 'tramontina', label: 'Tramontina Hospitality Catalogue' },
  { slug: 'hospitality-product-catalogue-2026', label: 'Complete Hospitality Solutions' },
  { slug: 'executive-business-deck-2026', label: 'Executive Business Deck 2026' },
] as const;

const featuredCatalogues = FEATURED_CATALOGUE_LINKS.flatMap(({ slug, label }) => {
  const catalog = getCatalog(slug);
  return catalog
    ? [
        {
          slug,
          label,
          coverImage: catalog.coverImage,
          pageCount: catalog.pageCount,
        },
      ]
    : [];
});

const ICON_PROPS = { size: 24, strokeWidth: 1.5 } as const;

/* Hallmark 10a/11/62-safe motion vocabulary for the homepage.
   Everything below animates only `opacity` and `transform`, the reveal
   start state is skipped when the observer is unavailable or the visitor
   asked for reduced motion, and tiles lift their container — never the
   image — by 4px. */
const REVEAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const canObserveViewport =
  typeof window !== 'undefined' && 'IntersectionObserver' in window;

/**
 * Staggered entrance for a single element. Falls back to a visible rest
 * state when the browser has no IntersectionObserver or reduced motion is
 * requested, so no content can be stranded at opacity 0.
 */
function getRevealProps(
  index: number,
  reduceMotion: boolean,
  distance = 22
): MotionProps {
  if (reduceMotion || !canObserveViewport) {
    return { initial: false };
  }

  return {
    initial: { opacity: 0, y: distance },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: {
      duration: 0.7,
      ease: REVEAL_EASE,
      delay: Math.min(index, 6) * 0.06,
    },
  };
}

/** 1px teal rule that draws itself in as the section arrives. */
function FeatureEyebrow({ children }: { children: ReactNode }) {
  const reduceMotion = usePrefersReducedMotion();

  return (
    <p className="hx-eyebrow hx-eyebrow--draw">
      <motion.span
        className="hx-eyebrow-line"
        aria-hidden="true"
        initial={reduceMotion ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.9, ease: REVEAL_EASE }}
      />
      {children}
    </p>
  );
}

/**
 * Subtle opposing scroll parallax for a split-layout column. The range is
 * intentionally small (about 20px) so layout, spacing and reading position
 * stay untouched; `strength` flips the direction between media and copy.
 */
function ParallaxColumn({
  className,
  strength = 1,
  children,
}: {
  className: string;
  strength?: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [18 * strength, -18 * strength]);

  return (
    <motion.div
      ref={ref}
      className={className}
      style={reduceMotion ? undefined : { y }}
    >
      {children}
    </motion.div>
  );
}

function HomePage() {
  const navigate = useNavigate();
  const whatsappUrl = getWhatsAppUrl(getGeneralEnquiryMessage());
  const isMobileViewport = useIsMobileViewport();
  const prefersReducedMotion = usePrefersReducedMotion();
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const heroRef = useRef<HTMLElement>(null);

  /* Page-wide reading progress (2px teal hairline, spring-smoothed). */
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 40,
    mass: 0.6,
  });

  /* Hero depth: the footage drifts slower than the page while the hero
     scrolls away. The section height and text alignment are untouched. */
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroMediaY = useTransform(heroScrollProgress, [0, 1], [0, 72]);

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
    <div className="hx bg-background text-foreground">
      <motion.div
        className="hx-progress"
        style={{
          scaleX: prefersReducedMotion ? scrollYProgress : progress,
        }}
        aria-hidden="true"
      />

      {/* Cinematic hero */}
      <section
        ref={heroRef}
        className="hx-hero"
        aria-label="Aadi Enterprises hospitality solutions"
      >
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <motion.div
            className="hx-hero-media-layer"
            style={prefersReducedMotion ? undefined : { y: heroMediaY }}
          >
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
          </motion.div>
        </div>
        <div className="hx-hero-inner">
          <div className="hx-hero-copy">
            <h1 className="hx-hero-title">
              Everything for exceptional hospitality.
            </h1>
            <div className="hx-hero-actions">
              <MagneticCTA type="button" onClick={() => navigate('/contact')}>
                Request a 24-Hour Quote
                <ArrowRight size={20} aria-hidden="true" />
              </MagneticCTA>
              <MagneticCTA
                type="button"
                variant="outline"
                onClick={() => navigate('/catalogs')}
              >
                Explore Catalogues
                <ArrowRight size={20} aria-hidden="true" />
              </MagneticCTA>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip — verified reach and partnership facts */}
      <section className="hx-trust" aria-label="Aadi Enterprises reach and partnerships">
        <div className="hx-trust-inner">
          <span>200+ Active Clients</span>
          <span className="hx-trust-dot" aria-hidden="true">•</span>
          <span>India, Maldives &amp; Sri Lanka</span>
          <span className="hx-trust-dot" aria-hidden="true">•</span>
          <span>Authorized Partner for Leading Global Hospitality Brands</span>
        </div>
      </section>

      {/* Featured interactive catalogues — immediate deep links */}
      <section
        className="hx-catalogues"
        aria-labelledby="hx-catalogues-title"
      >
        <div className="hx-catalogues-inner">
          <header className="hx-catalogues-head">
            <h2 id="hx-catalogues-title" className="hx-catalogues-title">
              Featured Interactive Catalogues
            </h2>
            <Link to="/catalogs" className="hx-catalogues-all">
              All catalogues
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </header>
          <ul className="hx-catalogue-row">
            {featuredCatalogues.map((catalog, index) => (
              <motion.li
                key={catalog.slug}
                data-hx-reveal
                {...getRevealProps(index, prefersReducedMotion, 14)}
              >
                <Link
                  to={`/catalog/${catalog.slug}`}
                  className="hx-catalogue-card"
                  aria-label={`Open ${catalog.label}`}
                  onClick={() =>
                    trackCatalogueOpen({
                      catalogue: catalog.label,
                      catalogueSlug: catalog.slug,
                      label: 'Homepage featured catalogue',
                      source: 'homepage',
                    })
                  }
                >
                  <span className="hx-catalogue-cover">
                    <img
                      src={getAssetUrl(catalog.coverImage)}
                      alt={`Cover of ${catalog.label}`}
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <span className="hx-catalogue-copy">
                    <span className="hx-catalogue-title">{catalog.label}</span>
                    <span className="hx-catalogue-meta">
                      {catalog.pageCount} pages · Open catalogue
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </span>
                  </span>
                </Link>
              </motion.li>
            ))}
          </ul>
        </div>
      </section>

      {/* Solutions showcase — image-led editorial grid */}
      <section
        className="hx-solutions"
        aria-labelledby="hx-solutions-title"
      >
        <div className="hx-solutions-inner">
          <header className="hx-solutions-head">
            <div className="hx-solutions-heading">
              <p className="hx-solutions-eyebrow">SOLUTIONS</p>
              <h2 id="hx-solutions-title" className="hx-solutions-title">
                <span className="hx-solutions-title-line">Hospitality,</span>{' '}
                <span className="hx-solutions-title-line">
                  Thoughtfully Equipped.
                </span>
              </h2>
            </div>
            <p className="hx-solutions-subtitle">
              Professional equipment and solutions for every hospitality
              environment.
            </p>
          </header>
          <ul className="hx-solutions-grid">
            {solutionsData.map((solution, index) => (
              <motion.li
                key={solution.id}
                className={`hx-solution-card hx-solution-card--${solution.layout}`}
                data-hx-reveal
                {...getRevealProps(index, prefersReducedMotion)}
              >
                <Link
                  to={`/products?group=${solution.group}`}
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
                  </div>
                  <div className="hx-solution-scrim" aria-hidden="true" />
                  <div className="hx-solution-content">
                    <h3 className="hx-solution-title">{solution.title}</h3>
                    <span className="hx-solution-arrow" aria-hidden="true">
                      <ArrowUpRight size={22} strokeWidth={1.75} />
                    </span>
                  </div>
                </Link>
              </motion.li>
            ))}
          </ul>
        </div>
      </section>

      {/* Interactive 3D commercial kitchen showroom */}
      <KitchenShowroom3D />

      {/* Featured Zafferano — large image-led split layout */}
      <section
        className="hx-feature"
        aria-labelledby="hx-feature-title"
      >
        <div className="hx-feature-inner">
          <ParallaxColumn className="hx-feature-media" strength={1.15}>
            <ZafferanoVideo />
          </ParallaxColumn>
          <ParallaxColumn className="hx-feature-copy" strength={-0.65}>
            <FeatureEyebrow>Featured</FeatureEyebrow>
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
          </ParallaxColumn>
        </div>
      </section>

      {/* Tramontina interactive catalogue */}
      <section
        className="hx-feature"
        aria-labelledby="hx-catalog-title"
      >
        <div className="hx-feature-inner">
          <ParallaxColumn className="hx-feature-media" strength={1.15}>
            <img
              src={getAssetUrl('catalogue-heroes/aadi-tramontina-cookware-catalogue-hero.webp')}
              alt="Aadi Enterprises and Tramontina professional cookware collection"
              width={1200}
              height={900}
              loading="lazy"
              decoding="async"
            />
          </ParallaxColumn>
          <ParallaxColumn className="hx-feature-copy" strength={-0.65}>
            <FeatureEyebrow>Tramontina · May 2026</FeatureEyebrow>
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
          </ParallaxColumn>
        </div>
      </section>

      {/* Corporate Facility & Workplace Solutions interactive catalogue */}
      <section
        className="hx-feature hx-feature--reverse"
        aria-labelledby="hx-corporate-catalog-title"
      >
        <div className="hx-feature-inner">
          <div className="hx-feature-media hx-feature-media--wide">
            <img
              src={getAssetUrl('/catalogs/corporate-facility-solutions/pages/page-001.webp')}
              alt="Cover of the Aadi Enterprises Corporate Facility & Workplace Solutions catalogue"
              width={2866}
              height={1600}
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="hx-feature-copy">
            <p className="hx-eyebrow">Corporate &amp; Facility · 26 pages</p>
            <h2 id="hx-corporate-catalog-title" className="hx-feature-title">
              Corporate Facility &amp; Workplace Solutions
            </h2>
            <p className="hx-feature-text">
              From entrance to employee experience — smart pantry, office dining, advanced
              cooking, housekeeping, access equipment and cost efficiency in one brochure.
            </p>
            <MagneticCTA
              type="button"
              onClick={() => navigate('/catalog/corporate-facility-solutions')}
            >
              View Interactive Catalogue
              <ArrowRight size={20} aria-hidden="true" />
            </MagneticCTA>
          </div>
        </div>
      </section>

      {/* Executive Business Deck interactive catalogue */}
      <section
        className="hx-feature"
        aria-labelledby="hx-executive-catalog-title"
      >
        <div className="hx-feature-inner">
          <div className="hx-feature-media hx-feature-media--wide">
            <img
              src={getAssetUrl('/catalogs/executive-business-deck-2026/pages/page-001.webp')}
              alt="Cover of the Aadi Enterprises Executive Business Deck 2026"
              width={1960}
              height={1103}
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="hx-feature-copy">
            <p className="hx-eyebrow">Executive Business Deck · 2026</p>
            <h2 id="hx-executive-catalog-title" className="hx-feature-title">
              Executive Business Deck 2026
            </h2>
            <p className="hx-feature-text">
              Six slides that tell the Aadi story — hospitality solutions across tableware,
              buffet, housekeeping and commercial laundry, backed by the brands we represent.
            </p>
            <MagneticCTA
              type="button"
              onClick={() => navigate('/catalog/executive-business-deck-2026')}
            >
              View Interactive Deck
              <ArrowRight size={20} aria-hidden="true" />
            </MagneticCTA>
          </div>
        </div>
      </section>

      {/* Complete Hospitality Solutions interactive catalogue */}
      <section
        className="hx-feature hx-feature--reverse"
        aria-labelledby="hx-hospitality-catalog-title"
      >
        <div className="hx-feature-inner">
          <div className="hx-feature-media hx-feature-media--wide">
            <img
              src={getAssetUrl('/catalogs/hospitality-product-catalogue-2026/pages/page-001.webp')}
              alt="Cover of the Aadi Enterprises Complete Hospitality Solutions catalogue"
              width={1755}
              height={1241}
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="hx-feature-copy">
            <p className="hx-eyebrow">Complete Hospitality Solutions · 7 pages</p>
            <h2 id="hx-hospitality-catalog-title" className="hx-feature-title">
              Complete Hospitality Solutions
            </h2>
            <p className="hx-feature-text">
              Your single sourcing partner for hotels, restaurants, cafés, banquets and resorts —
              accommodation, front office, housekeeping, F&amp;B, professional kitchens and
              laundry.
            </p>
            <MagneticCTA
              type="button"
              onClick={() => navigate('/catalog/hospitality-product-catalogue-2026')}
            >
              View Interactive Catalogue
              <ArrowRight size={20} aria-hidden="true" />
            </MagneticCTA>
          </div>
        </div>
      </section>

      {/* Capabilities — editorial layout */}
      <section
        className="hx-capabilities"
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
            {CAPABILITIES.map(({ icon: Icon, title, description }, index) => (
              <motion.li
                key={title}
                className="hx-capability group flex items-start gap-4 p-5"
                data-hx-reveal
                {...getRevealProps(index, prefersReducedMotion, 18)}
              >
                <span
                  className="hx-capability-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                  aria-hidden="true"
                >
                  <Icon {...ICON_PROPS} />
                </span>
                <div>
                  <h3 className="text-base font-medium text-foreground">{title}</h3>
                  <p className="text-sm text-[var(--ink-3)] mt-1 leading-relaxed">
                    {description}
                  </p>
                </div>
              </motion.li>
            ))}
          </ul>
        </div>
      </section>

      {/* Brand partners — unified monochrome tile grid */}
      <section
        className="hx-brands"
        aria-labelledby="hx-brands-title"
      >
        <div className="hx-brands-inner">
          <header className="hx-brands-head text-center">
            <span className="font-mono text-xs uppercase tracking-wider text-[var(--accent-bright)]">
              CURATED BRAND ECOSYSTEM
            </span>
            <h3
              id="hx-brands-title"
              className="text-3xl md:text-4xl font-light text-foreground tracking-tight mt-1"
            >
              Premium Brands We Supply &amp; Support
            </h3>
            <p className="text-[var(--ink-3)] text-sm max-w-2xl mx-auto text-center mt-2 mb-10">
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
              {partnerBrands.map((brand, index) => (
                <motion.div
                  key={brand.name}
                  data-hx-reveal
                  {...getRevealProps(index, prefersReducedMotion, 14)}
                >
                  <div className="hx-brand-tile group">
                    <img
                      src={getAssetUrl(brand.logo)}
                      alt={brand.name}
                      className="max-h-10 sm:max-h-12 w-auto max-w-[85%] object-contain"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Instagram */}
      <InstagramFeed />

      {/* Contact CTA — deep petrol */}
      <section
        className="hx-cta"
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
