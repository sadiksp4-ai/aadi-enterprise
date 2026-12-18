import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import { ArrowUpRight, Search, X } from "lucide-react";
import { Link } from "react-router-dom";
import "./Partners.css";
import { getAssetUrl } from "../../utils";

interface PartnerBrand {
  name: string;
  folder: string;
  file: string;
  descriptor: string;
  /**
   * Public visibility switch. Defaults to enabled; set `false` to hide the
   * brand from the directory, counts and search while keeping its data/assets.
   */
  enabled?: boolean;
}

interface PartnerCategory {
  id: string;
  title: string;
  filterLabel: string;
  description: string;
  brands: PartnerBrand[];
}

/**
 * Brand partners, grouped by the line of business they supply.
 *
 * Sourcing: every entry below is a brand already present in the repo's partner
 * folders or its brand records (aadi-info.json). No brand, logo or category is
 * invented here; Kütahya Porselen and Origami are the two records that were in
 * the brand list but missing from this directory.
 */
const partnerCategories: PartnerCategory[] = [
  {
    id: "kitchen",
    title: "Professional Kitchen & Culinary Equipment",
    filterLabel: "Kitchen",
    description: "Culinary equipment, cooking and food preparation.",
    brands: [
      { name: "Salva", folder: "new/brand_partners", file: "Salva.png", descriptor: "Culinary Equipment" },
      { name: "AltoShaam", folder: "brand_partners", file: "AltoShaam.png", descriptor: "Cooking Equipment" },
      { name: "Robot Coupe", folder: "brand_partners", file: "Robot Coupe.png", descriptor: "Food Preparation" },
      { name: "Vitamix", folder: "brand_partners", file: "Vitamix.png", descriptor: "Blending Equipment" },
      { name: "Santos", folder: "new/brand_partners", file: "santos.png", descriptor: "Juicing Equipment" },
      { name: "100% Chef", folder: "new/brand_partners", file: "100%Chef.jpg", descriptor: "Culinary Tools" },
      { name: "Vollrath", folder: "new/brand_partners", file: "Vollarth.png", descriptor: "Commercial Kitchen & Food Service" },
      { name: "Sirman", folder: "new/brand_partners", file: "Sirman.png", descriptor: "Kitchen Equipment" },
    ],
  },
  {
    id: "coffee-bar",
    title: "Coffee, Beverage & Bar Solutions",
    filterLabel: "Coffee & Bar",
    description: "Espresso machines, grinders and bar service.",
    brands: [
      { name: "La Cimbali", folder: "new/brand_partners", file: "La-Cimbali.png", descriptor: "Coffee Equipment" },
      { name: "La Carimali", folder: "new/brand_partners", file: "la carimali.png", descriptor: "Coffee Equipment" },
      { name: "Rancilio", folder: "new/brand_partners", file: "Rancilio.png", descriptor: "Coffee Equipment" },
      { name: "Cothas Coffee", folder: "new/brand_partners", file: "Cothas.png", descriptor: "Filter Coffee" },
      { name: "BAR Professional", folder: "new/brand_partners", file: "BAR Professional.png", descriptor: "Professional Barware" },
      { name: "Expobar", folder: "brand_partners", file: "Expobar.png", descriptor: "Coffee Machines" },
    ],
  },
  {
    id: "glassware",
    title: "Glassware, Barware & Tabletop",
    filterLabel: "Glassware",
    description: "Wine glasses, barware and tabletop glass.",
    brands: [
      { name: "RONA", folder: "new/brand_partners", file: "Rona.png", descriptor: "Glassware" },
      { name: "Pasabahce", folder: "brand_partners", file: "Pasabasche.png", descriptor: "Glassware" },
      { name: "Arcoroc", folder: "new/brand_partners", file: "Arcoroc.png", descriptor: "Glassware" },
      { name: "LSA", folder: "brand_partners", file: "LSA Glassware.png", descriptor: "Glassware • Tabletop" },
      { name: "Nude", folder: "brand_partners", file: "Nude.png", descriptor: "Glassware • Barware" },
      { name: "Glass Studio", folder: "new/brand_partners", file: "glassstudio.png", descriptor: "Glassware" },
      { name: "La Rochère", folder: "new/brand_partners", file: "La Rochère.png", descriptor: "Glassware" },
      { name: "Strahl", folder: "new/brand_partners", file: "Strahl.jpg", descriptor: "Premium Drinkware" },
      { name: "Schott Zwiesel", folder: "brand_partners", file: "schott zwiesel.png", descriptor: "Glassware • Barware", enabled: false },
    ],
  },
  {
    id: "tableware",
    title: "Tableware, Porcelain & Buffet",
    filterLabel: "Tableware",
    description: "Porcelain, buffetware and designer tabletop.",
    brands: [
      { name: "Ariane", folder: "new/brand_partners", file: "ariane.png", descriptor: "Porcelain • Tableware" },
      { name: "Art Evo", folder: "brand_partners", file: "Art Evo.png", descriptor: "Designer Tableware" },
      { name: "Steelite", folder: "brand_partners", file: "Steelite.png", descriptor: "Tableware • Porcelain" },
      { name: "Utopia", folder: "brand_partners", file: "Utopia.png", descriptor: "Tableware" },
      { name: "APS", folder: "new/brand_partners", file: "aps.png", descriptor: "Buffet • Tableware" },
      { name: "Athena", folder: "new/brand_partners", file: "athena.png", descriptor: "Porcelain • Tableware" },
      { name: "Craster", folder: "new/brand_partners", file: "craster.png", descriptor: "Buffet • Tableware" },
      { name: "Cocoon", folder: "new/brand_partners", file: "cocoon.png", descriptor: "Tableware" },
      { name: "Gesign", folder: "new/brand_partners", file: "gesign.png", descriptor: "Facility Solutions" },
      { name: "Bugatti", folder: "new/brand_partners", file: "Bugatti.jpg", descriptor: "Premium Tableware & Serving" },
      { name: "Dalebrook", folder: "new/brand_partners", file: "Dalebrook.jpg", descriptor: "Buffetware & Food Presentation" },
      { name: "Moboo Buffet Solutions", folder: "new/brand_partners", file: "Moboo Buffet Solutions.jpg", descriptor: "Buffet Display Solutions" },
      { name: "Serax", folder: "new/brand_partners", file: "Serax.png", descriptor: "Designer Tableware" },
      { name: "Studio RAW", folder: "new/brand_partners", file: "Studio RAW.webp", descriptor: "Designer Tableware" },
      { name: "Vista Alegre", folder: "new/brand_partners", file: "Vista Alegre.jpg", descriptor: "Premium Porcelain" },
      { name: "Riva", folder: "new/brand_partners", file: "Riva.png", descriptor: "Tableware & Hospitality Design" },
      { name: "Grad", folder: "new/brand_partners", file: "Grad.png", descriptor: "Tableware" },
      { name: "Kütahya Porselen", folder: "assets/brands", file: "kutahya.png", descriptor: "Porcelain • Tableware" },
    ],
  },
  {
    id: "cutlery",
    title: "Cutlery, Utensils & Food Service",
    filterLabel: "Cutlery",
    description: "Flatware, utensils and food-service tools.",
    brands: [
      { name: "Tramontina", folder: "brand_partners", file: "Tramontina.png", descriptor: "Cutlery • Kitchenware • Food Service" },
      { name: "Shapes", folder: "new/brand_partners", file: "Shapes.png", descriptor: "Food Service" },
      { name: "Studio William", folder: "new/brand_partners", file: "Studio William.png", descriptor: "Premium Cutlery" },
      { name: "T&G (Bristol)", folder: "new/brand_partners", file: "T&G (Bristol).png", descriptor: "Kitchen & Table Accessories" },
      { name: "M.Style Japonais", folder: "new/brand_partners", file: "japonois.png", descriptor: "Cutlery • Utensils" },
      { name: "Pujadas", folder: "new/brand_partners", file: "pujadas.png", descriptor: "Utensils • Food Service" },
    ],
  },
  {
    id: "cleaning",
    title: "Cleaning, Hygiene & Facility Solutions",
    filterLabel: "Cleaning & Hygiene",
    description: "Cleaning machines, hygiene tools and washroom supplies.",
    brands: [
      { name: "Trust", folder: "brand_partners", file: "Trust.png", descriptor: "Hospitality Solutions" },
      { name: "Rubbermaid", folder: "brand_partners", file: "Rubbermaid.png", descriptor: "Facility Solutions" },
      { name: "Karcher", folder: "brand_partners", file: "Karcher.png", descriptor: "Cleaning Equipment" },
      { name: "IPC Tennant", folder: "brand_partners", file: "IPC Tennant.png", descriptor: "Cleaning Systems" },
      { name: "Vikan", folder: "brand_partners", file: "Vikan.png", descriptor: "Hygiene Tools" },
      { name: "Origami", folder: "products", file: "Origami.jpg", descriptor: "Tissue & Paper Disposables" },
    ],
  },
  {
    id: "dishwashers",
    title: "Commercial Dishwashers",
    filterLabel: "Dishwashers",
    description: "Commercial dishwashers and warewashing.",
    brands: [
      { name: "Winterhalter", folder: "", file: "winterhalter.png", descriptor: "Commercial Dishwashers" },
      { name: "Comenda", folder: "new/brand_partners", file: "Comenda.png", descriptor: "Commercial Dishwashers" },
      { name: "Hobart", folder: "new/brand_partners", file: "Hobart.png", descriptor: "Commercial Dishwashers" },
    ],
  },
  {
    id: "coldchain",
    title: "Refrigeration & Ice Solutions",
    filterLabel: "Cold Chain",
    description: "Refrigeration, ice machines and cold storage.",
    brands: [
      { name: "Voltas", folder: "new/brand_partners", file: "Voltas.jpg", descriptor: "Refrigeration" },
      { name: "Icemake", folder: "new/brand_partners", file: "icemake.png", descriptor: "Ice Machines" },
      { name: "Trufrost & Butlers", folder: "brand_partners", file: "Trufrost & Butlers.png", descriptor: "Refrigeration" },
      { name: "Cellfrost", folder: "new/brand_partners", file: "cellfrost.png", descriptor: "Refrigeration" },
    ],
  },
  {
    id: "inroom",
    title: "In-Room Amenities & Guest Experience",
    filterLabel: "In-Room & Guest",
    description: "Guest amenities, lighting and washroom automation.",
    brands: [
      { name: "Zafferano", folder: "brand_partners", file: "zafferano.png", descriptor: "Hospitality Table Lamps" },
      { name: "Dolphy", folder: "", file: "dolphy_logo.jpg", descriptor: "In-Room Amenities" },
      { name: "Euronics", folder: "", file: "euronics_logo.jpg", descriptor: "Washroom Automation" },
      { name: "JVD", folder: "brand_partners", file: "JVD.png", descriptor: "In-Room Amenities" },
      { name: "Lush", folder: "new/brand_partners", file: "lush.png", descriptor: "In-Room Amenities" },
    ],
  },
];

