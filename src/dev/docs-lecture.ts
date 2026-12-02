/**
 * Lecture du code pour la documentation /docs (développement seulement).
 *
 * Rien n'est écrit à la main : tout vient des fichiers de src/.
 * - rôle d'un fichier : son premier commentaire (/** … *\/, ou // en SCSS) ;
 * - liens entre fichiers : les lignes `import` ;
 * - paramètres d'un composant : `interface Props` et ses commentaires ;
 * - champs d'un type : chaque `export interface` ;
 * - fonctions et constantes : chaque `export const | function | type`, avec le commentaire au-dessus ;
 * - design tokens : le bloc :root de src/styles/tokens.scss ;
 * - historique : le dev log (devlog.ts) et `git log` ; origine : imports-github.json.
 */
import { execFileSync } from "node:child_process";
import { devlog, categoriesDevlog, statutsDevlog, type EntreeDevlog } from "./devlog";
import { verifierDesign, variablesDefinies } from "./verif-design";
import importsBruts from "../../imports-github.json";
import tokensScss from "../styles/tokens.scss?raw";
import configRaw from "../../astro.config.mjs?raw";
import e2eRaw from "../../tests/e2e.mjs?raw";
import verifyRaw from "../../scripts/verify-dist.mjs?raw";
import deployRaw from "../../.github/workflows/deploy.yml?raw";
import verificationRaw from "../../.github/workflows/verification.yml?raw";

/** Tout le code du site, contenu compris (pour savoir où chaque composant est utilisé) */
const codes = import.meta.glob<string>(["/src/**/*.{astro,ts,scss}", "!/src/dev/**"], {
  query: "?raw",
  import: "default",
  eager: true,
});

export interface Champ {
  nom: string;
  type: string;
  obligatoire: boolean;
  defaut?: string;
  description: string;
}

export interface Export {
  nom: string;
  genre: "const" | "function" | "type" | "interface";
  signature: string;
  description: string;
}

export interface Fichier {
  /** "src/data/projets.ts" */
  chemin: string;
  /** "data/projets.ts" */
  court: string;
  /** Dossier dans src/ : "data", "components", "pages/projets"… ("src" pour la racine) */
  dossier: string;
  /** Adresse de sa page dans /docs */
  url: string;
  /** Première phrase utile du commentaire d'en-tête */
  role: string;
  /** Tout le commentaire d'en-tête, en paragraphes */
  description: string[];
  /** Lignes d'exemple du commentaire (celles qui commencent par « < ») */
  exemples: string[];
  importe: string[];
  utilisePar: string[];
  exports: Export[];
  interfaces: { nom: string; description: string; champs: Champ[] }[];
  code: string;
  lignes: number;
}

export interface Composant extends Fichier {
  nom: string;
  props: Champ[];
  slots: string[];
  /** Fichiers de pages et de contenu qui l'affichent */
  pages: string[];
}

const nettoyer = (bloc: string) =>
  bloc
    .split("\n")
    .map((l) => l.replace(/^\s*(\*|\/\/)\s?/, "").trimEnd());

