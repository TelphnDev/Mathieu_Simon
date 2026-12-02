// src/components/doc/doc.ts
// Le seul fichier TypeScript « serveur » du kit. Il contient, dans l'ordre :
//   1. La configuration (dossier des pages, libellés)      <- le seul endroit à adapter
//   2. Les types utilisés par les pages de doc
//   3. De petites fonctions (mini-markdown, dates…)
//   4. La lecture du texte des pages (titres, exemples, versions)
//   5. La liste des pages de doc (liste, barre latérale)

// ═══ 1. CONFIGURATION ═══════════════════════════════════════════════
/** Sous-dossier de src/pages qui contient les pages de documentation. */
export const DOC_FOLDER = "composante";

/** Adresse de la page qui liste toutes les docs (src/pages/list.astro). */
export const DOC_LIST_PATH = "/list";

/** Nom affiché dans le lien de retour, l'onglet du navigateur et la page de liste. */
export const DOC_LABEL = "Documentation";

/**
 * Demande aux moteurs de recherche de ne pas indexer la doc (balise robots « noindex », ajoutée
 * par DocPage). Ce n'est qu'une demande : sur GitHub Pages, la doc reste accessible à qui connaît l'adresse.
 */
export const DOC_NOINDEX = true;

/** Catégorie utilisée quand une page n'en déclare pas. */
export const DOC_DEFAULT_CATEGORY = "Composants";

export const DOC_STATUS_LABELS: Record<string, string> = {
  stable: "Stable",
  beta: "Bêta",
  wip: "En cours",
  deprecated: "Déprécié",
};

export const DOC_FRAMEWORK_LABELS: Record<string, string> = {
  astro: "Astro",
  svelte: "Svelte",
};

/** Types de changement d'un devlog (clé utilisée dans le JSON -> libellé affiché). */
export const DOC_CHANGE_LABELS: Record<string, string> = {
  added: "Ajout",
  changed: "Modification",
  fixed: "Correction",
  removed: "Suppression",
  docs: "Documentation",
};


// ═══ 2 et 3. TYPES ET PETITES FONCTIONS ═════════════════════════════
/** Une valeur proposée pour une prop : bouton cliquable qui affiche une explication et du code. */
export interface DocOption {
  value: string;
  description?: string;
  code?: string;
  lang?: string;
  highlight?: (number | string)[];
  mark?: string[];
}

/** Une ligne du tableau de props (DocProps). Tout champ en plus peut servir de colonne (voir `columns`). */
export interface DocProp {
  name: string;
  type?: string;
  default?: string;
  required?: boolean;
  description?: string;
  /** Sous-titre de regroupement dans le tableau. */
  group?: string;
  /** Petit exemple affiché sous la description. */
  example?: string;
  /** Valeurs proposées : boutons cliquables qui montrent un exemple de code. */
  options?: DocOption[];
  [extra: string]: unknown;
}

/** Une colonne du tableau : une clé de DocProp, avec un titre facultatif. */
export type DocColumn = string | { key: string; label?: string };

/** Un onglet de code (DocExample : variantes, script). */
export interface DocCodeTab {
  label: string;
  code: string;
  lang?: string;
  highlight?: (number | string)[];
  mark?: string[];
}

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Mini-markdown pour les descriptions :
 *   `code`     -> <code>
 *   **gras**   -> <strong>
 *   [[prop]]   -> lien vers la ligne "prop" du tableau (#p-prop)
 * Le HTML est échappé avant : on peut écrire des < > sans risque.
 */
export function md(text = "", idPrefix = "p-"): string {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(
      /\[\[([\w-]+)\]\]/g,
      (_, name) =>
        `<a class="doc-ref" href="#${idPrefix}${name}"><code>${name}</code></a>`,
    );
}

/** Ancre sûre pour une ligne de tableau : "Ce que c'est" -> "Ce-que-c-est". */
export const anchor = (name: string) => name.replace(/[^\w-]+/g, "-");

/** Retire les lignes vides autour et l'indentation commune. */
export function dedent(text: string): string {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  const indents = lines
    .filter((l) => l.trim())
    .map((l) => (l.match(/^\s*/) as RegExpMatchArray)[0].length);
  const min = indents.length ? Math.min(...indents) : 0;
  return lines.map((l) => l.slice(min)).join("\n");
}

/**
 * Position du ">" qui ferme la balise ouverte à `start`.
 * Ignore les ">" placés dans des guillemets ou dans des { } (ex. title="a > b", x={a => b}).
 */
export function findTagEnd(src: string, start: number): number {
  let quote = "";
  let depth = 0;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === quote && src[i - 1] !== "\\") quote = "";
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      quote = c;
      continue;
    }
    if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (c === ">" && depth <= 0) return i;
  }
  return -1;
}

