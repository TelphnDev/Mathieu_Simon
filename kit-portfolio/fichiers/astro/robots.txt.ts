import type { APIRoute } from "astro";

/** robots.txt généré au build, avec l'adresse du sitemap tirée de `site`. */
export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL("/sitemap-index.xml", site).href;
  const llms = new URL("/llms.txt", site).href;
  return new Response(`User-agent: *\nAllow: /\n\n# Résumé du site pour les agents IA : ${llms}\nSitemap: ${sitemap}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
