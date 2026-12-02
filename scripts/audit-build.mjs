#!/usr/bin/env node
/**
 * audit-build.mjs — audit complet d'un build Astro (dist/)
 *
 * Usage :
 *   node scripts/audit-build.mjs --build --save-baseline   # build + enregistre la référence
 *   node scripts/audit-build.mjs --build --open            # build + audit + ouvre le rapport
 *   node scripts/audit-build.mjs                           # audit du dist/ existant
 *
 * Options : --dir dist  --base /repo  --out audit  --top 15  --open  --build  --save-baseline
 *
 * Pour l'attribution JS par module (quel paquet npm pèse combien), ajoute dans astro.config.mjs :
 *   vite: { build: { sourcemap: process.env.AUDIT === '1' } }
 * L'option --build définit AUDIT=1 automatiquement.
 *
 * Options source : --root . (racine du projet)  --src src
 * Dépendances : npm i -D cheerio postcss postcss-scss
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, extname, posix, resolve, basename, dirname } from 'node:path';
import { gzipSync, brotliCompressSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { spawnSync, spawn } from 'node:child_process';
import * as cheerio from 'cheerio';
import postcss from 'postcss';

let scssParse = null; // optionnel : npm i -D postcss-scss (analyse précise du SCSS imbriqué)
try { const m = await import('postcss-scss'); scssParse = (m.default || m).parse || m.parse; } catch { /* absent */ }

// ════════════════════════════ Arguments ════════════════════════════
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const has = (n) => args.includes(n);
const DIST = resolve(opt('--dir', 'dist'));
const BASE = String(opt('--base', process.env.BASE_PATH || '')).replace(/\/$/, '');
const OUT = resolve(opt('--out', 'audit'));
const TOP = Number(opt('--top', 15));
const ROOT = resolve(opt('--root', '.'));
const SRC_DIR = resolve(ROOT, opt('--src', 'src'));

if (has('--build')) {
  console.log('› astro build (AUDIT=1, sourcemaps activées)…');
  const r = spawnSync('npx astro build', { shell: true, stdio: 'inherit', env: { ...process.env, AUDIT: '1' } });
  if (r.status !== 0) { console.error('Le build a échoué.'); process.exit(r.status || 1); }
}
if (!existsSync(DIST)) { console.error(`Dossier introuvable : ${DIST} (lance d'abord "npm run build" ou ajoute --build)`); process.exit(1); }

// ════════════════════════════ Couleurs console ════════════════════════════
const COLOR = !!process.env.FORCE_COLOR || (process.stdout.isTTY && !process.env.NO_COLOR);
const paint = (c) => (s) => (COLOR ? `\x1b[${c}m${s}\x1b[0m` : String(s));
const k = { bold: paint('1'), dim: paint('2'), red: paint('31'), green: paint('32'), yellow: paint('33'), blue: paint('34'), magenta: paint('35'), cyan: paint('36'), gray: paint('90') };
const toneFn = { good: k.green, warn: k.yellow, bad: k.red, dim: k.gray, info: k.cyan };
const vlen = (s) => String(s).replace(/\x1b\[[0-9;]*m/g, '').length;

// ════════════════════════════ Formats ════════════════════════════
const fmt = (n) => (n < 1024 ? `${Math.round(n)} o` : n < 1048576 ? `${(n / 1024).toFixed(1)} Ko` : `${(n / 1048576).toFixed(2)} Mo`);
const sfmt = (n) => (n > 0 ? '+' : n < 0 ? '-' : '') + fmt(Math.abs(n));
const pc = (a, b) => (b ? `${((a / b) * 100).toFixed(1)} %` : '0 %');
const C = (v, o = {}) => ({ v: String(v), ...o });
const S = (n, o = {}) => C(fmt(n), { s: n, ...o });
const TYPE_COLOR = { html: '#f59e0b', css: '#3b82f6', js: '#eab308', fonts: '#a855f7', images: '#10b981', autres: '#94a3b8' };

// ════════════════════════════ Fichiers ════════════════════════════
const walk = (d, acc = []) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    e.isDirectory() ? walk(p, acc) : acc.push(p);
  }
  return acc;
};
const files = new Map(); // rel -> abs
const maps = new Map();  // sourcemaps (exclues des totaux)
for (const abs of walk(DIST)) {
  const rel = relative(DIST, abs).split('\\').join('/');
  (rel.endsWith('.map') ? maps : files).set(rel, abs);
}
const EXT = (rel) => extname(rel).toLowerCase();
const TEXT_EXT = new Set(['.html', '.css', '.js', '.mjs', '.svg', '.json', '.xml', '.txt', '.webmanifest']);
const IMG_RASTER = new Set(['.png', '.jpg', '.jpeg', '.gif']);
const IMG_ALL = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.svg', '.ico']);
const FONT = new Set(['.woff2', '.woff', '.ttf', '.otf', '.eot']);
const typeOf = (rel) => {
  const e = EXT(rel);
  if (e === '.html') return 'html';
  if (e === '.css') return 'css';
  if (e === '.js' || e === '.mjs') return 'js';
  if (FONT.has(e)) return 'fonts';
  if (IMG_ALL.has(e)) return 'images';
  return 'autres';
};