/**
 * Lit les attributs simples d'une balise : title="x", order={2}, status={"beta"}.
 * Les expressions complexes ({ ... } avec accolades, appels de fonction…) sont ignorées.
 */
export function parseAttrs(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re =
    /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*([^{}]*?)\s*\})/g;
  for (const m of tag.matchAll(re)) {
    const raw = m[2] ?? m[3] ?? m[4] ?? "";
    attrs[m[1]] = raw.replace(/^(["'`])(.*)\1$/s, "$2");
  }
  return attrs;
}

/** Trouve la balise ouvrante `<Name …>` : renvoie ses attributs et la position de fin. */
export function findTag(
  source: string,
  name: string,
  from = 0,
): { attrs: Record<string, string>; start: number; end: number; selfClosing: boolean } | undefined {
  let pos = from;
  while ((pos = source.indexOf(`<${name}`, pos)) !== -1) {
    const next = source[pos + name.length + 1];
    if (next && !/[\s>/]/.test(next)) {
      pos += name.length + 1; // ex. <DocPageX : une autre balise
      continue;
    }
    const end = findTagEnd(source, pos);
    if (end === -1) return undefined;
    const tag = source.slice(pos, end + 1);
    return {
      attrs: parseAttrs(tag),
      start: pos,
      end,
      selfClosing: tag.endsWith("/>"),
    };
  }
  return undefined;
}

/**
 * Récupère le code source placé entre <DocExample id="…"> et </DocExample>
 * dans le texte brut d'une page : l'exemple affiché est donc toujours
 * exactement celui qui tourne, sans le recopier.
 */
export function extractExample(source: string, id: string): string | undefined {
  let from = 0;
  for (;;) {
    const tag = findTag(source, "DocExample", from);
    if (!tag) return undefined;
    if (tag.attrs.id === id && !tag.selfClosing) {
      const close = source.indexOf("</DocExample>", tag.end);
      if (close === -1) return undefined;
      return dedent(source.slice(tag.end + 1, close));
    }
    from = tag.end + 1;
  }
}

/** "mon-composant" -> "Mon composant" */
export const toTitle = (slug: string) =>
  slug.replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase());

/** "2026-10-17" -> "17 octobre 2026" (renvoie le texte tel quel s'il n'est pas une date). */
export function formatDate(iso?: string): string {
  if (!iso) return "";
  const date = new Date(`${iso}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

// ── DocPlayground ────────────────────────────────────────────────────

/** Comment la valeur d'un contrôle modifie l'aperçu en direct. */
export interface DocApply {
  /** Éléments visés dans l'aperçu (sélecteur CSS). Défaut : la racine de l'aperçu. */
  selector?: string;
  /** Écrit dans cet attribut (data-delay…). Un booléen ajoute ou retire l'attribut. */
  attr?: string;
  /** Écrit cette variable CSS (--reveal-delay…). */
  cssVar?: string;
  /** Écrit cette propriété de style (opacity, color…). */
  style?: string;
  /** Classe à appliquer, ex. "doc-callout--{value}" (la précédente est retirée). */
  class?: string;
  /** Remplace le texte de l'élément : une chaîne, ou une table valeur -> texte. */
  text?: string | Record<string, string>;
  /** Modèle de la valeur écrite : "{value}ms". Défaut : la valeur telle quelle. */
  template?: string;
}

/** Valeur composée à partir de plusieurs contrôles : "translate({x}, {distance})". */
export interface DocCompose {
  selector?: string;
  cssVar?: string;
  attr?: string;
  style?: string;
  template: string;
  /** Valeur utilisée si un des contrôles cités est vide. */
  fallback?: string;
}

export interface DocControl {
  name: string;
  type: "number" | "text" | "select" | "boolean";
  label?: string;
  default?: string | number | boolean;
  /** Pour select : les valeurs possibles. */
  options?: (string | { value: string; label?: string })[];
  min?: number;
  max?: number;
  step?: number;
  /** Texte d'aide affiché sous le champ. */
  description?: string;
  /** Valeurs proposées en un clic (text, number). */
  suggestions?: string[];
  apply?: DocApply[];
}


// ═══ 4 et 5. LISTE DES PAGES DE DOC ═════════════════════════════════
// Lit les <DocPage …> de chaque page du dossier de doc (sous-dossiers compris).
// Version, date et nombre de mises à jour viennent des <DocVersion> écrits dans la page elle-même.
export const base = import.meta.env.BASE_URL.replace(/\/$/, "");

export interface DocPageEntry {
  /** Chemin dans le dossier de doc, sous-dossiers compris : "scrollreveal" ou "anim/scrollreveal". */
  slug: string;
  folder: string;
  url: string;
  title: string;
  description?: string;
  /** Catégorie principale (la première de `categories`). */
  category: string;
  /** Toutes les catégories de la page (la première est la principale). */
  categories: string[];
  status?: string;
  framework?: string;
  order: number;
  version?: string;
  updated?: string; // date de la dernière mise à jour (ISO)
  updates: number; // nombre d'entrées du devlog
  /** Composants (hors kit de doc) importés par la page. */
  components: string[];
}

export interface DocGroup {
  name: string;
  pages: DocPageEntry[];
}

export interface SidebarGroup {
  name: string;
  items: { page: DocPageEntry; secondary: boolean }[];
}

// Les motifs de import.meta.glob doivent être statiques : on filtre par dossier ensuite.
const sources = import.meta.glob("/src/pages/**/*.astro", {
  query: "?raw",
  import: "default",
}) as Record<string, () => Promise<string>>;

/** Versions déclarées dans la page : <DocVersion v="1.2.0" date="2026-10-17"> (la plus récente d'abord). */
function readVersions(page: string): { v: string; date: string }[] {
  // Seules comptent les versions de la section dont l'id est "devlog" : les DocVersion
  // d'une démonstration placée ailleurs dans la page (ex. la doc de DocChangelog) sont ignorées.
  const marker = page.indexOf('id="devlog"');
  const source = marker >= 0 ? page.slice(marker) : page;
  const found: { v: string; date: string }[] = [];
  let from = 0;
  for (;;) {
    const tag = findTag(source, "DocVersion", from);
    if (!tag) break;
    if (tag.attrs.v) found.push({ v: tag.attrs.v, date: tag.attrs.date ?? "" });
    from = tag.end + 1;
  }
  // tri stable : à date égale, l'ordre d'écriture dans la page est conservé
  return found.sort((a, b) => b.date.localeCompare(a.date));
}

// import X from "…" | import { A, B as C } from "…" | import X, { A } from "…"
const IMPORT_RE =
  /^\s*import\s+(?!type\b)(\w+)?\s*,?\s*(\{[^}]*\})?\s*from\s+["']([^"']+)["']/gm;

function usedComponents(source: string): string[] {
  const names: string[] = [];
  for (const [, def, named, from] of source.matchAll(IMPORT_RE)) {
    if (!from.includes("components/") || from.includes("components/doc/"))
      continue;
    if (def) names.push(def);
    if (named) {
      named
        .slice(1, -1)
        .split(",")
        .map((n) => n.trim().split(/\s+as\s+/).pop()!.trim())
        .filter(Boolean)
        .forEach((n) => names.push(n));
    }
  }
  return [...new Set(names)];
}

async function load(): Promise<DocPageEntry[]> {
  const prefix = `/src/pages/${DOC_FOLDER}/`;

  const entries = await Promise.all(
    Object.entries(sources)
      .filter(([path]) => path.startsWith(prefix))
      .map(async ([path, read]) => {
        const slug = path.slice(prefix.length).replace(/\.astro$/, "");
        const segments = slug.split("/");
        // Ignorés : index, dossiers/fichiers "_", routes dynamiques
        if (segments[segments.length - 1] === "index") return null;
        if (segments.some((s) => s.startsWith("_") || /\[.*\]/.test(s)))
          return null;

        const source = await read();
        const attrs = findTag(source, "DocPage")?.attrs ?? {};

        const categories = (attrs.category || DOC_DEFAULT_CATEGORY)
          .split(",")
          .map((c) => c.trim())
          .filter(Boolean);

        const log = readVersions(source);
        const order = Number(attrs.order);

        return {
          slug,
          folder: segments.slice(0, -1).join("/"),
          url: `${base}/${DOC_FOLDER}/${slug}`,
          title: attrs.title || toTitle(segments[segments.length - 1]),
          description: attrs.description,
          category: categories[0] ?? DOC_DEFAULT_CATEGORY,
          categories: categories.length ? categories : [DOC_DEFAULT_CATEGORY],
          status: attrs.status,
          framework: attrs.framework,
          order: attrs.order && Number.isFinite(order) ? order : 100,
          version: attrs.version || log[0]?.v,
          updated: attrs.updated || log[0]?.date || undefined,
          updates: log.length,
          components: usedComponents(source),
        } satisfies DocPageEntry;
      }),
  );

  const validList: DocPageEntry[] = [];
  for (const item of entries) { if (item) validList.push(item as DocPageEntry); }
  const sorted = validList.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, "fr"));

  // Regroupe par catégorie principale (ordre de première apparition) : c'est
  // l'ordre de la liste, donc aussi celui des boutons précédent / suivant.
  return groupByCategory(sorted).flatMap((g) => g.pages);
}

let cache: Promise<DocPageEntry[]> | undefined;

/** Pages de doc, dans l'ordre d'affichage. (Pas de cache en dev : les titres suivent tes modifs.) */
export function getDocPages(): Promise<DocPageEntry[]> {
  if (import.meta.env.DEV) return load();
  return (cache ??= load());
}

/** Regroupement par catégorie principale : chaque page apparaît une seule fois. */
export function groupByCategory(pages: DocPageEntry[]): DocGroup[] {
  const groups = new Map<string, DocPageEntry[]>();
  for (const page of pages) {
    if (!groups.has(page.category)) groups.set(page.category, []);
    groups.get(page.category)!.push(page);
  }
  return [...groups].map(([name, list]) => ({ name, pages: list }));
}

/** Regroupement de la barre latérale : une page apparaît dans toutes ses catégories. */
export function groupForSidebar(pages: DocPageEntry[]): SidebarGroup[] {
  const groups = new Map<string, SidebarGroup["items"]>();
  const add = (name: string, page: DocPageEntry, secondary: boolean) => {
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name)!.push({ page, secondary });
  };
  for (const page of pages) add(page.category, page, false);
  for (const page of pages)
    page.categories.slice(1).forEach((name) => add(name, page, true));
  return [...groups].map(([name, items]) => ({ name, items }));
}

/** Code source brut de la page à l'adresse donnée (pour extraire les exemples). */
export async function getPageSource(
  pathname: string,
): Promise<string | undefined> {
  const rel = pathname
    .slice(pathname.startsWith(base) ? base.length : 0)
    .replace(/^\/+|\/+$/g, "");
  const key = [`/src/pages/${rel}.astro`, `/src/pages/${rel}/index.astro`].find(
    (k) => k in sources,
  );
  return key ? sources[key]() : undefined;
}