/** Commentaire d'en-tête du fichier (premier /** … *\/ des 25 premières lignes, sinon les // du début) */
function entete(code: string) {
  const debut = code.replace(/^---\r?\n/, "").split("\n").slice(0, 25).join("\n");
  const bloc = debut.match(/\/\*\*([\s\S]*?)\*\//)?.[1] ?? debut.match(/^(?:\/\/.*\r?\n)+/)?.[0] ?? "";
  const lignes = nettoyer(bloc);
  const exemples = lignes.filter((l) => l.trim().startsWith("<")).map((l) => l.trim());
  const texte = lignes.filter((l) => !l.trim().startsWith("<"));
  // Titre en majuscules (« PROJETS ») : retiré, il répète le nom du fichier
  while (texte.length && (!texte[0].trim() || /^[A-ZÀ-Ý][A-ZÀ-Ý' ,()/.:-]{3,}$/.test(texte[0].trim()))) texte.shift();
  const paragraphes = texte
    .join("\n")
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean)
    .map((p) => p.replace(/^[A-ZÀ-Ý][A-ZÀ-Ý' ]{3,}(?=\s\()/, "").trim());
  return { paragraphes, exemples };
}

/** Champs d'un bloc `{ … }` d'interface, avec les commentaires /** *\/ (même sur plusieurs lignes) */
function champsDe(bloc: string, defauts = new Map<string, string>()): Champ[] {
  const champs: Champ[] = [];
  let doc: string[] = [];
  let dansDoc = false;
  let profondeur = 0;
  for (const brut of bloc.split("\n")) {
    const l = brut.trim();
    if (profondeur === 0 && l.startsWith("/**")) dansDoc = true;
    if (dansDoc) {
      doc.push(l.replace(/^\/\*\*|\*\/$|^\*/g, "").trim());
      if (l.endsWith("*/")) dansDoc = false;
      continue;
    }
    const p = profondeur === 0 ? l.match(/^(\w+)(\?)?:\s*(.+?);?$/) : null;
    if (p) {
      champs.push({ nom: p[1], type: p[3].replace(/[{[]$/, "{ … }"), obligatoire: !p[2], defaut: defauts.get(p[1]), description: doc.filter(Boolean).join(" ") });
      doc = [];
    }
    profondeur += (l.match(/[{[]/g) ?? []).length - (l.match(/[}\]]/g) ?? []).length;
    if (profondeur < 0) profondeur = 0;
  }
  return champs;
}

/** Toutes les `export interface` d'un fichier */
function interfacesDe(code: string) {
  // Le commentaire doit précéder directement l'interface (il ne peut pas contenir « *\/ »)
  return [...code.matchAll(/(?:\/\*\*((?:(?!\*\/)[\s\S])*?)\*\/\s*)?export interface (\w+)[^{]*\{([\s\S]*?)\r?\n\}/g)].map((m) => ({
    nom: m[2],
    description: nettoyer(m[1] ?? "").join(" ").trim(),
    champs: champsDe(m[3]),
  }));
}

/** Toutes les `export const | function | type` d'un fichier, avec leur commentaire */
function exportsDe(code: string): Export[] {
  return [...code.matchAll(/(?:\/\*\*((?:(?!\*\/)[\s\S])*?)\*\/\s*)?^export (?:async )?(const|function|type) (\w+)([^\n]*)/gm)].map((m) => ({
    nom: m[3],
    genre: m[2] as Export["genre"],
    signature: `${m[2]} ${m[3]}${m[4]}`.replace(/\s*=>\s*\{?$|\s*\{$|\s*=\s*[[{(]?$/, "").slice(0, 140),
    description: nettoyer(m[1] ?? "").join(" ").replace(/\s+/g, " ").trim(),
  }));
}

/** Résout `../data/site` depuis `src/components/Footer.astro` → `src/data/site.ts` */
function resoudre(depuis: string, cible: string) {
  const parts = depuis.split("/").slice(0, -1);
  for (const p of cible.split("/")) p === ".." ? parts.pop() : p !== "." && parts.push(p);
  const chemin = parts.join("/");
  return [chemin, `${chemin}.ts`, `${chemin}.astro`, `${chemin}/index.ts`].find((c) => c in codes) ?? chemin;
}

const versUrl = (chemin: string) => {
  const court = chemin.replace(/^\/src\//, "");
  if (court.startsWith("components/")) return `/docs/composants/${court.split("/").pop()!.replace(".astro", "")}/`;
  return `/docs/fichiers/${court.replace(/\.(\w+)$/, "-$1").replace(/[[\]]/g, "")}/`;
};

const brut = Object.entries(codes).map(([chemin, code]) => ({
  chemin,
  code,
  importe: [...code.matchAll(/(?:from|import)\s+["'](\.{1,2}\/[^"'?]+)["']/g)].map((m) => resoudre(chemin, m[1])),
}));

const estContenu = (c: string) => c.startsWith("/src/content/");

export const fichiers: Fichier[] = brut
  .filter((f) => !estContenu(f.chemin))
  .map((f) => {
    const { paragraphes, exemples } = entete(f.code);
    const court = f.chemin.replace(/^\/src\//, "");
    return {
      chemin: f.chemin.slice(1),
      court,
      dossier: court.split("/").slice(0, -1).join("/") || "src",
      url: versUrl(f.chemin),
      role: paragraphes[0] ?? "",
      description: paragraphes,
      exemples,
      importe: f.importe.map((c) => c.slice(1)),
      utilisePar: brut.filter((b) => b.importe.includes(f.chemin)).map((b) => b.chemin.slice(1)),
      exports: f.chemin.endsWith(".ts") ? exportsDe(f.code) : [],
      interfaces: interfacesDe(f.code),
      code: f.code,
      lignes: f.code.split("\n").length,
    };
  })
  .sort((a, b) => a.chemin.localeCompare(b.chemin));

export const composants: Composant[] = fichiers
  .filter((f) => f.dossier === "components")
  .map((f) => {
    const frontmatter = f.code.split(/^---$/m)[1] ?? "";
    // Valeurs par défaut : const { a = 1, b: B = "x" } = Astro.props
    const destructure = frontmatter.match(/const\s*\{([\s\S]*?)\}\s*=\s*Astro\.props/)?.[1] ?? "";
    const defauts = new Map<string, string>();
    for (const m of destructure.matchAll(/(\w+)(?:\s*:\s*\w+)?\s*=\s*([^,]+?)(?=,|$)/g)) defauts.set(m[1], m[2].trim());
    const bloc = frontmatter.match(/(?:interface Props\s*|type Props[^{]*)\{([\s\S]*?)\r?\n\}/)?.[1] ?? "";
    const props = champsDe(bloc, defauts);
    if (/HTMLAttributes<"a">/.test(frontmatter)) {
      props.push({ nom: "…", type: "attributs d’un lien <a>", obligatoire: false, description: "class, id, aria-… sont transmis au lien" });
    }
    const nom = f.court.split("/").pop()!.replace(".astro", "");
    const utilisateurs = brut.filter((b) => b.importe.includes(`/${f.chemin}`)).map((b) => b.chemin.slice(1));
    return {
      ...f,
      nom,
      props,
      slots: [...new Set([...f.code.matchAll(/<slot(?:\s+name="([^"]+)")?/g)].map((m) => m[1] ?? "défaut"))],
      utilisePar: utilisateurs,
      pages: utilisateurs.filter((u) => u.startsWith("src/pages/") || u.startsWith("src/content/")),
    };
  });

/** Dossiers dans l'ordre où on les lit pour comprendre le site */
const ordre = ["data", "components", "layouts", "pages", "pages/projets", "pages/stages", "scripts", "styles", "src"];
const rang = (d: string) => (ordre.includes(d) ? ordre.indexOf(d) : ordre.length);
export const dossiers = [...new Set(fichiers.map((f) => f.dossier))].sort((a, b) => rang(a) - rang(b) || a.localeCompare(b));

/** Combien de fois chaque mot du glossaire est utilisé dans les fiches, et où */
export function usagesTermes() {
  const usages = new Map<string, string[]>();
  for (const { chemin, code } of brut.filter((b) => estContenu(b.chemin))) {
    for (const m of code.matchAll(/<Terme(?:\s+mot="([^"]+)")?\s*>([\s\S]*?)<\/Terme\s*>/g)) {
      const cle = (m[1] ?? m[2]).replace(/\s+/g, " ").trim().toLowerCase();
      usages.set(cle, [...(usages.get(cle) ?? []), chemin.split("/").pop()!.replace(".astro", "")]);
    }
  }
  return usages;
}

/** Design tokens : variables du bloc :root de tokens.scss, groupées par commentaire « // Titre » */
export function lireTokens() {
  const racine = tokensScss.slice(tokensScss.indexOf(":root {"));
  const groupes: { titre: string; tokens: { nom: string; valeur: string; note: string }[] }[] = [];
  for (const ligne of racine.split("\n")) {
    const titre = ligne.match(/^\s*\/\/\s*([A-ZÉ][^:]*)$/);
    const token = ligne.match(/^\s*(--[\w-]+):\s*([^;]+);\s*(?:\/\/\s*(.*))?/);
    if (titre && !token) groupes.push({ titre: titre[1].trim(), tokens: [] });
    else if (token) {
      if (!groupes.length) groupes.push({ titre: "Variables", tokens: [] });
      groupes.at(-1)!.tokens.push({ nom: token[1], valeur: token[2].trim(), note: token[3]?.trim() ?? "" });
    }
    if (/^\}/.test(ligne)) break;
  }
  return groupes;
}

/**
 * Exemples réels d'utilisation d'un composant : la balise telle qu'elle est écrite
 * dans chaque fichier qui l'utilise (premier exemple par fichier, 10 lignes maximum).
 */
export function usagesReels(nom: string) {
  const resultats: { fichier: string; extrait: string }[] = [];
  for (const { chemin, code } of brut) {
    if (chemin.endsWith(`/${nom}.astro`)) continue;
    const debut = code.search(new RegExp(`<${nom}[\\s/>]`));
    if (debut < 0) continue;
    // Fin de la balise ouvrante : le premier « > » hors des accolades {…} et des guillemets
    const reste = code.slice(debut);
    let profondeur = 0;
    let guillemet = "";
    let finOuvrante = reste.length;
    for (let i = 1; i < reste.length; i++) {
      const c = reste[i];
      if (guillemet) {
        if (c === guillemet) guillemet = "";
      } else if (c === '"' || c === "`" || (c === "'" && profondeur > 0)) guillemet = c;
      else if (c === "{") profondeur++;
      else if (c === "}") profondeur--;
      else if (c === ">" && profondeur === 0) {
        finOuvrante = i + 1;
        break;
      }
    }
    const ouvrante = reste.slice(0, finOuvrante);
    // Balise auto-fermante : complète ; sinon : ouverture, « … » pour le contenu, fermeture
    let extrait = ouvrante.endsWith("/>") ? ouvrante : `${ouvrante}\n  …\n</${nom}>`;
    const lignes = extrait.split("\n");
    if (lignes.length > 12) extrait = [...lignes.slice(0, 11), "  …"].join("\n");
    // Les lignes suivantes gardent leur décalage par rapport à la balise : on retire
    // l'indentation qu'avait la balise dans son fichier.
    const avant = code.slice(code.lastIndexOf("\n", debut) + 1, debut);
    const retrait = avant.match(/^\s*/)![0].length;
    extrait = extrait
      .split("\n")
      .map((l, i) => (i === 0 ? l : l.slice(Math.min(retrait, l.match(/^\s*/)![0].length))))
      .join("\n");
    resultats.push({ fichier: chemin.slice(1), extrait });
  }
  return resultats;
}

/** Redirections de astro.config.mjs (anciennes adresses → nouvelles) */
export function lireRedirections() {
  const bloc = configRaw.match(/const redirects = \{([\s\S]*?)\};/)?.[1] ?? "";
  return [...bloc.matchAll(/"([^"]+)":\s*"([^"]+)"/g)].map((m) => ({ de: m[1], vers: m[2] }));
}

/** Réglages commentés de astro.config.mjs : chaque clé de premier niveau avec le commentaire au-dessus */
export function lireReglages() {
  const corps = configRaw.slice(configRaw.indexOf("export default defineConfig({"));
  const reglages: { cle: string; valeur: string; note: string }[] = [];
  let note: string[] = [];
  for (const ligne of corps.split("\n").slice(1)) {
    const commentaire = ligne.match(/^ {2}\/\/\s?(.*)$/);
    if (commentaire) {
      note.push(commentaire[1]);
      continue;
    }
    const cle = ligne.match(/^ {2}(\w+):\s*(.*?),?$/);
    if (cle) {
      reglages.push({ cle: cle[1], valeur: cle[2].length > 60 || cle[2].endsWith("{") || cle[2].endsWith("[") ? "…" : cle[2], note: note.join(" ") });
      note = [];
    } else if (ligne.trim() && !ligne.startsWith("   ")) note = [];
  }
  return reglages;
}

/** Tests navigateur (tests/e2e.mjs) rangés par partie, et contrôles du build (scripts/verify-dist.mjs) */
export function lireTests() {
  const parties: { titre: string; tests: string[] }[] = [];
  for (const m of e2eRaw.matchAll(/console\.log\("([^"]+)"\)|await test\((["`])(.*?)\2/g)) {
    if (m[1]) parties.push({ titre: m[1], tests: [] });
    else parties.at(-1)?.tests.push(m[3].replace(/\$\{path\}/g, "chaque page").replace(/\$\{[^}]+\}/g, "…"));
  }
  const controles = entete(verifyRaw).paragraphes.join(" ");
  return { parties, controles };
}

/** Workflows GitHub Actions : vérification (toutes les branches) et déploiement (main) */
export function lireDeploiement() {
  const lire = (raw: string) => ({
    declencheur: [...(raw.match(/^on:\s*\n([\s\S]*?)\n\S/m)?.[1] ?? "").matchAll(/^ {2}(\w+):/gm)].map((m) => m[1]).join(", "),
    etapes: [...raw.matchAll(/-\s+name:\s*(.+)/g)].map((m) => m[1].trim()),
  });
  return { verification: lire(verificationRaw), deploiement: lire(deployRaw) };
}

/** Chaque script exécuté dans le navigateur des visiteurs, avec son rôle (premier commentaire) */
export function lireScripts() {
  const scripts: { fichier: string; url: string; inline: boolean; role: string; lignes: number }[] = [];
  for (const f of fichiers) {
    if (f.chemin.startsWith("src/scripts/")) {
      scripts.push({ fichier: f.chemin, url: f.url, inline: false, role: f.role, lignes: f.lignes });
      continue;
    }
    for (const m of f.code.matchAll(/<script(\s+is:inline)?[^>]*>([\s\S]*?)<\/script>/g)) {
      const contenu = m[2].trim();
      if (!contenu || contenu.startsWith("{") || /type="application\/ld\+json"/.test(m[0])) continue;
      const premier = contenu.match(/^\s*\/\/\s?(.*)/m)?.[1] ?? contenu.match(/\/\*\*?([\s\S]*?)\*\//)?.[1].replace(/\s*\*\s?/g, " ").trim() ?? "";
      scripts.push({ fichier: f.chemin, url: f.url, inline: !!m[1], role: premier || (contenu.includes("import") ? `importe ${contenu.match(/import ["']([^"']+)/g)?.map((i) => i.replace(/import ["']/, "")).join(", ")}` : ""), lignes: contenu.split("\n").length });
    }
  }
  return scripts;
}

// Petits blocs HTML réutilisés par docs.astro (insérés avec set:html)

const echapper = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Tableau des champs d'un type ou des paramètres d'un composant */
export function tableChamps(champs: Champ[], avecDefauts = false) {
  if (!champs.length) return `<p class="muted">Aucun champ.</p>`;
  const lignes = champs
    .map(
      (c) => `<tr>
        <th scope="row"><code>${echapper(c.nom)}</code>${c.obligatoire ? `<span class="requis">obligatoire</span>` : `<span class="facultatif">facultatif</span>`}</th>
        <td><code>${echapper(c.type)}</code></td>
        ${avecDefauts ? `<td>${c.defaut ? `<code>${echapper(c.defaut)}</code>` : "–"}</td>` : ""}
        <td>${c.description ? echapper(c.description) : `<span class="muted">–</span>`}</td>
      </tr>`,
    )
    .join("");
  return `<div class="table-wrap"><table class="champs"><thead><tr><th scope="col">Nom</th><th scope="col">Type</th>${avecDefauts ? `<th scope="col">Défaut</th>` : ""}<th scope="col">Rôle</th></tr></thead><tbody>${lignes}</tbody></table></div>`;
}

/** Liste de fichiers, chacun avec un lien vers sa page de doc (ou vers la fiche publique pour le contenu) */
export function listeFichiers(chemins: string[]) {
  if (!chemins.length) return `<p class="muted">Aucun fichier.</p>`;
  const element = (c: string) => {
    const f = fichiers.find((x) => x.chemin === c);
    const href = f?.url ?? c.replace(/^src\/content\/(projets|stages)\/(.+)\.astro$/, "/$1/$2/");
    const role = f?.role ? ` <span class="muted">${echapper(f.role)}</span>` : "";
    return `<li><a href="${href}"><code>${echapper(c.replace(/^src\//, ""))}</code></a>${role}</li>`;
  };
  // Les fiches de contenu, souvent nombreuses, sont repliées sous une seule ligne
  const contenu = chemins.filter((c) => c.startsWith("src/content/"));
  const autres = chemins.filter((c) => !c.startsWith("src/content/"));
  const liste = autres.length ? `<ul class="fichiers">${autres.map(element).join("")}</ul>` : "";
  const pli = contenu.length
    ? `<details class="pli"><summary>${contenu.length} fiche${contenu.length > 1 ? "s" : ""} de contenu (src/content/)</summary><ul class="fichiers">${contenu.map(element).join("")}</ul></details>`
    : "";
  return liste + pli;
}

/** Code source d'un fichier, numéroté, replié par défaut */
export function blocCode(f: Fichier) {
  const lignes = f.code.replace(/\r/g, "").split("\n").map((l) => `<span class="ligne">${echapper(l) || " "}</span>`).join("\n");
  return `<h2>Code source</h2><details class="source"><summary>Afficher les ${f.lignes} lignes de <code>${echapper(f.court)}</code></summary><pre class="code code--source"><code>${lignes}</code></pre></details>`;
}

/** Adresse publique d'un fichier de src/pages/ */
export const adressePage = (chemin: string) =>
  chemin
    .replace(/^src\/pages/, "")
    .replace(/\.(astro|ts)$/, "")
    .replace(/\/index$/, "/")
    .replace(/\[slug\]$/, "<nom du fichier>/")
    .replace(/(\.txt|\.webmanifest)$/, "$1") || "/";

// Liens et extraits utilisés par plusieurs sous-pages

/** Lien vers la page d'un fichier (doc), ou vers la page publique pour un fichier de contenu */
export const lienFichier = (chemin: string) =>
  fichiers.find((f) => f.chemin === chemin)?.url ??
  chemin.replace(/^src\/content\/(projets|stages)\/(.+)\.astro$/, (_, d, n) => `/${d}/${n}/`);

/** "src/data/site.ts" → "data/site.ts" */
export const nomCourt = (chemin: string) => chemin.replace(/^src\//, "");

/** Extrait d'un fichier source : première correspondance du motif */
export const extrait = (code: string, motif: RegExp) =>
  code.replace(/\r/g, "").match(motif)?.[0] ?? "(extrait introuvable : le code a changé)";

/** Contrôles « throw new Error » du code (page Comprendre le code), sauf les erreurs réseau */
export function erreursBuild() {
  return brut
    .filter((f) => /^\/src\/(data\/[^/]+\.ts|components\/.+\.astro)$/.test(f.chemin))
    .flatMap((f) =>
      [...f.code.matchAll(/throw new Error\(`([^`]+)`\)/g)]
        .filter((m) => !/GitHub|HTTP/.test(m[1]))
        .map((m) => ({
          fichier: f.chemin.slice(1),
          message: m[1].replace(/\$\{chemin\}/g, "<fichier>").replace(/\$\{[^}]+\}/g, "…"),
        })),
    );
}

// Sous-pages de la doc (src/dev/pages/*.astro)

/** En-tête d'une sous-page : `export const page: PageDoc = { … }` en haut de son fichier */
export interface PageDoc {
  /** Titre de la page (h1 et onglet) */
  titre: string;
  /** Rubrique du menu : "Démarrer", "Composants", "Contenu", "Données", "Site" ou "Outils" (un autre nom crée une rubrique) */
  groupe: string;
  /** Place dans la rubrique, du plus petit au plus grand (50 par défaut) */
  ordre?: number;
  /** Texte du lien dans le menu, s'il diffère du titre */
  menu?: string;
  /** Une phrase pour la carte de l'accueil de la doc (pas de carte sans résumé) */
  resume?: string;
}

/** Page enfant : /docs/<page>/<slug>/ (une par composant, par fichier…) */
export interface SousPage {
  slug: string;
  titre: string;
  /** Texte du lien dans le menu, s'il diffère du titre */
  menu?: string;
  /** Rubrique du menu où l'afficher aussi (nulle part si absent) */
  groupe?: string;
}

/** Ce qu'exporte un fichier de src/dev/pages/ */
export interface ModuleDoc {
  page: PageDoc;
  sousPages?: SousPage[];
  default: (props: Record<string, unknown>) => unknown;
}

/** Résumé d'une sous-page, passé à chaque page (prop `pages`) pour l'accueil */
export interface ResumePage {
  slug: string;
  url: string;
  page: PageDoc;
}

export const urlDoc = (slug: string) => `/docs/${slug ? `${slug}/` : ""}`;

const groupesMenu = ["Démarrer", "Composants", "Contenu", "Données", "Site", "Outils"];

/** Menu latéral construit à partir des en-têtes des sous-pages */
export function menuDoc(pages: { slug: string; page: PageDoc; sousPages?: SousPage[] }[]) {
  const liens: { groupe: string; ordre: number; href: string; label: string }[] = [];
  for (const { slug, page, sousPages = [] } of pages) {
    liens.push({ groupe: page.groupe, ordre: page.ordre ?? 50, href: urlDoc(slug), label: page.menu ?? page.titre });
    sousPages.forEach((s, i) => {
      if (s.groupe) liens.push({ groupe: s.groupe, ordre: 1000 + i, href: urlDoc(`${slug}/${s.slug}`), label: s.menu ?? s.titre });
    });
  }
  return [...new Set([...groupesMenu, ...liens.map((l) => l.groupe)])]
    .map((titre) => ({ titre, liens: liens.filter((l) => l.groupe === titre).sort((a, b) => a.ordre - b.ordre) }))
    .filter((g) => g.liens.length);
}

// Dev log, historique git, imports GitHub, design

/** Un fichier importé depuis GitHub par `npm run importer` (fichier imports-github.json) */
export interface ImportGithub {
  /** "proprietaire/depot" */
  depot: string;
  /** Chemin du fichier dans ce dépôt */
  chemin: string;
  /** Commit importé (version actuelle) */
  commit: string;
  /** Message de ce commit */
  message: string;
  /** Date d'import ou de dernière mise à jour */
  date: string;
  /** Empreinte du fichier tel qu'il a été reçu : sert à savoir s'il a été retouché ici */
  empreinte: string;
}
export const importsGithub = importsBruts as Record<string, ImportGithub>;

/** Une entrée du dev log concerne-t-elle ce fichier ? ("Terme", "global.scss", "src/data/site.ts", "src/dev/pages/") */
export function concerne(e: EntreeDevlog, chemin: string) {
  return e.fichiers.some(
    (f) => f === chemin || chemin.endsWith(`/${f}`) || chemin === `src/components/${f}.astro` || (f.endsWith("/") && chemin.startsWith(f)),
  );
}

/** Entrées du dev log, de la plus récente à la plus ancienne */
export const entreesDevlog = () => [...devlog].sort((a, b) => b.date.localeCompare(a.date));

/** Derniers commits git qui touchent un fichier (vide si git est absent) */
export function historiqueGit(chemin: string, nombre = 8) {
  try {
    return execFileSync("git", ["log", "--follow", `-n${nombre}`, "--format=%h%x09%as%x09%s", "--", chemin], { encoding: "utf8" })
      .trim()
      .split("\n")
      .filter(Boolean)
      .map((l) => {
        const [hash, date, message] = l.split("\t");
        return { hash, date, message };
      });
  } catch {
    return [];
  }
}

/** Fichiers modifiés depuis le dernier commit (git status), hors archive et kit */
export function fichiersModifies() {
  try {
    return execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], { encoding: "utf8" })
      .split("\n")
      .filter(Boolean)
      .map((l) => ({ etat: l.slice(0, 2).trim(), chemin: l.slice(3).replace(/^"|"$/g, "").split(" -> ").pop()! }))
      .filter((f) => !f.chemin.startsWith("archive/") && !f.chemin.startsWith("kit-portfolio/"));
  } catch {
    return [];
  }
}

/** Variables CSS définies quelque part dans le site (tokens, composants) ou par les polices d'astro.config.mjs */
export const variablesDuSite = new Set([
  ...brut.filter((f) => !estContenu(f.chemin)).flatMap((f) => [...variablesDefinies(f.code)]),
  ...[...configRaw.matchAll(/cssVariable:\s*"(--[\w-]+)"/g)].map((m) => m[1]),
]);

export const rapportDesign = (code: string) => verifierDesign(code, variablesDuSite);

/** Statut actuel d'un fichier : celui de son entrée la plus récente qui en donne un */
export const statutFichier = (chemin: string) => entreesDevlog().find((e) => e.statut && concerne(e, chemin))?.statut;

/** Petite étiquette de statut (latest, beta…) */
export const htmlStatut = (statut?: EntreeDevlog["statut"]) =>
  statut ? `<span class="statut statut--${statut}">${statutsDevlog[statut]}</span>` : "";

/** Entrées du dev log rangées par catégorie, dans l'ordre de categoriesDevlog */
export function devlogParCategorie() {
  const entrees = entreesDevlog();
  return (Object.keys(categoriesDevlog) as EntreeDevlog["categorie"][])
    .map((cle) => ({ cle, nom: categoriesDevlog[cle], entrees: entrees.filter((e) => e.categorie === cle) }))
    .filter((g) => g.entrees.length);
}

/** Une entrée du dev log en HTML */
export function htmlEntree(e: EntreeDevlog, avecFichiers = true, avecCategorie = true) {
  const liens = e.fichiers
    .map((f) => {
      const cible = fichiers.find((x) => x.chemin === f || x.chemin.endsWith(`/${f}`) || x.chemin === `src/components/${f}.astro`);
      return cible ? `<a href="${cible.url}"><code>${echapper(f)}</code></a>` : `<code>${echapper(f)}</code>`;
    })
    .join(", ");
  return `<li class="log log--${e.categorie}">
    <p class="log__tete"><time datetime="${e.date}">${e.date}</time> ${avecCategorie ? `<span class="log__type">${categoriesDevlog[e.categorie]}</span>` : ""}${htmlStatut(e.statut)}${avecFichiers ? ` ${liens}` : ""}</p>
    <p>${echapper(e.quoi)}</p>
    <p class="log__pourquoi"><strong>Pourquoi :</strong> ${echapper(e.pourquoi)}</p>
  </li>`;
}

/** Partie « Historique » d'une page de fichier : dev log + commits git */
export function blocHistorique(chemin: string) {
  const entrees = entreesDevlog().filter((e) => concerne(e, chemin));
  const commits = historiqueGit(chemin);
  const log = entrees.length
    ? `<ol class="devlog">${entrees.map((e) => htmlEntree(e, false)).join("")}</ol>`
    : `<p class="muted petit">Aucune entrée dans le dev log. Après une modification, ajoutez-en une à la main dans <code>src/dev/devlog.ts</code>.</p>`;
  const git = commits.length
    ? `<details class="pli"><summary>${commits.length} dernier(s) commit(s) git</summary><ul class="fichiers">${commits.map((c) => `<li><code>${c.hash}</code> ${c.date} <span class="muted">${echapper(c.message)}</span></li>`).join("")}</ul></details>`
    : "";
  const alerte =
    commits[0] && commits[0].date > (entrees[0]?.date ?? "")
      ? `<p class="manque">Modifié le ${commits[0].date} (commit « ${echapper(commits[0].message)} ») sans entrée dans le dev log.</p>`
      : "";
  const statut = statutFichier(chemin);
  return `<h2>Historique</h2>${statut ? `<p class="petit">Statut actuel : ${htmlStatut(statut)}</p>` : ""}${alerte}${log}${git}`;
}

/** Partie « Design » d'une page de composant */
export function blocDesign(code: string) {
  const r = rapportDesign(code);
  const ok = !r.manquantes.length && !r.couleurs.length;
  const liste = (v: string[]) => v.map((x) => `<code>${x}</code>`).join(" ");
  const manquantes = r.manquantes.length
    ? `<p class="manque">Variables utilisées mais définies nulle part : ${liste(r.manquantes)}. Ajoutez-les dans tokens.scss ou donnez une valeur de secours : <code>var(${r.manquantes[0]}, …)</code>.</p>`
    : "";
  const couleurs = r.couleurs.length
    ? `<p class="petit">Couleurs écrites en dur (elles ne suivent pas le thème sombre) : à remplacer par un token si ce n’est pas voulu.</p><ul class="fichiers">${r.couleurs.map((c) => `<li><code>ligne ${c.ligne}</code> <code>${echapper(c.texte)}</code></li>`).join("")}</ul>`
    : "";
  const resume = ok ? "Suit le design du site : seulement des variables existantes, aucune couleur en dur. " : "";
  return `<h2>Design</h2><p class="petit">${resume}${r.utilisees.length} variable(s) CSS utilisée(s)${r.utilisees.length ? ` : ${liste(r.utilisees)}` : ""}.</p>${manquantes}${couleurs}`;
}

/** Encadré « Origine » d'un fichier importé depuis GitHub (vide sinon) */
export function blocOrigine(chemin: string) {
  const i = importsGithub[chemin];
  if (!i) return "";
  return `<p class="origine">Importé depuis <a href="https://github.com/${i.depot}/blob/${i.commit}/${i.chemin}"><code>${echapper(i.depot)}/${echapper(i.chemin)}</code></a>, commit <code>${i.commit.slice(0, 7)}</code> (${i.date}). Mise à jour : <code>npm run importer</code></p>`;
}
