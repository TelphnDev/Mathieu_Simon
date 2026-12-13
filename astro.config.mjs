// @ts-check
import { defineConfig, fontProviders } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { readFile, writeFile, rm, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { networkInterfaces } from "node:os";

/**
 * URL de production. C'est la seule valeur à changer si le domaine change :
 * canonical, Open Graph, sitemap, robots.txt et JSON-LD en dépendent.
 * Domaine personnalisé servi à la racine → pas de `base`.
 */
const SITE = "https://simon-mathieu.fr";

/**
 * Pages réservées au développement : /docs (documentation des composants, tokens, pages)
 * et /cv/editeur (éditeur du CV généré).
 * Elles sont injectées UNIQUEMENT par `astro dev` : elles n'existent pas
 * dans le build de production (aucun fichier généré dans dist/).
 * @type {import("astro").AstroIntegration}
 */
const devPages = {
  name: "dev-pages",
  hooks: {
    "astro:config:setup": ({ command, injectRoute }) => {
      if (command !== "dev") return;
      injectRoute({ pattern: "/docs/[...page]", entrypoint: "./src/dev/docs.astro" });
      injectRoute({ pattern: "/cv/editeur", entrypoint: "./src/dev/cv-editeur.astro" });
    },
    // Enregistrement de l'éditeur du CV : POST /__cv écrit src/data/cv.json,
    // POST /__cv/pdf remplace public/cv.pdf. Accepté seulement depuis cet ordinateur.
    "astro:server:setup": ({ server }) => {
      server.middlewares.use("/__cv", async (req, res) => {
        // Adresses de cet ordinateur (127.0.0.1, mais aussi 192.168.x.x ou 172.x.x.x avec --host)
        const ici = Object.values(networkInterfaces()).flat().map((i) => i?.address);
        // Le formulaire doit venir de la page /cv/editeur du serveur de dev lui-même. Sans ce
        // contrôle, n'importe quel site ouvert dans le navigateur de cet ordinateur pouvait envoyer
        // un POST (requête « simple », sans CORS) et réécrire cv.json ou cv.pdf (CSRF).
        // Host vérifié aussi : protège du « DNS rebinding » (ce middleware passe avant celui de Vite).
        const hote = (/** @type {string | undefined} */ h) => (h ?? "").replace(/:\d+$/, "").replace(/^\[|\]$/g, "");
        const origine = req.headers.origin;
        const memeOrigine = !!origine && URL.canParse(origine) && new URL(origine).host === req.headers.host;
        const hoteLocal = hote(req.headers.host) === "localhost" || ici.includes(hote(req.headers.host));
        const local = ici.includes((req.socket.remoteAddress ?? "").replace(/^::ffff:/, "")) && memeOrigine && hoteLocal;
        if (req.method !== "POST" || !local) {
          res.statusCode = req.method !== "POST" ? 405 : 403;
          return res.end(req.method !== "POST" ? "Envoyer en POST" : "Enregistrement possible seulement depuis la page /cv/editeur, sur l'ordinateur qui lance npm run dev");
        }
        const morceaux = [];
        for await (const m of req) morceaux.push(m);
        const corps = Buffer.concat(morceaux);
        try {
          if (req.url === "/pdf") {
            if (corps.subarray(0, 5).toString() !== "%PDF-" || corps.length > 10e6) throw new Error("ce fichier n'est pas un PDF (10 Mo maximum)");
            await writeFile(new URL("./public/cv.pdf", import.meta.url), corps);
          } else {
            const { choix, contenu = null, empreinte = null, cadres } = JSON.parse(corps.toString("utf8"));
            if (choix !== "genere" && choix !== "pdf") throw new Error(`choix inconnu : ${choix}`);
            if (cadres !== undefined && (!Array.isArray(cadres) || !cadres.length || cadres.some((c) => !["etudiant", "pro", "perso"].includes(c))))
              throw new Error("cadres : au moins un parmi etudiant, pro, perso");
            if (contenu !== null && !Array.isArray(contenu.sections)) throw new Error("contenu du CV mal formé");
            await writeFile(new URL("./src/data/cv.json", import.meta.url), JSON.stringify({ choix, contenu, empreinte, ...(cadres && { cadres }) }, null, 2) + "\n");
          }
          res.end("ok");
        } catch (e) {
          res.statusCode = 400;
          res.end(e instanceof Error ? e.message : String(e));
        }
      });
    },
  },
};

/**
 * À la fin du build : PDF du CV généré (dist/cv-genere.pdf), imprimé par Chrome depuis /cv/.
 * Voir scripts/cv-pdf.mjs. Rien à faire quand la page /cv/ affiche public/cv.pdf.
 * @type {import("astro").AstroIntegration}
 */
const cvPdf = {
  name: "cv-pdf",
  hooks: {
    "astro:build:done": async ({ dir, logger }) => {
      const { choix } = JSON.parse(await readFile(new URL("./src/data/cv.json", import.meta.url), "utf8"));
      if (choix !== "genere") return;
      // CV généré : public/cv.pdf n'est plus affiché nulle part, on ne le publie pas
      // (il reste dans public/ pour revenir au mode "pdf").
      await rm(new URL("cv.pdf", dir), { force: true });
      const { genererPdfCv } = await import("./scripts/cv-pdf.mjs");
      try {
        await genererPdfCv({ dist: fileURLToPath(dir), log: logger });
      } catch (e) {
        // Chrome absent : le build passe, npm run verify signalera le lien cassé
        logger.error(`PDF du CV non créé : ${e instanceof Error ? e.message : e}`);
      }
    },
  },
};

/**
 * Documents de stage ou de projet (public/documents/) : seuls ceux qu’une page affiche sont publiés.
 * Un document en `brouillon: true` n’est cité par aucune page du build : son PDF est retiré de dist/,
 * il ne peut donc pas être lu en ligne par son adresse avant d’avoir été relu.
 * @type {import("astro").AstroIntegration}
 */
const documentsRelus = {
  name: "documents-relus",
  hooks: {
    "astro:build:done": async ({ dir, logger }) => {
      const tous = await readdir(dir, { recursive: true });
      const pages = await Promise.all(tous.filter((f) => f.endsWith(".html")).map((f) => readFile(new URL(f.replaceAll("\\", "/"), dir), "utf8")));
      const html = pages.join("\n");
      for (const f of tous.map((f) => f.replaceAll("\\", "/")).filter((f) => f.startsWith("documents/") && f.endsWith(".pdf"))) {
        if (html.includes(`/${f}`)) continue;
        await rm(new URL(f, dir));
        logger.info(`non publié (aucune page ne l’affiche, brouillon ?) : /${f}`);
      }
    },
  },
};

/**
 * Pages de redirection (voir `redirects` plus bas) : Astro les écrit en anglais, sans langue, avec
 * `content="0;url=…"`, refusé par le validateur du W3C (il faut une espace après le point-virgule).
 * Réécrites ici à la fin du build : même redirection, HTML valide et en français.
 * @type {import("astro").AstroIntegration}
 */
const redirectionsValides = {
  name: "redirections-valides",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      for (const [depuis, vers] of Object.entries(redirects)) {
        const fichier = new URL(`.${depuis}/index.html`, dir);
        const html = await readFile(fichier, "utf8").catch(() => null);
        if (!html?.includes('http-equiv="refresh"')) continue;
        await writeFile(
          fichier,
          `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Page déplacée : ${vers}</title><meta http-equiv="refresh" content="0; url=${vers}"><meta name="robots" content="noindex"><link rel="canonical" href="${SITE}${vers}"><body><p>Cette page a déménagé : <a href="${vers}">${SITE}${vers}</a></p></body></html>\n`,
        );
      }
    },
  },
};