/**
 * Public partner directory: disabled brands stay in `partnerCategories` above
 * so their data and logo assets remain intact, but are omitted from every
 * listing, count, filter and search result until re-enabled.
 */
const activePartnerCategories: PartnerCategory[] = partnerCategories
  .map((category) => ({
    ...category,
    brands: category.brands.filter((brand) => brand.enabled !== false),
  }))
  .filter((category) => category.brands.length > 0);

const filters = [
  { id: "all", label: "All" },
  ...activePartnerCategories.map(({ id, filterLabel }) => ({ id, label: filterLabel })),
];

/**
 * Brands Aadi Enterprises holds an authorization for, supplied by the owner.
 * Shown as a badge on the card and counted in the hero, never inferred.
 */
const authorizedBrands = new Set(["Tramontina", "Zafferano", "Salva", "Shapes", "Karcher", "Origami"]);

const keyBrandNames = [
  "Tramontina",
  "Zafferano",
  "Salva",
  "Shapes",
  "Karcher",
  "Origami",
  "Kütahya Porselen",
  "Steelite",
  "Pasabahce",
  "Winterhalter",
  "Ariane",
  "Rancilio",
  "Vitamix",
  "Robot Coupe",
];

const allBrands = activePartnerCategories.flatMap((category) => category.brands);

