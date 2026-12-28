import { defineConfig, type Plugin } from "vite";
import { fileURLToPath } from "node:url";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { CATALOGS, type CatalogEntry } from "./src/react-app/data/catalog-entries";
import { OG_IMAGE_URL, ROUTE_META, SITE_URL } from "./src/react-app/data/seo-meta";
import {
	SOLUTION_FAQS,
	buildFaqSchema,
	faqSchemaId,
} from "./src/react-app/data/solutions-faqs";

type ShellPage = {
	page: number;
	image?: string;
	label?: string;
	skus?: string[];
	items?: Array<{ label?: string }>;
};

type CatalogIndex = {
	title?: string;
	subtitle?: string;
	cover?: string;
	totalPages?: number;
	pages?: ShellPage[];
};

type ShellMeta = {
	title: string;
	description: string;
	/** Root-relative path (or absolute URL) used for canonical + og:url. */
	canonicalPath: string;
	/** Root-relative path or absolute URL for og:image / twitter:image. */
	image: string;
	imageAlt: string;
};

const SITE_ORIGIN = SITE_URL.replace(/\/+$/, "");

function escapeHtml(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/"/g, "&quot;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;");
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function absoluteUrl(pathOrUrl: string): string {
	if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
	return `${SITE_ORIGIN}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

function upsertTag(html: string, pattern: RegExp, tagHtml: string): string {
	let replaced = false;
	const next = html.replace(pattern, () => {
		if (replaced) return "";
		replaced = true;
		return tagHtml;
	});
	return replaced
		? next
		: next.replace(/<\/head>/i, `    ${tagHtml}\n    </head>`);
}

function upsertMeta(
	html: string,
	attr: "name" | "property",
	key: string,
	content: string,
): string {
	const pattern = new RegExp(
		`<meta\\b[^>]*\\b${attr}=["']${escapeRegExp(key)}["'][^>]*>`,
		"gi",
	);
	const tag = `<meta ${attr}="${escapeHtml(key)}" content="${escapeHtml(content)}" />`;
	return upsertTag(html, pattern, tag);
}

function upsertCanonical(html: string, href: string): string {
	const pattern = /<link\b[^>]*\brel=["']canonical["'][^>]*>/gi;
	return upsertTag(
		html,
		pattern,
		`<link rel="canonical" href="${escapeHtml(href)}" />`,
	);
}

/**
 * Replace (or add) route-specific title, description, canonical and social
 * tags so social crawlers that do not execute React still see unique previews.
 */
function injectMeta(template: string, meta: ShellMeta): string {
	const canonicalUrl = absoluteUrl(meta.canonicalPath);
	const imageUrl = absoluteUrl(meta.image);
	const title = meta.title;
	const description = meta.description;
	const imageAlt = meta.imageAlt;

	let html = template;
	html = upsertTag(
		html,
		/<title\b[^>]*>[\s\S]*?<\/title>/i,
		`<title>${escapeHtml(title)}</title>`,
	);
	html = upsertMeta(html, "name", "description", description);
	html = upsertCanonical(html, canonicalUrl);
	html = upsertMeta(html, "property", "og:title", title);
	html = upsertMeta(html, "property", "og:description", description);
	html = upsertMeta(html, "property", "og:url", canonicalUrl);
	html = upsertMeta(html, "property", "og:type", "website");
	html = upsertMeta(html, "property", "og:site_name", "Aadi Enterprises");
	html = upsertMeta(html, "property", "og:image", imageUrl);
	html = upsertMeta(html, "property", "og:image:secure_url", imageUrl);
	html = upsertMeta(html, "property", "og:image:alt", imageAlt);
	html = upsertMeta(html, "name", "twitter:card", "summary_large_image");
	html = upsertMeta(html, "name", "twitter:title", title);
	html = upsertMeta(html, "name", "twitter:description", description);
	html = upsertMeta(html, "name", "twitter:image", imageUrl);
	html = upsertMeta(html, "name", "twitter:image:alt", imageAlt);
	return html;
}

function catalogPageDescription(
	catalog: CatalogEntry | undefined,
	index: CatalogIndex,
	slug: string,
	page: ShellPage,
): string {
	const shortTitle = catalog?.shortTitle ?? catalog?.title ?? index.title ?? slug;
	const totalPages = catalog?.pageCount ?? index.totalPages;
	const label = page.label?.trim();
	const skus = (page.skus ?? []).filter(Boolean);
	const itemLabels = (page.items ?? [])
		.map((item) => item.label?.trim() ?? "")
		.filter(Boolean);

	if (!label && !skus.length && !itemLabels.length) {
		return (
			catalog?.description ??
			index.subtitle ??
			`Browse ${shortTitle} — page ${page.page}${
				totalPages ? ` of ${totalPages}` : ""
			} — and enquire on WhatsApp.`
		);
	}

	return [
		`Browse page ${page.page}${totalPages ? ` of ${totalPages}` : ""} of the ${shortTitle}.`,
		label ? `${label}.` : null,
		skus.length ? `Product codes: ${skus.slice(0, 6).join(", ")}.` : null,
		!skus.length && itemLabels.length
			? `Products: ${itemLabels.slice(0, 4).join(", ")}.`
			: null,
		"Search by product, series or code, and enquire on WhatsApp.",
	]
		.filter(Boolean)
		.join(" ");
}

/**
 * GitHub Pages is a plain static file server with no SPA fallback: any
 * request that does not match a file serves public/404.html with HTTP 404,
 * so deep links like /about are "Not found" to crawlers. Emitting a copy of
 * the app shell as dist/<route>/index.html for each canonical route makes
 * Pages serve the React app with HTTP 200; client-side routing takes over
 * from there. Exact file matches (sitemap.xml, robots.txt, assets) are
 * unaffected — Pages only uses these for otherwise-unmatched paths.
 *
 * Each shell bakes in the route's own title, description, canonical, Open
 * Graph and Twitter tags because social crawlers do not execute JavaScript.
 */
function spaRouteFallbacks(): Plugin {
	return {
		name: "spa-route-fallbacks",
		apply: "build",
		async writeBundle(options) {
			const dir = options.dir ?? "dist";
			const template = await readFile(`${dir}/index.html`, "utf8");
			const sitemapPaths = new Set<string>();

			// Main site routes share the same unique metadata as Seo.tsx.
			for (const [routePath, routeMeta] of Object.entries(ROUTE_META)) {
				if (routePath === "/brands") continue;
				sitemapPaths.add(routePath);
				if (routePath === "/") continue;
				const route = routePath.replace(/^\/+/, "");
				const canonicalPath = routePath === "/brands" ? "/products" : routePath;
				let shell = injectMeta(template, {
					title: routeMeta.title,
					description: routeMeta.description,
					canonicalPath,
					image: OG_IMAGE_URL,
					imageAlt: "Aadi Enterprises hospitality solutions",
				});
				// Solution landing pages carry a FAQPage schema. Bake it into the
				// static shell so crawlers see it without executing React; the
				// client component reuses the same script id on hydration.
				const faqs = SOLUTION_FAQS[routePath];
				if (faqs && faqs.length > 0) {
					const jsonLd = JSON.stringify(buildFaqSchema(faqs)).replace(
						/</g,
						"\\u003c",
					);
					shell = shell.replace(
						/<\/head>/i,
						`    <script type="application/ld+json" id="${faqSchemaId(routePath)}">${jsonLd}</script>\n  </head>`,
					);
				}
				await mkdir(`${dir}/${route}`, { recursive: true });
				await writeFile(`${dir}/${route}/index.html`, shell);
			}

			// Catalogue viewer links are shared page by page, so give every
			// extracted catalogue and page its own HTTP 200 app shell with its
			// own title, description and preview image.
			try {
				const catalogsDir = `${dir}/catalogs`;
				const entries = await readdir(catalogsDir, { withFileTypes: true });
				const metaBySlug = new Map(CATALOGS.map((catalog) => [catalog.slug, catalog]));
				for (const entry of entries) {
					if (!entry.isDirectory()) continue;
					const slug = entry.name;
					const index = JSON.parse(
						await readFile(`${catalogsDir}/${slug}/index.json`, "utf8"),
					) as CatalogIndex;
					const catalog = metaBySlug.get(slug);
					const title = catalog?.title ?? index.title ?? slug;
					const shortTitle = catalog?.shortTitle ?? title;
					const coverImage =
						catalog?.coverImage ??
						index.cover ??
						index.pages?.[0]?.image ??
						`/catalogs/${slug}/pages/page-001.webp`;
					const description =
						catalog?.description ??
						index.subtitle ??
						`Browse ${title} page by page and enquire on WhatsApp.`;

					const rootShell = injectMeta(template, {
						title: `${title} | Aadi Enterprises`,
						description,
						canonicalPath: `/catalog/${slug}`,
						image: coverImage,
						imageAlt: `Cover of ${title}`,
					});
					await mkdir(`${dir}/catalog/${slug}`, { recursive: true });
					await writeFile(`${dir}/catalog/${slug}/index.html`, rootShell);
					sitemapPaths.add(`/catalog/${slug}`);

					for (const page of index.pages ?? []) {
						const pageDir = `${dir}/catalog/${slug}/page/${page.page}`;
						const pageShell = injectMeta(template, {
							title: `${shortTitle} — Page ${page.page} | Aadi Enterprises`,
							description: catalogPageDescription(catalog, index, slug, page),
							canonicalPath: `/catalog/${slug}/page/${page.page}`,
							image: page.image ?? coverImage,
							imageAlt: `${title}, page ${page.page}`,
						});
						await mkdir(pageDir, { recursive: true });
						await writeFile(`${pageDir}/index.html`, pageShell);
						sitemapPaths.add(`/catalog/${slug}/page/${page.page}`);
					}
				}
			} catch (error) {
				console.warn("[spa-route-fallbacks] Skipped catalogue routes:", error);
			}

			// Emit a complete sitemap covering every static route, catalogue root
			// and catalogue page shell, so search engines can discover deep pages.
			const sitemapXml = [
				'<?xml version="1.0" encoding="UTF-8"?>',
				'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
				...Array.from(sitemapPaths)
					.sort()
					.map(
						(routePath) =>
							`  <url>\n    <loc>${escapeHtml(absoluteUrl(routePath))}</loc>\n  </url>`,
					),
				"</urlset>",
				"",
			].join("\n");
			await writeFile(`${dir}/sitemap.xml`, sitemapXml, "utf8");
		},
	};
}

export default defineConfig({
	plugins: [react(), tailwindcss(), spaRouteFallbacks()],
	resolve: {
		alias: {
			"@": fileURLToPath(new URL("./src/react-app", import.meta.url)),
		},
	},
	base: "/", // Custom domain serves from root
	server: {
		watch: {
			// Excel workbooks and video assets are frequently held open by
			// Windows applications, which locks them and crashes Vite's
			// watcher with EBUSY. They are static source material, never
			// imported by the app.
			ignored: [
				"**/*.xlsx",
				"**/*.mp4",
				"**/*.mov",
				"**/*.webm",
				"**/public/Videos/**",
			],
		},
	},
});
