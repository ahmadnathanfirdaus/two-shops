import { cp } from "node:fs/promises";
import { join, resolve } from "node:path";
import composeTs from "compose-typescript/vite";
import { defineConfig, type Plugin } from "vite";

/**
 * Every page renders in the browser, so the build writes a single index.html. Hosts for files, such as GitHub Pages, want a file
 * for every address: each page gets a copy, and 404.html answers all others.
 */
const oneFilePerPage = (pages: readonly string[]): Plugin => {
  let outDir: string | null = null;
  return {
    name: "one-file-per-page", apply: "build", enforce: "post",
    // The export of the pages is a build of its own, inside of this one.
    configResolved: (config) => { outDir = config.build.ssr ? null : resolve(config.root, config.build.outDir); },
    closeBundle: {
      order: "post", sequential: true,
      handler: async () => {
        if (outDir === null) return;
        for (const page of [...pages.map((name) => `${name}/index.html`), "404.html"]) await cp(join(outDir, "index.html"), join(outDir, page));
      },
    },
  };
};

export default defineConfig({
  // For a site in a folder: BASE=/two-shops/ bun run build
  base: process.env.BASE ?? "/",
  plugins: [
    composeTs({
      pwa: {
        name: "Two shops", shortName: "Two shops", description: "The back office of a coffee roastery and a plant nursery.", lang: "en-GB",
        icons: ["/icon-180.png", "/icon-192.png", "/icon-512.png", { src: "/icon-maskable.png", purpose: "maskable" }], themeColor: "#f5f6f7", themeColorDark: "#24272b",
      },
    }),
    oneFilePerPage(["orders", "order", "slips", "deliveries", "products", "product", "sales", "settings"]),
  ],
});
