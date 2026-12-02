/**
 * Tests de bout en bout du build (dist/) dans un vrai navigateur.
 * - playwright-core pilote le Chrome (ou Edge) déjà installé : aucun navigateur à télécharger ;
 * - dist/ est servi comme sur GitHub Pages (scripts/serve-dist.mjs) ;
 * - axe-core contrôle l'accessibilité (règles WCAG 2.x A et AA).
 *
 * Usage : npm run build && npm test
 * Option : CHECK_EXTERNAL=1 npm test  → vérifie aussi que les liens GitHub répondent.
 */
import { chromium } from "playwright-core";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { startServer } from "../scripts/serve-dist.mjs";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const PORT = 4323;
const BASE = `http://localhost:${PORT}`;
const PAGES = [
  "/",
  "/a_propos/",
  "/cv/",
  "/stage/",
  "/stages/alsace-up-interim/",
  "/projets/",
  "/projets/transcite/",
  "/projets/conduite-auto/",
  "/projets/conduite-auto-csharp/",
  "/projets/cas-momi/",
  "/projets/python-bases/",
  "/competences/",
  "/veille/",
  "/contact/",
];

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

const server = await startServer(PORT);
const browser = await chromium
  .launch({ channel: "chrome" })
  .catch(() => chromium.launch({ channel: "msedge" }));

async function newPage(options = {}) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return { page, errors, context };
}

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
        const { page, context } = await newPage({ colorScheme: scheme, reducedMotion: "reduce" });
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
    const { page, context } = await newPage();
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
    assert(/Geist/i.test(font), `police non appliquée : ${font}`);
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
  const persoAttendus = fiches.filter((f) => /^\s*cadre:\s*"personnel"/m.test(f.code)).map((f) => f.id).sort().join();

  await test(`page Projets : ${fiches.length} projets, liens GitHub vers les dépôts, projets personnels signalés`, async () => {
    const { page, context } = await newPage();
    await page.goto(`${BASE}/projets/`);
    const articles = page.locator("article.project");
    assert((await articles.count()) === fiches.length, `nombre de projets : ${await articles.count()} (attendu ${fiches.length})`);
    const hrefs = await page.locator(".project__links a[target=_blank]").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    assert(hrefs.length === avecDepot, `liens GitHub : ${hrefs.length} (attendu ${avecDepot})`);
    assert(hrefs.every((h) => h?.startsWith("https://github.com/")), hrefs.join(", "));
    const perso = await page.locator("article.project:has(.project__kind--perso)").evaluateAll((as) => as.map((a) => a.id));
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
    for (const [from, to] of [["/projets/casMomi/", "/projets/cas-momi/"], ["/stages/fujimine-it_1/", "/stage/"], ["/parcours/", "/a_propos/"]]) {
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
    for (const img of await page.locator(".cover img, .gallery img").all()) {
      await img.scrollIntoViewIfNeeded();
      await img.evaluate((i) => (i.complete ? null : new Promise((r) => i.addEventListener("load", r, { once: true }))));
    }
    const imgs = await page.locator(".cover img, .gallery img").evaluateAll((els) => els.map((i) => ({ src: i.currentSrc, alt: i.alt, ok: i.complete && i.naturalWidth > 0 })));
    assert(imgs.length === 3, `images : ${imgs.length}`);
    assert(imgs.every((i) => i.ok && i.alt.length > 10 && i.src.includes(".webp")), JSON.stringify(imgs));
    await context.close();
  });

  // La page CV a deux modes (src/data/cv.json) : CV généré depuis le site ou PDF manuel
  const cvGenere = JSON.parse(readFileSync(new URL("../src/data/cv.json", import.meta.url), "utf8")).choix === "genere";

  await test(cvGenere ? "page CV : CV généré affiché, bouton « Enregistrer en PDF »" : "page CV : PDF disponible au téléchargement", async () => {
    const { page, context } = await newPage();
    await page.goto(`${BASE}/cv/`);
    if (cvGenere) {
      const nom = await page.locator(".cv__nom").innerText();
      assert(nom.trim().length > 2, "nom absent du CV généré");
      assert(await page.locator("[data-imprimer]").isVisible(), "bouton « Enregistrer en PDF » absent");
    } else {
      const href = await page.getAttribute("a[download]", "href");
      const r = await fetch(BASE + href);
      assert(r.ok && (await r.arrayBuffer()).byteLength > 1000, `PDF inaccessible : ${href}`);
    }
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
    assert((await viewer.locator("[data-zoom]").innerText()).startsWith("125"), "zoom inopérant");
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
    await page.waitForSelector('link[rel="prefetch"][href$="/cas_momi.pdf"]', { state: "attached", timeout: 5000 });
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
    assert((await page.getAttribute('link[rel="canonical"]', "href")) === "https://mathieu-simon.fr/", "canonical incorrect");
    assert((await page.getAttribute('meta[property="og:image"]', "content")) === "https://mathieu-simon.fr/og.png", "og:image incorrecte");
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
