import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwind from "@astrojs/tailwind";

/**
 * Despliegue dual temporal: Vercel en la raiz y GitHub Pages en `/MDO`.
 * Ver `docs/despliegue-github-pages.md`, «4. Estado actual y cambio al dominio propio».
 */
const site = process.env.PUBLIC_SITE_URL ?? "https://mdo-alpha.vercel.app";
const base = process.env.PUBLIC_BASE_PATH ?? "/";

/*
 * Debe coincidir con el valor por defecto de `CANONICAL_BASE` en
 * `src/lib/seo.ts`, que es donde esta explicado por que el canonico es Vercel
 * y no GitHub Pages. Se repite porque este archivo corre en Node antes de que
 * exista el alias `@/`, y duplicar una cadena es preferible a un import que
 * complique la configuracion.
 */
const canonical = (
  process.env.PUBLIC_CANONICAL_URL ?? "https://mdo-alpha.vercel.app"
).replace(/\/+$/, "");

export default defineConfig({
  site,
  base,
  output: "static",
  server: {
    host: true,
    port: 8080,
  },
  integrations: [
    react(),
    tailwind(),
    /*
     * El sitemap lista SIEMPRE las URL canonicas, las emita el host que las
     * emita. `public/robots.txt` apunta al sitemap del host canonico.
     */
    sitemap({
      serialize(item) {
        const prefijoLocal = new URL(base, site).href.replace(/\/+$/, "");
        if (item.url.startsWith(prefijoLocal)) {
          item.url = canonical + item.url.slice(prefijoLocal.length);
        }
        return item;
      },
    }),
  ],
});
