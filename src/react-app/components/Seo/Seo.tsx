import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { brandDirectory } from "../../data/brand-directory";
import { getBrandCollection } from "../../data/brand-collections";
import { CATALOGUE_GROUP_LABELS } from "../../data/catalogue-groups";
import type { CatalogueBrandProfile } from "../../data/catalogue.types";
import {
  HOME_META,
  OG_IMAGE_URL,
  ROUTE_META,
  SITE_URL,
  type PageMeta,
} from "../../data/seo-meta";

export { SITE_URL };

/** Brand collection pages that are not published (or unknown slugs). */
const BRAND_COLLECTION_UNAVAILABLE_META: PageMeta = {
  title: "Brand Collection | Aadi Enterprises",
  description:
    "This brand collection is not published yet. Browse the Aadi Enterprises brand directory to explore confirmed brands and the ranges recorded in the catalogue.",
};

const BRAND_COLLECTION_PATH = /^\/products\/brand\/([^/]+)$/;

/**
 * Metadata for a published brand collection. Titles and descriptions only
 * restate verified catalogue facts: brand name, category and range count.
 */
function brandCollectionMeta(brand: CatalogueBrandProfile): PageMeta {
  const categories = brand.groupIds
    .map((id) => CATALOGUE_GROUP_LABELS[id])
    .join(" and ");
  const rangeCount = brand.rangeIds.length;
  return {
    title: `${brand.displayName} Collection | ${categories} | Aadi Enterprises`,
    description: `${brand.displayName} in the Aadi Enterprises catalogue: ${rangeCount} confirmed ${
      rangeCount === 1 ? "range" : "ranges"
    } in ${categories}. View range details, request a quote or enquire on WhatsApp.`,
  };
}

