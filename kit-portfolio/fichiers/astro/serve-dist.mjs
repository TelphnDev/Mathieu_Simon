/**
 * Serveur statique qui imite GitHub Pages pour tester dist/ en local :
 *  - /page/        → dist/page/index.html
 *  - /page         → redirection 301 vers /page/ (si le dossier existe)
 *  - adresse inconnue → dist/404.html avec le statut HTTP 404
 *
 * Usage : node scripts/serve-dist.mjs [port]   (par défaut 4323)
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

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
    res.writeHead(status, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(body);
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}

// Lancé directement (et non importé par les tests)
if (process.argv[1]?.endsWith("serve-dist.mjs")) {
  await startServer();
  console.log(`dist/ servi comme GitHub Pages sur http://localhost:${PORT}`);
}
