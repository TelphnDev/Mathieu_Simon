/**
 * Mesures indicatives (pas Lighthouse) : LCP, CLS, TBT (tâches longues), requêtes et poids,
 * sur mobile simulé (412 px, CPU ÷4, réseau ~1,6 Mb/s, latence 150 ms), dist/ servi en local.
 * Le serveur local ne compresse pas : GitHub Pages sert le HTML/CSS/JS en gzip, plus léger.
 * Usage : npm run build && npm run test:perf
 */
import { chromium } from "playwright-core";
import { startServer } from "../scripts/serve-dist.mjs";
const server = await startServer(0);
const BASE = `http://localhost:${server.address().port}`;
const browser = await chromium.launch({ channel: "chrome" });
const pages = ["/", "/projets/", "/a_propos/", "/competences/", "/stage/", "/veille/", "/contact/", "/cv/", "/projets/transcite/", "/projets/cas-momi/"];
console.log("page | LCP ms | CLS | TBT ms | requêtes | transféré Ko | HTML Ko");
for (const p of pages) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  let bytes = 0, n = 0, html = 0;
  cdp.on("Network.loadingFinished", (e) => { bytes += e.encodedDataLength; n++; });
  cdp.on("Network.responseReceived", (e) => { if (e.type === "Document") page.__doc = e.requestId; });
  await page.addInitScript(() => {
    window.__m = { lcp: 0, cls: 0, tbt: 0 };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.tbt += Math.max(0, e.duration - 50); }).observe({ type: "longtask", buffered: true });
  });
  await page.goto(BASE + p, { waitUntil: "load" });
  await page.waitForTimeout(2500);
  const m = await page.evaluate(() => window.__m);
  const h = await page.evaluate(() => performance.getEntriesByType("navigation")[0].encodedBodySize);
  console.log(`${p} | ${Math.round(m.lcp)} | ${m.cls.toFixed(3)} | ${Math.round(m.tbt)} | ${n} | ${Math.round(bytes / 1024)} | ${Math.round(h / 1024)}`);
  await ctx.close();
}
await browser.close(); server.close();
