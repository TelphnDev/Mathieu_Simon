/**
 * PDF du CV généré, fabriqués à la fin de `npm run build` (intégration « cv-pdf » d'astro.config.mjs).
 *
 * dist/ est servi comme sur GitHub Pages, Chrome (ou Edge) ouvre /cv/ sans fenêtre et l'imprime
 * en A4 avec la feuille de style d'impression du CV :
 * - dist/cv-genere.pdf : la mise en page (CvDocument.astro) ;
 * - dist/cv-ats.pdf    : la version sans mise en page pour les logiciels de recrutement (CvAts.astro, /cv/#ats).
 * Seulement quand src/data/cv.json vaut "genere" ; sinon c'est public/cv.pdf qui est proposé.
 *
 * Une page, quel que soit le contenu : avant d'imprimer, la hauteur du CV est mesurée et sa taille
 * de texte (--cv-echelle) réduite par petits pas, jusqu'à ECHELLE_MIN. En dessous, le texte serait
 * trop petit pour être lu : le PDF garde alors deux pages et le build l'annonce.
 * PDF balisé (structure lisible par les lecteurs d'écran et les ATS), titre et signets.
 *
 * Usage direct, après un build : node scripts/cv-pdf.mjs
 */
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { startServer } from "./serve-dist.mjs";

/** Mêmes noms que dans src/data/cv.ts (fichierCvGenere, fichierCvAts) */
export const FICHIER = "cv-genere.pdf";
export const FICHIER_ATS = "cv-ats.pdf";

/** Marges de @page dans CvDocument.astro (haut-bas, gauche-droite), en mm */
const MARGES = { vertical: 11, horizontal: 12 };
/** Taille de texte minimale : 8,8 pt × 0,86 ≈ 7,6 pt pour la mise en page, 9,6 × 0,86 ≈ 8,3 pt pour l'ATS */
const ECHELLE_MIN = 0.86;
const PX_PAR_MM = 96 / 25.4;

/** Nombre de pages d'un PDF produit par Chrome (objets /Type /Page non compressés) */
const nombrePages = (pdf) => (pdf.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;

/**
 * Réduit --cv-echelle jusqu'à ce que la feuille tienne dans la hauteur utile d'une page A4.
 * La page est mise en mode impression, à la largeur utile de la feuille : la mesure est celle du PDF.
 * @returns {Promise<number>} l'échelle retenue
 */
async function ajuster(page) {
  const largeur = Math.floor((210 - 2 * MARGES.horizontal) * PX_PAR_MM);
  const hauteur = (297 - 2 * MARGES.vertical) * PX_PAR_MM;
  await page.setViewportSize({ width: largeur, height: 1200 });
  await page.emulateMedia({ media: "print" });
  const mesurer = (echelle) =>
    page.evaluate((e) => {
      const feuille = [...document.querySelectorAll("[data-cv]")].find((el) => el.offsetParent !== null);
      feuille.style.setProperty("--cv-echelle", String(e));
      return feuille.getBoundingClientRect().height;
    }, echelle);
  let echelle = 1;
  // Marge de 2 px : l'arrondi des lignes ne doit pas pousser la dernière sur une deuxième page
  while ((await mesurer(echelle)) > hauteur - 2 && echelle > ECHELLE_MIN) echelle = Math.round((echelle - 0.02) * 100) / 100;
  return echelle;
}

/** Imprime la version affichée de /cv/ (adresse avec ou sans #ats) dans un fichier de dist/ */
async function imprimer(navigateur, adresse, { dist, fichier, titre, log }) {
  const page = await navigateur.newPage();
  try {
    await page.goto(adresse, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    if (!(await page.locator("[data-cv]:visible").count())) throw new Error(`${adresse} n'affiche pas le CV généré`);
    const echelle = await ajuster(page);
    // Titre du PDF (lu par les lecteurs PDF et les ATS) : celui de la page n'est pas fait pour ça
    // textContent et non innerText : le nom est en capitales par CSS dans la mise en page
    const nom = ((await page.locator("[data-cv]:visible :is(.cv__nom, .ats__nom)").first().textContent()) ?? "").trim();
    await page.evaluate((t) => (document.title = t), `${titre} – ${nom}`);
    const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true, tagged: true, outline: true });
    await writeFile(join(dist, fichier), pdf);
    const pages = nombrePages(pdf);
    const reduit = echelle < 1 ? `, texte à ${Math.round(echelle * 100)} %` : "";
    if (pages > 1) log.warn(`${fichier} : ${pages} pages même avec le texte réduit. Raccourcissez des textes dans l'éditeur (/cv/editeur/) ou dans les pages.`);
    log.info(`${fichier} créé (${pages} page${pages > 1 ? "s" : ""}${reduit}, ${Math.round(pdf.length / 1024)} Ko).`);
    return { pages, taille: pdf.length, echelle };
  } finally {
    await page.close();
  }
}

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
    const graphique = await imprimer(navigateur, `${base}/cv/`, { dist, fichier: FICHIER, titre: "CV", log });
    const ats = await imprimer(navigateur, `${base}/cv/#ats`, { dist, fichier: FICHIER_ATS, titre: "CV (version ATS)", log });
    return { graphique, ats };
  } finally {
    await navigateur?.close();
    serveur.close();
  }
}

if (process.argv[1]?.endsWith("cv-pdf.mjs")) await genererPdfCv();