/** `astro dev` (et non build / preview) */
const enDev = process.argv.includes("dev");

/** Analyse du poids des bundles : `ANALYZE=true npm run build` → stats.html */
const plugins = [];
if (process.env.ANALYZE === "true") {
  const { visualizer } = await import("rollup-plugin-visualizer");
  plugins.push(visualizer({ filename: "stats.html", gzipSize: true, brotliSize: true }));
}

/** Anciennes adresses du site → nouvelles pages (pages de redirection statiques) */
const redirects = {
  "/projet": "/projets/",
  "/competence": "/competences/",
  "/parcours": "/a_propos/parcours/",
  "/projets/casMomi": "/projets/cas-momi/",
  "/projets/conduiteAuto": "/projets/conduite-auto/",
  "/projets/csharp_conduiteAuto": "/projets/conduite-auto-csharp/",
  "/stages/fujimine-it_1": "/stage/",
  "/stages/fujimine-it": "/stage/",
  "/projets/par-date": "/projets/",
  "/projets/par-score": "/projets/",
};
const redirectsFrom = new Set(Object.keys(redirects).map((p) => `${p}/`));

export default defineConfig({
  // Adresse du site en ligne (voir SITE plus haut)
  site: SITE,
  // Site 100 % statique : des fichiers HTML, aucun serveur
  output: "static",
  // GitHub Pages sert chaque page depuis un dossier (page/index.html) et redirige
  // /page vers /page/ : liens, canonical et sitemap utilisent donc le slash final.
  // En dev, "always" afficherait un message d'Astro sur /test au lieu de la page 404 :
  // on accepte les deux formes, comme GitHub Pages qui redirige /page vers /page/.
  trailingSlash: enDev ? "ignore" : "always",
  // Une page = un dossier avec index.html ; le petit CSS est mis directement dans la page
  build: { format: "directory", inlineStylesheets: "auto" },
  // HTML sans espaces inutiles (pages plus légères)
  compressHTML: true,

  // Préchargement des pages : géré par src/scripts/prefetch-fichiers.ts (10 pages au plus
  // depuis une même page, plus les fichiers et annexes). Astro ne précharge donc rien tout seul,
  // sauf les liens marqués data-astro-prefetch.
  prefetch: { prefetchAll: false, defaultStrategy: "hover" },
  // Fonctions encore expérimentales d'Astro (voir le commentaire dedans)
  experimental: {
    // Chrome / Edge : la page survolée est pré-rendue en entier (HTML, CSS, polices,
    // images) via les Speculation Rules ; les autres navigateurs gardent le prefetch.
    clientPrerender: true,
  },

  redirects,

  // Content Security Policy, écrite dans une balise <meta> de chaque page (GitHub Pages ne
  // permet pas d'ajouter des en-têtes HTTP). Les scripts sont limités aux fichiers du site et
  // aux empreintes (sha256) des scripts en ligne, calculées par Astro au build : un script
  // injecté dans une page ne s'exécute pas. Les styles en ligne restent permis, parce que
  // l'explorateur de code (Shiki) colore le code avec des attributs style.
  // 'inline-speculation-rules' : règles de pré-rendu ajoutées par experimental.clientPrerender.
  security: {
    csp: {
      directives: ["default-src 'self'", "img-src 'self' data:", "object-src 'none'", "base-uri 'self'", "form-action 'self'"],
      scriptDirective: { resources: ["'self'", "'inline-speculation-rules'"] },
      styleDirective: { resources: ["'self'", "'unsafe-inline'"] },
    },
  },
  // Aucune page en Markdown : pas de coloration Shiki à préparer pour lui (l'explorateur de code
  // appelle <Code> lui-même). Évite aussi l'avertissement d'Astro sur Shiki et la CSP.
  markdown: { syntaxHighlight: false },

  // Polices auto-hébergées, servies depuis /_astro : aucune requête vers Google chez le visiteur.
  // Les fichiers sont rangés dans le dépôt (src/assets/fonts, paquets Fontsource 5.3.1, licences
  // OFL à côté) : le build ne télécharge aucune police. Avec les fournisseurs Google ou Fontsource,
  // un téléchargement raté sur GitHub Actions faisait échouer le build et le déploiement.
  fonts: [
    {
      // Texte et titres. Police variable à deux axes : graisse (wght 100 à 900) et largeur
      // (wdth : 100 % pour le texte, jusqu'à 125 % pour les grands titres).
      provider: fontProviders.local(),
      options: {
        variants: [{ src: ["./src/assets/fonts/archivo-variable-latin.woff2"], weight: "100 900", style: "normal" }],
      },
      name: "Archivo",
      cssVariable: "--font-sans",
      fallbacks: ["system-ui", "sans-serif"],
    },
    {
      // Chasse fixe : petits repères (dates, compteurs), pastilles de technologies, code
      provider: fontProviders.local(),
      options: {
        variants: [{ src: ["./src/assets/fonts/geist-mono-variable-latin.woff2"], weight: "100 900", style: "normal" }],
      },
      name: "Geist Mono",
      cssVariable: "--font-mono",
      fallbacks: ["ui-monospace", "monospace"],
    },
    {
      // Archivo en fichiers statiques, pour le CV seulement : Chrome met une police variable dans
      // le PDF en « Type 3 », que des logiciels de recrutement lisent mal ; une police statique
      // est embarquée en TrueType. Les fichiers ne sont téléchargés que sur /cv/.
      provider: fontProviders.local(),
      options: {
        variants: [
          { src: ["./src/assets/fonts/archivo-cv-latin-400.woff2"], weight: 400, style: "normal" },
          { src: ["./src/assets/fonts/archivo-cv-latin-500.woff2"], weight: 500, style: "normal" },
          { src: ["./src/assets/fonts/archivo-cv-latin-600.woff2"], weight: 600, style: "normal" },
          { src: ["./src/assets/fonts/archivo-cv-latin-700.woff2"], weight: 700, style: "normal" },
        ],
      },
      name: "Archivo",
      cssVariable: "--font-cv",
      fallbacks: ["Arial", "sans-serif"],
    },
  ],

  // dev-pages : la documentation /docs (dev seulement) ; sitemap : plan du site pour les moteurs
  integrations: [
    devPages,
    cvPdf,
    documentsRelus,
    redirectionsValides,
    sitemap({
      // Page 404 et redirections exclues du sitemap
      filter: (page) => {
        const path = new URL(page).pathname;
        return path !== "/404/" && !redirectsFrom.has(path);
      },
    }),
  ],

  // Outil de build : CSS traité et compressé par Lightning CSS
  vite: {
    plugins,
    css: { transformer: "lightningcss" },
    build: { cssMinify: "lightningcss" },
  },
});
