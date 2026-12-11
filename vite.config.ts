import { defineConfig, type Plugin } from "vite";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";

/**
 * GitHub Pages is a plain static file server with no SPA fallback: any
 * request that does not match a file serves public/404.html with HTTP 404,
 * so deep links like /about are "Not found" to crawlers. Emitting a copy of
 * the app shell as dist/<route>/index.html for each canonical route makes
 * Pages serve the React app with HTTP 200; client-side routing takes over
 * from there. Exact file matches (sitemap.xml, robots.txt, assets) are
 * unaffected — Pages only uses these for otherwise-unmatched paths.
 */
function spaRouteFallbacks(): Plugin {
	return {
		name: "spa-route-fallbacks",
		apply: "build",
		async writeBundle(options) {
			const dir = options.dir ?? "dist";
			const { readdir, readFile, writeFile, mkdir } = await import("node:fs/promises");
			const shell = await readFile(`${dir}/index.html`, "utf8");
			for (const route of ["about", "products", "catalogs", "brands", "clients", "partners", "contact"]) {
				await mkdir(`${dir}/${route}`, { recursive: true });
				await writeFile(`${dir}/${route}/index.html`, shell);
			}

			// Catalogue viewer links are shared page by page, so give every
			// extracted catalogue and page its own HTTP 200 app shell too.
			try {
				const catalogsDir = `${dir}/catalogs`;
				const entries = await readdir(catalogsDir, { withFileTypes: true });
				for (const entry of entries) {
					if (!entry.isDirectory()) continue;
					const index = JSON.parse(
						await readFile(`${catalogsDir}/${entry.name}/index.json`, "utf8"),
					) as { pages?: Array<{ page: number }> };
					await mkdir(`${dir}/catalog/${entry.name}`, { recursive: true });
					await writeFile(`${dir}/catalog/${entry.name}/index.html`, shell);
					for (const page of index.pages ?? []) {
						const pageDir = `${dir}/catalog/${entry.name}/page/${page.page}`;
						await mkdir(pageDir, { recursive: true });
						await writeFile(`${pageDir}/index.html`, shell);
					}
				}
			} catch (error) {
				console.warn("[spa-route-fallbacks] Skipped catalogue routes:", error);
			}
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
