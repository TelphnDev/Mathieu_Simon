/**
 * Serveur statique qui imite GitHub Pages pour tester dist/ en local :
 *  - /page/        → dist/page/index.html
 *  - /page         → redirection 301 vers /page/ (si le dossier existe)
 *  - adresse inconnue → dist/404.html avec le statut HTTP 404
 *  - textes (HTML, CSS, JS, SVG…) compressés en gzip, comme GitHub Pages : sans cela, Lighthouse
 *    mesurait des pages plus lourdes qu'en ligne (fiche avec explorateur : 372 Ko au lieu de 38 Ko)
 *
 * Usage : node scripts/serve-dist.mjs [port]   (par défaut 4323)
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { gzipSync } from "node:zlib";

const ROOT = join(process.cwd(), "dist");
const PORT = Number(process.argv[2] ?? 4323);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".pdf": "application/pdf",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

const COMPRESSES = /^(text\/|application\/(json|xml|manifest\+json)|image\/svg)/;

const isFile = async (p) => (await stat(p).catch(() => null))?.isFile() ?? false;
const isDir = async (p) => (await stat(p).catch(() => null))?.isDirectory() ?? false;

export function startServer(port = PORT) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      pathname = url.pathname;
    }
    const target = normalize(join(ROOT, pathname));
    if (!target.startsWith(ROOT)) {
      res.writeHead(403).end();
      return;
    }

    let file = null;
    if (pathname.endsWith("/") && (await isFile(join(target, "index.html")))) file = join(target, "index.html");
    else if (await isFile(target)) file = target;
    else if (await isDir(target)) {
      res.writeHead(301, { Location: `${pathname}/${url.search}` }).end();
      return;
    }

    const status = file ? 200 : 404;
    file ??= join(ROOT, "404.html");
    const body = await readFile(file);
    const type = TYPES[extname(file)] ?? "application/octet-stream";
    if (COMPRESSES.test(type) && /\bgzip\b/.test(String(req.headers["accept-encoding"]))) {
      res.writeHead(status, { "Content-Type": type, "Content-Encoding": "gzip", Vary: "Accept-Encoding" });
      res.end(gzipSync(body));
      return;
    }
    res.writeHead(status, { "Content-Type": type });
    res.end(body);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, () => resolve(server));
  });
}

// Lancé directement (et non importé par les tests). Port déjà pris (un autre serveur encore
// ouvert) : on essaie les 10 suivants au lieu de s'arrêter sur une erreur.
if (process.argv[1]?.endsWith("serve-dist.mjs")) {
  for (let port = PORT; port < PORT + 10; port++) {
    try {
      await startServer(port);
      if (port !== PORT) console.log(`Port ${PORT} déjà utilisé (un autre serveur est encore ouvert) : port ${port} à la place.`);
      console.log(`dist/ servi comme GitHub Pages sur http://localhost:${port}  (Ctrl+C pour arrêter)`);
      break;
    } catch (e) {
      if (e?.code !== "EADDRINUSE" || port === PORT + 9) throw e;
    }
  }
}
