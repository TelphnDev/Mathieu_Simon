/**
 * Balayage responsive : chaque page du sitemap (et la 404) à 320, 375, 430, 768, 1024, 1280,
 * 1440 et 1920 px. Signale tout défilement horizontal et les éléments qui sortent de l'écran.
 * Usage : npm run build && npm run test:responsive   (non lancé en CI : ~250 chargements de page)
 */
import { chromium } from "playwright-core";
import { readFileSync, readdirSync } from "node:fs";
import { startServer } from "../scripts/serve-dist.mjs";
const PAGES = readdirSync(new URL("../dist/", import.meta.url)).filter((f) => /^sitemap-\d+\.xml$/.test(f)).flatMap((f) => [...readFileSync(new URL("../dist/" + f, import.meta.url), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname));
PAGES.push("/404.html");
const server = await startServer(0);
const BASE = `http://localhost:${server.address().port}`;
const browser = await chromium.launch({ channel: "chrome" });
const W = [320, 375, 430, 768, 1024, 1280, 1440, 1920];
const pb = [];
for (const w of W) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  for (const p of PAGES) {
    await page.goto(BASE + p);
    const r = await page.evaluate(() => {
      const over = document.documentElement.scrollWidth - innerWidth;
      // éléments visibles qui dépassent à droite de l'écran (hors zones à défilement propre)
      const sortants = [...document.querySelectorAll("body *")].filter((el) => {
        const b = el.getBoundingClientRect();
        if (!b.width || b.right <= innerWidth + 1) return false;
        for (let a = el.parentElement; a; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o !== "visible") return false; }
        return getComputedStyle(el).visibility !== "hidden";
      }).slice(0, 3).map((el) => el.tagName.toLowerCase() + "." + [...el.classList].join("."));
      // petites cibles tactiles (< 24px, WCAG 2.5.8)
      const petites = [...document.querySelectorAll("a, button, input, select")].filter((el) => { const b = el.getBoundingClientRect(); return b.width && b.height && (b.width < 24 && b.height < 24) && getComputedStyle(el).display !== "inline"; }).length;
      return { over, sortants, petites };
    });
    if (r.over > 0 || r.sortants.length) pb.push(`${w}px ${p}: débordement ${r.over}px ${r.sortants.join(", ")}`);
    if (w === 375 && r.petites) pb.push(`${w}px ${p}: ${r.petites} cible(s) < 24px`);
  }
  await ctx.close();
}
console.log(pb.length ? pb.join("\n") : `OK : ${PAGES.length} pages × ${W.length} largeurs, aucun débordement`);
await browser.close(); server.close();
