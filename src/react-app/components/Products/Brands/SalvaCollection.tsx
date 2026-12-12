import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
} from "lucide-react";
import WhatsAppIcon from "../../WhatsAppIcon";
import Breadcrumbs from "../Breadcrumbs";
import Seo, { SITE_URL } from "../../Seo/Seo";
import {
  getSalvaEnquiryMessage,
  getWhatsAppUrl,
  WHATSAPP_DISPLAY_NUMBER,
} from "../../../utils/whatsapp";
import { usePrefersReducedMotion } from "../../../lib/use-reduced-motion";
import {
  EASE_OUT,
  SECTION_VIEWPORT,
  heroReveal,
  revealItem,
  sectionHeadVariants,
  staggerParent,
} from "../../../lib/catalogue-motion";
import {
  SALVA_CATEGORIES,
  SALVA_CATEGORY_COUNT,
  SALVA_MODEL_COUNT,
  SALVA_PRODUCTS,
  SALVA_SOURCE_COUNT,
  type SalvaCategory,
  type SalvaProduct,
} from "../../../data/brands/salva";
import "./SalvaCollection.css";

/* -------------------------------------------------------------------------
 * Fixed page copy — services restate the About page's stated capabilities.
 * ---------------------------------------------------------------------- */

const WHY_AADI = [
  {
    title: "Specification & layout guidance",
    copy: "Match oven, mixer, proofer and sheeter capacity to your menu, batch sizes and kitchen layout.",
  },
  {
    title: "Product sourcing",
    copy: "Salva equipment sourced alongside the wider hospitality range, from global hospitality brands.",
  },
  {
    title: "Installation & commissioning",
    copy: "Professional installation and commissioning support on site.",
  },
  {
    title: "After-sales support",
    copy: "Reliable after-sales service to keep the bakery or pastry operation running.",
  },
] as const;

const SALVA_SEO_TITLE =
  "Salva Bakery Equipment | Ovens, Mixers & Sheeters | Aadi Enterprises";
const SALVA_SEO_DESCRIPTION =
  "Verified Salva bakery equipment: modular deck ovens, planetary and spiral mixers, divider rounders, sheeters, retarder proofers and fermentation cabinets.";

/* -------------------------------------------------------------------------
 * Collection choreography
 *
 * The collection is the page's own scroll story: nine machines, numbered
 * 01–09, each one a snap point. The frame-level `scroll-snap-type` below is
 * only switched on while the collection is in view (see the effect in the
 * page component), so the hero, introduction and footer keep a completely
 * normal scroll. A nested scroller would have trapped the wheel inside the
 * collection, which the brief rules out.
 * ---------------------------------------------------------------------- */

const SALVA_PRODUCT_INDEX = new Map(
  SALVA_PRODUCTS.map((product, index) => [product.id, index] as const)
);

interface SalvaPlateMeta {
  /** Spec row that carries the plate's headline capacity metric. */
  readonly specLabel: string;
  /** Sheet number used in the plate header. */
  readonly sheet: string;
}

/* The three records whose source cut-outs leave the stage looking empty get a
   drafting plate behind (and a small annotation layer over) the photograph. */
const SALVA_PLATE_META: Partial<Record<string, SalvaPlateMeta>> = {
  "db-divider-rounder": { specLabel: "Hourly capacity", sheet: "05" },
  "l500-dough-sheeter": { specLabel: "Mat width", sheet: "06" },
  "ar-22": { specLabel: "Tray capacity", sheet: "09" },
};

/* -------------------------------------------------------------------------
 * Page
 * ---------------------------------------------------------------------- */

