import type { APIRoute } from "astro";
import { personne, seo } from "../data/site";

/** Manifeste web (icône et couleurs lors d'un ajout à l'écran d'accueil). */
export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      name: seo.nomSite,
      short_name: personne.prenom,
      description: seo.description,
      lang: seo.langue,
      start_url: "/",
      display: "browser",
      background_color: "#f5f4f0",
      theme_color: "#f5f4f0",
      icons: [
        { src: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
        { src: "/icon-512.png", type: "image/png", sizes: "512x512" },
      ],
    }),
    { headers: { "Content-Type": "application/manifest+json" } },
  );
