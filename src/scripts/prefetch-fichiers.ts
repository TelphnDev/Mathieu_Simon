/**
 * Préchargement des FICHIERS (PDF, images, archives…) et des ANNEXES des pages.
 *
 * Astro précharge déjà les pages (option `prefetch` dans astro.config.mjs).
 * Ce script ajoute :
 * 1. les liens directs vers un fichier du site : préchargés au survol (souris),
 *    au focus (clavier) ou au toucher (mobile), ou dès qu'ils sont visibles
 *    s'ils portent data-prefetch="viewport" ;
 * 2. les annexes d'une page : au survol d'un lien vers /cv/, le PDF du CV est
 *    préchargé en même temps que la page. Une annexe est un élément qui porte
 *    data-annexe="/chemin/du/fichier" (le lecteur PDF le fait tout seul) ;
 * 3. les annexes de la page ouverte, dès que le navigateur n'a plus rien à faire ;
 * 4. les premières images d'une page (captures des projets…), en même temps que ses annexes.
 *
 * Le fichier est mis dans le cache du navigateur (<link rel="prefetch">) :
 * l'ouverture, le téléchargement ou le lecteur PDF sont ensuite instantanés.
 * Rien n'est préchargé en mode « économie de données » ou en 2G.
 * data-no-prefetch sur un lien l'exclut.
 */

const EXTENSIONS = /\.(pdf|css|png|jpe?g|webp|avif|gif|svg|zip|json|txt|docx?|xlsx?|pptx?)$/i;
const fait = new Set<string>();
const pagesLues = new Set<string>();

const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
const lent = !!connection && (connection.saveData || /(^|-)2g$/.test(connection.effectiveType ?? ""));

/** Adresse interne d'un lien (sans #), ou null si le lien sort du site ou est exclu */
function adresse(a: HTMLAnchorElement): URL | null {
  if (!a.href || a.hasAttribute("data-no-prefetch") || a.hasAttribute("download")) return null;
  try {
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return null;
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

function prefetch(href: string) {
  if (fait.has(href)) return;
  fait.add(href);
  const link = document.createElement("link");
  link.rel = "prefetch";
  link.href = href;
  document.head.append(link);
}

/** Précharge les éléments [data-annexe] d'un document */
function annexes(doc: Document | Element, base: string) {
  doc.querySelectorAll<HTMLElement>("[data-annexe]").forEach((el) => prefetch(new URL(el.dataset.annexe!, base).href));
}

/**
 * Précharge les premières images d'une page (celles vues en arrivant).
 * Une image hors document, avec le même srcset et sizes, laisse le navigateur
 * choisir la bonne taille pour cet écran : c'est exactement celle que la page demandera.
 */
function images(doc: Document, base: string) {
  [...doc.querySelectorAll<HTMLImageElement>("main img")].slice(0, 6).forEach((source) => {
    const src = source.getAttribute("src");
    if (!src || fait.has(src)) return;
    fait.add(src);
    const img = new Image();
    img.decoding = "async";
    img.setAttribute("fetchpriority", "low");
    const srcset = source.getAttribute("srcset");
    if (srcset) {
      img.sizes = source.getAttribute("sizes") ?? "";
      img.srcset = srcset.replace(/(^|,\s*)(\S+)/g, (_, sep, url) => sep + new URL(url, base).href);
    }
    img.src = new URL(src, base).href;
  });
}

/** Lit une page du site (souvent déjà en cache grâce au prefetch d'Astro) et précharge ses annexes et images */
async function annexesDePage(url: URL) {
  if (url.pathname === location.pathname || pagesLues.has(url.pathname)) return;
  pagesLues.add(url.pathname);
  try {
    const r = await fetch(url, { priority: "low" } as RequestInit);
    if (!r.ok || !r.headers.get("content-type")?.includes("text/html")) return;
    const doc = new DOMParser().parseFromString(await r.text(), "text/html");
    annexes(doc, url.href);
    images(doc, url.href);
  } catch {
    // Hors ligne ou page introuvable : rien à précharger
  }
}

function depuisLien(a: HTMLAnchorElement | null | undefined) {
  const url = a && adresse(a);
  if (!url) return;
  if (EXTENSIONS.test(url.pathname)) prefetch(url.href);
  else if (!/\.[a-z0-9]+$/i.test(url.pathname)) annexesDePage(url);
}

const lien = (e: Event) => (e.target as Element | null)?.closest?.("a");

if (!lent) {
  // Survol : petit délai pour ignorer les passages rapides de la souris
  let minuteur = 0;
  document.addEventListener(
    "pointerover",
    (e) => {
      if ((e as PointerEvent).pointerType !== "mouse") return;
      clearTimeout(minuteur);
      minuteur = window.setTimeout(() => depuisLien(lien(e)), 80);
    },
    { passive: true },
  );
  document.addEventListener("focusin", (e) => depuisLien(lien(e)), { passive: true });
  document.addEventListener("touchstart", (e) => depuisLien(lien(e)), { passive: true });

  const plusTard = (f: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 1500));

  // Liens marqués data-prefetch="viewport" : préchargés dès qu'ils sont visibles
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      depuisLien(entry.target as HTMLAnchorElement);
    }
  });
  plusTard(() => {
    document.querySelectorAll<HTMLAnchorElement>('a[data-prefetch="viewport"]').forEach((a) => observer.observe(a));
    annexes(document, location.href);
  });
}
