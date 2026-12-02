/**
 * PDF du CV généré, fabriqué à la fin de `npm run build` (intégration « cv-pdf » d'astro.config.mjs).
 *
 * dist/ est servi comme sur GitHub Pages, Chrome (ou Edge) ouvre /cv/ sans fenêtre et l'imprime
 * en A4 avec la feuille de style d'impression du CV : dist/cv-genere.pdf. Le bouton
 * « Télécharger le CV » de /cv/ pointe vers ce fichier, sans passer par la fenêtre d'impression.
 * Seulement quand src/data/cv.json vaut "genere" ; sinon c'est public/cv.pdf qui est proposé.
 *
 * Usage direct, après un build : node scripts/cv-pdf.mjs
 */
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { startServer } from "./serve-dist.mjs";

/** Même nom que dans src/data/cv.ts (fichierCvGenere) */
export const FICHIER = "cv-genere.pdf";

/** Nombre de pages d'un PDF produit par Chrome (objets /Type /Page non compressés) */
const nombrePages = (pdf) => (pdf.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;

/**
 * @param {{ dist?: string, log?: { info: (m: string) => void, warn: (m: string) => void } }} [options]
 *   dist : dossier du build ; log : console ou logger de l'intégration Astro
 */
export async function genererPdfCv({ dist = join(process.cwd(), "dist"), log = console } = {}) {
  const { chromium } = await import("playwright-core");
  const serveur = await startServer(0);
  const base = `http://localhost:${serveur.address().port}`;
  let navigateur;
  try {
    navigateur = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch({ channel: "msedge" }));
    const page = await navigateur.newPage();
    await page.goto(`${base}/cv/`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    if (!(await page.locator("[data-cv]").count())) throw new Error("la page /cv/ n'affiche pas le CV généré");
    const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    await writeFile(join(dist, FICHIER), pdf);
    const pages = nombrePages(pdf);
    if (pages > 1) log.warn(`CV : ${pages} pages au lieu d'une. Raccourcissez des textes dans l'éditeur (/cv/editeur/) ou dans les pages.`);
    log.info(`${FICHIER} créé (${pages} page${pages > 1 ? "s" : ""}, ${Math.round(pdf.length / 1024)} Ko).`);
    return { pages, taille: pdf.length };
  } finally {
    await navigateur?.close();
    serveur.close();
  }
}

if (process.argv[1]?.endsWith("cv-pdf.mjs")) await genererPdfCv();
