/**
 * Tests de bout en bout du build (dist/) dans un vrai navigateur.
 * - playwright-core pilote le Chrome (ou Edge) déjà installé : aucun navigateur à télécharger ;
 * - dist/ est servi comme sur GitHub Pages (scripts/serve-dist.mjs) ;
 * - axe-core contrôle l'accessibilité (règles WCAG 2.x A et AA).
 *
 * Usage : npm run build && npm test   (lancé aussi par GitHub Actions sur chaque branche)
 * Option : CHECK_EXTERNAL=1 npm test  → vérifie aussi que les liens GitHub répondent.
 *
 * Les pages testées sont lues dans le sitemap de dist/ : une page ajoutée est testée toute seule.
 */
import { chromium } from "playwright-core";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { startServer } from "../scripts/serve-dist.mjs";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const DIST = new URL("../dist/", import.meta.url);
// Toutes les pages du sitemap (les redirections et la 404 n'y sont pas)
const PAGES = readdirSync(DIST)
  .filter((f) => /^sitemap-\d+\.xml$/.test(f))
  .flatMap((f) => [...readFileSync(new URL(f, DIST), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname));
if (!PAGES.length) throw new Error("Aucune page dans dist/sitemap-*.xml : lancez d'abord npm run build");

let passed = 0;
const failures = [];
async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failures.push(name);
    console.log(`  ✗ ${name}\n      ${e.message.split("\n").join("\n      ")}`);
  }
}
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

// Port libre choisi par le système : pas de conflit avec un serveur déjà lancé (dev, preview…)
const server = await startServer(0);
const BASE = `http://localhost:${server.address().port}`;
// BROWSER=msedge npm test : la même suite dans Edge (Chrome par défaut, Edge si Chrome manque)
const browser = process.env.BROWSER
  ? await chromium.launch({ channel: process.env.BROWSER })
  : await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch({ channel: "msedge" }));

async function newPage(options = {}) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return { page, errors, context };
}

// axe est injecté comme un script en ligne : la CSP du site le bloquerait. Les contextes qui
// l'utilisent sont ouverts avec bypassCSP (option de Playwright, sans effet sur le site publié).
async function axe(page) {
  await page.addScriptTag({ content: axeSource });
  return page.evaluate(async () => {
    // @ts-ignore
    const r = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] });
    return r.violations.map((v) => `${v.id} (${v.impact}) : ${v.nodes.length} élément(s) — ${v.nodes[0]?.target}`);
  });
}

