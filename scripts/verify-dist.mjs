/**
 * Contrôles du build (dist/) avant déploiement sur GitHub Pages.
 * Aucune dépendance. Usage : npm run build && npm run verify
 *
 * Vérifie : 404.html, CNAME, robots.txt, sitemap, absence des pages de dev,
 * métadonnées de chaque page (title, description, canonical, h1 unique),
 * liens internes et ressources (src/href) qui pointent vers un fichier existant,
 * attribut alt sur chaque image, un seul <Terme> par mot et par page, flux RSS (rss.xml) complet,
 * PDF du CV généré présent, aucun raccourci CSS « animation » qui casse la barre de progression,
 * aucun mot de passe en clair dans le code affiché par l'explorateur (masquerSecrets, src/data/code.ts).
 */
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const DIST = join(process.cwd(), "dist");
const SITE = "https://simon-mathieu.fr";
const errors = [];
const fail = (msg) => errors.push(msg);

if (!existsSync(DIST)) {
  console.error("dist/ introuvable : lancez d'abord npm run build");
  process.exit(1);
}

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const files = walk(DIST).map((f) => relative(DIST, f).replace(/\\/g, "/"));
const htmlFiles = files.filter((f) => f.endsWith(".html"));

// Fichiers attendus
for (const f of ["404.html", "CNAME", "robots.txt", "llms.txt", "rss.xml", "sitemap-index.xml", "favicon.svg", "og.png", "site.webmanifest"]) {
  if (!files.includes(f)) fail(`Fichier manquant : ${f}`);
}
if (files.includes("CNAME") && readFileSync(join(DIST, "CNAME"), "utf8").trim() !== new URL(SITE).host) {
  fail("CNAME ne contient pas le bon domaine");
}
if (files.includes("robots.txt") && !readFileSync(join(DIST, "robots.txt"), "utf8").includes(`${SITE}/sitemap-index.xml`)) {
  fail("robots.txt ne référence pas le sitemap");
}

// Flux RSS : XML bien formé dans les grandes lignes, une entrée par projet au moins
if (files.includes("rss.xml")) {
  const rss = readFileSync(join(DIST, "rss.xml"), "utf8");
  const items = (rss.match(/<item>/g) ?? []).length;
  if (!rss.startsWith("<?xml") || !rss.includes("</rss>")) fail("rss.xml : document RSS incomplet");
  if (items !== (rss.match(/<\/item>/g) ?? []).length || items < 5) fail(`rss.xml : ${items} entrée(s), balises <item> mal fermées ?`);
  for (const [, lien] of rss.matchAll(/<link>([^<]+)<\/link>/g)) {
    if (lien.startsWith(SITE) && !files.includes(`${new URL(lien).pathname.slice(1)}index.html`)) fail(`rss.xml : lien cassé ${lien}`);
  }
}

// Pages de développement absentes
for (const dev of ["docs", "list", "components"]) {
  if (files.some((f) => f === `${dev}.html` || f.startsWith(`${dev}/`))) fail(`Page de développement présente en production : /${dev}`);
}
// … ni aucun morceau de la doc (src/dev/) dans le HTML, le JS ou le CSS publiés
for (const f of files.filter((f) => /\.(html|js|css)$/.test(f))) {
  const texte = readFileSync(join(DIST, f), "utf8");
  if (/\(doc dev\)|docs__aside|src\/dev\/|EntreeDevlog|imports-github/.test(texte)) fail(`${f} contient du code de la documentation de développement`);
  // Raccourci `animation` avec une timeline scroll()/view() : Chrome ignore la règle entière
  // (la barre de progression restait pleine). Écrire animation-name, animation-timeline… séparément.
  if (/animation:[^;}]*\b(scroll|view)\(/.test(texte)) fail(`${f} : raccourci « animation » avec scroll() ou view(), refusé par les navigateurs`);
}
// Fichiers servis à la racine qui ne doivent pas être publiés
for (const f of ["workflows/deploy.yml"]) if (files.includes(f)) fail(`${f} ne doit pas être publié (il était dans public/)`);
// PDF du CV généré (scripts/cv-pdf.mjs), quand la page /cv/ y renvoie
if (files.includes("cv/index.html") && readFileSync(join(DIST, "cv/index.html"), "utf8").includes('href="/cv-genere.pdf"') && !files.includes("cv-genere.pdf"))
  fail("cv-genere.pdf manquant : Chrome est-il installé ? (voir scripts/cv-pdf.mjs)");
if (files.includes("cv/index.html") && readFileSync(join(DIST, "cv/index.html"), "utf8").includes('href="/cv-ats.pdf"') && !files.includes("cv-ats.pdf"))
  fail("cv-ats.pdf manquant (version ATS du CV, voir scripts/cv-pdf.mjs)");
// … et dans ce cas l'ancien cv.pdf (non relu, données personnelles possibles) ne doit pas être publié
if (files.includes("cv-genere.pdf") && files.includes("cv.pdf")) fail("cv.pdf publié alors que le site affiche le CV généré");

