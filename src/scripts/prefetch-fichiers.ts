/**
 * Préchargement des pages, des FICHIERS (PDF, images, archives…) et des ANNEXES des pages.
 *
 * 1. Pages du site : préchargées au survol (souris), au focus (clavier) ou au toucher,
 *    avec un BUDGET de 10 pages par page visitée. Dans Chrome et Edge une page préchargée est
 *    pré-rendue en entier (option `clientPrerender` d'astro.config.mjs) : sans limite, survoler
 *    le menu et les cartes chargeait des dizaines de pages pour rien. Le clic (ou le toucher)
 *    sur un lien passe toujours, même budget épuisé : c'est la page qui va s'ouvrir.
 * 2. Liens directs vers un fichier du site : préchargés au survol, au focus, au toucher,
 *    ou dès qu'ils sont visibles s'ils portent data-prefetch="viewport".
 * 3. Annexes d'une page : au survol d'un lien vers /cv/, le PDF du CV est préchargé en même
 *    temps que la page. Une annexe est un élément qui porte data-annexe="/chemin/du/fichier"
 *    (le lecteur PDF le fait tout seul). Celles de la page ouverte sont chargées dès que le
 *    navigateur n'a plus rien à faire.
 * 4. Les premières images d'une page préchargée (captures des projets…).
 *
 * Rien n'est préchargé en mode « économie de données » ou en 2G.
 * data-no-prefetch sur un lien l'exclut.
 */
import { prefetch as prefetchPage } from "astro:prefetch";

/** Nombre maximum de pages préchargées depuis une même page */
const BUDGET_PAGES = 10;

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

/** Lit une page du site (déjà en cache après son préchargement) et précharge ses annexes et images */
async function annexesDePage(url: URL) {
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

/** Précharge une page du site, dans la limite du budget sauf si `clic` */
function page(url: URL, clic = false) {
  if (url.pathname === location.pathname || pagesLues.has(url.pathname)) return;
  if (!clic && pagesLues.size >= BUDGET_PAGES) return;
  pagesLues.add(url.pathname);
  prefetchPage(url.href, { ignoreSlowConnection: clic });
  if (!clic) annexesDePage(url);
}

function depuisLien(a: HTMLAnchorElement | null | undefined, clic = false) {
  const url = a && adresse(a);
  if (!url) return;
  if (EXTENSIONS.test(url.pathname)) prefetch(url.href);
  else if (!/\.[a-z0-9]+$/i.test(url.pathname)) page(url, clic);
}

const lien = (e: Event) => (e.target as Element | null)?.closest?.("a");

// Clic ou toucher : la page va s'ouvrir, on la demande tout de suite (même connexion lente)
for (const type of ["mousedown", "touchstart"]) document.addEventListener(type, (e) => depuisLien(lien(e), true), { passive: true });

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