try {
  console.log("Pages");
  for (const path of PAGES) {
    await test(`${path} : statut 200, titre, h1, aucune erreur console`, async () => {
      const { page, errors, context } = await newPage();
      const res = await page.goto(BASE + path);
      assert(res?.status() === 200, `statut ${res?.status()}`);
      assert((await page.title()).length > 10, "titre trop court");
      assert((await page.locator("h1").count()) === 1, "nombre de h1 ≠ 1");
      assert(errors.length === 0, `erreurs : ${errors.join(" | ")}`);
      await context.close();
    });

    for (const scheme of ["light", "dark"]) {
      await test(`${path} : accessibilité axe (thème ${scheme === "light" ? "clair" : "sombre"})`, async () => {
        const { page, context } = await newPage({ colorScheme: scheme, reducedMotion: "reduce", bypassCSP: true });
        await page.goto(BASE + path);
        const violations = await axe(page);
        assert(violations.length === 0, violations.join("\n"));
        await context.close();
      });
    }

    await test(`${path} : pas de défilement horizontal à 320 px`, async () => {
      const { page, context } = await newPage({ viewport: { width: 320, height: 700 } });
      await page.goto(BASE + path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert(overflow <= 0, `débordement de ${overflow}px`);
      await context.close();
    });
  }

  console.log("Page 404");
  await test("adresse inconnue → page 404 avec statut 404 (pas de redirection)", async () => {
    const { page, context } = await newPage({ bypassCSP: true });
    // Le navigateur signale toujours le statut 404 du document lui-même : on ne
    // vérifie donc que les erreurs JavaScript et les sous-ressources (CSS, police…).
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => r.request().resourceType() !== "document" && r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
    const res = await page.goto(`${BASE}/cette/page/nexiste/pas/`);
    assert(res?.status() === 404, `statut ${res?.status()}`);
    assert(page.url().endsWith("/cette/page/nexiste/pas/"), "l'adresse a changé");
    // Apostrophe typographique (’) ou droite (')
    assert(/n[’']existe pas/.test(await page.locator("h1").innerText()), "titre 404 absent");
    assert((await page.locator("[data-path]").innerText()) === "/cette/page/nexiste/pas/", "adresse non affichée");
    assert(await page.locator('main a[href="/"]', { hasText: "accueil" }).isVisible(), "lien accueil absent");
    assert(await page.locator('main a[href="/projets/"]').first().isVisible(), "lien projets absent");
    const robots = await page.locator('meta[name="robots"]').getAttribute("content");
    assert(robots?.startsWith("noindex"), "404 sans noindex");
    assert(errors.length === 0, `erreurs : ${errors.join(" | ")}`);
    // Styles et police chargés même depuis une adresse profonde
    const font = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    assert(/Archivo/i.test(font), `police non appliquée : ${font}`);
    const violations = await axe(page);
    assert(violations.length === 0, violations.join("\n"));
    await context.close();
  });

  await test("page de documentation absente en production (/docs)", async () => {
    const { page, context } = await newPage();
    for (const p of ["/docs/", "/list/", "/components/"]) {
      const res = await page.goto(BASE + p);
      assert(res?.status() === 404, `${p} → ${res?.status()}`);
    }
    await context.close();
  });

  await test("anciennes adresses redirigées (/projet → /projets/)", async () => {
    const { page, context } = await newPage();
    await page.goto(`${BASE}/projet/`);
    await page.waitForURL(`${BASE}/projets/`);
    await context.close();
  });

  console.log("Contenu et interactions");
  // Attendus lus dans src/content/projets/ : ajouter ou retirer un projet ne casse pas le test
  const fiches = readdirSync(new URL("../src/content/projets/", import.meta.url))
    .filter((f) => f.endsWith(".astro") && !f.startsWith("_"))
    .map((f) => ({ id: f.replace(/\.astro$/, ""), code: readFileSync(new URL(`../src/content/projets/${f}`, import.meta.url), "utf8") }));
  const avecDepot = fiches.filter((f) => /^\s*depot:\s*"https:\/\/github\.com\//m.test(f.code)).length;
  const persoAttendus = fiches.filter((f) => /^\s*cadre:\s*"perso"/m.test(f.code)).map((f) => f.id).sort().join();

  await test(`page Projets : ${fiches.length} projets, liens GitHub vers les dépôts, projets personnels signalés`, async () => {
    const { page, context } = await newPage();
    await page.goto(`${BASE}/projets/`);
    const articles = page.locator("article.project");
    assert((await articles.count()) === fiches.length, `nombre de projets : ${await articles.count()} (attendu ${fiches.length})`);
    const hrefs = await page.locator(".project__links a[target=_blank]").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    assert(hrefs.length === avecDepot, `liens GitHub : ${hrefs.length} (attendu ${avecDepot})`);
    assert(hrefs.every((h) => h?.startsWith("https://github.com/")), hrefs.join(", "));
    const perso = await page.locator("article.project:has(.badge--perso)").evaluateAll((as) => as.map((a) => a.id));
    assert(perso.sort().join() === persoAttendus, `projets personnels : ${perso.join(", ")} (attendu ${persoAttendus})`);
    if (process.env.CHECK_EXTERNAL) {
      for (const h of hrefs) {
        const r = await fetch(h, { method: "HEAD", redirect: "follow" });
        assert(r.ok, `${h} → ${r.status}`);
      }
    }
    await context.close();
  });

  await test("anciennes adresses des fiches projets et du stage redirigées", async () => {
    const { page, context } = await newPage();
    for (const [from, to] of [["/projets/casMomi/", "/projets/cas-momi/"], ["/stages/fujimine-it_1/", "/stage/"], ["/parcours/", "/a_propos/parcours/"]]) {
      await page.goto(BASE + from);
      await page.waitForURL(BASE + to);
    }
    await context.close();
  });

  await test("menu mobile : bouton Menu ouvre et ferme la navigation (Échap)", async () => {
    const { page, context } = await newPage({ viewport: { width: 375, height: 800 } });
    await page.goto(BASE);
    const nav = page.locator("#menu-principal");
    assert(!(await nav.isVisible()), "menu ouvert par défaut");
    await page.click("[data-menu-toggle]");
    assert(await nav.isVisible(), "menu non ouvert");
    assert((await page.getAttribute("[data-menu-toggle]", "aria-expanded")) === "true", "aria-expanded non mis à jour");
    await page.keyboard.press("Escape");
    assert(!(await nav.isVisible()), "Échap ne ferme pas le menu");
    await context.close();
  });

  await test("fiche projet : images optimisées en WebP avec texte alternatif", async () => {
    const { page, context } = await newPage();
    await page.goto(`${BASE}/projets/conduite-auto/`);
    // Images en chargement différé : on les fait défiler à l'écran avant de vérifier
    for (const img of await page.locator(".cover img, .galerie img").all()) {
      await img.scrollIntoViewIfNeeded();
      await img.evaluate((i) => (i.complete ? null : new Promise((r) => i.addEventListener("load", r, { once: true }))));
    }
    const imgs = await page.locator(".cover img, .galerie img").evaluateAll((els) => els.map((i) => ({ src: i.currentSrc, alt: i.alt, ok: i.complete && i.naturalWidth > 0 })));
    assert(imgs.length === 3, `images : ${imgs.length}`);
    assert(imgs.every((i) => i.ok && i.alt.length > 10 && i.src.includes(".webp")), JSON.stringify(imgs));
    await context.close();
  });

  await test("visionneuse d'images : ouverture, flèches, glissement, Échap et retour du focus", async () => {
    const { page, errors, context } = await newPage({ viewport: { width: 375, height: 800 }, isMobile: true, hasTouch: true });
    await page.goto(`${BASE}/projets/conduite-auto/`);
    const vignette = page.locator(".galerie a[data-visionneuse]").first();
    await vignette.scrollIntoViewIfNeeded();
    await vignette.click();
    const dialog = page.locator("dialog.visionneuse");
    await dialog.waitFor({ state: "visible" });
    const compteur = dialog.locator('[data-v="compteur"]');
    assert((await compteur.innerText()) === "2 / 3", `compteur : ${await compteur.innerText()}`);
    const image = dialog.locator('[data-v="image"]');
    await image.evaluate((i) => (i.complete ? null : new Promise((r) => i.addEventListener("load", r, { once: true }))));
    assert(await image.evaluate((i) => i.naturalWidth > 0 && i.currentSrc.includes(".webp")), "grande image non chargée");
    await page.keyboard.press("ArrowRight");
    assert((await compteur.innerText()) === "3 / 3", "flèche droite inopérante");
    // Glissement du doigt vers la droite : image précédente
    const zone = await dialog.locator(".visionneuse__scene").boundingBox();
    const y = zone.y + zone.height / 2;
    await dialog.locator(".visionneuse__scene").dispatchEvent("pointerdown", { pointerType: "touch", pointerId: 7, clientX: 80, clientY: y });
    await dialog.locator(".visionneuse__scene").dispatchEvent("pointerup", { pointerType: "touch", pointerId: 7, clientX: 260, clientY: y });
    assert((await compteur.innerText()) === "2 / 3", "glissement inopérant");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert(await vignette.evaluate((a) => a === document.activeElement), "le focus ne revient pas sur la vignette");
    assert((await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)) !== "hidden", "défilement de la page encore bloqué");
    assert(errors.length === 0, `erreurs : ${errors.join(" | ")}`);
    await context.close();

    // Sans JavaScript : la vignette reste un lien vers l'image en grand
    const noJs = await browser.newContext({ javaScriptEnabled: false });
    const p2 = await noJs.newPage();
    await p2.goto(`${BASE}/projets/conduite-auto/`);
    assert((await p2.locator(".galerie a[data-visionneuse]").first().getAttribute("href"))?.includes(".webp"), "lien vers l'image en grand absent");
    await noJs.close();
  });

  // La page CV a deux modes (src/data/cv.json) : CV généré depuis le site ou PDF manuel
  const cvGenere = JSON.parse(readFileSync(new URL("../src/data/cv.json", import.meta.url), "utf8")).choix === "genere";

  await test(cvGenere ? "page CV : CV généré affiché, PDF d'une page A4 au téléchargement" : "page CV : PDF disponible au téléchargement", async () => {
    const { page, context } = await newPage();
    await page.goto(`${BASE}/cv/`);
    if (cvGenere) {
      const nom = await page.locator(".cv__nom").innerText();
      assert(nom.trim().length > 2, "nom absent du CV généré");
    }
    const href = await page.getAttribute("a[download]", "href");
    assert(!cvGenere || href === "/cv-genere.pdf", `lien de téléchargement : ${href}`);
    const r = await fetch(BASE + href);
    const pdf = Buffer.from(await r.arrayBuffer());
    assert(r.ok && pdf.subarray(0, 5).toString() === "%PDF-", `PDF inaccessible : ${href}`);
    if (cvGenere) {
      const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;
      assert(pages === 1, `le CV fait ${pages} pages au lieu d'une`);
    }
    await context.close();
  });

  if (cvGenere)
    await test("page CV : onglet « Version ATS » au clavier, PDF ATS d'une page", async () => {
      const { page, errors, context } = await newPage();
      await page.goto(`${BASE}/cv/`);
      await page.focus("#onglet-graphique");
      await page.keyboard.press("ArrowRight");
      assert((await page.getAttribute("#onglet-ats", "aria-selected")) === "true", "l'onglet ATS n'est pas sélectionné");
      assert(await page.locator("#cv-ats").isVisible(), "version ATS masquée");
      assert(!(await page.locator("#cv-graphique").isVisible()), "la mise en page reste affichée");
      assert(page.url().endsWith("#ats"), `adresse : ${page.url()}`);
      // Les intitulés doivent être des mots entiers dans le texte (pas d'espacement des lettres)
      const rubriques = await page.locator(".ats__rubrique").allInnerTexts();
      assert(rubriques.includes("Expérience professionnelle") && rubriques.includes("Formation"), rubriques.join(", "));
      const r = await fetch(`${BASE}/cv-ats.pdf`);
      const pdf = Buffer.from(await r.arrayBuffer());
      const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;
      assert(r.ok && pages === 1, `cv-ats.pdf : statut ${r.status}, ${pages} page(s)`);
      assert(errors.length === 0, `erreurs : ${errors.join(" | ")}`);
      await context.close();
    });

  await test("lecteur PDF : rendu des pages (canvas + texte) sur mobile, zoom et repli", async () => {
    // /cv/ n'affiche le lecteur qu'en mode PDF manuel ; la fiche cas MOMI en a toujours un
    const pagePdf = cvGenere ? "/projets/cas-momi/" : "/cv/";
    const { page, errors, context } = await newPage({ viewport: { width: 375, height: 800 }, isMobile: true, hasTouch: true });
    await page.goto(`${BASE}${pagePdf}`);
    const viewer = page.locator("pdf-viewer").first();
    // Hors du CV, le lecteur ne charge le PDF qu'une fois visible à l'écran
    await viewer.scrollIntoViewIfNeeded();
    await viewer.locator(".pdf__sheet.is-rendered canvas").first().waitFor({ timeout: 15000 });
    const total = await viewer.locator("[data-total]").innerText();
    assert(Number(total) >= 1, `nombre de pages : ${total}`);
    const text = await viewer.locator(".textLayer").first().innerText();
    assert(text.trim().length > 20, "calque de texte vide (PDF illisible par les lecteurs d'écran)");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert(overflow <= 0, `débordement de ${overflow}px`);
    await viewer.locator("[data-action=zoom-in]").click();
    // Le pourcentage est masqué sur téléphone : on lit son texte, pas son rendu
    assert((await viewer.locator("[data-zoom]").textContent())?.startsWith("125"), "zoom inopérant");
    const barre = await viewer.locator(".pdf__bar").boundingBox();
    assert(barre && barre.height < 70, `barre du lecteur sur plusieurs lignes (${barre?.height}px)`);
    assert(errors.length === 0, `erreurs : ${errors.join(" | ")}`);
    await context.close();

    // Sans JavaScript : liens de téléchargement visibles
    const noJs = await browser.newContext({ javaScriptEnabled: false });
    const p2 = await noJs.newPage();
    await p2.goto(`${BASE}${pagePdf}`);
    assert(await p2.locator(".pdf__fallback a[download]").isVisible(), "repli sans JavaScript absent");
    await noJs.close();
  });

  await test("préchargement : survoler un lien vers une page précharge ses PDF", async () => {
    const { page, context } = await newPage();
    await page.goto(`${BASE}/projets/`);
    await page.locator('a[href="/projets/cas-momi/"]').first().hover();
    await page.waitForSelector('link[rel="prefetch"][href$="/documents/cas-momi/sujet.pdf"]', { state: "attached", timeout: 5000 });
    await context.close();
  });

  await test("préchargement : 10 pages au plus depuis une même page", async () => {
    const { page, context } = await newPage();
    await page.goto(`${BASE}/projets/`);
    const liens = await page.locator('main a[href^="/projets/"]:not([href="/projets/"])').all();
    assert(liens.length > 10, `pas assez de liens pour le test (${liens.length})`);
    for (const lien of liens.slice(0, 16)) {
      await lien.hover();
      await page.waitForTimeout(120);
    }
    const pages = await page.evaluate(() => {
      const urls = new Set();
      document.querySelectorAll('script[type="speculationrules"]').forEach((s) => JSON.parse(s.textContent).prerender?.forEach((r) => r.urls?.forEach((u) => urls.add(new URL(u, location.href).pathname))));
      document.querySelectorAll('link[rel="prefetch"]').forEach((l) => {
        const chemin = new URL(l.href).pathname;
        if (!/\.[a-z0-9]+$/i.test(chemin)) urls.add(chemin);
      });
      return urls.size;
    });
    assert(pages > 0 && pages <= 10, `${pages} page(s) préchargée(s)`);
    await context.close();
  });

  await test("barre de progression : suit le défilement avec le CSS de production", async () => {
    const { page, context } = await newPage();
    await page.goto(`${BASE}/projets/transcite/`);
    const echelle = () => page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".progression")).transform).a);
    const debut = await echelle();
    await page.evaluate(() => window.scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) / 2, behavior: "instant" }));
    await page.waitForTimeout(300);
    const milieu = await echelle();
    assert(debut < 0.05, `barre déjà remplie en haut de page (${debut})`);
    assert(milieu > 0.3 && milieu < 0.7, `barre à ${milieu} au milieu de la page`);
    await context.close();
  });

  await test("pastilles de technologies : définition en infobulle au survol", async () => {
    const { page, context } = await newPage();
    await page.goto(`${BASE}/projets/transcite/`);
    const pastille = page.locator(".fiche__fact--wide .terme__mot").first();
    await pastille.hover();
    const bulle = page.locator(`#${await pastille.getAttribute("popovertarget")}`);
    await bulle.waitFor({ state: "visible", timeout: 2000 });
    assert((await bulle.innerText()).length > 20, "définition vide");
    await context.close();
  });

  await test("explorateur de code : changer de fichier sans défilement, notes affichées, sans JS aussi", async () => {
    const { page, errors, context } = await newPage();
    await page.goto(`${BASE}/projets/transcite/`);
    const explorateur = page.locator("[data-explorateur]");
    await explorateur.scrollIntoViewIfNeeded();
    assert((await explorateur.locator(".code__fichier:visible").count()) === 1, "un seul fichier doit être visible");
    assert((await explorateur.locator(".code__fichier:visible .code-note").count()) > 0, "fichier ouvert sans ses notes");
    const avant = await page.evaluate(() => scrollY);
    const lien = explorateur.locator("[data-ouvrir]").nth(2);
    const cible = await lien.getAttribute("data-ouvrir");
    await lien.click();
    assert(await page.locator(`#${cible}`).isVisible(), "le fichier choisi ne s'affiche pas");
    assert((await explorateur.locator(".code__fichier:visible").count()) === 1, "plusieurs fichiers visibles");
    assert((await lien.getAttribute("aria-current")) === "true", "fichier choisi non signalé (aria-current)");
    assert(Math.abs((await page.evaluate(() => scrollY)) - avant) < 5, "la page a défilé");
    const distant = await explorateur.locator(".code__fichier:visible .code__distant").getAttribute("href");
    assert(/^https:\/\/(github|gitlab)\./.test(distant ?? ""), `lien distant : ${distant}`);
    assert(errors.length === 0, `erreurs : ${errors.join(" | ")}`);
    await context.close();

    const noJs = await browser.newContext({ javaScriptEnabled: false });
    const p2 = await noJs.newPage();
    await p2.goto(`${BASE}/projets/transcite/#${cible}`);
    assert(await p2.locator(`#${cible}`).isVisible(), "sans JavaScript, le lien vers un fichier ne l'affiche pas");
    assert((await p2.locator("[data-explorateur] .code__fichier:visible").count()) === 1, "sans JavaScript, plusieurs fichiers visibles");
    await noJs.close();
  });

  await test("CSP : script injecté bloqué, code toujours coloré, mot de passe des TP masqué", async () => {
    const { page, context } = await newPage();
    await page.goto(`${BASE}/projets/conduite-auto/`);
    const csp = await page.locator('meta[http-equiv="content-security-policy"]').getAttribute("content");
    assert(/script-src 'self'[^;]*'sha256-/.test(csp ?? ""), `CSP absente ou sans empreintes : ${csp}`);
    // Un script ajouté dans la page (comme le ferait une faille XSS) ne doit pas s'exécuter
    const execute = await page.evaluate(async () => {
      const s = document.createElement("script");
      s.textContent = "window.__injecte = true";
      document.body.append(s);
      await new Promise((r) => setTimeout(r, 50));
      return "__injecte" in window;
    });
    assert(!execute, "un script en ligne injecté s'est exécuté malgré la CSP");
    // Les couleurs de Shiki passent par des attributs style : ils doivent rester appliqués
    const couleur = await page.locator("[data-explorateur] pre span[style]").first().evaluate((s) => getComputedStyle(s).getPropertyValue("--shiki-light"));
    assert(couleur.trim().startsWith("#"), "le code de l'explorateur n'est plus coloré");
    // La variable seule ne suffit pas : le CSS doit la lire (il visait .shiki, Astro produit .astro-code)
    const teintes = await page.locator("[data-explorateur] .is-actif pre span[style]").evaluateAll((spans) => new Set(spans.slice(0, 80).map((s) => getComputedStyle(s).color)).size);
    assert(teintes >= 3, `coloration syntaxique non appliquée (${teintes} couleur(s) dans le fichier ouvert)`);
    const lignes = await page.locator("[data-explorateur] pre .line", { hasText: "$mdp =" }).allInnerTexts();
    assert(lignes.some((l) => l.includes("'********'")), "mot de passe du TP ni affiché ni masqué : le test ne vérifie plus rien");
    const enClair = lignes.filter((l) => /\$mdp = '[^'*]/.test(l));
    assert(!enClair.length, `mot de passe affiché en clair : ${enClair[0]?.slice(0, 12)}…`);
    await context.close();
  });

  await test("bouton de thème : bascule et mémorisation après rechargement", async () => {
    const { page, context } = await newPage({ colorScheme: "light" });
    await page.goto(BASE);
    const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const before = await bg();
    await page.click("[data-theme-toggle]");
    assert((await page.evaluate(() => document.documentElement.dataset.theme)) === "dark", "thème non appliqué");
    await page.waitForTimeout(300);
    const after = await bg();
    assert(before !== after, "couleur de fond inchangée");
    await page.reload();
    assert((await page.evaluate(() => document.documentElement.dataset.theme)) === "dark", "thème non mémorisé");
    assert((await page.getAttribute("[data-theme-toggle]", "aria-label"))?.includes("clair"), "libellé du bouton non mis à jour");
    await context.close();
  });

  await test("clavier : le premier Tab atteint le lien d'évitement, visible au focus", async () => {
    const { page, context } = await newPage();
    await page.goto(BASE);
    await page.keyboard.press("Tab");
    const active = await page.evaluate(() => document.activeElement?.className);
    assert(active?.includes("skip-link"), `focus sur : ${active}`);
    const box = await page.locator(".skip-link").boundingBox();
    assert(box && box.y >= 0, "lien d'évitement hors écran");
    await page.keyboard.press("Enter");
    assert(page.url().endsWith("#contenu"), "lien d'évitement inopérant");
    await context.close();
  });

  await test("menu : page courante signalée (aria-current)", async () => {
    const { page, context } = await newPage();
    await page.goto(`${BASE}/stages/alsace-up-interim/`);
    const current = await page.locator('.header__nav [aria-current="page"]').innerText();
    assert(current === "Stages", `aria-current sur : ${current}`);
    await context.close();
  });

  await test("prefers-reduced-motion : aucune animation sur l'accueil", async () => {
    const { page, context } = await newPage({ reducedMotion: "reduce" });
    await page.goto(BASE);
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
    assert(running === 0, `${running} animation(s) en cours`);
    await context.close();
  });

  await test("SEO : JSON-LD valide, canonical et Open Graph sur l'accueil", async () => {
    const { page, context } = await newPage();
    await page.goto(BASE);
    const json = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
    const person = json["@graph"].find((n) => n["@type"] === "Person");
    assert(person?.name === "Mathieu SIMON", "Person absente du JSON-LD");
    assert((await page.getAttribute('link[rel="canonical"]', "href")) === "https://simon-mathieu.fr/", "canonical incorrect");
    assert((await page.getAttribute('meta[property="og:image"]', "content")) === "https://simon-mathieu.fr/og.png", "og:image incorrecte");
    await context.close();
  });

  console.log("Robustesse (navigation, déploiement, interactions répétées)");

  await test("transitions entre pages : navigation enchaînée, retour et avance sans erreur", async () => {
    const { page, errors, context } = await newPage();
    await page.goto(BASE);
    // Clics rapprochés : la navigation suivante démarre pendant la transition de la précédente
    for (const href of ["/projets/", "/competences/", "/stage/", "/veille/"]) {
      await page.click(`.header__nav a[href="${href}"]`, { noWaitAfter: true });
      await page.waitForTimeout(60);
    }
    await page.waitForURL("**/veille/");
    await page.goBack();
    await page.goBack();
    await page.goForward();
    await page.waitForLoadState("load");
    await page.waitForTimeout(400);
    assert(errors.length === 0, `erreurs : ${errors.join(" | ")}`);
    await context.close();
  });

  await test("page en cache après un déploiement : CSS absent → rechargement unique, aucune erreur de transition", async () => {
    const { page, context } = await newPage();
    const pageErrors = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));
    await page.goto(BASE);
    // Le premier CSS demandé par /projets/ répond 404 (fichier supprimé par un nouveau déploiement)
    let coupe = 0;
    await context.route(/\/_astro\/Layout\.[^/]+\.css$/, (r) => (coupe++ === 0 ? r.fulfill({ status: 404, body: "" }) : r.fallback()));
    await page.click('.header__nav a[href="/projets/"]');
    await page.waitForURL("**/projets/");
    await page.waitForFunction(() => getComputedStyle(document.body).fontFamily.includes("Archivo"), null, { timeout: 5000 });
    assert(coupe >= 2, "la page n'a pas été rechargée après l'échec du CSS");
    assert(pageErrors.length === 0, `erreurs : ${pageErrors.join(" | ")}`);
    // Garde-fou : un CSS toujours absent ne provoque pas de boucle de rechargements
    await context.unroute(/\/_astro\/Layout\.[^/]+\.css$/);
    let echecs = 0;
    await context.route(/\/_astro\/Layout\.[^/]+\.css$/, (r) => (echecs++, r.fulfill({ status: 404, body: "" })));
    await page.goto(`${BASE}/competences/`);
    await page.waitForTimeout(1500);
    assert(echecs <= 2, `${echecs} chargements du CSS : boucle de rechargements`);
    await context.close();
  });

  await test("thème : un changement dans un autre onglet est appliqué, libellé du bouton compris", async () => {
    const { page, context } = await newPage({ colorScheme: "light" });
    await page.goto(BASE);
    const autre = await context.newPage();
    await autre.goto(`${BASE}/projets/`);
    await autre.click("[data-theme-toggle]");
    await page.waitForFunction(() => document.documentElement.dataset.theme === "dark", null, { timeout: 3000 });
    assert((await page.getAttribute("[data-theme-toggle]", "aria-label"))?.includes("clair"), "libellé du bouton non mis à jour");
    await context.close();
  });

  await test("page CV : double clic sur Télécharger, le libellé revient à la normale", async () => {
    const { page, context } = await newPage({ acceptDownloads: true });
    await page.goto(`${BASE}/cv/`);
    const bouton = page.locator("[data-telecharger]");
    const avant = (await bouton.innerText()).trim();
    await bouton.dblclick();
    await page.waitForTimeout(2800);
    assert((await bouton.innerText()).trim() === avant, `libellé bloqué : « ${(await bouton.innerText()).trim()} »`);
    await context.close();
  });

  await test("ressources : toutes les requêtes de chaque page aboutissent", async () => {
    const { page, context } = await newPage();
    const failed = [];
    page.on("response", (r) => r.url().startsWith(BASE) && r.status() >= 400 && failed.push(`${r.status()} ${r.url()}`));
    for (const p of PAGES) await page.goto(BASE + p, { waitUntil: "networkidle" });
    assert(failed.length === 0, failed.join("\n"));
    await context.close();
  });
} finally {
  await browser.close();
  server.close();
}

console.log(`\n${passed} test(s) réussi(s), ${failures.length} échec(s).`);
process.exit(failures.length ? 1 : 0);
