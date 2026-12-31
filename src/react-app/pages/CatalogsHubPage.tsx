import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  BadgeCheck,
  Check,
  Link2,
  Lock,
  Search,
  Star,
  X,
} from "lucide-react";
import { SITE_URL } from "../components/Seo/Seo";
import { useCatalogueGate } from "../components/CatalogueGate";
import { getAssetUrl } from "../utils";
import { trackCatalogueOpen } from "../lib/analytics";
import { CATALOGUE_GATE_CONFIG } from "../lib/catalogue-config";
import { useCatalogueAccess } from "../lib/catalogue-access";
import {
  CATALOGS,
  CATALOG_SECTORS,
  PUBLISHER_FILTERS,
  type CatalogEntry,
  type CatalogSector,
  type PublisherFilter,
} from "../data/catalogs";
import "./CatalogsHubPage.css";

const AADI_TOTAL = CATALOGS.filter((catalog) => catalog.publisherType === "aadi").length;
const BRAND_TOTAL = CATALOGS.filter((catalog) => catalog.publisherType === "brand").length;

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API can be unavailable on insecure origins; fall back to a
    // temporary selection so the button still works.
    try {
      const field = document.createElement("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.top = "0";
      field.style.left = "0";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.focus();
      field.select();
      field.setSelectionRange(0, text.length);
      const ok = document.execCommand("copy");
      field.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function matchesQuery(catalog: CatalogEntry, query: string): boolean {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const haystack = [
    catalog.title,
    catalog.shortTitle,
    catalog.subtitle,
    catalog.brandName,
    catalog.sector,
    catalog.category,
    catalog.description,
    ...(catalog.tags ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

function publisherLabel(catalog: CatalogEntry): string {
  return catalog.publisherType === "aadi"
    ? "Aadi Enterprises"
    : catalog.brandName ?? "Original Brand";
}

function formatLabel(catalog: CatalogEntry): string {
  return (
    catalog.formatLabel ??
    (catalog.orientation === "landscape" ? "Widescreen slides" : "Portrait spreads")
  );
}

function coverWidth(catalog: CatalogEntry): number {
  return catalog.coverWidth ?? (catalog.orientation === "landscape" ? 1600 : 1240);
}

function coverHeight(catalog: CatalogEntry): number {
  return catalog.coverHeight ?? (catalog.orientation === "landscape" ? 894 : 1754);
}

export default function CatalogsHubPage() {
  const navigate = useNavigate();
  const { openGate } = useCatalogueGate();
  const access = useCatalogueAccess();
  const unlocked = !CATALOGUE_GATE_CONFIG.gateEnabled || access !== null;
  const unlockedCount = unlocked ? CATALOGS.length : 0;
  const [publisher, setPublisher] = useState<PublisherFilter>("All");
  const [sector, setSector] = useState<CatalogSector | "All">("All");
  const [query, setQuery] = useState("");
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);
  const copyTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => window.clearTimeout(copyTimer.current);
  }, []);

  const publisherFiltered = useMemo(
    () =>
      CATALOGS.filter((catalog) => {
        if (publisher === "All") return true;
        if (publisher === "Aadi Enterprises") return catalog.publisherType === "aadi";
        return catalog.publisherType === "brand";
      }),
    [publisher],
  );

  const searchFiltered = useMemo(
    () => publisherFiltered.filter((catalog) => matchesQuery(catalog, query)),
    [publisherFiltered, query],
  );

  const sectorCounts = useMemo(() => {
    const counts = new Map<CatalogSector, number>();
    for (const option of CATALOG_SECTORS) counts.set(option, 0);
    for (const catalog of searchFiltered) {
      counts.set(catalog.sector, (counts.get(catalog.sector) ?? 0) + 1);
    }
    return counts;
  }, [searchFiltered]);

  // Only surface sectors that actually have matching catalogues in the
  // current publisher/search group, so adding a catalogue later automatically
  // reveals its sector pill without touching this component.
  const visibleSectors = useMemo(
    () => CATALOG_SECTORS.filter((option) => (sectorCounts.get(option) ?? 0) > 0),
    [sectorCounts],
  );

  const activeSector: CatalogSector | "All" =
    sector === "All" || (sectorCounts.get(sector) ?? 0) > 0 ? sector : "All";

  // If the selected sector disappears after switching publisher or narrowing
  // the search, fall back to "All sectors".
  useEffect(() => {
    if (sector !== activeSector) setSector("All");
  }, [sector, activeSector]);

  const visible = useMemo(
    () =>
      searchFiltered.filter(
        (catalog) => activeSector === "All" || catalog.sector === activeSector,
      ),
    [searchFiltered, activeSector],
  );

  const featured = visible.find((catalog) => catalog.featured);
  const aadiCards = visible.filter(
    (catalog) => catalog.publisherType === "aadi" && !catalog.featured,
  );
  const brandCards = visible.filter((catalog) => catalog.publisherType === "brand");

  const showFeatured = publisher !== "Original Brands" && Boolean(featured);
  const showAadiSection = publisher !== "Original Brands" && aadiCards.length > 0;
  const showBrandSection = publisher !== "Aadi Enterprises" && brandCards.length > 0;
  const showDivider =
    publisher === "All" && showAadiSection && showBrandSection;

  const shareCatalog = async (catalog: CatalogEntry) => {
    const url = `${SITE_URL}/catalog/${catalog.slug}`;
    const copied = await copyText(url);
    setCopiedSlug(copied ? catalog.slug : null);
    setCopyFailed(!copied);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => {
      setCopiedSlug(null);
      setCopyFailed(false);
    }, 2400);
  };

  const resetFilters = () => {
    setQuery("");
    setPublisher("All");
    setSector("All");
  };

  const trackOpen = (catalog: CatalogEntry, label: string) => {
    trackCatalogueOpen({
      catalogue: catalog.title,
      catalogueSlug: catalog.slug,
      label,
      source: "catalogs_hub",
    });
  };

  const handleCatalogClick = (
    event: ReactMouseEvent<HTMLAnchorElement>,
    catalog: CatalogEntry,
    label: string,
  ) => {
    if (
      unlocked ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      trackOpen(catalog, label);
      return;
    }
    event.preventDefault();
    openGate({
      catalogue: catalog,
      source: "catalogs_hub",
      onUnlocked: () => {
        trackOpen(catalog, label);
        navigate(`/catalog/${catalog.slug}`);
      },
    });
  };

  return (
    <div className="ch-root">
      <header className="ch-hero">
        <div className="ch-shell">
          <p className="ch-kicker">Interactive catalogues</p>
          <h1 className="ch-title">Browse the collections, page by page.</h1>
          <p className="ch-intro">
            Open a catalogue in the browser, jump to any page, search by product code where
            available, and send a WhatsApp enquiry for the exact page you are viewing.
          </p>
          <div className="ch-hero-meta" aria-label="Catalogue library summary">
            <span>{CATALOGS.length} catalogues</span>
            <span>{AADI_TOTAL} Aadi decks</span>
            <span>{BRAND_TOTAL} original brands</span>
            <span>
              {unlockedCount} of {CATALOGS.length} unlocked
            </span>
          </div>
        </div>
      </header>

      <div className="ch-sticky">
        <div className="ch-shell">
          <div className="ch-controls">
            <div className="ch-controls-top">
              <label className="ch-search">
                <Search size={17} aria-hidden="true" className="ch-search-icon" />
                <span className="ch-sr-only">Search catalogues</span>
                <input
                  type="search"
                  className="ch-search-input"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search decks, brands, sectors or tags"
                />
                {query ? (
                  <button
                    type="button"
                    className="ch-search-clear"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                ) : null}
              </label>

              <div
                className="ch-segmented"
                role="group"
                aria-label="Filter by catalogue publisher"
              >
                {PUBLISHER_FILTERS.map((option) => {
                  const count =
                    option === "All"
                      ? CATALOGS.length
                      : option === "Aadi Enterprises"
                        ? AADI_TOTAL
                        : BRAND_TOTAL;
                  return (
                    <button
                      key={option}
                      type="button"
                      className={`ch-segment${publisher === option ? " is-active" : ""}`}
                      aria-pressed={publisher === option}
                      onClick={() => setPublisher(option)}
                    >
                      {option}
                      <span className="ch-segment-count">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ch-controls-bottom">
              <div className="ch-sectors" role="group" aria-label="Filter by sector">
                <button
                  type="button"
                  className={`ch-sector-pill${activeSector === "All" ? " is-active" : ""}`}
                  aria-pressed={activeSector === "All"}
                  onClick={() => setSector("All")}
                >
                  All sectors
                  <span className="ch-sector-count">{searchFiltered.length}</span>
                </button>
                {visibleSectors.map((option) => {
                  const count = sectorCounts.get(option) ?? 0;
                  return (
                    <button
                      key={option}
                      type="button"
                      className={`ch-sector-pill${activeSector === option ? " is-active" : ""}`}
                      aria-pressed={activeSector === option}
                      onClick={() => setSector(option)}
                    >
                      {option}
                      <span className="ch-sector-count">{count}</span>
                    </button>
                  );
                })}
              </div>
              <p className="ch-result-count" aria-live="polite">
                {visible.length} {visible.length === 1 ? "catalogue" : "catalogues"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <main className="ch-body">
        <div className="ch-shell">
          {visible.length === 0 ? (
            <div className="ch-empty">
              <p>No catalogues match this search.</p>
              <button type="button" className="ch-reset" onClick={resetFilters}>
                Reset filters
              </button>
            </div>
          ) : (
            <>
              {showFeatured && featured ? (
                <section className="ch-featured-section" aria-labelledby="ch-featured-title">
                  <article className="ch-featured">
                    <Link
                      to={`/catalog/${featured.slug}`}
                      className={`ch-featured-media ch-cover ch-cover--${featured.orientation}`}
                      aria-label={`Open the ${featured.title} interactive catalogue`}
                      onClick={(event) => handleCatalogClick(event, featured, "Featured cover")}
                    >
                      <img
                        src={getAssetUrl(featured.coverImage)}
                        alt={`Cover of the ${featured.title}`}
                        width={coverWidth(featured)}
                        height={coverHeight(featured)}
                        loading="eager"
                        decoding="async"
                      />
                      <span className="ch-cover-flag ch-cover-flag--featured">
                        <Star size={12} aria-hidden="true" />
                        Featured
                      </span>
                      <span className="ch-cover-badge">{featured.pageCount} pages</span>
                      {featured.skuCount ? (
                        <span className="ch-cover-sku">{featured.skuCount} SKUs</span>
                      ) : null}
                      <span className="ch-cover-format">{formatLabel(featured)}</span>
                    </Link>

                    <div className="ch-featured-body">
                      <p className="ch-eyebrow">
                        Featured <span aria-hidden="true">·</span> {featured.sector}
                      </p>
                      <h2 id="ch-featured-title" className="ch-featured-title">
                        {featured.title}
                      </h2>
                      <p className="ch-featured-subtitle">{featured.subtitle}</p>
                      <p className="ch-featured-text">{featured.description}</p>
                      <div className="ch-featured-meta">
                        <span>{featured.pageCount} pages</span>
                        <span>{publisherLabel(featured)}</span>
                        <span>{featured.category}</span>
                        <span className={`ch-access-label${unlocked ? " is-unlocked" : ""}`}>
                          {unlocked ? (
                            <Check size={11} aria-hidden="true" />
                          ) : (
                            <Lock size={11} aria-hidden="true" />
                          )}
                          {unlocked ? "Unlocked" : "Request access"}
                        </span>
                      </div>
                      <div className="ch-actions">
                        <Link
                          to={`/catalog/${featured.slug}`}
                          className="ch-primary"
                          onClick={(event) =>
                            handleCatalogClick(event, featured, "Open Catalogue")
                          }
                        >
                          Open Catalogue
                          <ArrowUpRight size={16} aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          className="ch-copy"
                          onClick={() => void shareCatalog(featured)}
                          aria-label={`Copy link to ${featured.title}`}
                          title="Copy catalogue link"
                        >
                          {copiedSlug === featured.slug ? (
                            <Check size={17} aria-hidden="true" />
                          ) : (
                            <Link2 size={17} aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                </section>
              ) : null}

              {showAadiSection ? (
                <section className="ch-section" aria-labelledby="ch-aadi-title">
                  <div className="ch-section-head">
                    <div>
                      <p className="ch-section-kicker">Curated solution decks</p>
                      <h2 id="ch-aadi-title" className="ch-section-title">
                        Aadi Enterprises — Curated Solution Decks
                      </h2>
                    </div>
                    <span className="ch-section-count">
                      {aadiCards.length} {aadiCards.length === 1 ? "deck" : "decks"}
                    </span>
                  </div>

                  <ul className="ch-grid">
                    {aadiCards.map((catalog) => (
                      <li key={catalog.slug} className="ch-card">
                        <Link
                          to={`/catalog/${catalog.slug}`}
                          className={`ch-cover ch-cover--${catalog.orientation}`}
                          aria-label={`Open the ${catalog.title} interactive catalogue`}
                          onClick={(event) => handleCatalogClick(event, catalog, "Cover")}
                        >
                          <img
                            src={getAssetUrl(catalog.coverImage)}
                            alt={`Cover of the ${catalog.title}`}
                            width={coverWidth(catalog)}
                            height={coverHeight(catalog)}
                            loading="lazy"
                            decoding="async"
                          />
                          <span className="ch-cover-badge">{catalog.pageCount} pages</span>
                          {catalog.skuCount ? (
                            <span className="ch-cover-sku">{catalog.skuCount} SKUs</span>
                          ) : null}
                          <span className="ch-cover-format">{formatLabel(catalog)}</span>
                        </Link>

                        <div className="ch-card-body">
                          <div className="ch-card-meta">
                            <span className="ch-publisher">{publisherLabel(catalog)}</span>
                            <span className="ch-card-meta-right">
                              <span className="ch-sector">{catalog.sector}</span>
                              <span
                                className={`ch-access-label${unlocked ? " is-unlocked" : ""}`}
                              >
                                {unlocked ? (
                                  <Check size={11} aria-hidden="true" />
                                ) : (
                                  <Lock size={11} aria-hidden="true" />
                                )}
                                {unlocked ? "Unlocked" : "Request access"}
                              </span>
                            </span>
                          </div>
                          <h3 className="ch-card-title">{catalog.title}</h3>
                          <p className="ch-card-subtitle">{catalog.subtitle}</p>
                          <p className="ch-card-text">{catalog.description}</p>

                          <div className="ch-actions">
                            <Link
                              to={`/catalog/${catalog.slug}`}
                              className="ch-primary"
                              onClick={(event) =>
                                handleCatalogClick(event, catalog, "Open Catalogue")
                              }
                            >
                              Open Catalogue
                              <ArrowUpRight size={16} aria-hidden="true" />
                            </Link>
                            <button
                              type="button"
                              className="ch-copy"
                              onClick={() => void shareCatalog(catalog)}
                              aria-label={`Copy link to ${catalog.title}`}
                              title="Copy catalogue link"
                            >
                              {copiedSlug === catalog.slug ? (
                                <Check size={17} aria-hidden="true" />
                              ) : (
                                <Link2 size={17} aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {showDivider ? (
                <div className="ch-divider" aria-hidden="true">
                  <span />
                </div>
              ) : null}

              {showBrandSection ? (
                <section className="ch-section" aria-labelledby="ch-brand-title">
                  <div className="ch-section-head">
                    <div>
                      <p className="ch-section-kicker">Original brand catalogues</p>
                      <h2 id="ch-brand-title" className="ch-section-title">
                        Original Brand Catalogues
                      </h2>
                    </div>
                    <span className="ch-section-count">
                      {brandCards.length}{" "}
                      {brandCards.length === 1 ? "catalogue" : "catalogues"}
                    </span>
                  </div>

                  <ul className="ch-grid">
                    {brandCards.map((catalog) => (
                      <li key={catalog.slug} className="ch-card">
                        <Link
                          to={`/catalog/${catalog.slug}`}
                          className={`ch-cover ch-cover--${catalog.orientation}`}
                          aria-label={`Open the ${catalog.title} interactive catalogue`}
                          onClick={(event) => handleCatalogClick(event, catalog, "Cover")}
                        >
                          <img
                            src={getAssetUrl(catalog.coverImage)}
                            alt={`Cover of the ${catalog.title}`}
                            width={coverWidth(catalog)}
                            height={coverHeight(catalog)}
                            loading="lazy"
                            decoding="async"
                          />
                          {catalog.isAuthorizedPartner ? (
                            <span className="ch-cover-flag ch-cover-flag--partner">
                              <BadgeCheck size={12} aria-hidden="true" />
                              Authorized Partner
                            </span>
                          ) : null}
                          <span className="ch-cover-badge">{catalog.pageCount} pages</span>
                          {catalog.skuCount ? (
                            <span className="ch-cover-sku">{catalog.skuCount} SKUs</span>
                          ) : null}
                          <span className="ch-cover-format">{formatLabel(catalog)}</span>
                        </Link>

                        <div className="ch-card-body">
                          <div className="ch-card-meta">
                            <span className="ch-publisher">{publisherLabel(catalog)}</span>
                            <span className="ch-card-meta-right">
                              <span className="ch-sector">{catalog.sector}</span>
                              <span
                                className={`ch-access-label${unlocked ? " is-unlocked" : ""}`}
                              >
                                {unlocked ? (
                                  <Check size={11} aria-hidden="true" />
                                ) : (
                                  <Lock size={11} aria-hidden="true" />
                                )}
                                {unlocked ? "Unlocked" : "Request access"}
                              </span>
                            </span>
                          </div>
                          <h3 className="ch-card-title">{catalog.title}</h3>
                          <p className="ch-card-subtitle">{catalog.subtitle}</p>
                          <p className="ch-card-text">{catalog.description}</p>

                          <div className="ch-actions">
                            <Link
                              to={`/catalog/${catalog.slug}`}
                              className="ch-primary"
                              onClick={(event) =>
                                handleCatalogClick(event, catalog, "Open Catalogue")
                              }
                            >
                              Open Catalogue
                              <ArrowUpRight size={16} aria-hidden="true" />
                            </Link>
                            <button
                              type="button"
                              className="ch-copy"
                              onClick={() => void shareCatalog(catalog)}
                              aria-label={`Copy link to ${catalog.title}`}
                              title="Copy catalogue link"
                            >
                              {copiedSlug === catalog.slug ? (
                                <Check size={17} aria-hidden="true" />
                              ) : (
                                <Link2 size={17} aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </>
          )}
        </div>
      </main>

      <div
        className={`ch-toast${copiedSlug || copyFailed ? " is-visible" : ""}${
          copyFailed ? " ch-toast--error" : ""
        }`}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {copiedSlug || copyFailed
          ? copyFailed
            ? "Couldn’t copy link"
            : "Link copied"
          : ""}
      </div>
    </div>
  );
}