const textCache = new Map();
const readText = (rel) => {
  if (!textCache.has(rel)) {
    textCache.set(rel, readFileSync(files.get(rel), 'utf8')
      .replace(/\n?\/\/# sourceMappingURL=.*$/m, '').replace(/\/\*# sourceMappingURL=[^*]*\*\//, ''));
  }
  return textCache.get(rel);
};
const measure = (buf, compress) => ({
  raw: buf.length,
  gz: compress ? gzipSync(buf, { level: 9 }).length : buf.length,
  br: compress ? brotliCompressSync(buf).length : buf.length,
});
const sizeCache = new Map();
const sizes = (rel) => {
  if (!sizeCache.has(rel)) {
    const text = TEXT_EXT.has(EXT(rel));
    sizeCache.set(rel, measure(text ? Buffer.from(readText(rel)) : readFileSync(files.get(rel)), text));
  }
  return sizeCache.get(rel);
};
const sizesOfText = (t) => measure(Buffer.from(t), true);
const add = (a, b) => ({ raw: a.raw + b.raw, gz: a.gz + b.gz, br: a.br + b.br });
const ZERO = () => ({ raw: 0, gz: 0, br: 0 });
const sumFiles = (set) => [...set].reduce((a, r) => add(a, sizes(r)), ZERO());
const md5 = (x) => createHash('md5').update(x).digest('hex');

function resolveRef(ref, fromRel) {
  if (!ref) return null;
  if (/^(https?:)?\/\//.test(ref)) return { external: ref };
  if (/^(data|mailto|tel|javascript):/.test(ref)) return null;
  let p = ref.split('#')[0].split('?')[0];
  if (!p) return null;
  if (p.startsWith('/')) {
    if (BASE && p.startsWith(BASE + '/')) p = p.slice(BASE.length);
    p = p.slice(1);
    if (!files.has(p)) { const q = p.split('/').slice(1).join('/'); if (files.has(q)) p = q; }
  } else {
    p = posix.normalize(posix.join(posix.dirname(fromRel), p));
  }
  try { p = decodeURIComponent(p); } catch { /* ignore */ }
  return files.has(p) ? { rel: p } : { missing: p };
}

// ════════════════════════════ JS : imports statiques ════════════════════════════
const depCache = new Map();
function jsDeps(rel) {
  if (depCache.has(rel)) return depCache.get(rel);
  const stat = new Set();
  for (const m of readText(rel).matchAll(/(?:\bfrom\s*|\bimport\s*)["'](\.{1,2}\/[^"']+)["']/g)) {
    const r = resolveRef(m[1], rel);
    if (r?.rel) stat.add(r.rel);
  }
  depCache.set(rel, stat);
  return stat;
}
function jsClosure(rel, seen = new Set()) {
  if (seen.has(rel)) return seen;
  seen.add(rel);
  for (const d of jsDeps(rel)) jsClosure(d, seen);
  return seen;
}

// ════════════════════════════ JS : attribution par module (sourcemaps) ════════════════════════════
const B64 = Object.fromEntries([...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'].map((c, i) => [c, i]));
function decodeVlq(str) {
  const out = []; let shift = 0, val = 0;
  for (const ch of str) {
    const d = B64[ch];
    val += (d & 31) << shift;
    if (d & 32) shift += 5;
    else { out.push(val & 1 ? -(val >> 1) : val >> 1); val = 0; shift = 0; }
  }
  return out;
}
function moduleName(p) {
  p = p.replace(/\\/g, '/');
  if (p.startsWith('\0') || p.includes('\0')) return { name: '(vite / virtuel)', kind: 'outil' };
  const i = p.lastIndexOf('node_modules/');
  if (i >= 0) {
    const r = p.slice(i + 13).split('/');
    return { name: r[0].startsWith('@') ? `${r[0]}/${r[1]}` : r[0], kind: 'npm' };
  }
  return { name: p.replace(/^(\.\.\/)+/, '').replace(/^\.\//, ''), kind: 'projet' };
}
function attributeMap(rel) {
  const mp = `${rel}.map`;
  if (!maps.has(mp)) return null;
  let map; try { map = JSON.parse(readFileSync(maps.get(mp), 'utf8')); } catch { return null; }
  const gen = readText(rel).split('\n');
  const out = new Map(); let attributed = 0, src = 0;
  const bump = (idx, bytes) => {
    const m = idx >= 0 ? moduleName(map.sources[idx] || '(inconnu)') : { name: '(code généré)', kind: 'outil' };
    const key = `${m.kind}|${m.name}`;
    out.set(key, (out.get(key) || 0) + bytes); attributed += bytes;
  };
  map.mappings.split(';').forEach((line, li) => {
    if (!line) return;
    let col = 0; const segs = [];
    for (const s of line.split(',')) {
      const v = decodeVlq(s); col += v[0];
      if (v.length >= 4) { src += v[1]; segs.push([col, src]); } else segs.push([col, -1]);
    }
    const len = (gen[li] || '').length;
    segs.forEach((s, i) => bump(s[1], Math.max(0, (segs[i + 1] ? segs[i + 1][0] : len) - s[0])));
  });
  const total = readText(rel).length;
  if (total > attributed) out.set('outil|(non mappé)', total - attributed);
  return out;
}

// ════════════════════════════ CSS ════════════════════════════
const SUPPORTED_PSEUDO = new Set(['not', 'is', 'where', 'has', 'first-child', 'last-child', 'nth-child', 'nth-last-child',
  'first-of-type', 'last-of-type', 'nth-of-type', 'only-child', 'only-of-type', 'empty', 'root']);
function simplify(sel) {
  let s = sel.replace(/::?([\w-]+)(\((?:[^()]|\([^()]*\))*\))?/g, (m, name) =>
    m.startsWith('::') ? '' : SUPPORTED_PSEUDO.has(name) ? m : '').trim();
  if (!s) return '*';
  if (/^[>+~]/.test(s)) s = `* ${s}`;
  if (/[>+~]$/.test(s)) s += ' *';
  return s;
}
function matchesPage($, cache, sel) {
  if (cache.has(sel)) return cache.get(sel);
  let res;
  if (sel.includes('&')) res = true;
  else { try { res = $(simplify(sel)).length > 0; } catch { res = true; } }
  cache.set(sel, res);
  return res;
}

const cssParsed = new Map();
function parseCss(id, label, text, size, baseRel) {
  if (cssParsed.has(id)) return cssParsed.get(id);
  const info = {
    id, label, size, baseRel, rules: [], analysable: 0, usedAnywhere: [], pages: new Set(), perPageUnused: new Map(),
    selectors: 0, important: 0, imports: 0, vars: new Map(), uses: new Set(), fonts: [], inline: !baseRel,
  };
  cssParsed.set(id, info);
  let root;
  try { root = postcss.parse(text); } catch (e) { console.warn(`CSS illisible (${label}) : ${e.message}`); return info; }
  for (const m of text.matchAll(/var\(\s*(--[\w-]+)/g)) info.uses.add(m[1]);
  root.walkAtRules((at) => {
    if (at.name === 'import') info.imports++;
    if (at.name === 'font-face') {
      const props = {}; at.walkDecls((d) => { props[d.prop] = d.value; });
      info.fonts.push({
        family: (props['font-family'] || '').replace(/["']/g, ''), display: props['font-display'] || null,
        urls: [...(props.src || '').matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((m) => m[1]),
      });
    }
  });
  root.walkDecls((d) => {
    if (d.important) info.important++;
    if (d.prop.startsWith('--')) info.vars.set(d.prop, (info.vars.get(d.prop) || 0) + d.toString().length);
  });
  root.walkRules((rule) => {
    let p = rule.parent; const ctx = [];
    while (p && p.type !== 'root') {
      if (p.type === 'atrule') {
        if (/keyframes|font-face|property|counter-style|page/.test(p.name)) return;
        ctx.push(`@${p.name} ${p.params}`);
      }
      p = p.parent;
    }
    const decls = rule.nodes.filter((n) => n.type === 'decl').map(String).join(';');
    const bytes = rule.selector.length + decls.length + 2;
    info.analysable += bytes; info.selectors += rule.selectors.length;
    info.rules.push({ sels: rule.selectors, bytes, key: `${ctx.join('|')}§${rule.selector}{${decls}}` });
  });
  info.usedAnywhere = new Array(info.rules.length).fill(false);
  return info;
}

// ════════════════════════════ Analyse des pages ════════════════════════════
const pages = [];
const assetUsers = new Map();
const islandMap = new Map();
const missingRefs = new Set();
const externalsList = [];
const imgIssues = [];
const preloadedFonts = new Set();
const inlineGroups = new Map(); // hash -> {pages:Set, size}
const track = (rel, page) => { if (!assetUsers.has(rel)) assetUsers.set(rel, new Set()); assetUsers.get(rel).add(page); };

for (const pageRel of [...files.keys()].filter((f) => f.endsWith('.html'))) {
  const html = readText(pageRel);
  const $ = cheerio.load(html);
  const name = '/' + pageRel.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '');
  const selCache = new Map();
  const cssFiles = new Set(), jsInitial = new Set(), jsDeferred = new Set();
  let inlineCss = ZERO(), inlineJs = ZERO();
  const inlineTexts = [];
  const ref = (r, kind) => {
    if (r?.external) externalsList.push({ url: r.external, page: name, kind });
    if (r?.missing) missingRefs.add(r.missing);
    return r?.rel;
  };

  $('link[rel~="stylesheet"]').each((_, el) => { const r = ref(resolveRef($(el).attr('href'), pageRel), 'css'); if (r) cssFiles.add(r); });
  $('script[src]').each((_, el) => { const r = ref(resolveRef($(el).attr('src'), pageRel), 'js'); if (r) jsClosure(r).forEach((x) => jsInitial.add(x)); });
  $('link[rel="modulepreload"]').each((_, el) => { const r = ref(resolveRef($(el).attr('href'), pageRel), 'js'); if (r) jsClosure(r).forEach((x) => jsInitial.add(x)); });
  $('link[rel="preload"][as="font"]').each((_, el) => { const r = ref(resolveRef($(el).attr('href'), pageRel), 'font'); if (r) { preloadedFonts.add(r); track(r, name); } });
  $('img[src],source[src],iframe[src]').each((_, el) => { const r = resolveRef($(el).attr('src'), pageRel); if (r?.external) externalsList.push({ url: r.external, page: name, kind: 'media' }); });
  $('style').each((_, el) => { const t = $(el).text(); inlineCss = add(inlineCss, sizesOfText(t)); inlineTexts.push(t); });
  $('script:not([src])').each((_, el) => { inlineJs = add(inlineJs, sizesOfText($(el).text())); });

  let islands = 0;
  $('astro-island').each((_, el) => {
    islands++;
    const comp = ref(resolveRef($(el).attr('component-url'), pageRel), 'js');
    const rend = ref(resolveRef($(el).attr('renderer-url'), pageRel), 'js');
    const client = $(el).attr('client') || 'inconnu';
    const deps = new Set();
    [comp, rend].filter(Boolean).forEach((r) => jsClosure(r).forEach((x) => deps.add(x)));
    deps.forEach((d) => (client === 'load' ? jsInitial : jsDeferred).add(d));
    if (comp) {
      if (!islandMap.has(comp)) islandMap.set(comp, { comp, clients: new Set(), pages: new Set(), deps: new Set() });
      const i = islandMap.get(comp);
      i.clients.add(client); i.pages.add(name); deps.forEach((d) => i.deps.add(d));
    }
  });
  for (const d of jsInitial) jsDeferred.delete(d);

  $('img').each((_, el) => {
    const src = $(el).attr('src') || '';
    const r = resolveRef(src, pageRel);
    if (r?.rel) track(r.rel, name);
    const pr = [];
    if (!$(el).attr('width') || !$(el).attr('height')) pr.push('sans width/height (CLS)');
    if ($(el).attr('loading') !== 'lazy' && $(el).attr('fetchpriority') !== 'high') pr.push('sans loading=lazy');
    if (r?.rel && IMG_RASTER.has(EXT(r.rel))) pr.push('format non moderne');
    if (!el.attribs.alt && el.attribs.alt !== '') pr.push('sans alt');
    if (pr.length) imgIssues.push({ page: name, image: r?.rel || src.slice(0, 60) || '(inline)', problemes: pr.join(', '), size: r?.rel ? sizes(r.rel).raw : 0 });
  });

  // CSS : octets utilisés par page
  const sources = [...cssFiles].map((f) => ({ id: f, label: f, base: f, text: readText(f), size: sizes(f) }));
  inlineTexts.forEach((t) => {
    const h = md5(t).slice(0, 8);
    if (!inlineGroups.has(h)) inlineGroups.set(h, { pages: new Set(), size: sizesOfText(t) });
    inlineGroups.get(h).pages.add(name);
    sources.push({ id: `inline:${h}`, label: `<style inline> #${h}`, base: null, text: t, size: sizesOfText(t) });
  });
  let cssUnused = 0, cssAnalysable = 0;
  for (const src of sources) {
    const parsed = parseCss(src.id, src.label, src.text, src.size, src.base);
    parsed.pages.add(name);
    let unused = 0;
    parsed.rules.forEach((rule, i) => {
      if (rule.sels.some((s) => matchesPage($, selCache, s))) parsed.usedAnywhere[i] = true; else unused += rule.bytes;
    });
    parsed.perPageUnused.set(name, unused);
    cssUnused += unused; cssAnalysable += parsed.analysable;
  }
  cssFiles.forEach((f) => track(f, name)); jsInitial.forEach((f) => track(f, name)); jsDeferred.forEach((f) => track(f, name));

  // Divers par page
  const dataUri = [...html.matchAll(/data:[\w/+.-]+;base64,[A-Za-z0-9+/=]+/g)].reduce((a, m) => a + m[0].length, 0);
  const svgInline = $('svg').toArray().reduce((a, el) => a + $.html(el).length, 0);
  const blocking = $('link[rel~="stylesheet"]').filter((_, el) => $(el).attr('media') !== 'print').length
    + $('script[src]:not([type="module"]):not([async]):not([defer])').length;
  const hyg = [];
  if (!$('title').text().trim()) hyg.push('title manquant');
  if (!$('meta[name="description"]').attr('content')) hyg.push('meta description manquante');
  if (!$('html').attr('lang')) hyg.push('attribut lang manquant');
  if (!$('meta[name="viewport"]').length) hyg.push('viewport manquant');
  if ($('h1').length !== 1) hyg.push(`${$('h1').length} balise(s) h1`);

  const cssExt = sumFiles(cssFiles), jsI = sumFiles(jsInitial), jsD = sumFiles(jsDeferred), htmlSz = sizes(pageRel);
  const css = add(cssExt, inlineCss);
  pages.push({
    name, rel: pageRel, html: htmlSz, css, js: add(jsI, inlineJs), jsDeferred: jsD, islands, cssUnused, cssAnalysable,
    requests: 1 + cssFiles.size + jsInitial.size, dom: $('*').length, dataUri, svgInline, blocking, hyg,
    total: add(add(htmlSz, css), add(jsI, inlineJs)),
  });
}

// ════════════════════════════ Note globale ════════════════════════════
const band = (v, limits, scores) => { for (let i = 0; i < limits.length; i++) if (v <= limits[i]) return scores[i]; return scores[scores.length - 1]; };
function grade(p) {
  const parts = {
    poids: band(p.total.br / 1024, [60, 100, 150, 250], [100, 85, 65, 40, 20]),
    js: band(p.js.br / 1024, [30, 60, 100, 170], [100, 80, 60, 35, 15]),
    css: band(p.cssAnalysable > 2048 ? (p.cssUnused / p.cssAnalysable) * 100 : 0, [15, 30, 50, 70], [100, 80, 55, 30, 10]),
    requetes: band(p.requests, [8, 15, 25], [100, 80, 55, 30]),
  };
  const score = Math.round(Object.values(parts).reduce((a, b) => a + b, 0) / 4);
  return gradeOf(score);
}
function gradeOf(score) {
  const letter = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'E';
  return { score, letter, tone: score >= 75 ? 'good' : score >= 60 ? 'warn' : 'bad' };
}
pages.forEach((p) => { p.grade = grade(p); });
const globalGrade = gradeOf(Math.round(pages.reduce((a, p) => a + p.grade.score, 0) / (pages.length || 1)));

// ════════════════════════════ Agrégats ════════════════════════════
const byType = {};
for (const rel of files.keys()) {
  const t = typeOf(rel);
  const cur = byType[t] || { n: 0, ...ZERO() };
  byType[t] = { ...add(cur, sizes(rel)), n: cur.n + 1 };
}
const grand = Object.values(byType).reduce((a, v) => add(a, v), ZERO());

let deadTotal = 0, deadBrTotal = 0;
const deadSel = []; const cssList = [...cssParsed.values()];
const deadByFile = new Map();
for (const c of cssList) {
  const dead = c.rules.reduce((a, r, i) => a + (c.usedAnywhere[i] ? 0 : r.bytes), 0);
  deadByFile.set(c.id, dead);
  deadTotal += dead; deadBrTotal += c.analysable ? (dead / c.analysable) * c.size.br : 0;
  c.rules.forEach((r, i) => { if (!c.usedAnywhere[i]) deadSel.push({ fichier: c.label, sel: r.sels.join(', '), sels: r.sels, bytes: r.bytes, ratio: c.size.raw ? c.size.br / c.size.raw : 0.3 }); });
}
const analysableTotal = cssList.reduce((a, c) => a + c.analysable, 0);

// Doublons CSS (fichiers externes uniquement)
const dup = new Map();
for (const c of cssList.filter((x) => !x.inline)) for (const r of c.rules) {
  const h = md5(r.key);
  if (!dup.has(h)) dup.set(h, { sel: r.sels.join(', '), bytes: r.bytes, ids: new Set() });
  dup.get(h).ids.add(c.label);
}
const dups = [...dup.values()].filter((d) => d.ids.size > 1);
const dupTotal = dups.reduce((a, d) => a + d.bytes * (d.ids.size - 1), 0);

// CSS inline répété sur plusieurs pages
const inlineRepeated = [...inlineGroups.entries()].filter(([, g]) => g.pages.size > 1)
  .map(([h, g]) => ({ h, pages: g.pages.size, size: g.size, waste: g.size.br * (g.pages.size - 1) }));
const inlineWaste = inlineRepeated.reduce((a, g) => a + g.waste, 0);

// Variables CSS inutilisées
const allJsHtml = [...files.keys()].filter((r) => ['.js', '.mjs', '.html'].includes(EXT(r))).map(readText).join('\n');
const varDefs = new Map(); const varUses = new Set();
for (const c of cssList) { c.uses.forEach((u) => varUses.add(u)); for (const [n, b] of c.vars) varDefs.set(n, (varDefs.get(n) || 0) + b); }
const unusedVars = [...varDefs].filter(([n]) => !varUses.has(n) && !allJsHtml.includes(n)).map(([n, b]) => ({ n, b }));

// Polices
const fontRows = [];
for (const c of cssList) for (const f of c.fonts) for (const u of f.urls) {
  const r = c.baseRel ? resolveRef(u, c.baseRel) : resolveRef(u, 'index.html');
  fontRows.push({ family: f.family, display: f.display, file: r?.rel || u, ext: extname(u.split('?')[0]).slice(1) || '?', size: r?.rel ? sizes(r.rel).raw : 0, preloaded: r?.rel ? preloadedFonts.has(r.rel) : false, pages: c.pages.size });
}

// Modules JS via sourcemaps
const modAgg = new Map(); let mapsUsed = 0; let jsTotalBr = 0;
for (const rel of files.keys()) if (typeOf(rel) === 'js') {
  jsTotalBr += sizes(rel).br;
  const att = attributeMap(rel);
  if (!att) continue;
  mapsUsed++;
  const sz = sizes(rel); const ratio = sz.br / (sz.raw || 1);
  for (const [key, bytes] of att) {
    const [kind, ...n] = key.split('|');
    const name = n.join('|');
    if (!modAgg.has(key)) modAgg.set(key, { kind, name, raw: 0, br: 0, chunks: new Set() });
    const m = modAgg.get(key); m.raw += bytes; m.br += bytes * ratio; m.chunks.add(rel);
  }
}

// Orphelins et doublons de contenu
const textFiles = [...files.keys()].filter((r) => ['.html', '.css', '.js', '.mjs', '.json', '.xml', '.webmanifest'].includes(EXT(r))).map((r) => [r, readText(r)]);
const WHITELIST = /^(robots\.txt|cname|\.nojekyll|sitemap.*\.xml|.*\.webmanifest|manifest\.json|humans\.txt|\.well-known\/|404\.html)/i;
const orphans = [...files.keys()].filter((f) => EXT(f) !== '.html' && !WHITELIST.test(f)
  && !textFiles.some(([r, t]) => r !== f && t.includes(basename(f))));
const byHash = new Map();
for (const f of files.keys()) {
  if (EXT(f) === '.html') continue;
  const h = md5(readFileSync(files.get(f)));
  if (!byHash.has(h)) byHash.set(h, []);
  byHash.get(h).push(f);
}
const dupFiles = [...byHash.values()].filter((g) => g.length > 1);

// Externes
const hostOf = (u) => { try { return new URL(u.startsWith('//') ? `https:${u}` : u).host; } catch { return u; } };
const extByHost = new Map();
for (const e of externalsList) {
  const h = hostOf(e.url);
  if (!extByHost.has(h)) extByHost.set(h, { host: h, kinds: new Set(), pages: new Set(), example: e.url });
  extByHost.get(h).kinds.add(e.kind); extByHost.get(h).pages.add(e.page);
}

// ════════════════════════════ Analyse du code source ════════════════════════════
const findings = [];
const finding = (file, line, sev, cat, msg, hint = '', gain = 0) => findings.push({ file, line: line || 1, sev, cat, msg, hint, gain });
const srcRecos = [];
const sfiles = new Map();
const relRoot = (abs) => relative(ROOT, abs).split('\\').join('/');
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pushTo = (m, k, v) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };
const loc = (l) => `${l.file}:${l.line}`;

const SRC_OK = existsSync(SRC_DIR);
if (SRC_OK) {
  for (const abs of walk(SRC_DIR)) {
    const rel = relRoot(abs);
    if (!/\.(astro|svelte|tsx?|jsx?|mjs|scss|sass|css|mdx?)$/.test(rel) || /(^|\/)(node_modules|\.astro)\//.test(rel)) continue;
    const text = readFileSync(abs, 'utf8');
    sfiles.set(rel, { rel, abs, ext: extname(rel).slice(1), text, bytes: Buffer.byteLength(text), lines: text.split('\n').length, styles: [], masked: '' });
  }
}
const startsOf = (f) => { if (!f._s) { f._s = [0]; for (let i = 0; i < f.text.length; i++) if (f.text.charCodeAt(i) === 10) f._s.push(i + 1); } return f._s; };
const lineAt = (f, idx) => { const s = startsOf(f); let lo = 0, hi = s.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (s[m] <= idx) lo = m; else hi = m - 1; } return lo + 1; };

// Découpe : blocs <style> (avec leur ligne de départ) et texte « masqué » sans style (pour chercher les usages)
for (const f of sfiles.values()) {
  if (['scss', 'sass', 'css'].includes(f.ext)) { f.styles = [{ start: 1, text: f.text, lang: f.ext }]; f.masked = ''; }
  else if (f.ext === 'astro' || f.ext === 'svelte') {
    let masked = f.text;
    for (const m of f.text.matchAll(/<style([^>]*)>([\s\S]*?)<\/style>/g)) {
      const contentStart = m.index + m[0].indexOf('>') + 1;
      f.styles.push({ start: lineAt(f, contentStart), text: m[2], lang: /lang=["']?(\w+)/.exec(m[1])?.[1] || 'css' });
      masked = masked.slice(0, m.index) + m[0].replace(/[^\n]/g, ' ') + masked.slice(m.index + m[0].length);
    }
    f.masked = masked;
  } else f.masked = f.text;
}

const parseStyle = (text, lang) => {
  try { return lang === 'scss' && scssParse ? scssParse(text) : postcss.parse(text); }
  catch { try { return scssParse ? scssParse(text) : null; } catch { return null; } }
};
const cleanGlobal = (s) => s.replace(/:global\(([^)]*)\)/g, '$1').replace(/:global\s+/g, '');
const normSel = (s) => s
  .replace(/:where\(\s*(?:\.svelte-[\w]+|\[data-astro-cid-[\w-]+\])\s*\)/g, '').replace(/\.svelte-[\w]+/g, '').replace(/\[data-astro-cid-[\w-]+\]/g, '')
  .replace(/\[([^\]=~|^$*]+)([~|^$*]?=)["']?([^\]"']*)["']?\]/g, '[$1$2$3]')
  .replace(/\s*([>+~])\s*/g, ' $1 ').replace(/\s+/g, ' ').trim();

function walkResolved(container, cb, parentSels = [], depth = 0) {
  for (const n of container.nodes || []) {
    if (n.type === 'rule') {
      if (n.selector.includes('#{')) { walkResolved(n, cb, [], depth + 1); continue; }
      const sels = parentSels.length
        ? parentSels.flatMap((p) => n.selectors.map((s) => (s.includes('&') ? s.split('&').join(p) : `${p} ${s}`))).slice(0, 60)
        : n.selectors;
      cb(n, sels, depth);
      walkResolved(n, cb, sels, depth + 1);
    } else if (n.type === 'atrule') {
      if (/^(-\w+-)?keyframes$|^font-face$|^mixin$|^function$/.test(n.name)) continue;
      walkResolved(n, cb, parentSels, depth);
    }
  }
}

// Index des règles CSS/SCSS du code source : sélecteur résolu -> fichier:ligne
const byNorm = new Map(), byClass = new Map();
for (const f of sfiles.values()) for (const r of f.styles) {
  r.root = r.lang === 'sass' ? null : parseStyle(r.text, r.lang);
  if (!r.root) continue;
  walkResolved(r.root, (rule, sels, depth) => {
    const line = r.start + (rule.source?.start?.line || 1) - 1;
    if (depth >= 4) finding(f.rel, line, 'info', 'SCSS', `Imbrication profonde (${depth + 1} niveaux) : ${rule.selector.slice(0, 50)}`, 'Limite l\'imbrication à 3 niveaux : sélecteurs plus courts et CSS plus léger.');
    for (const s of sels) {
      if (s.trim().startsWith('%') || s.includes('#{')) continue;
      const sel = cleanGlobal(s); const entry = { file: f.rel, line, sel };
      pushTo(byNorm, normSel(sel), entry);
      for (const m of sel.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) pushTo(byClass, m[1], entry);
    }
  });
  r.root.walkDecls((d) => { if (d.important) (f._imp ||= []).push(r.start + (d.source?.start?.line || 1) - 1); });
}
for (const f of sfiles.values()) if (f._imp?.length >= 3) finding(f.rel, f._imp[0], 'info', 'CSS', `${f._imp.length} déclarations !important (lignes ${f._imp.slice(0, 6).join(', ')}${f._imp.length > 6 ? '…' : ''})`, 'Chaque !important force d\'autres !important : revois la spécificité des sélecteurs.');

// Index des mots utilisés hors <style> (classes référencées dans le markup / JS / TS)
const wordIdx = new Map();
for (const f of sfiles.values()) {
  if (!f.masked) continue;
  f.masked.split('\n').forEach((ln, i) => {
    for (const m of ln.matchAll(/[A-Za-z_][\w-]*/g)) {
      let a = wordIdx.get(m[0]); if (!a) wordIdx.set(m[0], (a = []));
      if (a.length < 6 && !(a.length && a[a.length - 1].file === f.rel && a[a.length - 1].line === i + 1)) a.push({ file: f.rel, line: i + 1 });
    }
  });
}

// CSS mort (build) -> règle source + verdict
function locate(sels) {
  const out = [];
  for (const s of sels) {
    const n = normSel(s);
    let e = byNorm.get(n);
    if (!e) {
      const cls = [...n.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]);
      const last = cls[cls.length - 1];
      if (last) { const c = byClass.get(last) || []; e = c.filter((x) => cls.every((k2) => normSel(x.sel).includes(`.${k2}`))); if (!e.length) e = c; }
    }
    for (const x of e || []) if (!out.some((o) => o.file === x.file && o.line === x.line)) out.push(x);
  }
  return out.slice(0, 3);
}
function refsFor(sels) {
  const words = new Set();
  for (const s of sels) for (const m of s.matchAll(/[.#](-?[_a-zA-Z][\w-]*)/g)) if (!/^svelte-/.test(m[1])) words.add(m[1]);
  const refs = [];
  for (const w of words) for (const r of wordIdx.get(w) || []) refs.push(r);
  return { refs: refs.slice(0, 3), words: words.size };
}
const deadFileAgg = new Map();
let deadFindings = 0;
for (const d of deadSel) {
  d.locs = locate(d.sels);
  const { refs, words } = refsFor(d.sels);
  d.refs = refs;
  d.verdict = !d.locs.length ? 'non localisé' : refs.length ? 'à vérifier' : words ? 'sûr' : 'à vérifier';
  const key = d.locs[0]?.file || '(non localisé)';
  const a = deadFileAgg.get(key) || { n: 0, bytes: 0, sure: 0, br: 0 };
  a.n++; a.bytes += d.bytes; a.br += d.bytes * d.ratio; if (d.verdict === 'sûr') a.sure++;
  deadFileAgg.set(key, a);
  if (d.locs.length && deadFindings++ < 400) {
    finding(d.locs[0].file, d.locs[0].line, d.verdict === 'sûr' ? 'warn' : 'info', 'CSS mort', `${d.sel.slice(0, 80)}  (${d.bytes} o)`,
      d.verdict === 'sûr'
        ? 'Jamais rendu dans le HTML construit et aucune référence dans le code : supprime cette règle.'
        : `Jamais rendu dans le HTML construit, mais le nom apparaît ${d.refs.length ? `dans ${d.refs.map(loc).join(', ')}` : '(balise/attribut)'} : rendu conditionnel, classe ajoutée en JS ou composant non utilisé ? Vérifie avant de supprimer.`,
      d.bytes * d.ratio);
  }
}

// Variables CSS inutilisées -> ligne de définition
for (const v of unusedVars) {
  const re = new RegExp(`(^|[\\s;{])${reEsc(v.n)}\\s*:`);
  outer: for (const f of sfiles.values()) for (const r of f.styles) {
    const i = r.text.split('\n').findIndex((l) => re.test(l));
    if (i >= 0) { finding(f.rel, r.start + i, 'info', 'CSS var', `${v.n} définie mais jamais utilisée`, 'Aucun var() ni usage JS : supprime la variable.', 0); break outer; }
  }
}

// Graphe d'imports
const tsAliases = [];
try {
  const raw = readFileSync(join(ROOT, 'tsconfig.json'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
  const co = JSON.parse(raw).compilerOptions || {};
  for (const [k2, v] of Object.entries(co.paths || {})) tsAliases.push({ prefix: k2.replace(/\*$/, ''), target: resolve(ROOT, co.baseUrl || '.', String(v[0]).replace(/\*$/, '')) });
} catch { /* pas de tsconfig exploitable */ }
const CAND_EXT = ['', '.astro', '.svelte', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.scss', '.sass', '.css', '.json', '.md', '.mdx'];
const isFile = (p) => { try { return statSync(p).isFile(); } catch { return false; } };
function tryFile(base) {
  const dir = dirname(base), name = basename(base);
  const c = [];
  for (const e of CAND_EXT) c.push(base + e, join(dir, `_${name}${e}`));
  for (const e of CAND_EXT.slice(1)) c.push(join(base, `index${e}`), join(base, `_index${e}`));
  return c.find(isFile);
}
function resolveImport(spec, fromAbs) { // chaîne = fichier ; null = introuvable ; false = paquet externe
  if (spec.startsWith('.')) return tryFile(resolve(dirname(fromAbs), spec)) ?? null;
  for (const a of tsAliases) if (spec.startsWith(a.prefix)) { const r = tryFile(resolve(a.target, spec.slice(a.prefix.length))); if (r) return r; }
  return false;
}
const pkgOf = (spec) => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]);
const edges = [];
const addEdge = (f, spec, line, clause, kind) => {
  if (/^(astro:|node:|virtual:|https?:|data:|sass:|\/\/)/.test(spec) || spec.startsWith('/')) return;
  const to = kind.startsWith('sass') && !spec.startsWith('.') ? (tryFile(resolve(dirname(f.abs), spec)) ?? resolveImport(spec, f.abs)) : resolveImport(spec, f.abs);
  edges.push({ from: f.rel, spec, line, clause: (clause || '').trim(), kind, to: to ? relRoot(to) : null, ext: to === false });
};
for (const f of sfiles.values()) {
  const each = (re, cb) => { for (const m of f.masked.matchAll(re)) cb(m, lineAt(f, m.index)); };
  each(/(?:^|[\s;{}])import\s+(?:([\w*\s{},$]+?)\s+from\s+)?["']([^"'\n]+)["']/g, (m, l) => addEdge(f, m[2], l, m[1], 'import'));
  each(/(?:^|[\s;{}])export\s+(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s+["']([^"'\n]+)["']/g, (m, l) => addEdge(f, m[1], l, '', 'import'));
  each(/\bimport\(\s*["']([^"'\n]+)["']\s*\)/g, (m, l) => addEdge(f, m[1], l, '', 'dynamic'));
  for (const r of f.styles) for (const m of r.text.matchAll(/@(use|forward|import)\s+["']([^"'\n]+)["']/g)) {
    addEdge(f, m[2], r.start + r.text.slice(0, m.index).split('\n').length - 1, m[1], m[1] === 'import' ? 'sass-import' : 'sass-use');
  }
}
const outEdges = new Map(), inEdges = new Map();
for (const e of edges) if (e.to) { pushTo(outEdges, e.from, e); pushTo(inEdges, e.to, e); }
const inSrcRel = (f) => relative(SRC_DIR, f.abs).split('\\').join('/');

// Fichiers jamais importés
const reach = new Set();
{
  const entry = /^(pages\/|content\/|actions\/|middleware\.|content\.config\.|env\.d\.ts$)|\.d\.ts$/;
  const q = [...sfiles.values()].filter((f) => entry.test(inSrcRel(f))).map((f) => f.rel);
  q.forEach((r) => reach.add(r));
  while (q.length) { const r = q.pop(); for (const e of outEdges.get(r) || []) if (!reach.has(e.to)) { reach.add(e.to); q.push(e.to); } }
}
const unusedSrc = [...sfiles.values()].filter((f) => /^(astro|svelte|tsx?|jsx?|mjs|scss|css)$/.test(f.ext) && !reach.has(f.rel));
for (const f of unusedSrc) {
  const comp = f.ext === 'astro' || f.ext === 'svelte';
  finding(f.rel, 1, comp ? 'warn' : 'info', 'Fichier inutilisé', `Jamais importé depuis une page (${f.lines} lignes, ${fmt(f.bytes)})`,
    'Aucun import ne mène à ce fichier depuis src/pages. Supprime-le, ou vérifie un usage par import.meta.glob / config / fichier hors src.', 0);
}

// Graphe par page
const pageSrc = (name) => {
  const base = `${relative(ROOT, SRC_DIR).split('\\').join('/')}/pages`;
  const c = name === '/' ? [`${base}/index.astro`] : [`${base}${name}.astro`, `${base}${name}/index.astro`, `${base}${name}.md`, `${base}${name}.mdx`];
  return c.find((x) => sfiles.has(x));
};
const pageGraph = new Map();
pages.forEach((p) => {
  p.src = pageSrc(p.name);
  if (!p.src) return;
  const seen = new Set([p.src]); const q = [p.src];
  while (q.length) { const r = q.pop(); for (const e of outEdges.get(r) || []) if (!seen.has(e.to)) { seen.add(e.to); q.push(e.to); } }
  pageGraph.set(p.name, seen);
});

// Îles (où elles sont utilisées)
const INTERACTIVE = /\bon:\w+|\bon[a-z]+\s*=\s*[{"']|\bbind:|\buse:|\$state\b|\$derived\b|\$effect\b|\$:\s|\bonMount\b|\bonDestroy\b|\bafterUpdate\b|\bbeforeUpdate\b|createEventDispatcher|<svelte:(window|document|body)|\b(transition|in|out|animate):\w+|\bwritable\(|\bderived\(|\bsetContext\b|\bgetContext\b|\bfetch\(|\bsetInterval\(|\bsetTimeout\(|addEventListener|\{#await/;
const islandUses = [];
for (const f of sfiles.values()) if (f.ext === 'astro') {
  const imp = {};
  for (const m of f.text.matchAll(/import\s+(\w+)\s+from\s+["']([^"']+)["']/g)) imp[m[1]] = resolveImport(m[2], f.abs);
  for (const m of f.masked.matchAll(/<([A-Z][\w.]*)\b([^>]*?)\bclient:(load|idle|visible|only|media)\b/g)) {
    const compAbs = imp[m[1]]; const cf = compAbs ? sfiles.get(relRoot(compAbs)) : null;
    const nameBase = compAbs ? basename(compAbs).replace(/\.\w+$/, '') : m[1];
    const chunk = [...files.keys()].find((r) => new RegExp(`(^|/)${reEsc(nameBase)}\\.[\\w-]+\\.js$`).test(r));
    const isl = chunk ? islandMap.get(chunk) : null;
    islandUses.push({
      file: f.rel, line: lineAt(f, m.index), comp: m[1], compFile: cf?.rel || '(introuvable)', directive: m[3], chunk,
      own: chunk ? sizes(chunk).br : 0, closure: isl ? sumFiles(isl.deps).br : (chunk ? sizes(chunk).br : 0), pages: isl ? isl.pages.size : 0,
      interactive: cf?.ext === 'svelte' ? INTERACTIVE.test(cf.masked) : null,
    });
  }
}
for (const u of islandUses) {
  const tag = `<${u.comp} client:${u.directive}>`;
  if (u.interactive === false) {
    finding(u.file, u.line, 'bad', 'Île', `${tag} : ${u.compFile} ne montre aucune interactivité`, `Aucun événement, état ni cycle de vie Svelte détecté. Convertis-le en composant .astro : plus aucun JS envoyé (${fmt(u.own)} propres${u.closure > u.own ? `, ${fmt(u.closure)} avec le runtime Svelte` : ''}).`, u.own);
    srcRecos.push({ tone: 'bad', gain: u.own, title: `Convertir ${u.comp} en .astro`, detail: `${u.file}:${u.line} — ${tag} sans interactivité détectée dans ${u.compFile}. Un .astro n'envoie aucun JS.` });
  } else if (u.directive === 'load' && u.own > 1500) {
    finding(u.file, u.line, 'warn', 'Île', `${tag} : ${fmt(u.own)} chargés dès l'arrivée`, 'Si le composant n\'est pas visible au premier écran ou pas critique, passe en client:visible (au scroll) ou client:idle (navigateur au repos).', u.own);
    srcRecos.push({ tone: 'warn', gain: u.own, title: `Différer ${u.comp}`, detail: `${u.file}:${u.line} — ${tag} pèse ${fmt(u.own)} (${fmt(u.closure)} avec dépendances). Essaie client:visible ou client:idle.` });
  } else if (u.directive === 'only') {
    finding(u.file, u.line, 'warn', 'Île', `${tag} : pas de rendu serveur`, 'client:only n\'envoie aucun HTML : le contenu n\'apparaît qu\'après le JS (mauvais pour LCP/SEO). Préfère client:visible ou load.', 0);
  }
}

// Imports de paquets lourds
const HEAVY = { lodash: 'lodash-es (imports nommés) ou fonctions natives', moment: 'dayjs ou Intl.DateTimeFormat', 'moment-timezone': 'Intl.DateTimeFormat', jquery: 'JavaScript natif', axios: 'fetch natif', underscore: 'fonctions natives', 'core-js': 'cibles navigateur modernes' };
const CJS_DEFAULT = new Set(['lodash', 'moment', 'jquery', 'underscore']);
const pkgImports = new Map();
for (const e of edges) {
  if (!e.ext || e.kind.startsWith('sass') || e.spec.startsWith('.')) continue;
  const p = pkgOf(e.spec);
  if (/^(@[\w.-]+\/)?[\w.-]+$/.test(p)) pushTo(pkgImports, p, e);
}
const pkgWeight = (p) => [...modAgg.values()].find((m) => m.kind === 'npm' && m.name === p)?.br || 0;
for (const [pkg, es] of pkgImports) {
  const w = pkgWeight(pkg); let flagged = false;
  for (const e of es) {
    if (/^type\b/.test(e.clause)) continue;
    const c0 = e.clause.split(',')[0].trim();
    const ns = /^\*\s*as\b/.test(c0); const def = c0 && !c0.startsWith('{') && !c0.startsWith('*');
    let msg = null, hint = '';
    if (ns && (w > 2048 || HEAVY[pkg])) { msg = `import * as … from '${pkg}'`; hint = `L'import global peut empêcher le tree-shaking${w ? ` (${pkg} pèse ≈ ${fmt(w)} dans ton JS)` : ''}. Utilise des imports nommés : import { fonction } from '${pkg}'.`; }
    else if (def && CJS_DEFAULT.has(pkg)) { msg = `import par défaut de '${pkg}'`; hint = `${pkg} est en CommonJS : tout le paquet est embarqué. Alternative : ${HEAVY[pkg] || 'imports ciblés'}.`; }
    else if (HEAVY[pkg] && !flagged) { msg = `'${pkg}' est un paquet lourd`; hint = `Alternative : ${HEAVY[pkg]}.`; }
    if (msg) { finding(e.from, e.line, 'warn', 'Import', msg, hint, flagged ? 0 : w * 0.4); flagged = true; }
  }
  if (!flagged && w > 6 * 1024) { const e = es[0]; finding(e.from, e.line, 'info', 'Import', `'${pkg}' pèse ≈ ${fmt(w)} (brotli) dans ton JS`, 'Vérifie que tu n\'importes que ce qui sert, ou cherche une alternative plus légère.', 0); }
}

// SCSS : @import, partiels qui réémettent du CSS, variables mortes
for (const e of edges) if (e.kind === 'sass-import' && !/\.css$|^url\(/.test(e.spec)) {
  finding(e.from, e.line, 'warn', 'SCSS', `@import '${e.spec}' (déprécié)`, 'Remplace par @use : @import recopie le CSS importé à chaque appel et expose tout en global.', 0);
}
const emitters = new Map();
for (const f of sfiles.values()) if (['scss', 'css'].includes(f.ext) && f.styles[0]?.root) {
  let bytes = 0;
  for (const n of f.styles[0].root.nodes) {
    if (n.type === 'rule' && !n.selector.trim().startsWith('%')) bytes += n.toString().length;
    else if (n.type === 'atrule' && /^(media|supports|font-face|keyframes|layer)$/.test(n.name)) bytes += n.toString().length;
  }
  if (bytes > 0) emitters.set(f.rel, bytes);
}
for (const [rel, bytes] of emitters) {
  const imps = (inEdges.get(rel) || []).filter((e) => e.kind === 'sass-use' || e.kind === 'sass-import');
  const uniq = [...new Map(imps.map((e) => [e.from, e])).values()];
  if (uniq.length >= 2) uniq.forEach((e, i) => finding(e.from, e.line, bytes > 3000 ? 'bad' : 'warn', 'SCSS',
    `@${e.clause} '${e.spec}' réémet ${fmt(bytes)} de CSS (importé par ${uniq.length} fichiers)`,
    `${rel} contient des règles (pas seulement des variables/mixins). Chaque <style> ou fichier qui l'importe recopie ce CSS. Garde dans les partiels partagés uniquement variables, mixins et fonctions ; importe les règles une seule fois (Layout ou fichier global).`, i ? bytes * 0.25 : 0));
}
{
  const all = [...sfiles.values()].flatMap((f) => f.styles.map((r) => ({ f, r })));
  const allText = all.map((x) => x.r.text).join('\n');
  const count = (re) => (allText.match(re) || []).length;
  const defs = [];
  for (const { f, r } of all) r.text.split('\n').forEach((ln, i) => {
    let m;
    if ((m = /^\s*(\$[\w-]+)\s*:/.exec(ln))) { const n = m[1]; defs.push({ kind: 'variable', n, f, line: r.start + i, uses: () => count(new RegExp(`${reEsc(n)}(?![\\w-])`, 'g')) }); }
    if ((m = /@mixin\s+([\w-]+)/.exec(ln))) { const n = m[1]; defs.push({ kind: 'mixin', n, f, line: r.start + i, uses: () => count(new RegExp(`@include\\s+(?:[\\w-]+\\.)?${reEsc(n)}(?![\\w-])`, 'g')) }); }
    if ((m = /@function\s+([\w-]+)/.exec(ln))) { const n = m[1]; defs.push({ kind: 'fonction', n, f, line: r.start + i, uses: () => count(new RegExp(`(?<![\\w-])(?:[\\w-]+\\.)?${reEsc(n)}\\(`, 'g')) - 1 }); }
    if ((m = /^\s*(%[\w-]+)\s*[{,]/.exec(ln))) { const n = m[1]; defs.push({ kind: 'placeholder', n, f, line: r.start + i, uses: () => count(new RegExp(`@extend\\s+${reEsc(n)}`, 'g')) }); }
  });
  const defCount = new Map(); defs.forEach((d) => defCount.set(`${d.kind}${d.n}`, (defCount.get(`${d.kind}${d.n}`) || 0) + 1));
  let shown = 0;
  for (const d of defs) {
    const uses = d.uses(); const nd = defCount.get(`${d.kind}${d.n}`);
    const used = d.kind === 'variable' ? uses > nd : uses > 0;
    if (!used && shown++ < 60) finding(d.f.rel, d.line, 'info', 'SCSS', `${d.kind} ${d.n} jamais utilisé${d.kind === 'variable' ? 'e' : ''}`, 'Aucune référence dans les styles du projet : supprime-le pour alléger le code.', 0);
  }
}

// Markup : <img> bruts, SVG inline volumineux, data URI
for (const f of sfiles.values()) {
  if (f.ext === 'astro') for (const m of f.masked.matchAll(/<img\b[^>]*>/g)) {
    finding(f.rel, lineAt(f, m.index), 'warn', 'Image', '<img> brut', 'Utilise <Image /> d\'astro:assets (import de l\'image) : WebP/AVIF automatiques, tailles responsives et width/height générés. Pour une image dans public/, aucune optimisation n\'est faite.', 0);
  }
  for (const m of f.masked.matchAll(/<svg\b[\s\S]*?<\/svg>/g)) if (m[0].length > 3000) {
    finding(f.rel, lineAt(f, m.index), 'warn', 'SVG', `SVG inline de ${fmt(m[0].length)} dans le HTML`, 'Répété dans chaque page qui utilise ce composant et jamais mis en cache. Passe par un fichier .svg importé (<img>/<Image>) ou un sprite <symbol> + <use>.', 0);
  }
  for (const m of f.text.matchAll(/data:[\w/+.-]+;base64,[A-Za-z0-9+/=]{500,}/g)) {
    finding(f.rel, lineAt(f, m.index), 'warn', 'Image', `data URI de ${fmt(m[0].length)} dans le code`, 'Une image en base64 alourdit le HTML/CSS de ~33 % et n\'est pas mise en cache. Sors-la dans un fichier optimisé.', 0);
  }
}

// Synthèse des problèmes
const SEV_ORDER = { bad: 0, warn: 1, info: 2 };
findings.sort((a, b) => SEV_ORDER[a.sev] - SEV_ORDER[b.sev] || b.gain - a.gain || a.file.localeCompare(b.file) || a.line - b.line);
const findingsByFile = new Map();
for (const fd of findings) pushTo(findingsByFile, fd.file, fd);
const fileOrder = [...findingsByFile.entries()].map(([file, list]) => ({ file, list, gain: list.reduce((a, x) => a + x.gain, 0), worst: Math.min(...list.map((x) => SEV_ORDER[x.sev])) }))
  .sort((a, b) => a.worst - b.worst || b.gain - a.gain || b.list.length - a.list.length);

// ════════════════════════════ Recommandations ════════════════════════════
const recos = [];
const reco = (tone, gain, title, detail) => recos.push({ tone, gain, title, detail });

for (const c of cssList) {
  const dead = deadByFile.get(c.id); const gain = c.analysable ? (dead / c.analysable) * c.size.br : 0;
  if (dead > 150) {
    const top = deadSel.filter((d) => d.fichier === c.label).sort((a, b) => b.bytes - a.bytes).slice(0, 4).map((d) => d.sel + (d.locs[0] ? ` → ${loc(d.locs[0])}` : '')).join('  ·  ');
    reco(gain > 2048 ? 'bad' : 'warn', gain, `Supprimer le CSS mort de ${c.label}`, `${fmt(dead)} de règles ne correspondent à aucun élément (${pc(dead, c.analysable)}). Premières à retirer : ${top}`);
  }
}
if (dupTotal > 200) reco('warn', dupTotal * 0.3, 'Dédupliquer le CSS entre fichiers', `${dups.length} règles identiques se retrouvent dans plusieurs fichiers (${fmt(dupTotal)} brut). Cause fréquente : un SCSS global importé dans plusieurs composants. Passe en @use de variables/mixins uniquement.`);
if (inlineWaste > 300) reco('warn', inlineWaste, 'CSS inline répété sur plusieurs pages', `${inlineRepeated.length} bloc(s) <style> identiques inlinés dans plusieurs pages (${fmt(inlineWaste)} brotli cumulés, non mis en cache). Essaie build.inlineStylesheets: 'never' ou augmente la part de styles partagés.`);
srcRecos.forEach((r) => reco(r.tone, r.gain, r.title, r.detail));
for (const i of (sfiles.size ? [] : islandMap.values())) {
  const own = sizes(i.comp).br, closure = sumFiles(i.deps).br;
  if (i.clients.has('load') && own > 1500) reco('warn', own, `Différer l'île ${basename(i.comp)}`, `Chargée en client:load (${fmt(own)} propres, ${fmt(closure)} avec dépendances). Si elle n'est pas critique au premier affichage : client:visible ou client:idle.`);
  if (i.clients.has('only')) reco('info', null, `Île ${basename(i.comp)} en client:only`, `Aucun rendu serveur : le contenu apparaît après le téléchargement du JS (${fmt(closure)}). À éviter si possible.`);
}
for (const m of [...modAgg.values()].filter((x) => x.kind === 'npm' && x.br > 6 * 1024)) {
  reco('warn', m.br * 0.3, `Alléger le paquet « ${m.name} »`, `${(pkgImports.get(m.name) || []).slice(0, 2).map((e) => `${e.from}:${e.line}`).join(', ')}${pkgImports.get(m.name) ? ' — ' : ''}Pèse ≈ ${fmt(m.br)} (brotli) dans ton JS client. Vérifie les imports ciblés (pas d'import global), le tree-shaking, ou une alternative plus légère.`);
}
const heavyImgs = [...files.keys()].filter((r) => typeOf(r) === 'images' && sizes(r).raw > 100 * 1024);
for (const r of heavyImgs) {
  const raster = IMG_RASTER.has(EXT(r));
  reco(raster ? 'bad' : 'warn', raster ? sizes(r).raw * 0.6 : sizes(r).raw * 0.2, `Optimiser l'image ${basename(r)}`, `${fmt(sizes(r).raw)}${raster ? ' en format non moderne. WebP/AVIF via <Image /> d\'astro:assets : gain typique 40 à 70 %' : ' : compresse ou redimensionne'}. (estimation)`);
}
const rasterOthers = [...files.keys()].filter((r) => IMG_RASTER.has(EXT(r)) && sizes(r).raw <= 100 * 1024);
if (rasterOthers.length) reco('info', rasterOthers.reduce((a, r) => a + sizes(r).raw, 0) * 0.4, `${rasterOthers.length} image(s) PNG/JPG/GIF restantes`, 'À convertir en WebP/AVIF avec astro:assets (gain estimé ≈ 40 %).');
const orphanBytes = orphans.reduce((a, f) => a + sizes(f).br, 0);
if (orphans.length) reco('warn', orphanBytes, `${orphans.length} fichier(s) jamais référencé(s) dans dist/`, `${orphans.slice(0, 4).join(', ')}${orphans.length > 4 ? '…' : ''} : à supprimer de public/ s'ils sont inutiles (${fmt(orphanBytes)}).`);
const dupFileBytes = dupFiles.reduce((a, g) => a + sizes(g[0]).raw * (g.length - 1), 0);
if (dupFiles.length) reco('info', dupFileBytes, `${dupFiles.length} groupe(s) de fichiers identiques`, `${dupFiles.slice(0, 2).map((g) => g.join(' = ')).join(' ; ')}`);
fontRows.filter((f) => !f.display).forEach((f) => reco('info', null, `Police ${f.family} sans font-display`, 'Ajoute font-display: swap pour éviter le texte invisible pendant le chargement.'));
fontRows.filter((f) => !['woff2'].includes(f.ext)).forEach((f) => reco('warn', f.size * 0.3, `Police ${f.family} au format ${f.ext}`, 'Convertis en woff2 (≈ 30 % plus léger) et fais un subset latin.'));
if (extByHost.size) reco('info', null, `${extByHost.size} domaine(s) externe(s) chargé(s)`, `${[...extByHost.keys()].slice(0, 4).join(', ')} : chaque domaine ajoute une connexion DNS/TLS. Auto-héberge si possible.`);
if (unusedVars.length > 3) reco('info', unusedVars.reduce((a, v) => a + v.b, 0) * 0.3, `${unusedVars.length} variables CSS jamais utilisées`, `${unusedVars.slice(0, 5).map((v) => v.n).join(', ')}…`);
if (imgIssues.some((i) => i.problemes.includes('CLS'))) reco('info', null, 'Images sans dimensions', 'width/height manquants : provoque du décalage de mise en page (CLS). <Image /> d\'astro:assets les ajoute automatiquement.');
if (!mapsUsed) reco('info', null, 'Active les sourcemaps pour voir le poids par module', "Ajoute vite: { build: { sourcemap: process.env.AUDIT === '1' } } puis lance avec --build.");
recos.sort((a, b) => (b.gain ?? -1) - (a.gain ?? -1));
const totalGain = recos.reduce((a, r) => a + (r.gain || 0), 0);

// ════════════════════════════ Sections ════════════════════════════
const sections = [];
const section = (title, rows, o = {}) => sections.push({ id: `s${sections.length + 1}`, title, rows, ...o });
const maxTotal = Math.max(1, ...pages.map((p) => p.total.br));
const toneByKo = (n, a, b) => (n <= a * 1024 ? 'good' : n <= b * 1024 ? 'warn' : 'bad');

section('Coût réel par page (brotli)', [...pages].sort((a, b) => b.total.br - a.total.br).map((p) => {
  const pct = p.cssAnalysable ? (p.cssUnused / p.cssAnalysable) * 100 : 0;
  return {
    Page: p.name, Source: p.src || '-', Note: C(`${p.grade.letter} ${p.grade.score}`, { tone: p.grade.tone, chip: true, s: p.grade.score }),
    HTML: S(p.html.br), CSS: S(p.css.br), JS: S(p.js.br, { tone: toneByKo(p.js.br, 50, 100) }), 'JS différé': S(p.jsDeferred.br, { tone: 'dim' }),
    'Total initial': S(p.total.br, { bar: p.total.br / maxTotal, tone: toneByKo(p.total.br, 100, 200) }),
    Req: C(p.requests, { s: p.requests, tone: p.requests > 25 ? 'bad' : p.requests > 15 ? 'warn' : undefined }), 'Îles': p.islands,
    'CSS inutilisé': C(`${pct.toFixed(1)} %`, { s: pct, tone: pct > 50 ? 'bad' : pct > 30 ? 'warn' : 'good' }),
    Bloquant: p.blocking, 'Nœuds DOM': C(p.dom, { s: p.dom, tone: p.dom > 1500 ? 'warn' : undefined }), 'Data-URI': S(p.dataUri, { tone: p.dataUri > 5000 ? 'warn' : 'dim' }),
  };
}), { note: 'Total initial = HTML + CSS + JS chargés d\'entrée (inline compris). Le JS différé (client:visible / idle) n\'est pas compté. Bloquant = feuilles de style et scripts classiques qui bloquent le rendu.', hide: ['Source', 'Bloquant', 'Nœuds DOM', 'Data-URI'] });

section('Poids du build par type', [
  ...Object.entries(byType).sort((a, b) => b[1].br - a[1].br).map(([t, v]) => ({
    Type: t, Fichiers: v.n, Brut: S(v.raw), Gzip: S(v.gz), Brotli: S(v.br, { bar: v.br / (grand.br || 1) }), Part: pc(v.br, grand.br),
  })),
  { Type: C('TOTAL', { tone: 'info' }), Fichiers: files.size, Brut: S(grand.raw), Gzip: S(grand.gz), Brotli: S(grand.br), Part: '100 %' },
], { note: 'Brotli = poids réellement transféré sur GitHub Pages quand le navigateur le supporte. Les sourcemaps ne sont pas comptées.' });

section('CSS par fichier', cssList.map((c) => {
  const dead = deadByFile.get(c.id);
  const avg = [...c.perPageUnused.values()].reduce((a, b) => a + b, 0) / (c.perPageUnused.size || 1);
  const dp = c.analysable ? (dead / c.analysable) * 100 : 0;
  return {
    Fichier: c.inline ? `${c.label} (${c.pages.size} p.)` : c.label, Brotli: S(c.size.br), Pages: c.pages.size, Règles: c.rules.length, Sélecteurs: c.selectors, '!important': c.important,
    'Mort (jamais utilisé)': C(`${fmt(dead)} (${dp.toFixed(1)} %)`, { s: dead, tone: dp > 40 ? 'bad' : dp > 20 ? 'warn' : 'good' }),
    'Inutilisé / page': C(`${fmt(avg)} (${pc(avg, c.analysable)})`, { s: avg }),
  };
}).sort((a, b) => b['Mort (jamais utilisé)'].s - a['Mort (jamais utilisé)'].s), { note: '« Mort » = règle sans aucun élément correspondant sur AUCUNE page qui charge ce fichier. Les classes ajoutées en JS (Svelte, TS) peuvent être de faux positifs : vérifie avant de supprimer.', hide: ['Sélecteurs', '!important'] });

section('Règles CSS mortes à supprimer', deadSel.sort((a, b) => b.bytes - a.bytes).map((d) => ({
  Sélecteur: d.sel, Verdict: C(d.verdict, { tone: d.verdict === 'sûr' ? 'good' : d.verdict === 'à vérifier' ? 'warn' : 'dim' }),
  'Défini dans': d.locs.map(loc).join('  ') || '(non localisé : bibliothèque ?)', 'Référencé dans': d.refs.map(loc).join('  ') || '-', Octets: S(d.bytes), 'Fichier CSS': d.fichier,
})), { filter: true, hide: ['Fichier CSS'], note: 'sûr = jamais rendu et nulle part référencé dans le code. à vérifier = le nom apparaît ailleurs dans le code (rendu conditionnel, classe ajoutée en JS, composant non utilisé).' });

section('Règles CSS dupliquées entre fichiers', dups.sort((a, b) => b.bytes * b.ids.size - a.bytes * a.ids.size).map((d) => ({
  Sélecteur: d.sel, Copies: d.ids.size, 'Octets gaspillés': S(d.bytes * (d.ids.size - 1)), Fichiers: [...d.ids].join(', '),
})), { note: `Total gaspillé : ${fmt(dupTotal)} (brut).`, hide: ['Fichiers'] });

section('CSS inline répété sur plusieurs pages', inlineRepeated.sort((a, b) => b.waste - a.waste).map((g) => ({
  Bloc: `#${g.h}`, Pages: g.pages, 'Taille (brotli)': S(g.size.br), 'Gaspillé cumulé': S(g.waste, { tone: 'warn' }),
})), { note: 'Astro inline les petites feuilles de style dans chaque page : identiques, elles sont retéléchargées à chaque page au lieu d\'être mises en cache.' });

section('Variables CSS jamais utilisées', unusedVars.sort((a, b) => b.b - a.b).map((v) => ({ Variable: v.n, Octets: S(v.b) })), { note: 'Définie en CSS mais jamais appelée via var() ni référencée dans le JS/HTML.' });

section('Coût JS par île', [...islandMap.values()].map((i) => {
  const own = sizes(i.comp).br, closure = sumFiles(i.deps).br;
  const cl = [...i.clients].join('/');
  return { Composant: basename(i.comp), Directive: C(cl, { tone: cl.includes('load') && own > 1500 ? 'warn' : cl.includes('only') ? 'warn' : undefined }), Pages: i.pages.size, 'Taille propre': S(own), 'Avec dépendances': S(closure, { tone: toneByKo(closure, 30, 60) }) };
}).sort((a, b) => b['Avec dépendances'].s - a['Avec dépendances'].s), { note: 'Les dépendances (runtime Svelte, bibliothèques) sont partagées entre îles : ne pas additionner.' });

const jsTotalRaw = [...modAgg.values()].reduce((a, m) => a + m.raw, 0);
section('Poids du JS par module (sourcemaps)', [...modAgg.values()].sort((a, b) => b.br - a.br).map((m) => ({
  Module: m.name, Origine: C(m.kind, { tone: m.kind === 'npm' ? 'warn' : m.kind === 'projet' ? 'info' : 'dim' }), 'Brotli estimé': S(m.br, { bar: m.br / (jsTotalBr || 1) }), Brut: S(m.raw), Part: pc(m.raw, jsTotalRaw), Chunks: m.chunks.size, 'Importé dans': m.kind === 'npm' ? (pkgImports.get(m.name) || []).slice(0, 2).map((e) => `${e.from}:${e.line}`).join('  ') || '-' : '',
})), { note: mapsUsed ? `Attribution octet par octet via ${mapsUsed} sourcemap(s). Brotli estimé au prorata du taux de compression de chaque chunk.` : 'Aucune sourcemap trouvée. Ajoute sourcemap: process.env.AUDIT === \'1\' dans vite.build puis relance avec --build.', filter: true });

section('Assets les plus lourds', [...files.keys()].map((rel) => ({ rel, ...sizes(rel) })).sort((a, b) => b.br - a.br).map((a) => ({
  Fichier: a.rel, Type: C(typeOf(a.rel), { color: TYPE_COLOR[typeOf(a.rel)] }), Brut: S(a.raw), Brotli: S(a.br, { bar: a.br / (grand.br || 1) }), Pages: assetUsers.get(a.rel)?.size ?? '-',
})), { filter: true });

const imgRows = [
  ...heavyImgs.map((r) => ({ Page: '(fichier)', Image: r, Problème: `lourd : ${fmt(sizes(r).raw)}`, Taille: S(sizes(r).raw, { tone: 'bad' }) })),
  ...imgIssues.map((i) => ({ Page: i.page, Image: i.image, Problème: i.problemes, Taille: S(i.size) })),
];
section('Images : problèmes détectés', imgRows, { filter: true });

section('Polices', fontRows.map((f) => ({
  Famille: f.family, Fichier: f.file, Format: C(f.ext, { tone: f.ext === 'woff2' ? 'good' : 'warn' }), Taille: S(f.size, { tone: f.size > 60 * 1024 ? 'warn' : undefined }),
  'font-display': C(f.display || 'absent', { tone: f.display ? 'good' : 'warn' }), Préchargée: C(f.preloaded ? 'oui' : 'non', { tone: f.preloaded ? 'good' : 'dim' }),
})));

section('Fichiers orphelins et doublons', [
  ...orphans.map((f) => ({ Fichier: f, Problème: C('jamais référencé', { tone: 'warn' }), Taille: S(sizes(f).raw) })),
  ...dupFiles.map((g) => ({ Fichier: g.join(' = '), Problème: C('contenu identique', { tone: 'warn' }), Taille: S(sizes(g[0]).raw * (g.length - 1)) })),
], { note: 'Orphelin = nom de fichier introuvable dans tout le HTML, CSS et JS du build (hors robots.txt, sitemap, manifest…).' });

section('Domaines externes', [...extByHost.values()].map((h) => ({ Domaine: h.host, Types: [...h.kinds].join(', '), Pages: h.pages.size, Exemple: h.example })), { hide: ['Exemple'] });

section('Hygiène HTML', pages.filter((p) => p.hyg.length).map((p) => ({ Page: p.name, Problèmes: p.hyg.join(', ') })));
if (missingRefs.size) section('Références non résolues', [...missingRefs].map((m) => ({ Chemin: m })), { note: 'Si beaucoup apparaissent, relance avec --base /nom-du-repo.' });

// Sections liées au code source
section('Problèmes dans le code source', [], { kind: 'findings', note: sfiles.size
  ? `${findings.length} point(s) repéré(s) dans ${findingsByFile.size} fichier(s) de ${relRoot(SRC_DIR)}/, du plus important au moins important. Chaque ligne indique fichier:ligne.`
  : `Dossier ${SRC_DIR} introuvable : lance le script depuis la racine du projet ou ajoute --root / --src.` });

section('Îles Svelte : où elles sont utilisées', islandUses.sort((a, b) => b.closure - a.closure).map((u) => ({
  'Où (fichier:ligne)': `${u.file}:${u.line}`, Composant: u.comp,
  Directive: C(`client:${u.directive}`, { tone: u.directive === 'load' && u.own > 1500 ? 'warn' : u.directive === 'only' ? 'warn' : 'good' }),
  Interactif: C(u.interactive === null ? '?' : u.interactive ? 'oui' : 'NON', { tone: u.interactive === false ? 'bad' : u.interactive ? 'good' : 'dim' }),
  'JS propre': S(u.own), 'Avec dépendances': S(u.closure, { tone: toneByKo(u.closure, 30, 60) }), Pages: u.pages, 'Fichier composant': u.compFile,
})), { note: 'Interactif = événement, état, cycle de vie Svelte ou appel réseau détecté dans le composant. « NON » : un .astro suffit et n\'envoie aucun JS.', hide: ['Fichier composant'] });

section('CSS mort par fichier source', [...deadFileAgg].map(([file, a]) => ({
  Fichier: file, 'Règles mortes': a.n, 'Dont sûres à supprimer': C(a.sure, { tone: a.sure ? 'good' : 'dim' }), Octets: S(a.bytes), 'Gain estimé (brotli)': S(a.br, { tone: a.br > 1024 ? 'warn' : undefined }),
})).sort((a, b) => b.Octets.s - a.Octets.s), { note: 'Règles du build qui ne correspondent à aucun élément, rattachées au fichier source qui les définit.' });

section('Fichiers source jamais importés', unusedSrc.map((f) => ({ Fichier: f.rel, Type: f.ext, Lignes: f.lines, Taille: S(f.bytes) })),
  { note: 'Aucun chemin d\'import ne mène à ces fichiers depuis src/pages. Vérifie import.meta.glob ou un usage hors src avant de supprimer.' });

section('Graphe d\'imports par page', pages.filter((p) => pageGraph.has(p.name)).sort((a, b) => pageGraph.get(b.name).size - pageGraph.get(a.name).size).map((p) => {
  const g = [...pageGraph.get(p.name)]; const cnt = (re) => g.filter((r) => re.test(r)).length;
  return { Page: p.name, Source: p.src, '.astro': cnt(/\.astro$/), '.svelte': cnt(/\.svelte$/), 'TS/JS': cnt(/\.(tsx?|jsx?|mjs)$/), 'SCSS/CSS': cnt(/\.(scss|sass|css)$/), 'Fichiers source': g.length, Îles: p.islands, Détail: g.slice(0, 14).map((r) => basename(r)).join(', ') };
}), { note: 'Tous les fichiers du projet qui contribuent à cette page (imports transitifs depuis son fichier dans src/pages).', hide: ['Détail'] });

section('Fichiers source : taille et problèmes', [...sfiles.values()].map((f) => {
  const l = findingsByFile.get(f.rel) || [];
  const worst = l.length ? Math.min(...l.map((x) => SEV_ORDER[x.sev])) : 3;
  return {
    Fichier: f.rel, Type: f.ext, Lignes: f.lines, Taille: S(f.bytes), 'Dont styles': f.styles.reduce((a, r) => a + r.text.split('\n').length, 0),
    Problèmes: C(l.length, { s: l.length, tone: worst === 0 ? 'bad' : worst === 1 ? 'warn' : l.length ? 'info' : 'dim' }),
    'Gain estimé': S(l.reduce((a, x) => a + x.gain, 0)), 'Importé par': new Set((inEdges.get(f.rel) || []).map((e) => e.from)).size, _w: worst,
  };
}).sort((a, b) => a._w - b._w || b.Problèmes.s - a.Problèmes.s || b.Taille.s - a.Taille.s).map(({ _w, ...r }) => r), { filter: true, note: 'Vue d\'ensemble de tout le code source : trie par colonne pour trouver les fichiers les plus lourds ou les plus problématiques.' });


// ════════════════════════════ Baseline & historique ════════════════════════════
const avg = (f) => pages.reduce((a, p) => a + f(p), 0) / (pages.length || 1);
const summary = {
  findings: findings.length,
  date: new Date().toISOString(), total: grand, score: globalGrade.score, cssDead: deadTotal, cssDup: dupTotal,
  initialAvg: avg((p) => p.total.br), jsAvg: avg((p) => p.js.br),
  types: Object.fromEntries(Object.entries(byType).map(([t, v]) => [t, { raw: v.raw, br: v.br }])),
  pages: Object.fromEntries(pages.map((p) => [p.name, p.total.br])),
};
mkdirSync(OUT, { recursive: true });
const basePath = join(OUT, 'baseline.json'); const histPath = join(OUT, 'history.json');
let baselineRows = null; let baseDate = '';
if (has('--save-baseline')) writeFileSync(basePath, JSON.stringify(summary, null, 2));
else if (existsSync(basePath)) {
  const b = JSON.parse(readFileSync(basePath, 'utf8')); baseDate = b.date.slice(0, 10);
  const row = (label, before, after, kind = 'size', lowerIsBetter = true) => {
    const d = after - before; const good = lowerIsBetter ? d < 0 : d > 0;
    return { Mesure: label, Avant: kind === 'size' ? S(before) : before, Après: kind === 'size' ? S(after) : after,
      Écart: C(kind === 'size' ? sfmt(d) : (d > 0 ? '+' : '') + d, { s: d, tone: d === 0 ? 'dim' : good ? 'good' : 'bad' }) };
  };
  baselineRows = [
    row('Build total (brotli)', b.total.br, grand.br), row('Build total (brut)', b.total.raw, grand.raw),
    row('Moyenne initiale / page', b.initialAvg ?? 0, summary.initialAvg), row('JS initial moyen / page', b.jsAvg ?? 0, summary.jsAvg),
    row('CSS mort', b.cssDead ?? 0, deadTotal), row('CSS dupliqué', b.cssDup ?? 0, dupTotal),
    row('Note globale', b.score ?? 0, globalGrade.score, 'n', false),
    row('Problèmes dans le code', b.findings ?? 0, findings.length, 'n'),
    ...Object.keys({ ...b.types, ...summary.types }).map((t) => row(`Type ${t} (brotli)`, b.types[t]?.br || 0, summary.types[t]?.br || 0)),
    ...Object.keys(summary.pages).map((p) => row(`Page ${p}`, b.pages[p] || 0, summary.pages[p])),
  ];
  section(`Comparaison avec la référence du ${baseDate}`, baselineRows);
}
let history = []; try { history = JSON.parse(readFileSync(histPath, 'utf8')); } catch { /* première exécution */ }
const lastH = history[history.length - 1];
if (!lastH || lastH.total.raw !== grand.raw || lastH.cssDead !== deadTotal) history.push(summary);
history = history.slice(-60);
writeFileSync(histPath, JSON.stringify(history));

sections.sort((a, b) => (b.kind === 'findings') - (a.kind === 'findings'));
// ════════════════════════════ Rendu console ════════════════════════════
const miniBar = (f, w = 8) => { const n = Math.max(0, Math.min(w, Math.round(f * w))); return '█'.repeat(n) + '░'.repeat(w - n); };
const isNum = (o) => typeof o.s === 'number' || /^[+-]?[\d.,]+ ?(Ko|Mo|o|%)?( \(.*\))?$/.test(o.v);
function renderTable(rows, hide = []) {
  const cols = Object.keys(rows[0]).filter((c) => !hide.includes(c));
  const MAX = 48;
  const cells = rows.map((r) => cols.map((c) => { const x = r[c]; const o = x && typeof x === 'object' ? x : { v: String(x ?? '') }; let t = o.v; if (t.length > MAX) t = `${t.slice(0, MAX - 1)}…`; if (o.bar != null) t += ` ${miniBar(o.bar)}`; return { ...o, t }; }));
  const w = cols.map((c, i) => Math.max(vlen(c), ...cells.map((r) => vlen(r[i].t))));
  const line = (l, m, r) => k.gray(l + w.map((x) => '─'.repeat(x + 2)).join(m) + r);
  const out = [line('┌', '┬', '┐'), `${k.gray('│')} ${cols.map((c, i) => k.bold(k.cyan(c.padEnd(w[i])))).join(` ${k.gray('│')} `)} ${k.gray('│')}`, line('├', '┼', '┤')];
  for (const r of cells) {
    out.push(`${k.gray('│')} ${r.map((o, i) => {
      const pad = w[i] - vlen(o.t);
      const s = isNum(o) && !o.chip ? ' '.repeat(pad) + o.t : o.t + ' '.repeat(pad);
      return o.tone && toneFn[o.tone] ? toneFn[o.tone](o.chip ? k.bold(s) : s) : s;
    }).join(` ${k.gray('│')} `)} ${k.gray('│')}`);
  }
  out.push(line('└', '┴', '┘'));
  return out.join('\n');
}
const box = (lines) => { const w = Math.max(...lines.map(vlen)); return [k.cyan(`╭${'─'.repeat(w + 2)}╮`), ...lines.map((l) => `${k.cyan('│')} ${l}${' '.repeat(w - vlen(l))} ${k.cyan('│')}`), k.cyan(`╰${'─'.repeat(w + 2)}╯`)].join('\n'); };

const kpis = [
  { label: 'Note globale', value: `${globalGrade.letter}  ${globalGrade.score}/100`, tone: globalGrade.tone },
  { label: 'Build (brotli)', value: fmt(grand.br), sub: `${fmt(grand.raw)} brut · ${files.size} fichiers` },
  { label: 'Initial moyen / page', value: fmt(summary.initialAvg), sub: `HTML + CSS + JS · ${pages.length} pages`, tone: toneByKo(summary.initialAvg, 100, 200) },
  { label: 'JS initial moyen', value: fmt(summary.jsAvg), tone: toneByKo(summary.jsAvg, 50, 100) },
  { label: 'CSS mort', value: fmt(deadTotal), sub: `${pc(deadTotal, analysableTotal)} du CSS analysé`, tone: deadTotal / (analysableTotal || 1) > 0.3 ? 'bad' : deadTotal / (analysableTotal || 1) > 0.15 ? 'warn' : 'good' },
  { label: 'Gain potentiel estimé', value: fmt(totalGain), sub: `${recos.filter((r) => r.gain).length} actions (peuvent se recouper)`, tone: 'info' },
  { label: 'Problèmes dans le code', value: String(findings.length), sub: `${findings.filter((f) => f.sev === 'bad').length} à corriger · ${findings.filter((f) => f.sev === 'warn').length} recommandés · ${findingsByFile.size} fichiers`, tone: findings.some((f) => f.sev === 'bad') ? 'bad' : findings.some((f) => f.sev === 'warn') ? 'warn' : 'good' },
];

console.log('\n' + box([
  k.bold('AUDIT DU BUILD ASTRO') + k.gray(`   ${DIST}   ${new Date().toLocaleString('fr-FR')}`),
  '',
  ...kpis.map((x) => `${k.gray(x.label.padEnd(24))}${(toneFn[x.tone] || k.bold)(k.bold(x.value))}${x.sub ? k.gray(`   ${x.sub}`) : ''}`),
]));

if (recos.length) {
  console.log(`\n${k.bold(k.cyan('▌ ACTIONS PRIORITAIRES'))} ${k.gray('(gain estimé en brotli, classées par impact)')}\n`);
  recos.slice(0, 12).forEach((r, i) => {
    const g = r.gain ? (toneFn[r.tone] || k.bold)(k.bold(`-${fmt(r.gain)}`.padStart(10))) : k.gray('      info');
    console.log(` ${k.gray(String(i + 1).padStart(2))}  ${g}  ${k.bold(r.title)}`);
    console.log(`${' '.repeat(18)}${k.gray(r.detail.length > 150 ? `${r.detail.slice(0, 149)}…` : r.detail)}`);
  });
  if (recos.length > 12) console.log(k.gray(`\n    … ${recos.length - 12} autres actions dans le rapport HTML`));
}
const SEV_LABEL = { bad: 'À corriger', warn: 'Recommandé', info: 'Info' };
function printFindings() {
  if (!findings.length) { console.log(k.green('  ✓ rien à signaler')); return; }
  const dot = { bad: k.red('●'), warn: k.yellow('●'), info: k.cyan('●') };
  console.log(`${dot.bad} à corriger   ${dot.warn} recommandé   ${dot.info} info   ${k.gray('· Ctrl+clic sur fichier:ligne dans le terminal VS Code pour ouvrir')}`);
  const MAXF = 20, MAXP = 8;
  fileOrder.slice(0, MAXF).forEach(({ file, list, gain }) => {
    console.log(`\n${k.bold(file)} ${k.gray(`(${list.length} problème${list.length > 1 ? 's' : ''}${gain ? ` · ≈ -${fmt(gain)}` : ''})`)}`);
    list.slice(0, MAXP).forEach((fd) => {
      console.log(`  ${dot[fd.sev]} ${k.cyan(`${file}:${fd.line}`)}  ${k.gray(fd.cat.padEnd(10))} ${fd.msg}`);
      if (fd.hint) console.log(`      ${k.gray(`→ ${fd.hint.length > 170 ? `${fd.hint.slice(0, 169)}…` : fd.hint}`)}`);
    });
    if (list.length > MAXP) console.log(k.gray(`  … ${list.length - MAXP} autre(s) dans ce fichier (rapport HTML)`));
  });
  if (fileOrder.length > MAXF) console.log(k.gray(`\n… ${fileOrder.length - MAXF} autre(s) fichier(s) dans le rapport HTML`));
}

sections.forEach((s, i) => {
  console.log(`\n${k.bold(k.cyan(`▌ ${i + 1}. ${s.title.toUpperCase()}`))}`);
  if (s.note) console.log(k.gray(s.note));
  if (s.kind === 'findings') { printFindings(); return; }
  if (!s.rows.length) { console.log(k.green('  ✓ rien à signaler')); return; }
  console.log(renderTable(s.rows.slice(0, TOP), s.hide || []));
  if (s.rows.length > TOP) console.log(k.gray(`  … ${s.rows.length - TOP} ligne(s) de plus dans le rapport HTML`));
});

// ════════════════════════════ Rapport HTML ════════════════════════════
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cellOf = (x) => (x && typeof x === 'object' ? x : { v: String(x ?? '') });
function htmlTable(s) {
  if (!s.rows.length) return '<p class="ok">✓ Rien à signaler</p>';
  const cols = Object.keys(s.rows[0]);
  const body = s.rows.slice(0, 300).map((r) => `<tr>${cols.map((c) => {
    const o = cellOf(r[c]);
    const cls = [o.tone || '', isNum(o) && !o.chip ? 'num' : '', o.bar != null ? 'bar' : '', o.chip ? 'chip' : ''].filter(Boolean).join(' ');
    const st = o.bar != null ? ` style="--b:${(o.bar * 100).toFixed(1)}%"` : '';
    const inner = o.chip ? `<span class="badge ${o.tone || ''}">${esc(o.v)}</span>` : esc(o.v);
    return `<td class="${cls}"${st}${typeof o.s === 'number' ? ` data-s="${o.s}"` : ''}>${inner}</td>`;
  }).join('')}</tr>`).join('');
  return `${s.rows.length > 8 ? `<input class="filter" placeholder="Filtrer…" aria-label="Filtrer">` : ''}<div class="scroll"><table class="sortable"><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>${s.rows.length > 300 ? `<p class="mut">… ${s.rows.length - 300} lignes non affichées (voir report.json)</p>` : ''}`;
}
const donut = (() => {
  let acc = 0; const parts = [];
  const items = Object.entries(byType).sort((a, b) => b[1].br - a[1].br);
  for (const [t, v] of items) { const p = (v.br / (grand.br || 1)) * 100; parts.push(`${TYPE_COLOR[t]} ${acc.toFixed(2)}% ${(acc + p).toFixed(2)}%`); acc += p; }
  return `<div class="donut" style="background:conic-gradient(${parts.join(',')})"><span>${fmt(grand.br)}</span></div><ul class="legend">${items.map(([t, v]) => `<li><i style="background:${TYPE_COLOR[t]}"></i>${t}<b>${fmt(v.br)}</b><em>${pc(v.br, grand.br)}</em></li>`).join('')}</ul>`;
})();
const stacks = [...pages].sort((a, b) => b.total.br - a.total.br).slice(0, 14).map((p) => {
  const seg = (n, t) => `<span style="width:${((n / maxTotal) * 100).toFixed(2)}%;background:${TYPE_COLOR[t]}" title="${t} ${fmt(n)}"></span>`;
  return `<div class="stack"><label title="${esc(p.name)}">${esc(p.name)}</label><div class="track">${seg(p.html.br, 'html')}${seg(p.css.br, 'css')}${seg(p.js.br, 'js')}</div><b>${fmt(p.total.br)}</b></div>`;
}).join('');
const topAssets = [...files.keys()].map((r) => ({ r, br: sizes(r).br })).sort((a, b) => b.br - a.br).slice(0, 12);
const assetBars = topAssets.map((a) => `<div class="stack"><label title="${esc(a.r)}">${esc(basename(a.r))}</label><div class="track"><span style="width:${((a.br / (topAssets[0].br || 1)) * 100).toFixed(1)}%;background:${TYPE_COLOR[typeOf(a.r)]}"></span></div><b>${fmt(a.br)}</b></div>`).join('');
const spark = (() => {
  if (history.length < 2) return '<p class="mut">L\'historique apparaîtra après plusieurs exécutions (chaque build modifié est enregistré).</p>';
  const vals = history.map((h) => h.total.br); const mn = Math.min(...vals), mx = Math.max(...vals), W = 560, H = 70;
  const pts = vals.map((v, i) => `${((i / (vals.length - 1)) * W).toFixed(1)},${(H - 8 - ((v - mn) / (mx - mn || 1)) * (H - 16)).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" class="spark"><polyline points="${pts}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round"/></svg><p class="mut">${history.length} mesures · de ${fmt(vals[0])} à ${fmt(vals[vals.length - 1])} (brotli) · ${sfmt(vals[vals.length - 1] - vals[0])}</p>`;
})();

const vsLink = (file, line) => {
  const abs = sfiles.get(file)?.abs; if (!abs) return '#';
  const p = abs.replace(/\\/g, '/');
  return `vscode://file${p.startsWith('/') ? p : `/${p}`}:${line}`;
};
const ctxHtml = (file, line) => {
  const f = sfiles.get(file); if (!f) return '';
  f.ls ||= f.text.split('\n');
  const from = Math.max(1, line - 1), to = Math.min(f.ls.length, line + 1);
  const rows = [];
  for (let n = from; n <= to; n++) rows.push(`<span class="${n === line ? 'hl' : ''}"><i>${n}</i>${esc((f.ls[n - 1] || '').slice(0, 220))}</span>`);
  return `<pre class="code">${rows.join('\n')}</pre>`;
};
function findingsHtml() {
  if (!findings.length) return `<p class="ok">✓ ${sfiles.size ? 'Rien à signaler dans le code source' : 'Code source non analysé (src/ introuvable)'}</p>`;
  const cats = [...new Set(findings.map((f) => f.cat))];
  const chips = `<div class="chips"><b>Gravité</b>${[['all', 'Tous'], ['bad', 'À corriger'], ['warn', 'Recommandé'], ['info', 'Info']].map(([v, l]) => `<button class="chip${v === 'all' ? ' on' : ''}" data-k="sev" data-v="${v}">${l}</button>`).join('')}<b>Type</b><button class="chip on" data-k="cat" data-v="all">Tous</button>${cats.map((c) => `<button class="chip" data-k="cat" data-v="${esc(c)}">${esc(c)}</button>`).join('')}<input class="filter" id="fq" placeholder="Rechercher un fichier, un sélecteur…"></div><p class="note">Clique sur le numéro de ligne pour ouvrir le fichier dans VS Code à la bonne ligne (VS Code doit être installé).</p>`;
  const body = fileOrder.map(({ file, list, gain }, i) => `<details class="ffile"${i < 8 ? ' open' : ''}><summary><code>${esc(file)}</code><span class="cnt">${list.length}</span>${gain ? `<span class="gainb">≈ -${fmt(gain)}</span>` : ''}</summary><ul>${list.map((fd) =>
    `<li class="f ${fd.sev}" data-sev="${fd.sev}" data-cat="${esc(fd.cat)}"><div class="fh"><a class="ln" href="${esc(vsLink(fd.file, fd.line))}">L${fd.line}</a><span class="cat">${esc(fd.cat)}</span><b>${esc(fd.msg)}</b>${fd.gain ? `<em>-${fmt(fd.gain)}</em>` : ''}</div>${fd.hint ? `<p class="hint">${esc(fd.hint)}</p>` : ''}${ctxHtml(fd.file, fd.line)}</li>`).join('')}</ul></details>`).join('');
  return chips + body;
}

const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Audit du build</title>
<style>
:root{--bg:#f6f7fb;--card:#fff;--ink:#1b2033;--mut:#6b7390;--line:#e4e7f1;--acc:#5b5bf0;--good:#16a34a;--warn:#d97706;--bad:#dc2626;--info:#0891b2;--shadow:0 1px 3px rgba(20,25,60,.08)}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#0c1020;--card:#141a2f;--ink:#e7eaf5;--mut:#8f98b8;--line:#232b49;--acc:#8b8bff;--good:#4ade80;--warn:#fbbf24;--bad:#f87171;--info:#22d3ee;--shadow:none}}
[data-theme=dark]{--bg:#0c1020;--card:#141a2f;--ink:#e7eaf5;--mut:#8f98b8;--line:#232b49;--acc:#8b8bff;--good:#4ade80;--warn:#fbbf24;--bad:#f87171;--info:#22d3ee;--shadow:none}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
header{padding:28px 32px 8px;display:flex;gap:20px;align-items:center;flex-wrap:wrap}header h1{margin:0;font-size:24px}header p{margin:2px 0 0;color:var(--mut)}
.grade{width:76px;height:76px;border-radius:50%;display:grid;place-items:center;font-size:34px;font-weight:800;color:#fff}.grade.good{background:var(--good)}.grade.warn{background:var(--warn)}.grade.bad{background:var(--bad)}
.sp{flex:1}button{background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:6px 12px;cursor:pointer}
nav{position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(8px);padding:10px 32px;display:flex;gap:6px;flex-wrap:wrap;border-bottom:1px solid var(--line)}
nav a{color:var(--mut);text-decoration:none;padding:3px 10px;border-radius:99px;font-size:12.5px}nav a:hover{background:var(--card);color:var(--ink)}
main{padding:20px 32px 60px;max-width:1500px;margin:auto}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 18px;box-shadow:var(--shadow);margin-bottom:16px}
.kpi small{color:var(--mut);display:block;font-size:12px}.kpi b{font-size:26px;letter-spacing:-.5px}.kpi span{display:block;color:var(--mut);font-size:12px}
.good{color:var(--good)}.warn{color:var(--warn)}.bad{color:var(--bad)}.info{color:var(--info)}.dim,.mut{color:var(--mut)}
h2{font-size:17px;margin:0 0 4px}.note{color:var(--mut);margin:0 0 10px;font-size:12.5px}
.grid2{display:grid;grid-template-columns:minmax(300px,1fr) 2fr;gap:16px}@media(max-width:900px){.grid2{grid-template-columns:1fr}}
.donut{width:170px;height:170px;border-radius:50%;margin:8px auto;display:grid;place-items:center;position:relative}
.donut:after{content:"";position:absolute;inset:30px;background:var(--card);border-radius:50%}.donut span{position:relative;z-index:1;font-weight:700}
.legend{list-style:none;padding:0;margin:8px 0 0}.legend li{display:flex;align-items:center;gap:8px;padding:2px 0}.legend i{width:10px;height:10px;border-radius:3px}.legend b{margin-left:auto}.legend em{color:var(--mut);font-style:normal;width:52px;text-align:right}
.stack{display:grid;grid-template-columns:150px 1fr 74px;gap:10px;align-items:center;padding:3px 0}.stack label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--mut)}
.track{height:12px;background:var(--bg);border-radius:6px;overflow:hidden;display:flex}.track span{display:block;height:100%}.stack b{text-align:right;font-variant-numeric:tabular-nums}
.recos{display:grid;gap:10px}.reco{display:grid;grid-template-columns:96px 1fr;gap:14px;align-items:start;padding:12px 14px;border:1px solid var(--line);border-left:4px solid var(--info);border-radius:10px;background:var(--card)}
.reco.bad{border-left-color:var(--bad)}.reco.warn{border-left-color:var(--warn)}.reco h3{margin:0 0 2px;font-size:14px}.reco p{margin:0;color:var(--mut);font-size:12.5px}
.gain{font-weight:800;font-size:17px;font-variant-numeric:tabular-nums}.legend2{display:flex;gap:14px;color:var(--mut);font-size:12px;margin-top:6px}.legend2 i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px}
.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:13px}th,td{padding:6px 10px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap;max-width:420px;overflow:hidden;text-overflow:ellipsis}
th{position:sticky;top:0;background:var(--card);color:var(--mut);font-weight:600;cursor:pointer;user-select:none}th:hover{color:var(--ink)}th.asc:after{content:" ▲"}th.desc:after{content:" ▼"}
td.num{text-align:right;font-variant-numeric:tabular-nums}tbody tr:hover{background:color-mix(in srgb,var(--acc) 7%,transparent)}.hidden{display:none!important}
td.bar{background:linear-gradient(90deg,color-mix(in srgb,var(--acc) 28%,transparent) var(--b),transparent var(--b))}
.badge{display:inline-block;min-width:54px;text-align:center;padding:1px 10px;border-radius:99px;font-weight:700;color:#fff;background:var(--mut)}.badge.good{background:var(--good)}.badge.warn{background:var(--warn)}.badge.bad{background:var(--bad)}
.filter{width:240px;margin:0 0 8px;padding:6px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)}.ok{color:var(--good)}.spark{width:100%;max-width:560px;height:70px}
.chips{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0 10px}.chips b{color:var(--mut);font-size:12px;margin:0 4px 0 10px}.chip{padding:3px 11px;border-radius:99px;font-size:12.5px}.chip.on{background:var(--acc);color:#fff;border-color:var(--acc)}
.ffile{border:1px solid var(--line);border-radius:10px;margin:8px 0;background:var(--card)}.ffile>summary{cursor:pointer;padding:8px 12px;display:flex;gap:10px;align-items:center}.ffile summary code{font-size:13px;font-weight:600}.cnt{background:var(--bg);border-radius:99px;padding:0 9px;color:var(--mut);font-size:12px}.gainb{margin-left:auto;color:var(--warn);font-weight:700;font-size:12.5px}
.ffile ul{list-style:none;margin:0;padding:0 12px 8px}.f{border-left:3px solid var(--info);padding:6px 0 6px 10px;margin:8px 0}.f.bad{border-left-color:var(--bad)}.f.warn{border-left-color:var(--warn)}.fh{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
.ln{font-family:ui-monospace,Consolas,monospace;font-weight:700;color:var(--acc);text-decoration:none;background:var(--bg);padding:0 7px;border-radius:6px}.ln:hover{text-decoration:underline}.cat{font-size:11.5px;text-transform:uppercase;letter-spacing:.4px;color:var(--mut)}.fh em{margin-left:auto;font-style:normal;color:var(--warn);font-weight:700}
.hint{margin:3px 0 4px;color:var(--mut);font-size:12.5px}.code{margin:4px 0 0;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:6px 0;font:12px/1.5 ui-monospace,Consolas,monospace;overflow-x:auto}.code span{display:block;padding:0 10px;white-space:pre}.code i{display:inline-block;width:34px;color:var(--mut);font-style:normal;user-select:none}.code .hl{background:color-mix(in srgb,var(--warn) 18%,transparent)}
</style></head><body>
<header><div class="grade ${globalGrade.tone}">${globalGrade.letter}</div><div><h1>Audit du build Astro</h1><p>${esc(DIST)} · ${new Date().toLocaleString('fr-FR')}${baseDate ? ` · référence du ${baseDate}` : ''}</p></div><div class="sp"></div><button id="theme">Thème</button></header>
<nav><a href="#recos">Actions</a><a href="#charts">Vue d'ensemble</a>${sections.map((s, i) => `<a href="#${s.id}">${i + 1}. ${esc(s.title)}</a>`).join('')}</nav>
<main>
<div class="kpis">${kpis.map((x) => `<div class="card kpi"><small>${esc(x.label)}</small><b class="${x.tone || ''}">${esc(x.value)}</b>${x.sub ? `<span>${esc(x.sub)}</span>` : ''}</div>`).join('')}</div>
<div class="card" id="recos"><h2>Actions prioritaires</h2><p class="note">Gains estimés en brotli, classés par impact. Les estimations d'images et de dédoublonnage sont indicatives.</p><div class="recos">${recos.length ? recos.map((r) => `<div class="reco ${r.tone}"><div class="gain ${r.tone}">${r.gain ? `-${fmt(r.gain)}` : 'info'}</div><div><h3>${esc(r.title)}</h3><p>${esc(r.detail)}</p></div></div>`).join('') : '<p class="ok">✓ Rien à signaler</p>'}</div></div>
<div class="grid2" id="charts"><div class="card"><h2>Répartition du build</h2><p class="note">Poids transféré (brotli) par type</p>${donut}</div>
<div class="card"><h2>Poids initial par page</h2><p class="note">HTML + CSS + JS d'entrée</p>${stacks}<div class="legend2"><span><i style="background:${TYPE_COLOR.html}"></i>HTML</span><span><i style="background:${TYPE_COLOR.css}"></i>CSS</span><span><i style="background:${TYPE_COLOR.js}"></i>JS</span></div></div></div>
<div class="grid2"><div class="card"><h2>Évolution</h2><p class="note">Poids total (brotli) entre les exécutions</p>${spark}</div><div class="card"><h2>Fichiers les plus lourds</h2><p class="note">Brotli, tous types</p>${assetBars}</div></div>
${sections.map((s, i) => `<div class="card" id="${s.id}"><h2>${i + 1}. ${esc(s.title)}</h2>${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}${s.kind === 'findings' ? findingsHtml() : htmlTable(s)}</div>`).join('')}
</main>
<script>
const num=v=>{const n=parseFloat(v);return isNaN(n)?null:n};
document.querySelectorAll('table.sortable').forEach(t=>t.querySelectorAll('th').forEach((th,i)=>th.addEventListener('click',()=>{
 const asc=!th.classList.contains('asc');t.querySelectorAll('th').forEach(x=>x.classList.remove('asc','desc'));th.classList.add(asc?'asc':'desc');
 const rows=[...t.tBodies[0].rows];const val=r=>{const c=r.cells[i];return c.dataset.s!==undefined?+c.dataset.s:(num(c.textContent)??c.textContent)};
 rows.sort((a,b)=>{const x=val(a),y=val(b);return (typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y)))*(asc?1:-1)});rows.forEach(r=>t.tBodies[0].appendChild(r));})));
document.querySelectorAll('.filter').forEach(f=>f.addEventListener('input',()=>{const q=f.value.toLowerCase();f.nextElementSibling.querySelectorAll('tbody tr').forEach(r=>r.classList.toggle('hidden',!r.textContent.toLowerCase().includes(q)))}));
document.getElementById('theme').onclick=()=>{const d=document.documentElement,cur=d.dataset.theme||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');d.dataset.theme=cur==='dark'?'light':'dark'};
const F={sev:'all',cat:'all',q:''};const applyF=()=>{document.querySelectorAll('.f').forEach(li=>{const ok=(F.sev==='all'||li.dataset.sev===F.sev)&&(F.cat==='all'||li.dataset.cat===F.cat)&&(!F.q||li.closest('.ffile').querySelector('code').textContent.toLowerCase().includes(F.q)||li.textContent.toLowerCase().includes(F.q));li.classList.toggle('hidden',!ok)});document.querySelectorAll('.ffile').forEach(d=>d.classList.toggle('hidden',!d.querySelector('.f:not(.hidden)')))};
document.querySelectorAll('.chip').forEach(b=>b.addEventListener('click',()=>{F[b.dataset.k]=b.dataset.v;document.querySelectorAll('.chip[data-k="'+b.dataset.k+'"]').forEach(x=>x.classList.toggle('on',x===b));applyF()}));
const fq=document.getElementById('fq');if(fq)fq.addEventListener('input',()=>{F.q=fq.value.toLowerCase();applyF()});
</script></body></html>`;

const flat = (rows) => rows.map((r) => Object.fromEntries(Object.entries(r).map(([c, x]) => [c, cellOf(x).v])));
writeFileSync(join(OUT, 'report.html'), html);
writeFileSync(join(OUT, 'report.json'), JSON.stringify({ summary, kpis, recos, findings: findings.map((f) => ({ ...f, snippet: (sfiles.get(f.file)?.text.split('\n')[f.line - 1] || '').trim().slice(0, 200) })), sections: sections.map((s) => ({ title: s.title, note: s.note, rows: flat(s.rows) })) }, null, 2));
if (has('--save-baseline')) console.log(`\n${k.green('✓')} Référence enregistrée : ${basePath}`);
console.log(`\n${k.green('✓')} Rapport : ${k.bold(join(OUT, 'report.html'))}  ${k.gray('(+ report.json, history.json)')}`);
if (has('--open')) {
  const p = join(OUT, 'report.html');
  const [cmd, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', p]] : process.platform === 'darwin' ? ['open', [p]] : ['xdg-open', [p]];
  spawn(cmd, a, { stdio: 'ignore', detached: true }).unref();
}
