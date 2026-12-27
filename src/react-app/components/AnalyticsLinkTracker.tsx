import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  trackEmailClick,
  trackPhoneClick,
  trackWhatsAppClick,
} from "../lib/analytics";
import { getCatalog } from "../data/catalogs";

/**
 * Delegated conversion tracking for every contact link on the site.
 *
 * A single document-level click listener catches all current and future
 * `wa.me`, `tel:` and `mailto:` anchors, so no contact link is missed when a
 * page or component is added later. Optional `data-analytics-label` and
 * `data-analytics-product` attributes override the inferred context.
 */

function cleanLabel(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

function inferProductContext(pathname: string): string {
  const catalogMatch = pathname.match(/^\/catalog\/([^/]+)/);
  if (catalogMatch) {
    const catalog = getCatalog(decodeURIComponent(catalogMatch[1]));
    return catalog?.title ?? "Catalogue";
  }
  if (pathname === "/catalogs" || pathname === "/catalog") return "Catalogues";

  const brandMatch = pathname.match(/^\/products\/brand\/([^/]+)/);
  if (brandMatch) {
    return decodeURIComponent(brandMatch[1])
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }
  if (pathname.startsWith("/products")) return "Products";
  if (pathname === "/contact") return "Contact page";
  if (pathname === "/partners") return "Partners page";
  if (pathname === "/clients") return "Clients page";
  if (pathname === "/about") return "About page";
  return "General enquiry";
}

function anchorLabel(anchor: HTMLAnchorElement, fallback: string): string {
  return (
    cleanLabel(anchor.dataset.analyticsLabel) ||
    cleanLabel(anchor.getAttribute("aria-label")) ||
    cleanLabel(anchor.textContent) ||
    fallback
  );
}

const AnalyticsLinkTracker: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;

      // Links that call a tracking helper directly opt out of the delegated
      // listener so a single click is never counted twice.
      if (anchor.hasAttribute("data-analytics-manual")) return;

      const href = anchor.getAttribute("href") ?? "";
      const page =
        pathname.length > 1 && pathname.endsWith("/")
          ? pathname.slice(0, -1)
          : pathname;

      const productFromAttr = cleanLabel(
        anchor.dataset.analyticsProduct ??
          anchor.closest<HTMLElement>("[data-analytics-product]")?.dataset
            .analyticsProduct
      );
      const productContext =
        productFromAttr || inferProductContext(pathname);

      if (/^(https?:)?\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//i.test(href)) {
        trackWhatsAppClick({
          label: anchorLabel(anchor, "WhatsApp"),
          page,
          productOrCatalogue: productContext,
        });
        return;
      }

      if (/^tel:/i.test(href)) {
        trackPhoneClick(anchorLabel(anchor, "Phone"), page);
        return;
      }

      if (/^mailto:/i.test(href)) {
        trackEmailClick(anchorLabel(anchor, "Email"), page);
      }
    };

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [pathname]);

  return null;
};

export default AnalyticsLinkTracker;
