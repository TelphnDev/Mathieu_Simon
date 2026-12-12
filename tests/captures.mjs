/**
 * Captures d'écran pleine page des pages principales, pour comparer deux versions du site.
 * Usage : node tests/captures.mjs <url de base> <dossier>
 *   node tests/captures.mjs https://simon-mathieu.fr audit/captures/avant
 *   node tests/captures.mjs http://localhost:4324 audit/captures/apres
 * (audit/ est ignoré par Git)
 */
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const [base = "http://localhost:4324", dossier = "audit/captures"] = process.argv.slice(2);
const PAGES = {
  accueil: "/",
  projets: "/projets/",
  fiche: "/projets/transcite/",
  stages: "/stage/",
  stage: "/stages/alsace-up-interim/",
  competences: "/competences/",
  veille: "/veille/",
  apropos: "/a_propos/",
  parcours: "/a_propos/parcours/",
  contact: "/contact/",
  cv: "/cv/",
};
const LARGEURS = { mobile: 375, tablette: 768, bureau: 1440 };

mkdirSync(dossier, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
for (const [nomL, w] of Object.entries(LARGEURS)) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, reducedMotion: "reduce", colorScheme: "light" });
  const page = await ctx.newPage();
  for (const [nom, chemin] of Object.entries(PAGES)) {
    await page.goto(base + chemin, { waitUntil: "networkidle" });
    await page.screenshot({ path: `${dossier}/${nom}-${nomL}.png`, fullPage: true });
  }
  await ctx.close();
}
// Accueil en thème sombre
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", colorScheme: "dark" });
const page = await ctx.newPage();
await page.goto(base + "/", { waitUntil: "networkidle" });
await page.screenshot({ path: `${dossier}/accueil-bureau-sombre.png`, fullPage: true });
await browser.close();
console.log(`Captures enregistrées dans ${dossier}`);