const keyBrands = keyBrandNames
  .map((name) => allBrands.find((brand) => brand.name === name))
  .filter((brand): brand is PartnerBrand => Boolean(brand));

const totalBrands = allBrands.length;
const authorizedCount = allBrands.filter((brand) => authorizedBrands.has(brand.name)).length;

const metrics = [
  { value: totalBrands, label: "brand partners" },
  { value: activePartnerCategories.length, label: "categories" },
  { value: authorizedCount, label: "authorized partners" },
];

const countFor = (categoryId: string) =>
  categoryId === "all"
    ? totalBrands
    : (activePartnerCategories.find((category) => category.id === categoryId)?.brands.length ?? 0);

/** Marquee wrap helper (Framer Motion's own example). */
const wrap = (min: number, max: number, value: number) => {
  const range = max - min;
  return ((((value - min) % range) + range) % range) + min;
};

interface BrandMarkProps {
  brand: PartnerBrand;
  eager?: boolean;
}

const BrandMark: React.FC<BrandMarkProps> = ({ brand, eager = false }) => (
  <li className="pz-mark">
    <img
      src={getAssetUrl(`${brand.folder}/${brand.file}`)}
      alt={`${brand.name} logo`}
      className="pz-mark-img"
      width={168}
      height={80}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
    />
  </li>
);