// Sitemap
const sitemap = files.filter((f) => f.startsWith("sitemap-") && f !== "sitemap-index.xml").map((f) => readFileSync(join(DIST, f), "utf8")).join("");
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (sitemapUrls.some((u) => u.includes("/404"))) fail("La 404 ne doit pas être dans le sitemap");
for (const u of sitemapUrls) {
  const path = new URL(u).pathname;
  if (!files.includes(`${path.replace(/^\//, "")}index.html`)) fail(`Sitemap : ${u} ne correspond à aucune page`);
}

// Pages HTML
const titles = new Map();
const descriptions = new Map();
const exists = (path) => {
  const clean = path.replace(/^\//, "");
  return files.includes(clean) || files.includes(`${clean}index.html`) || files.includes(`${clean}/index.html`);
};

for (const file of htmlFiles) {
  const html = readFileSync(join(DIST, file), "utf8");
  const isRedirect = /http-equiv="refresh"/.test(html);
  if (isRedirect) continue;

  const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  const noindex = /<meta name="robots" content="noindex/.test(html);

  if (!title) fail(`${file} : <title> manquant`);
  if (!description) fail(`${file} : meta description manquante`);
  // Au-delà de ~160 caractères, Google coupe la description (voir descriptionCourte dans src/utils.ts)
  else if (!noindex && description.length > 165) fail(`${file} : meta description trop longue (${description.length} caractères)`);
  if (!/<html lang="fr"/.test(html)) fail(`${file} : attribut lang manquant`);
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) fail(`${file} : il doit y avoir exactement un <h1>`);
  if (!noindex && !html.includes(`<link rel="canonical" href="${SITE}/`)) fail(`${file} : canonical manquant`);
  if (!/<meta property="og:image" content="https:/.test(html)) fail(`${file} : og:image absolue manquante`);
  if (file === "404.html" && !noindex) fail("404.html doit être en noindex");

  if (title) titles.set(title, [...(titles.get(title) ?? []), file]);
  if (description) descriptions.set(description, [...(descriptions.get(description) ?? []), file]);

  for (const img of html.match(/<img\b[^>]*>/g) ?? []) {
    // alt="" (image décorative) est minifié en « alt » seul : les deux sont valides
    if (!/\balt(="|[\s/>])/.test(img)) fail(`${file} : image sans attribut alt`);
  }

  // <Terme> : seulement à la première apparition du mot dans la page
  const termes = [...html.matchAll(/class="terme__def"[^>]*><strong>([^<]+)<\/strong>/g)].map((m) => m[1].toLowerCase());
  for (const t of new Set(termes.filter((t, i) => termes.indexOf(t) !== i))) fail(`${file} : <Terme>${t}</Terme> utilisé plusieurs fois`);

  // Code affiché (blocs <pre>) : un mot de passe écrit en dur dans un TP doit être masqué
  const code = [...html.matchAll(/<pre\b[\s\S]*?<\/pre>/g)]
    .map((m) => m[0].replace(/<[^>]+>/g, "").replace(/&#39;|&#x27;/g, "'").replace(/&quot;|&#x22;/g, '"'))
    .join("\n");
  for (const [extrait] of code.matchAll(/\b(?:mdp|motdepasse|pass(?:word|wd)?|pwd)\b\s*[:=]\s*(['"])(?!\*{8}\1)[^'"\s+][^'"\n+]*\1/gi))
    fail(`${file} : mot de passe en clair dans le code affiché (${extrait.slice(0, 40)})`);

  // Liens et ressources internes (hors blocs <pre> : le code affiché par l'explorateur contient
  // des href="…" de ses propres pages, qui sont du texte et pas des liens du site)
  const horsCode = html.replace(/<pre\b[\s\S]*?<\/pre>/g, "");
  for (const [, attr] of horsCode.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:|#|data:)/.test(attr)) continue;
    const path = attr.split("#")[0].split("?")[0];
    if (!path) continue;
    if (!path.startsWith("/")) {
      fail(`${file} : lien relatif "${attr}" (utiliser un chemin absolu)`);
      continue;
    }
    if (!exists(path)) fail(`${file} : lien cassé ${attr}`);
    else if (!path.includes(".") && !path.endsWith("/")) fail(`${file} : lien sans slash final ${attr}`);
  }
}

for (const [t, list] of titles) if (list.length > 1) fail(`Titre dupliqué "${t}" : ${list.join(", ")}`);
for (const [d, list] of descriptions) if (list.length > 1) fail(`Description dupliquée : ${list.join(", ")}`);

// Résultat
if (errors.length) {
  console.error(`✗ ${errors.length} problème(s) dans dist/ :\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
console.log(`✓ dist/ vérifié : ${htmlFiles.length} fichiers HTML, ${sitemapUrls.length} URL dans le sitemap, aucun problème.`);
