import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, Link2 } from "lucide-react";
import { SITE_URL } from "../components/Seo/Seo";
import { getAssetUrl } from "../utils";
import { CATALOGS, CATALOG_FILTERS, type CatalogEntry, type CatalogFilter } from "../data/catalogs";
import "./CatalogsHubPage.css";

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
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      const ok = document.execCommand("copy");
      field.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export default function CatalogsHubPage() {
  const [filter, setFilter] = useState<CatalogFilter>("All");
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const copyTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => window.clearTimeout(copyTimer.current);
  }, []);

  const visible = useMemo(
    () => (filter === "All" ? CATALOGS : CATALOGS.filter((catalog) => catalog.category === filter)),
    [filter],
  );

  const shareCatalog = async (catalog: CatalogEntry) => {
    const url = `${SITE_URL}/catalog/${catalog.slug}`;
    if (!(await copyText(url))) return;
    setCopiedSlug(catalog.slug);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopiedSlug(null), 2000);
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

          <div className="ch-filters" role="group" aria-label="Filter catalogues by category">
            {CATALOG_FILTERS.map((option) => {
              const count =
                option === "All"
                  ? CATALOGS.length
                  : CATALOGS.filter((catalog) => catalog.category === option).length;
              return (
                <button
                  key={option}
                  type="button"
                  className={`ch-filter${filter === option ? " is-active" : ""}`}
                  aria-pressed={filter === option}
                  onClick={() => setFilter(option)}
                >
                  {option}
                  <span className="ch-filter-count">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <section className="ch-body" aria-label="Available catalogues">
        <div className="ch-shell">
          {visible.length === 0 ? (
            <p className="ch-empty">No catalogues in this category yet.</p>
          ) : (
            <ul className="ch-grid">
              {visible.map((catalog, index) => (
                <li key={catalog.slug} className="ch-card">
                  <Link
                    to={`/catalog/${catalog.slug}`}
                    className={`ch-cover ch-cover--${catalog.orientation}`}
                    aria-label={`Open the ${catalog.title} interactive catalogue`}
                  >
                    <img
                      src={getAssetUrl(catalog.coverImage)}
                      alt={`Cover of the ${catalog.title}`}
                      width={
                        catalog.coverWidth ??
                        (catalog.orientation === "landscape" ? 1600 : 1240)
                      }
                      height={
                        catalog.coverHeight ??
                        (catalog.orientation === "landscape" ? 894 : 1754)
                      }
                      loading="lazy"
                      decoding="async"
                    />
                    {index === 0 ? (
                      <span className="ch-cover-featured">
                        Featured / Company Profile
                      </span>
                    ) : null}
                    <span className="ch-cover-badge">{catalog.pageCount} pages</span>
                    <span className="ch-cover-format">
                      {catalog.formatLabel ??
                        (catalog.orientation === "landscape"
                          ? "Widescreen slides"
                          : "Portrait spreads")}
                    </span>
                  </Link>

                  <div className="ch-card-body">
                    <p className="ch-category">{catalog.category}</p>
                    <h2 className="ch-card-title">{catalog.title}</h2>
                    <p className="ch-card-subtitle">{catalog.subtitle}</p>
                    <p className="ch-card-text">{catalog.description}</p>

                    <div className="ch-actions">
                      <Link to={`/catalog/${catalog.slug}`} className="ch-primary">
                        Open Interactive Catalogue
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        className="ch-secondary"
                        onClick={() => void shareCatalog(catalog)}
                      >
                        {copiedSlug === catalog.slug ? (
                          <Check size={15} aria-hidden="true" />
                        ) : (
                          <Link2 size={15} aria-hidden="true" />
                        )}
                        {copiedSlug === catalog.slug ? "Link copied" : "Share Link"}
                      </button>
                    </div>
                    <span className="ch-share-status" role="status" aria-live="polite">
                      {copiedSlug === catalog.slug
                        ? `${catalog.shortTitle} link copied to your clipboard.`
                        : ""}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