const SalvaCollection: React.FC = () => {
  const prefersReducedMotion = usePrefersReducedMotion();

  const collectionRef = useRef<HTMLElement | null>(null);
  const categoryListRef = useRef<HTMLUListElement | null>(null);
  const [collectionInView, setCollectionInView] = useState(false);
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [activeMachineIndex, setActiveMachineIndex] = useState(0);

  const brandWhatsApp = getWhatsAppUrl(
    getSalvaEnquiryMessage("bakery and pastry equipment")
  );

  const categoryCounts = useMemo(
    () =>
      SALVA_CATEGORIES.map((category) => ({
        id: category.id,
        name: category.shortName,
        models: category.products.reduce(
          (total, product) => total + product.variants.length,
          0
        ),
      })),
    []
  );

  const structuredData = useMemo(() => {
    const graph: Record<string, unknown>[] = [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: `${SITE_URL}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Products",
            item: `${SITE_URL}/products`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "Brands",
            item: `${SITE_URL}/products/brands`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: "Salva",
            item: `${SITE_URL}/products/brand/salva`,
          },
        ],
      },
      {
        "@type": "ItemList",
        name: "Salva bakery and pastry equipment",
        numberOfItems: SALVA_PRODUCTS.length,
        itemListElement: SALVA_PRODUCTS.map((product, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "Product",
            name: `Salva ${product.name}`,
            description: product.description,
            image: `${SITE_URL}${product.image.src}`,
            category:
              SALVA_CATEGORIES.find((category) => category.id === product.categoryId)
                ?.name ?? product.categoryId,
            brand: { "@type": "Brand", name: "Salva" },
            url: `${SITE_URL}/products/brand/salva#${product.id}`,
          },
        })),
      },
    ];

    return {
      "@context": "https://schema.org",
      "@graph": graph,
    };
  }, []);

  useEffect(() => {
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "salva-structured-data";
    script.textContent = JSON.stringify(structuredData);
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [structuredData]);

  /* Snap is scoped to the collection's lifetime in the viewport. The nearest
     scrollport is the document, so the flag lives on <html>; enabling it only
     while the collection is on screen leaves the hero, introduction and the
     closing sections scrolling exactly as before. */
  useEffect(() => {
    const section = collectionRef.current;
    if (!section) return;

    const root = document.documentElement;
    const desktop = window.matchMedia("(min-width: 1024px)");
    let inView = false;

    const sync = () => {
      setCollectionInView(inView);
      root.classList.toggle("salva-snap-on", inView && desktop.matches);
    };

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });

    observer.observe(section);
    desktop.addEventListener("change", sync);

    return () => {
      observer.disconnect();
      desktop.removeEventListener("change", sync);
      root.classList.remove("salva-snap-on");
    };
  }, []);

  /* Sticky category bar: whichever category crosses the middle of the
     viewport is the current one. The collection header counts as "All", so
     the overview state is reachable by scrolling as well as by the chip. */
  useEffect(() => {
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>(".salva-category")
    );
    const header = document.querySelector<HTMLElement>(".salva-collection-head");
    if (sections.length === 0) return;

    let headerHit = false;
    const hits = new Map<Element, boolean>();

    const observer = new IntersectionObserver(
      (entries) => {
        /* Several targets can cross the band during one programmatic scroll.
           Remember all of them, then let the collection header win so the
           overview state ("All") survives the jump. */
        for (const entry of entries) {
          if (entry.target === header) headerHit = entry.isIntersecting;
          else hits.set(entry.target, entry.isIntersecting);
        }

        if (headerHit) {
          setActiveCategoryId(null);
          return;
        }

        const visible = sections.filter((section) => hits.get(section));
        if (visible.length > 0) setActiveCategoryId(visible[0].id);
      },
      { rootMargin: "-22% 0px -70% 0px", threshold: 0 }
    );

    if (header) observer.observe(header);
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  /* Keep the current category visible inside the horizontally scrolling bar,
     especially on narrow screens where the row is wider than the viewport. */
  useEffect(() => {
    const list = categoryListRef.current;
    if (!list) return;
    const active = list.querySelector<HTMLElement>(".salva-cat-link.is-active");
    if (!active) return;

    const listRect = list.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    const overflowLeft = activeRect.left - listRect.left - 12;
    const overflowRight = activeRect.right - listRect.right + 12;
    const delta = overflowLeft < 0 ? overflowLeft : overflowRight > 0 ? overflowRight : 0;
    if (delta === 0) return;

    list.scrollBy({
      left: delta,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [activeCategoryId, prefersReducedMotion]);

  /* Jump rail: the machine block crossing the centre line is the active one. */
  useEffect(() => {
    const blocks = Array.from(
      document.querySelectorAll<HTMLElement>(".salva-snap-block")
    );
    if (blocks.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = Number(
            (entry.target as HTMLElement).dataset.machineIndex
          );
          if (Number.isFinite(index)) setActiveMachineIndex(index);
        }
      },
      { rootMargin: "-48% 0px -48% 0px", threshold: 0 }
    );

    blocks.forEach((block) => observer.observe(block));
    return () => observer.disconnect();
  }, []);

  const jumpToMachine = (index: number) => {
    const product = SALVA_PRODUCTS[index];
    if (!product) return;
    const target = document.getElementById(product.id);
    if (!target) return;

    /* Matches the snap rule: short desktop viewports align the card's top so
       its heading stays under the sticky bar, taller ones centre it. */
    const shortViewport = window.matchMedia(
      "(min-width: 1024px) and (max-height: 860px)"
    ).matches;

    target.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: shortViewport ? "start" : "center",
    });
    setActiveMachineIndex(index);
  };

  /* Anchor jumps land on a section heading, not on a machine centre. Pause
     snapping for that navigation and re-arm it on the next user scroll, so
     the heading is not dragged back under the sticky bar. */
  const pauseSnapForAnchor = () => {
    document.documentElement.classList.add("salva-snap-paused");
  };

  useEffect(() => {
    const resume = () =>
      document.documentElement.classList.remove("salva-snap-paused");

    window.addEventListener("wheel", resume, { passive: true });
    window.addEventListener("touchstart", resume, { passive: true });
    window.addEventListener("keydown", resume);

    return () => {
      window.removeEventListener("wheel", resume);
      window.removeEventListener("touchstart", resume);
      window.removeEventListener("keydown", resume);
      document.documentElement.classList.remove("salva-snap-paused");
    };
  }, []);

  const heroImage = SALVA_PRODUCTS[0].image;

  return (
    <div className="px salva">
      <Seo
        title={SALVA_SEO_TITLE}
        description={SALVA_SEO_DESCRIPTION}
        canonicalPath="/products/brand/salva"
        image={`${SITE_URL}${heroImage.src}`}
        imageAlt={heroImage.alt}
      />

      {/* A — Brand hero ---------------------------------------------------- */}
      <header className="salva-hero">
        <div className="px-shell">
          <Breadcrumbs
            items={[
              { label: "Home", to: "/" },
              { label: "Products", to: "/products" },
              { label: "Brands", to: "/products/brands" },
              { label: "Salva" },
            ]}
          />

          <div className="salva-hero-grid">
            <div className="salva-hero-copy">
              <motion.div
                className="salva-hero-brand"
                {...heroReveal(0.05, prefersReducedMotion)}
              >
                <img
                  src="/assets/brands/salva.png"
                  alt="Salva logo"
                  width={1020}
                  height={275}
                  decoding="async"
                />
                <span>Bakery &amp; pastry equipment</span>
              </motion.div>

              <motion.h1
                className="salva-hero-title"
                {...heroReveal(0.12, prefersReducedMotion)}
              >
                Salva bakery{" "}
                <span>equipment.</span>
              </motion.h1>

              <motion.p
                className="salva-hero-intro"
                {...heroReveal(0.2, prefersReducedMotion)}
              >
                Deck ovens, planetary and spiral mixers, divider rounders,
                sheeters, retarder proofers and fermentation cabinets,
                documented from nine official Salva datasheets.
              </motion.p>

              <motion.div
                className="px-hero-actions salva-hero-actions"
                {...heroReveal(0.28, prefersReducedMotion)}
              >
                <a href="#collection" className="px-btn px-btn-primary">
                  Explore the collection
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
                <a
                  href={brandWhatsApp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-btn px-btn-secondary"
                >
                  <WhatsAppIcon size={16} />
                  Enquire on WhatsApp
                </a>
              </motion.div>

              <motion.dl
                className="salva-hero-facts"
                variants={staggerParent}
                initial="hidden"
                animate="visible"
              >
                <motion.div variants={revealItem}>
                  <dt>Equipment categories</dt>
                  <dd>{SALVA_CATEGORY_COUNT}</dd>
                </motion.div>
                <motion.div variants={revealItem}>
                  <dt>Verified models</dt>
                  <dd>{SALVA_MODEL_COUNT}</dd>
                </motion.div>
                <motion.div variants={revealItem}>
                  <dt>Source datasheets</dt>
                  <dd>{SALVA_SOURCE_COUNT}</dd>
                </motion.div>
                <motion.div variants={revealItem}>
                  <dt>Manufacturing base</dt>
                  <dd className="salva-hero-fact-place">Lezo, Spain</dd>
                </motion.div>
              </motion.dl>
            </div>

            <motion.figure
              className="salva-hero-media"
              initial={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0.2 : 0.8,
                delay: prefersReducedMotion ? 0 : 0.22,
                ease: EASE_OUT,
              }}
            >
              <div className="salva-stage salva-stage--standard salva-stage--transparent">
                <img
                  src={heroImage.src}
                  srcSet={heroImage.srcSet}
                  sizes="(max-width: 767px) 92vw, 44vw"
                  alt={heroImage.alt}
                  width={heroImage.width}
                  height={heroImage.height}
                  loading="eager"
                  decoding="async"
                />
              </div>
              <figcaption className="salva-hero-caption">
                <span>E-3009 V3 S435</span>
                <span>Three E-20+V modules · 9 trays</span>
              </figcaption>
            </motion.figure>
          </div>
        </div>
      </header>

      {/* B — Verified introduction ---------------------------------------- */}
      <section
        className="px-section salva-intro"
        aria-labelledby="salva-intro-title"
      >
        <div className="px-shell salva-intro-grid">
          <motion.header
            variants={sectionHeadVariants}
            initial="hidden"
            whileInView="visible"
            viewport={SECTION_VIEWPORT}
          >
            <p className="px-eyebrow">Verified from source</p>
            <h2 id="salva-intro-title" className="px-section-title">
              Specified from the source.
            </h2>
          </motion.header>

          <motion.div
            className="salva-intro-copy"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: prefersReducedMotion ? 0.2 : 0.6, ease: EASE_OUT }}
          >
            <p>
              Every model on this page is checked against Salva's own datasheet.
              Model names, capacities, dimensions and electrical data are
              reproduced in their original units, with the source document and
              page recorded against each record.
            </p>
            <p>
              Where a datasheet is blank or internally inconsistent, the page
              says so rather than filling the gap. No prices, availability or
              delivery times are implied.
            </p>
            <ul className="salva-source-register" aria-label="Source register">
              <li>
                <span>{SALVA_CATEGORY_COUNT}</span> equipment categories
              </li>
              <li>
                <span>{SALVA_MODEL_COUNT}</span> model records
              </li>
              <li>
                <span>{SALVA_SOURCE_COUNT}</span> official datasheets
              </li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* C — Sticky category bar + D — Collection -------------------------- */}
      <div className="salva-zone">
        <nav
          className="salva-cat-nav"
          aria-label="Salva equipment categories"
        >
          <div className="px-shell salva-cat-nav-inner">
            <p className="salva-cat-nav-label">Jump to</p>
            <ul ref={categoryListRef}>
              <li>
                <a
                  href="#collection"
                  className={`salva-cat-link salva-cat-link--all${
                    activeCategoryId === null ? " is-active" : ""
                  }`}
                  aria-current={activeCategoryId === null ? "true" : undefined}
                  onClick={(event) => {
                    if (
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey
                    ) {
                      return;
                    }
                    pauseSnapForAnchor();
                    setActiveCategoryId(null);
                  }}
                >
                  <span>All</span>
                  <span className="salva-cat-count">{SALVA_MODEL_COUNT}</span>
                </a>
              </li>
              {categoryCounts.map((category, index) => {
                const isActive = activeCategoryId === category.id;
                return (
                  <li key={category.id}>
                    <a
                      href={`#${category.id}`}
                      className={`salva-cat-link${isActive ? " is-active" : ""}`}
                      aria-current={isActive ? "true" : undefined}
                      onClick={(event) => {
                        if (
                          event.metaKey ||
                          event.ctrlKey ||
                          event.shiftKey ||
                          event.altKey
                        ) {
                          return;
                        }
                        pauseSnapForAnchor();
                        setActiveCategoryId(category.id);
                      }}
                    >
                      <span className="salva-cat-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>{category.name}</span>
                      <span className="salva-cat-count">{category.models}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        <section
          id="collection"
          ref={collectionRef}
          className="salva-collection"
          aria-labelledby="salva-collection-title"
        >
          <div className="px-shell">
            <motion.header
              className="salva-collection-head"
              variants={sectionHeadVariants}
              initial="hidden"
              whileInView="visible"
              viewport={SECTION_VIEWPORT}
            >
              <div>
                <p className="px-eyebrow">Product collection</p>
                <h2 id="salva-collection-title" className="px-section-title">
                  The collection.
                </h2>
              </div>
              <p className="px-lead">
                Select a model to update its specification. Each record keeps the
                manufacturer's model code, dimensions and electrical data.
              </p>
            </motion.header>
          </div>

          {SALVA_CATEGORIES.map((category, categoryIndex) => (
            <CategoryBlock
              key={category.id}
              category={category}
              index={categoryIndex}
              prefersReducedMotion={prefersReducedMotion}
            />
          ))}
        </section>

        {/* Floating machine rail — a minimal index of the nine records. */}
        {collectionInView ? (
          <nav className="salva-rail" aria-label="Jump to a machine">
            <p className="salva-rail-title">Machines</p>
            <ol>
              {SALVA_PRODUCTS.map((product, index) => {
                const isActive = index === activeMachineIndex;
                return (
                  <li key={product.id}>
                    <button
                      type="button"
                      className={`salva-rail-btn${
                        isActive ? " is-active" : ""
                      }`}
                      aria-current={isActive ? "true" : undefined}
                      aria-label={`${String(index + 1).padStart(2, "0")}, ${
                        product.name
                      }`}
                      onClick={() => jumpToMachine(index)}
                    >
                      <span className="salva-rail-index">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : null}
      </div>

      {/* E — Why source Salva through Aadi --------------------------------- */}
      <section
        className="px-section px-section--alt salva-why"
        aria-labelledby="salva-why-title"
      >
        <div className="px-shell salva-why-grid">
          <motion.header
            variants={sectionHeadVariants}
            initial="hidden"
            whileInView="visible"
            viewport={SECTION_VIEWPORT}
          >
            <p className="px-eyebrow">Sourcing through Aadi</p>
            <h2 id="salva-why-title" className="px-section-title">
              Why source Salva through Aadi.
            </h2>
            <p className="px-lead salva-why-lead">
              Aadi Enterprises plans, sources and supports professional
              hospitality equipment. Salva adds a dedicated bakery and pastry
              range to that single-partner approach.
            </p>
          </motion.header>

          <motion.ol
            className="salva-why-list"
            variants={staggerParent}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
          >
            {WHY_AADI.map((item, index) => (
              <motion.li key={item.title} variants={revealItem}>
                <span className="salva-why-index">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.copy}</p>
                </div>
              </motion.li>
            ))}
          </motion.ol>
        </div>
      </section>

      {/* F — Final enquiry ------------------------------------------------- */}
      <section
        className="px-cta-section px-cta-section--alt salva-cta"
        aria-labelledby="salva-cta-title"
      >
        <div className="px-shell">
          <motion.div
            className="salva-cta-inner"
            variants={revealItem}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
          >
            <p className="px-eyebrow">Equipment enquiry</p>
            <h2 id="salva-cta-title" className="px-cta-title">
              Planning a bakery or pastry kitchen?
            </h2>
            <p className="px-cta-text">
              Tell us the models you are considering, the products you bake and
              the space available. Aadi Enterprises will help with the
              specification, sourcing and installation conversation.
            </p>
            <div className="px-cta-actions">
              <Link to="/contact" className="px-btn px-btn-primary">
                Request a Quote
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <a
                href={brandWhatsApp}
                target="_blank"
                rel="noopener noreferrer"
                className="px-btn px-btn-secondary"
              >
                <WhatsAppIcon size={16} />
                Enquire on WhatsApp
              </a>
            </div>
            <p className="px-cta-number">
              WhatsApp ·{" "}
              <a href={brandWhatsApp} target="_blank" rel="noopener noreferrer">
                {WHATSAPP_DISPLAY_NUMBER}
              </a>
            </p>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

/* -------------------------------------------------------------------------
 * Category block
 * ---------------------------------------------------------------------- */

interface CategoryBlockProps {
  category: SalvaCategory;
  index: number;
  prefersReducedMotion: boolean;
}

const CategoryBlock: React.FC<CategoryBlockProps> = ({
  category,
  index,
  prefersReducedMotion,
}) => {
  const titleId = `${category.id}-title`;

  return (
    <section
      id={category.id}
      className="salva-category"
      aria-labelledby={titleId}
    >
      <div className="px-shell">
        <motion.header
          className="salva-category-head"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: prefersReducedMotion ? 0.2 : 0.55, ease: EASE_OUT }}
        >
          <p className="salva-category-index">
            {String(index + 1).padStart(2, "0")} /{" "}
            {String(SALVA_CATEGORY_COUNT).padStart(2, "0")}
          </p>
          <h2 id={titleId} className="salva-category-title">
            {category.name}.
          </h2>
          <p className="salva-category-desc">{category.description}</p>
        </motion.header>

        <div className="salva-category-products">
          {category.products.map((product) => (
            <SalvaProductRow
              key={product.id}
              product={product}
              categoryName={category.name}
              prefersReducedMotion={prefersReducedMotion}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------
 * Product row
 * ---------------------------------------------------------------------- */

interface SalvaProductRowProps {
  product: SalvaProduct;
  categoryName: string;
  prefersReducedMotion: boolean;
}

const SalvaProductRow: React.FC<SalvaProductRowProps> = ({
  product,
  categoryName,
  prefersReducedMotion,
}) => {
  const [selectedId, setSelectedId] = useState(product.variants[0].id);
  const selected =
    product.variants.find((variant) => variant.id === selectedId) ??
    product.variants[0];

  const specsId = `${product.id}-specifications`;
  const titleId = `${product.id}-title`;
  const hasChoices = product.variants.length > 1;
  const stageClass = stageClassFor(product.image.width, product.image.height);
  const whatsappUrl = getWhatsAppUrl(
    getSalvaEnquiryMessage(categoryName, selected.model)
  );

  const snapRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: snapRef,
    offset: ["start end", "end start"],
  });

  /* Incoming: lift 40px and settle from 96%. Departing: ease back to 96%.
     Both halves run through the same spring so the card feels weighted. */
  const scaleSource = useTransform(
    scrollYProgress,
    [0, 0.16, 0.84, 1],
    [0.96, 1, 1, 0.96]
  );
  const ySource = useTransform(
    scrollYProgress,
    [0, 0.16, 1],
    [40, 0, 0]
  );
  const cardScale = useSpring(scaleSource, {
    stiffness: 260,
    damping: 26,
    mass: 0.9,
  });
  const cardY = useSpring(ySource, {
    stiffness: 260,
    damping: 26,
    mass: 0.9,
  });

  const plateMeta = SALVA_PLATE_META[product.id];
  const plateMetric = plateMeta
    ? selected.specs.find((spec) => spec.label === plateMeta.specLabel)?.value
    : undefined;
  const machineIndex = SALVA_PRODUCT_INDEX.get(product.id) ?? 0;

  return (
    <div
      id={product.id}
      ref={snapRef}
      className="salva-snap-block"
      data-machine-index={machineIndex}
    >
      <motion.article
        className="salva-product"
        aria-labelledby={titleId}
        style={
          prefersReducedMotion ? undefined : { scale: cardScale, y: cardY }
        }
      >
        <figure className="salva-product-media">
          <div
            className={`salva-stage ${stageClass} salva-stage--${
              product.image.background
            }${plateMeta ? " salva-stage--plate" : ""}`}
          >
            <img
              src={product.image.src}
              srcSet={product.image.srcSet}
              sizes="(max-width: 767px) 92vw, (max-width: 1023px) 86vw, 44vw"
              alt={product.image.alt}
              width={product.image.width}
              height={product.image.height}
              loading="lazy"
              decoding="async"
            />
            {plateMeta ? (
              <div className="salva-plate">
                <div className="salva-plate-head">
                  <img
                    className="salva-plate-badge"
                    src="/assets/brands/salva.png"
                    alt="Salva"
                    width={1020}
                    height={275}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="salva-plate-sheet">
                    Technical plate · {plateMeta.sheet}/09
                  </span>
                </div>
                <dl className="salva-plate-foot">
                  <div>
                    <dt>Model</dt>
                    <dd>{selected.model}</dd>
                  </div>
                  <div>
                    <dt>{plateMeta.specLabel}</dt>
                    <dd>{plateMetric ?? "Not stated"}</dd>
                  </div>
                </dl>
                <span
                  className="salva-plate-corner salva-plate-corner--tl"
                  aria-hidden="true"
                />
                <span
                  className="salva-plate-corner salva-plate-corner--tr"
                  aria-hidden="true"
                />
                <span
                  className="salva-plate-corner salva-plate-corner--bl"
                  aria-hidden="true"
                />
                <span
                  className="salva-plate-corner salva-plate-corner--br"
                  aria-hidden="true"
                />
              </div>
            ) : null}
          </div>
          <figcaption className="salva-product-caption">
            {product.imageCaption}
          </figcaption>
        </figure>

      <div className="salva-product-body">
        <div className="salva-product-kicker">
          <span>Salva · {categoryName}</span>
          <span>
            {product.variants.length}{" "}
            {product.variants.length === 1 ? "model" : "models"}
          </span>
        </div>

        <h3 id={titleId} className="salva-product-title">
          {product.name}
        </h3>
        <p className="salva-product-desc">{product.description}</p>

        <ul className="salva-features" aria-label={`${product.name} features`}>
          {product.features.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>

        <div className="salva-model-block">
          <div className="salva-model-head">
            <p className="salva-label">
              {hasChoices ? "Select model" : "Model"}
            </p>
            {hasChoices ? (
              <p className="salva-model-status" aria-live="polite">
                Showing <strong>{selected.model}</strong>
              </p>
            ) : null}
          </div>

          {hasChoices ? (
            <div
              className="salva-model-options"
              role="group"
              aria-label={`Select ${product.name} model`}
            >
              {product.variants.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  className={`salva-model-btn${
                    variant.id === selected.id ? " is-active" : ""
                  }`}
                  aria-pressed={variant.id === selected.id}
                  aria-controls={specsId}
                  onClick={() => setSelectedId(variant.id)}
                >
                  {variant.model}
                </button>
              ))}
            </div>
          ) : (
            <p className="salva-single-model">
              {selected.model}
              {selected.code ? (
                <span className="salva-model-code"> · {selected.code}</span>
              ) : null}
            </p>
          )}
        </div>

        <motion.div
          key={selected.id}
          className="salva-spec-panel"
          id={specsId}
          initial={
            prefersReducedMotion ? false : { scale: 0.995, y: 10 }
          }
          animate={{ scale: 1, y: 0 }}
          transition={{
            type: "spring",
            stiffness: 380,
            damping: 30,
            mass: 0.7,
          }}
        >
          <dl className="salva-key-specs">
            {selected.specs.slice(0, 4).map((spec) => (
              <div key={spec.label} className="salva-key-spec">
                <dt>{spec.label}</dt>
                <dd>{spec.value}</dd>
              </div>
            ))}
          </dl>

          <details className="salva-details">
            <summary>
              <span>Full specification</span>
              <ChevronDown
                size={16}
                aria-hidden="true"
                className="salva-details-icon"
              />
            </summary>
            <div className="salva-details-body">
              <dl className="salva-spec-list">
                {selected.specs.map((spec) => (
                  <div key={spec.label} className="salva-spec-row">
                    <dt>{spec.label}</dt>
                    <dd>{spec.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="salva-source">
                <Check size={14} aria-hidden="true" />
                <span>
                  {selected.verificationStatus === "verified"
                    ? "Verified against the datasheet."
                    : "Verified with a source note."}{" "}
                  Source: <strong>{selected.sourceDocument}</strong>, page{" "}
                  {selected.sourcePage}.
                </span>
              </p>
              {selected.sourceNote ? (
                <p className="salva-source-note">{selected.sourceNote}</p>
              ) : null}
            </div>
          </details>
        </motion.div>

        <div className="salva-product-actions">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-btn px-btn-primary"
          >
            <WhatsAppIcon size={16} />
            Enquire on WhatsApp
          </a>
          <Link to="/contact" className="px-btn px-btn-secondary">
            Request a quote
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
      </motion.article>
    </div>
  );
};

/* -------------------------------------------------------------------------
 * Presentation helper
 * ---------------------------------------------------------------------- */

function stageClassFor(width: number, height: number): string {
  const ratio = width / height;
  if (ratio < 0.6) return "salva-stage--tall";
  if (ratio > 1.5) return "salva-stage--wide";
  return "salva-stage--standard";
}

export default SalvaCollection;