interface LogoRowProps {
  brands: PartnerBrand[];
  direction: 1 | -1;
  paused: boolean;
  eager?: boolean;
  label: string;
}

const LogoRow: React.FC<LogoRowProps> = ({ brands, direction, paused, eager = false, label }) => {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothedVelocity = useSpring(scrollVelocity, { damping: 42, stiffness: 320, mass: 0.6 });
  const scrollBoost = useTransform(smoothedVelocity, (velocity) =>
    Math.min(Math.abs(velocity) / 850, 3.2)
  );
  const pausedRef = useRef(paused);
  const visibleRef = useRef(true);
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const node = rowRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting;
      },
      { rootMargin: "120px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useAnimationFrame((_time, delta) => {
    if (reduce || pausedRef.current || !visibleRef.current) return;
    const step = Math.min(delta, 48) / 1000;
    baseX.set(baseX.get() + direction * 2.6 * step * (1 + scrollBoost.get()));
  });

  const x = useTransform(baseX, (value) => `${wrap(-50, -25, value)}%`);

  return (
    <div className="pz-marquee" ref={rowRef} aria-label={label} role="group">
      <motion.div className="pz-marquee-track" style={{ x }}>
        {[0, 1, 2, 3].map((copy) => (
          <ul className="pz-marquee-set" key={copy} aria-hidden={copy > 0 ? "true" : undefined}>
            {brands.map((brand) => (
              <BrandMark
                key={`${copy}-${brand.folder}/${brand.file}`}
                brand={brand}
                eager={eager && copy === 0}
              />
            ))}
          </ul>
        ))}
      </motion.div>
    </div>
  );
};

interface BrandCardProps {
  brand: PartnerBrand;
  index: number;
  showCategory?: boolean;
  categoryLabel?: string;
}