function upsertDescription(content: string): void {
  let tag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute("name", "description");
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

/**
 * Exactly one canonical tag per route. Creates it if absent and removes any
 * extras so crawlers never see duplicates. Paths are clean (no query strings,
 * hashes, or trailing slashes except the root "/").
 */
function upsertCanonical(path: string): void {
  const canonicalPath = path === "/" ? "/" : path;
  const tags = Array.from(
    document.querySelectorAll<HTMLLinkElement>('link[rel="canonical"]')
  );
  const tag = tags[0] ?? document.createElement("link");
  if (!tag.parentNode) {
    tag.setAttribute("rel", "canonical");
    document.head.appendChild(tag);
  }
  tag.setAttribute("href", `${SITE_URL}${canonicalPath}`);
  for (const extra of tags.slice(1)) {
    extra.remove();
  }
}

/**
 * Generic upsert for named head tags (property="og:*" or name="twitter:*").
 * Creates the tag if absent and removes extras so each key exists exactly
 * once, then sets its content. Old values are updated, never duplicated.
 */
function upsertHeadTag(attr: "property" | "name", key: string, content: string): void {
  const selector = `meta[${attr}="${key}"]`;
  const tags = Array.from(document.querySelectorAll<HTMLMetaElement>(selector));
  const tag = tags[0] ?? document.createElement("meta");
  if (!tag.parentNode) {
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
  for (const extra of tags.slice(1)) {
    extra.remove();
  }
}

function applyHead(
  meta: PageMeta,
  canonicalPath: string,
  image?: string,
  imageAlt?: string
): void {
  const canonicalUrl = `${SITE_URL}${canonicalPath === "/" ? "/" : canonicalPath}`;
  const socialImage = image
    ? image.startsWith("http")
      ? image
      : `${SITE_URL}${image}`
    : OG_IMAGE_URL;
  document.title = meta.title;
  upsertDescription(meta.description);
  upsertCanonical(canonicalPath);
  upsertHeadTag("property", "og:title", meta.title);
  upsertHeadTag("property", "og:description", meta.description);
  upsertHeadTag("property", "og:url", canonicalUrl);
  upsertHeadTag("property", "og:type", "website");
  upsertHeadTag("property", "og:site_name", "Aadi Enterprises");
  upsertHeadTag("property", "og:locale", "en_IN");
  upsertHeadTag("property", "og:image", socialImage);
  upsertHeadTag("property", "og:image:secure_url", socialImage);
  upsertHeadTag(
    "property",
    "og:image:alt",
    imageAlt ?? "Aadi Enterprises hospitality solutions"
  );
  upsertHeadTag("name", "robots", "index, follow, max-image-preview:large");
  upsertHeadTag("name", "twitter:card", "summary_large_image");
  upsertHeadTag("name", "twitter:title", meta.title);
  upsertHeadTag("name", "twitter:description", meta.description);
  upsertHeadTag("name", "twitter:image", socialImage);
  upsertHeadTag(
    "name",
    "twitter:image:alt",
    imageAlt ?? "Aadi Enterprises hospitality solutions"
  );
}

/**
 * Route-driven document head manager (Step 1: title + meta description;
 * Step 2: canonical URL; Step 3: Open Graph + Twitter sharing metadata).
 * Rendered once inside the Router in App.tsx; updates on every navigation.
 * No SEO library introduced — uses the platform document API directly.
 * NOTE: no twitter:site/creator tags — no official X handle is confirmed
 * in the repository, and handles must not be invented.
 */
export interface SeoProps {
  /** Page-specific title and description. When set, overrides the route table. */
  title?: string;
  description?: string;
  /** Path used for the canonical tag and og:url, e.g. "/catalog/tramontina/page/12". */
  canonicalPath?: string;
  /** Absolute path or URL for the social-sharing image. */
  image?: string;
  /** Alt text for the social-sharing image. */
  imageAlt?: string;
}

/**
 * Routes whose metadata is owned by a page-level <Seo {...props} /> instance
 * (dynamic content such as the catalogue viewer). The global instance skips
 * them so the two never race for document.title.
 */
const PAGE_OWNED_PREFIXES = ["/catalog/", "/products/brand/salva"];

const Seo: React.FC<SeoProps> = ({
  title,
  description,
  canonicalPath: canonicalOverride,
  image,
  imageAlt,
}) => {
  const { pathname } = useLocation();
  const hasOverride = Boolean(
    title || description || canonicalOverride || image || imageAlt
  );

  useEffect(() => {
    const key =
      pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;

    if (hasOverride) {
      const overrideMeta: PageMeta = {
        title: title ?? HOME_META.title,
        description: description ?? HOME_META.description,
      };
      applyHead(overrideMeta, canonicalOverride ?? key, image, imageAlt);
      return;
    }

    if (PAGE_OWNED_PREFIXES.some((prefix) => key.startsWith(prefix))) return;

    const brandMatch = key.match(BRAND_COLLECTION_PATH);
    let meta: PageMeta;
    let canonicalPath: string;

    if (brandMatch) {
      // Dynamic brand collection route: resolve the slug against the curated
      // directory and the published launch list.
      const slug = decodeURIComponent(brandMatch[1]).toLowerCase();
      const brand = brandDirectory.brandBySlug.get(slug);
      const published = getBrandCollection(slug);

      if (brand && published) {
        meta = brandCollectionMeta(brand);
        canonicalPath = `/products/brand/${brand.slug}`;
      } else {
        // Unknown or unlaunched brands are not indexable content; point
        // search engines at the directory that owns those entries.
        meta = BRAND_COLLECTION_UNAVAILABLE_META;
        canonicalPath = "/products/brands";
      }
    } else {
      meta = ROUTE_META[key] ?? HOME_META;
      // The legacy /brands alias redirects to /products — canonicalize it
      // to the products URL so both never compete in the index.
      canonicalPath =
        key === "/brands" ? "/products" : ROUTE_META[key] ? key : "/";
    }

    applyHead(meta, canonicalPath);
  }, [
    pathname,
    hasOverride,
    title,
    description,
    canonicalOverride,
    image,
    imageAlt,
  ]);

  return null;
};

export default Seo;