const BrandCard: React.FC<BrandCardProps> = ({ brand, index, showCategory = false, categoryLabel }) => {
  const reduce = useReducedMotion();
  const rotateX = useSpring(0, { stiffness: 240, damping: 26, mass: 0.5 });
  const rotateY = useSpring(0, { stiffness: 240, damping: 26, mass: 0.5 });
  const isAuthorized = authorizedBrands.has(brand.name);

  const handlePointerMove = (event: React.PointerEvent<HTMLLIElement>) => {
    if (reduce || event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - bounds.left) / bounds.width;
    const py = (event.clientY - bounds.top) / bounds.height;
    rotateY.set((px - 0.5) * 6);
    rotateX.set(-(py - 0.5) * 4);
    event.currentTarget.style.setProperty("--pz-mx", `${(px * 100).toFixed(1)}%`);
    event.currentTarget.style.setProperty("--pz-my", `${(py * 100).toFixed(1)}%`);
  };

  const handlePointerLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  return (
    <motion.li
      className={`pz-card${isAuthorized ? " is-authorized" : ""}`}
      layout
      initial={reduce ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      exit={reduce ? undefined : { opacity: 0, y: -8 }}
      transition={{
        type: "spring",
        stiffness: 190,
        damping: 24,
        mass: 0.7,
        delay: Math.min(index, 8) * 0.04,
      }}
      whileHover={reduce ? undefined : { y: -6 }}
      style={{
        rotateX,
        rotateY,
        transformPerspective: 900,
        "--pz-i": Math.min(index, 9),
      } as React.CSSProperties}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <span className="pz-card-sheen" aria-hidden="true" />
      {isAuthorized && <span className="pz-card-badge">Authorized partner</span>}
      <span className="pz-card-stage">
        <img
          src={getAssetUrl(`${brand.folder}/${brand.file}`)}
          alt={`${brand.name} logo`}
          className="pz-card-logo"
          width={140}
          height={48}
          loading="lazy"
          decoding="async"
        />
      </span>
      <span className="pz-card-rule" aria-hidden="true" />
      <span className="pz-card-text">
        <span className="pz-card-name">{brand.name}</span>
        <span className="pz-card-tag">{brand.descriptor}</span>
        {showCategory && categoryLabel && <span className="pz-card-sector">{categoryLabel}</span>}
      </span>
      <ArrowUpRight className="pz-card-arrow" size={15} aria-hidden="true" />
    </motion.li>
  );
};

const Partners: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const marqueePaused = userPaused || hoverPaused;

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 220, damping: 40, mass: 0.6 });

  const normalizedQuery = query.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!normalizedQuery) return [];
    const pool =
      activeFilter === "all"
        ? activePartnerCategories
        : activePartnerCategories.filter((category) => category.id === activeFilter);
    return pool.flatMap((category) =>
      category.brands
        .filter((brand) =>
          `${brand.name} ${brand.descriptor} ${category.title} ${category.filterLabel}`
            .toLowerCase()
            .includes(normalizedQuery)
        )
        .map((brand) => ({ brand, category }))
    );
  }, [normalizedQuery, activeFilter]);

  const visibleCategories =
    activeFilter === "all"
      ? activePartnerCategories
      : activePartnerCategories.filter((category) => category.id === activeFilter);

  const searching = normalizedQuery.length > 0;
  const resultCount = searching
    ? searchResults.length
    : visibleCategories.reduce((sum, category) => sum + category.brands.length, 0);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "/" && document.activeElement?.tagName !== "INPUT") {
        event.preventDefault();
        searchRef.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // Keep the ledger clear of the dock at every width.
  useEffect(() => {
    const dock = dockRef.current;
    const page = rootRef.current;
    if (!dock || !page || typeof ResizeObserver === "undefined") return;
    const apply = () => {
      const dockTop = parseFloat(getComputedStyle(dock).top) || 80;
      page.style.setProperty("--pz-dock-offset", `${dockTop + dock.offsetHeight + 16}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(dock);
    window.addEventListener("resize", apply);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", apply);
    };
  }, []);

  const firstRow = keyBrands.filter((_brand, index) => index % 2 === 0);
  const secondRow = keyBrands.filter((_brand, index) => index % 2 === 1);

  return (
    <div className="pz-page" ref={rootRef}>
      <motion.div className="pz-progress" style={{ scaleX: progress }} aria-hidden="true" />

      <header className="pz-hero">
        <div className="pz-shell">
          <nav className="pz-crumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span className="pz-crumb-sep" aria-hidden="true">
              /
            </span>
            <span aria-current="page">Partners</span>
          </nav>

          <div className="pz-hero-grid">
            <h1 className="pz-title">Our Brand Partners</h1>
            <p className="pz-lede">
              Collaborating with the world&rsquo;s finest brands to deliver excellence.
            </p>
          </div>

          <figure className="pz-figure">
            <table className="pz-metrics">
              <caption className="pz-sr-only">Brand partners, by measure</caption>
              <tbody>
                <tr>
                  {metrics.map((metric) => (
                    <td className="pz-metric" key={metric.label}>
                      <span className="pz-metric-value">{metric.value}</span>
                      <span className="pz-metric-label">{metric.label}</span>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </figure>
        </div>
      </header>

      <section className="pz-band" aria-label="Key brands we represent">
        <div className="pz-shell pz-band-head">
          <p className="pz-band-title">Key brands we represent</p>
          <button
            type="button"
            className="pz-pause"
            onClick={() => setUserPaused((current) => !current)}
            aria-pressed={userPaused}
          >
            {userPaused ? "Play" : "Pause"}
          </button>
        </div>

        <div
          className={`pz-band-rows${marqueePaused ? " is-paused" : ""}`}
          onPointerEnter={() => setHoverPaused(true)}
          onPointerLeave={() => setHoverPaused(false)}
          onFocus={() => setHoverPaused(true)}
          onBlur={() => setHoverPaused(false)}
        >
          <LogoRow
            brands={firstRow}
            direction={1}
            paused={marqueePaused}
            eager
            label="Key brands, first row"
          />
          <LogoRow
            brands={secondRow}
            direction={-1}
            paused={marqueePaused}
            label="Key brands, second row"
          />
        </div>
      </section>

      <div className="pz-dock-wrap">
        <div className="pz-shell">
          <div className="pz-dock" ref={dockRef}>
            <div className="pz-search" role="search">
              <Search className="pz-search-icon" size={17} aria-hidden="true" />
              <input
                ref={searchRef}
                type="search"
                className="pz-search-input"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search brands"
                aria-label="Search brands and categories"
                autoComplete="off"
                spellCheck={false}
              />
              {query && (
                <button
                  type="button"
                  className="pz-search-clear"
                  onClick={() => {
                    setQuery("");
                    searchRef.current?.focus({ preventScroll: true });
                  }}
                  aria-label="Clear the search"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="pz-chips" role="group" aria-label="Filter brands by category">
              {filters.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  className={`pz-chip${activeFilter === filter.id ? " is-active" : ""}`}
                  aria-pressed={activeFilter === filter.id}
                  onClick={() => setActiveFilter(filter.id)}
                >
                  {activeFilter === filter.id && (
                    <motion.span
                      className="pz-chip-bg"
                      layoutId="pz-active-chip"
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 34 }}
                    />
                  )}
                  <span className="pz-chip-label">{filter.label}</span>
                  <span className="pz-chip-count">{countFor(filter.id)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="pz-results">
        <div className="pz-shell">
          <p className="pz-status" role="status" aria-live="polite">
            {searching
              ? `${resultCount} ${resultCount === 1 ? "brand" : "brands"} for "${query.trim()}"`
              : activeFilter !== "all"
                ? `${resultCount} ${resultCount === 1 ? "brand" : "brands"} in this category`
                : ""}
          </p>

          {searching ? (
            <section className="pz-sector pz-sector--search" aria-label="Search results">
              {searchResults.length === 0 ? (
                <div className="pz-empty">
                  <p className="pz-empty-title">Nothing matches that yet.</p>
                  <p className="pz-empty-body">
                    Try a brand name, a material, or one of the categories above.
                  </p>
                </div>
              ) : (
                <ul className="pz-cards">
                  <AnimatePresence initial={false}>
                    {searchResults.map(({ brand, category }, index) => (
                      <BrandCard
                        key={`${category.id}-${brand.folder}/${brand.file}`}
                        brand={brand}
                        index={index}
                        showCategory
                        categoryLabel={category.filterLabel}
                      />
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </section>
          ) : (
            <div className="pz-ledger">
              <AnimatePresence initial={false} mode="wait">
                {visibleCategories.map((category, categoryIndex) => (
                  <motion.section
                    key={category.id}
                    id={`category-${category.id}`}
                    className={`pz-sector${categoryIndex % 3 === 1 ? " pz-sector--wide" : ""}`}
                    aria-labelledby={`category-${category.id}-title`}
                    initial={reduce ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={reduce ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="pz-sector-grid">
                      <aside className="pz-sector-aside">
                        <div className="pz-sector-card">
                          <p className="pz-sector-number" aria-hidden="true">
                            {String(categoryIndex + 1).padStart(2, "0")}
                          </p>
                          <h2 className="pz-sector-title" id={`category-${category.id}-title`}>
                            {category.title}
                          </h2>
                          <p className="pz-sector-desc">{category.description}</p>
                          <div className="pz-sector-count">
                            <span className="pz-sector-count-value">{category.brands.length}</span>
                            <span className="pz-sector-count-unit">
                              {category.brands.length === 1 ? "brand" : "brands"}
                            </span>
                          </div>
                        </div>
                      </aside>

                      <div className="pz-sector-body">
                        <ul className="pz-cards">
                          <AnimatePresence initial={false}>
                            {category.brands.map((brand, index) => (
                              <BrandCard
                                key={`${brand.folder}/${brand.file}`}
                                brand={brand}
                                index={index}
                              />
                            ))}
                          </AnimatePresence>
                        </ul>
                      </div>
                    </div>
                  </motion.section>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Partners;
