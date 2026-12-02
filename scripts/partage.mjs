/**
 * Exporter des composants (ou n'importe quels fichiers) vers un autre dépôt, et les importer.
 * Fichier autonome : il marche aussi copié dans un autre portfolio.
 *
 * EXPORTER : vous donnez des fichiers
 *   npm run exporter -- Terme                  un composant
 *   npm run exporter -- Terme Fiche PdfViewer  plusieurs
 *   npm run exporter -- --tous                 tout src/components/
 *   npm run exporter -- src/data/glossaire.ts  un fichier par son chemin (ou un dossier)
 *       → affiche les deux lignes à envoyer à la personne (elle importera depuis votre GitHub).
 *   npm run exporter -- Terme Fiche --dossier export-composants
 *       → copie les fichiers dans un dossier, sans passer par GitHub : à zipper ou à copier.
 *
 * IMPORTER : vous recevez des fichiers depuis GitHub
 *   npm run importer -- proprietaire/depot/src/components/Terme.astro
 *   npm run importer -- proprietaire/depot/src/components/Terme.astro proprietaire/depot/src/components/Fiche.astro
 *   npm run importer -- proprietaire/depot/src/components/     (tout un dossier)
 *   npm run importer -- https://github.com/proprietaire/depot/blob/main/src/components/Terme.astro
 *       (@branche à la fin pour une autre branche que celle par défaut)
 *   npm run importer
 *       → met à jour tout ce qui a déjà été importé.
 *
 * Ce qui arrive avec un fichier :
 *   - les fichiers qu'il importe (./x, ../x, @/x, @use "…") s'ils manquent ici ;
 *   - les variables CSS dont il a besoin et que ce site ne définit pas (thème clair ET sombre),
 *     dans src/styles/variables-importees.css, branché tout seul dans le layout ;
 *   - la liste des paquets npm à installer (npm install …) s'il en utilise.
 *
 * Règles : un fichier qui existe déjà ici et n'a pas été importé n'est jamais remplacé (le vôtre
 * est gardé, design compris). Un fichier importé puis retouché ici est fusionné avec la nouvelle
 * version (git merge-file) ; en cas de conflit, les marqueurs <<<<<<< sont écrits dans le fichier.
 * La provenance est notée dans imports-github.json.
 *
 * DOC DES COMPOSANTS : chaque composant (.astro de src/components/) arrive avec sa doc,
 * doc-composants/<Nom>.md : à quoi il sert, exemple, paramètres (type, défaut), slots,
 * variables CSS, fichiers et paquets dont il a besoin, provenance. Elle est écrite à partir
 * du code (commentaire du haut du frontmatter, interface Props), à l'import depuis GitHub
 * comme à l'export avec --dossier. Ne la modifiez pas : elle est réécrite à chaque import.
 * Dépôt privé ou beaucoup d'imports : GITHUB_TOKEN, ou GitHub CLI connecté (gh auth login).
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { dirname, join, posix, resolve } from "node:path";
import { tmpdir } from "node:os";

const RACINE = process.cwd();
const MANIFESTE = join(RACINE, "imports-github.json");
/** Fichier généré : variables CSS dont les fichiers importés ont besoin */
const VARIABLES = "src/styles/variables-importees.css";
/** Dossier des docs de composants, écrites à l'import et à l'export */
const DOCS = "doc-composants";
const couleur = (n) => (s) => `\x1b[${n}m${s}\x1b[0m`;
const [vert, jaune, rouge, gris, gras] = [32, 33, 31, 90, 1].map(couleur);

const lf = (s) => s.replace(/\r\n/g, "\n");
const empreinte = (s) => createHash("sha256").update(lf(s)).digest("hex").slice(0, 16);
const lire = (chemin) => (existsSync(join(RACINE, chemin)) ? readFileSync(join(RACINE, chemin), "utf8") : null);
const ecrire = (chemin, contenu, racine = RACINE) => {
  mkdirSync(dirname(join(racine, chemin)), { recursive: true });
  writeFileSync(join(racine, chemin), contenu);
};
const manifeste = existsSync(MANIFESTE) ? JSON.parse(readFileSync(MANIFESTE, "utf8")) : {};
const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
const liste = (titre, lignes) => lignes.length && console.log(`\n${gras(titre)}\n${lignes.map((l) => `  ${l}`).join("\n")}`);

// ─── Dépendances : fichiers, paquets npm, variables CSS ─────────────────────────────

/** Chemins importés en relatif par un fichier, résolus parmi `existe` (Set de chemins du dépôt) */
function dependances(chemin, code, existe) {
  const specs = [
    ...[...code.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)].map((m) => m[1]),
    ...[...code.matchAll(/@(?:use|forward|import)\s+["']([^"']+)["']/g)].map((m) => m[1]),
  ].filter((s) => /^(\.{1,2}\/|@\/)/.test(s));
  return specs.flatMap((s) => {
    const p = s.startsWith("@/") ? posix.join("src", s.slice(2)) : posix.join(posix.dirname(chemin), s.replace(/\?.*$/, ""));
    const partiel = posix.join(posix.dirname(p), `_${posix.basename(p)}`);
    const candidats = [p, ...[".ts", ".js", ".mjs", ".astro", ".scss", ".css"].map((e) => p + e), `${partiel}.scss`, partiel, `${p}/index.ts`];
    const trouve = candidats.find((c) => existe.has(c));
    return trouve ? [trouve] : [];
  });
}

/** Paquets npm importés par un fichier ("pdfjs-dist", "@scope/nom"), hors astro et node: */
function paquets(code) {
  return [...code.matchAll(/(?:from|import)\s*\(?\s*["']([^"'./][^"']*)["']/g)]
    .map((m) => m[1])
    .filter((s) => !/^(astro(:|$)|node:|@\/|virtual:|~)/.test(s))
    .map((s) => (s.startsWith("@") ? s.split("/").slice(0, 2).join("/") : s.split("/")[0]))
    .filter((p) => p !== "astro");
}

const variablesDefinies = (code) => [...code.matchAll(/(--[\w-]+)\s*:(?!:)/g)].map((m) => m[1]);
/** Variables utilisées sans valeur de secours : var(--x) mais pas var(--x, …) */
const variablesRequises = (code) => [...code.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)].map((m) => m[1]);

/**
 * Variables définies dans les blocs globaux (:root, html, [data-theme]…) d'une feuille SCSS / CSS,
 * avec leur contexte : [":root"], [":root[data-theme=\"dark\"]"], ["@media (…)", ":root:not(…)"].
 * Les @mixin / @include SCSS sont déroulés (le thème sombre de ce site en est un).
 */
function variablesGlobales(source) {
  let code = lf(source).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
  const mixins = {};
  let reste = "";
  let i = 0;
  const re = /@mixin\s+([\w-]+)[^{]*\{/g;
  for (let m; (m = re.exec(code)); ) {
    let profondeur = 1;
    let j = re.lastIndex;
    for (; j < code.length && profondeur; j++) profondeur += code[j] === "{" ? 1 : code[j] === "}" ? -1 : 0;
    mixins[m[1]] = code.slice(re.lastIndex, j - 1);
    reste += code.slice(i, m.index);
    i = re.lastIndex = j;
  }
  code = (reste + code.slice(i)).replace(/@include\s+([\w-]+)[^;{]*;/g, (_, nom) => mixins[nom] ?? "");

  const sortie = [];
  const pile = [];
  let tampon = "";
  const declaration = () => {
    const m = tampon.trim().match(/^(--[\w-]+)\s*:\s*([\s\S]+)$/);
    const bloc = pile.at(-1) ?? "";
    if (m && /:root|\bhtml\b|\[data-theme|^body\b|\.(dark|light)\b/.test(bloc) && !/[$#]\{|\$/.test(m[2]))
      sortie.push({ contexte: [...pile], nom: m[1], valeur: m[2].trim().replace(/\s+/g, " ") });
    tampon = "";
  };
  for (const c of code) {
    if (c === "{") (pile.push(tampon.trim().replace(/\s+/g, " ")), (tampon = ""));
    else if (c === "}") (declaration(), pile.pop());
    else if (c === ";") declaration();
    else tampon += c;
  }
  return sortie;
}

/**
 * Parmi `besoins`, les variables trouvées dans `globales`, plus celles dont leurs valeurs dépendent
 * (--font-body: var(--font-sans) → --font-sans aussi), sauf celles de `dejaLa`.
 */
function resoudre(besoins, globales, dejaLa) {
  const voulues = new Set();
  const file = [...besoins];
  while (file.length) {
    const nom = file.pop();
    if (voulues.has(nom) || dejaLa.has(nom)) continue;
    voulues.add(nom);
    for (const g of globales.filter((g) => g.nom === nom)) file.push(...[...g.valeur.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]));
  }
  const trouvees = globales.filter((g) => voulues.has(g.nom));
  const introuvables = [...voulues].filter((n) => !trouvees.some((g) => g.nom === n)).sort();
  return { trouvees, introuvables };
}

/** Feuille CSS des variables, en :where() (spécificité nulle : les variables du site passent toujours devant) */
function cssVariables(entrees, origine) {
  const groupes = new Map();
  for (const e of entrees) {
    const cle = JSON.stringify(e.contexte);
    if (!groupes.has(cle)) groupes.set(cle, new Map());
    groupes.get(cle).set(e.nom, e.valeur);
  }
  const blocs = [...groupes].map(([cle, vars]) => {
    const contexte = JSON.parse(cle);
    const medias = contexte.filter((c) => c.startsWith("@"));
    const selecteur = contexte.filter((c) => !c.startsWith("@")).join(" ");
    const sel = selecteur.split(",").map((s) => `:where(${s.trim()})`).join(", ");
    let bloc = `${sel} {\n${[...vars].map(([n, v]) => `  ${n}: ${v};`).join("\n")}\n}`;
    for (const m of medias.reverse()) bloc = `${m} {\n${bloc.replace(/^/gm, "  ")}\n}`;
    return bloc;
  });
  return `/*
 * Fichier généré par scripts/partage.mjs : ne pas modifier à la main.
 * Variables CSS dont les fichiers importés ont besoin et que ce site ne définissait pas
 * (${origine}), thème clair et thème sombre.
 * :where() a une spécificité nulle : dès que vous définissez une de ces variables dans vos
 * propres styles, c'est la vôtre qui s'applique. Vous pourrez alors la retirer d'ici
 * (elle disparaît toute seule au prochain « npm run importer »).
 */
${blocs.join("\n\n") || "/* Aucune variable manquante pour l'instant. */"}
`;
}

/** Classes écrites en dur dans le HTML d'un fichier : class="a b" */
const classesUtilisees = (code) => [...new Set([...code.matchAll(/\bclass="([^"{}]+)"/g)].flatMap((m) => m[1].trim().split(/\s+/)))];
const classeDefinie = (classe, code) => new RegExp(`\\.${classe}(?![\\w-])`).test(code);

/** Fichiers du dépôt local (suivis + non suivis, hors .gitignore) */
const fichiersLocaux = () => new Set(git("ls-files", "--cached", "--others", "--exclude-standard").split("\n").filter(Boolean));

/** Variables déjà définies dans ce site (styles, composants, polices d'astro.config.mjs), hors fichier généré */
function variablesDuSite(locaux) {
  const codes = [...locaux].filter((f) => f !== VARIABLES && (/^src\/.*\.(astro|s?css|ts)$/.test(f) || f === "astro.config.mjs")).map((f) => lire(f) ?? "");
  const definies = new Set(codes.flatMap(variablesDefinies));
  for (const c of codes) for (const m of c.matchAll(/cssVariable:\s*"(--[\w-]+)"/g)) definies.add(m[1]);
  return definies;
}

const feuillesDeStyle = (chemins) => [...chemins].filter((f) => /^src\/.*\.(s?css)$/.test(f) && f !== VARIABLES);

/** Branche src/styles/variables-importees.css dans le layout qui charge déjà les styles globaux */
function brancherVariables(locaux) {
  const styleImporte = /^import\s+["'][^"']+\.s?css["'];?[ \t]*$/m;
  if ([...locaux].some((f) => /^src\/.*\.(astro|s?css|ts)$/.test(f) && f !== VARIABLES && (lire(f) ?? "").includes("variables-importees"))) return;
  const layout = [...locaux].find((f) => /^src\/layouts\/.*\.astro$/.test(f) && styleImporte.test(lire(f) ?? ""));
  const ligne = (depuis) => `import "${posix.relative(posix.dirname(depuis), VARIABLES).replace(/^(?!\.)/, "./")}";`;
  if (!layout) return console.log(jaune(`\n! Ajoutez cette ligne dans le frontmatter de votre layout (avant vos styles) :\n  ${ligne("src/layouts/Layout.astro")}`));
  const code = lire(layout);
  ecrire(layout, code.replace(styleImporte, (m) => `${ligne(layout)}\n${m}`));
  console.log(vert(`  ✓ ${layout} : charge maintenant ${VARIABLES}.`));
}

// Doc d'un composant

const estComposant = (chemin) => /^src\/components\/.+\.astro$/.test(chemin);
const nomComposant = (chemin) => posix.basename(chemin, ".astro");

/** Paramètres d'un composant : interface Props, commentaires /** *\/ et valeurs par défaut */
function propsDe(code) {
  const bloc = code.match(/interface Props[^{]*\{([\s\S]*?)\r?\n\}/)?.[1] ?? "";
  const defauts = new Map();
  const destructure = code.match(/const\s*\{([\s\S]*?)\}\s*=\s*Astro\.props/)?.[1] ?? "";
  for (const m of destructure.matchAll(/(\w+)\s*=\s*([^,\n]+)/g)) defauts.set(m[1], m[2].trim());
  const props = [];
  let doc = [];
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
      props.push({ nom: p[1], type: p[3].replace(/[{[]$/, "{ … }"), obligatoire: !p[2], defaut: defauts.get(p[1]), description: doc.filter(Boolean).join(" ") });
      doc = [];
    }
    profondeur = Math.max(0, profondeur + (l.match(/[{[]/g) ?? []).length - (l.match(/[}\]]/g) ?? []).length);
  }
  return props;
}

/** La doc Markdown d'un composant, écrite à partir de son code */
function docComposant(chemin, code, { deps = [], variables = [], npm = [], origine = "" } = {}) {
  const tete = code.replace(/^---\r?\n/, "").split("\n").slice(0, 30).join("\n").match(/\/\*\*([\s\S]*?)\*\//)?.[1] ?? "";
  const lignes = tete.split("\n").map((l) => l.replace(/^\s*\*\s?/, "").trimEnd());
  const exemples = lignes.filter((l) => l.trim().startsWith("<")).map((l) => l.trim());
  const texte = lignes
    .filter((l) => !l.trim().startsWith("<"))
    .join("\n")
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
  const props = propsDe(code);
  const slots = [...new Set([...code.matchAll(/<slot(?:\s+name="([^"]+)")?/g)].map((m) => m[1] ?? ""))];
  const cellule = (t) => String(t ?? "").replace(/\|/g, "\\|");
  const code1 = (t) => "`" + cellule(t) + "`";
  const parties = [
    `# ${nomComposant(chemin)}`,
    "",
    `> Doc générée par scripts/partage.mjs depuis ${code1(chemin)}${origine ? ` (${origine})` : ""}. Réécrite à chaque import : ne la modifiez pas.`,
    "",
    texte.length ? texte.join("\n\n") : "Pas de description : ajoutez un commentaire /** … */ en haut du frontmatter du composant.",
    "",
  ];
  if (exemples.length) parties.push("## Exemple", "", "```astro", ...exemples, "```", "");
  parties.push("## Paramètres", "");
  if (props.length)
    parties.push(
      "| Nom | Type | Obligatoire | Par défaut | Rôle |",
      "| --- | --- | --- | --- | --- |",
      ...props.map((p) => `| ${code1(p.nom)} | ${code1(p.type)} | ${p.obligatoire ? "oui" : "non"} | ${p.defaut ? code1(p.defaut) : "–"} | ${cellule(p.description) || "–"} |`),
      "",
    );
  else parties.push("Aucun.", "");
  if (slots.length) parties.push("## Contenu (slots)", "", ...slots.map((n) => (n ? `- ${code1(`slot="${n}"`)}` : "- le contenu placé entre les balises")), "");
  if (variables.length) parties.push("## Variables CSS utilisées", "", variables.map(code1).join(", "), "");
  if (deps.length) parties.push("## Fichiers dont il a besoin", "", ...deps.map((d) => `- ${code1(d)}`), "");
  if (npm.length) parties.push("## Paquets npm", "", code1(`npm install ${npm.join(" ")}`), "");
  return parties.join("\n");
}

/** Écrit doc-composants/<Nom>.md pour chaque composant de `chemins` (dans `racine`), plus le sommaire */
function ecrireDocs(chemins, racine = RACINE, origineDe = () => "") {
  const composants = chemins.filter(estComposant);
  if (!composants.length) return [];
  const connus = new Set(chemins);
  for (const c of composants) {
    const code = readFileSync(join(racine, c), "utf8");
    const definies = new Set(variablesDefinies(code));
    const doc = docComposant(c, code, {
      deps: dependances(c, code, connus),
      variables: [...new Set(variablesRequises(code))].filter((v) => !definies.has(v)),
      npm: [...new Set(paquets(code))],
      origine: origineDe(c),
    });
    ecrire(`${DOCS}/${nomComposant(c)}.md`, doc, racine);
  }
  const pages = readdirSync(join(racine, DOCS)).filter((n) => n.endsWith(".md") && n !== "README.md").sort();
  ecrire(`${DOCS}/README.md`, `# Composants importés\n\nUne page par composant, générée par scripts/partage.mjs.\n\n${pages.map((n) => `- [${n.slice(0, -3)}](${n})`).join("\n")}\n`, racine);
  return composants.map((c) => `${DOCS}/${nomComposant(c)}.md`);
}

// ─── GitHub ─────────────────────────────────────────────────────────────────────────

const jeton = (() => {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  try {
    return execFileSync("gh", ["auth", "token"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
})();

async function github(url, texte = false) {
  const r = await fetch(url, { headers: { "User-Agent": "partage-portfolio", ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}) } });
  if (r.status === 403 || r.status === 429) throw new Error("GitHub limite les requêtes : réessayez dans une heure ou définissez GITHUB_TOKEN.");
  if (r.status === 404) throw new Error(`Introuvable sur GitHub (dépôt privé, chemin ou branche faux ?) : ${url}`);
  if (!r.ok) throw new Error(`GitHub a répondu ${r.status} pour ${url}`);
  return texte ? r.text() : r.json();
}

function lireSource(source) {
  const m =
    source.match(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:blob|tree)\/([^/]+)\/(.+)$/) ??
    source.match(/^https:\/\/raw\.githubusercontent\.com\/([^/]+\/[^/]+)\/([^/]+)\/(.+)$/);
  if (m) return { depot: m[1], ref: m[2], chemin: m[3] };
  const c = source.match(/^([\w.-]+\/[\w.-]+)\/([^@]+?)(?:@(.+))?$/);
  if (c) return { depot: c[1], ref: c[3], chemin: c[2] };
  throw new Error(`Source illisible : ${source}\nExemple : TelphnDev/Mathieu_Simon/src/components/Terme.astro`);
}

/** Dernier commit de la branche et liste de ses fichiers (une fois par dépôt et branche) */
const versions = new Map();
function version(depot, ref) {
  const cle = `${depot}@${ref ?? ""}`;
  if (!versions.has(cle))
    versions.set(
      cle,
      (async () => {
        const c = await github(`https://api.github.com/repos/${depot}/commits/${ref ?? "HEAD"}`);
        const arbre = await github(`https://api.github.com/repos/${depot}/git/trees/${c.sha}?recursive=1`);
        return { sha: c.sha, message: c.commit.message.split("\n")[0], fichiers: new Set(arbre.tree.filter((t) => t.type === "blob").map((t) => t.path)) };
      })(),
    );
  return versions.get(cle);
}

const contenuA = (depot, sha, chemin) => github(`https://raw.githubusercontent.com/${depot}/${sha}/${chemin.split("/").map(encodeURIComponent).join("/")}`, true);

function fusionner(local, base, nouveau) {
  const dossier = mkdtempSync(join(tmpdir(), "partage-"));
  const [l, b, n] = ["local", "base", "nouveau"].map((x) => join(dossier, x));
  [[l, local], [b, base], [n, nouveau]].forEach(([f, c]) => writeFileSync(f, lf(c)));
  try {
    return { contenu: execFileSync("git", ["merge-file", "-p", "-L", "vos retouches", "-L", "ancienne version", "-L", "nouvelle version", l, b, n], { encoding: "utf8" }), conflits: 0 };
  } catch (e) {
    if (typeof e.status === "number" && e.status > 0) return { contenu: e.stdout, conflits: e.status };
    throw new Error("git merge-file a échoué : git est-il installé ?");
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
}

// ─── importer ───────────────────────────────────────────────────────────────────────

const ecrits = [];

/** Importe ou met à jour `chemin`, puis ce qu'il importe */
async function importer({ depot, ref, chemin }, vus) {
  if (vus.has(chemin)) return;
  vus.add(chemin);
  const v = await version(depot, ref);
  if (!v.fichiers.has(chemin)) throw new Error(`${chemin} n'existe pas dans ${depot}${ref ? `@${ref}` : ""}.`);
  const nouveau = await contenuA(depot, v.sha, chemin);
  const local = lire(chemin);
  const deja = manifeste[chemin];
  let contenu = nouveau;

  if (!deja && local !== null) {
    if (lf(local) !== lf(nouveau)) return console.log(gris(`  = ${chemin} : existe déjà ici, le vôtre est gardé.`));
  } else if (deja && empreinte(nouveau) === deja.empreinte) {
    // Rien de neuf à la source : le fichier d'ici (retouches comprises) ne bouge pas
    if (local !== null) contenu = local;
    console.log(gris(`  = ${chemin} : à jour${local !== null && empreinte(local) !== deja.empreinte ? " (vos retouches sont gardées)" : ""}.`));
  } else if (deja && local !== null && empreinte(local) !== deja.empreinte) {
    const f = fusionner(local, await contenuA(deja.depot, deja.commit, deja.chemin), nouveau);
    contenu = f.contenu;
    if (f.conflits) console.log(rouge(`  ! ${chemin} : ${f.conflits} conflit(s) avec vos retouches. Réglez les <<<<<<< dans le fichier.`));
    else console.log(vert(`  ✓ ${chemin} : mis à jour, vos retouches gardées.`));
  } else {
    console.log(vert(`  ✓ ${chemin} : ${deja ? "mis à jour" : "ajouté"}.`));
  }

  if (lf(contenu) !== lf(local ?? "")) {
    ecrire(chemin, contenu);
    ecrits.push(chemin);
  }
  manifeste[chemin] = { depot, chemin, ...(ref ? { ref } : {}), commit: v.sha, message: v.message, date: new Date().toISOString().slice(0, 10), empreinte: empreinte(nouveau) };
  for (const d of dependances(chemin, nouveau, v.fichiers)) await importer({ depot, ref, chemin: d }, vus);
}

/** Une source peut viser un fichier ou un dossier (tous les fichiers dessous) */
async function deplier(source) {
  const v = await version(source.depot, source.ref);
  if (v.fichiers.has(source.chemin)) return [source];
  const prefixe = source.chemin.replace(/\/?$/, "/");
  const dedans = [...v.fichiers].filter((f) => f.startsWith(prefixe));
  if (!dedans.length) throw new Error(`${source.chemin} n'existe pas dans ${source.depot} (ni fichier, ni dossier).`);
  return dedans.map((chemin) => ({ ...source, chemin }));
}

async function commandeImporter(sources) {
  const cibles = sources.length ? (await Promise.all(sources.map((s) => deplier(lireSource(s))))).flat() : Object.values(manifeste);
  if (!cibles.length) return console.log("Rien n'a encore été importé. Exemple : npm run importer -- TelphnDev/Mathieu_Simon/src/components/Terme.astro");
  const vus = new Set();
  let depotAffiche = "";
  for (const c of cibles) {
    if (vus.has(c.chemin)) continue;
    const titre = `${c.depot}${c.ref ? `@${c.ref}` : ""}`;
    if (titre !== depotAffiche) console.log(gras(`\n${(depotAffiche = titre)}`));
    await importer(c, vus);
  }
  writeFileSync(MANIFESTE, JSON.stringify(manifeste, null, 2) + "\n");

  // Doc de chaque composant importé (et encore présent ici), avec sa provenance
  const presents = Object.keys(manifeste).filter((c) => lire(c) !== null);
  const docs = ecrireDocs(presents, RACINE, (c) => `importé de ${manifeste[c].depot}, commit ${manifeste[c].commit.slice(0, 7)}`);
  if (docs.length) console.log(vert(`  ✓ ${docs.length} doc(s) de composant dans ${DOCS}/.`));

  // Variables CSS : celles dont les fichiers importés ont besoin et que ce site ne définit pas,
  // reprises (clair + sombre) des feuilles de style de leur dépôt d'origine
  const locaux = fichiersLocaux();
  const definies = variablesDuSite(locaux);
  const importes = Object.values(manifeste).filter((m) => lire(m.chemin) !== null);
  const parDepot = new Map();
  for (const m of importes) {
    const cle = `${m.depot}@${m.ref ?? ""}`;
    if (!parDepot.has(cle)) parDepot.set(cle, { depot: m.depot, ref: m.ref, chemins: [] });
    parDepot.get(cle).chemins.push(m.chemin);
  }
  const entrees = [];
  const introuvables = new Set();
  const npm = new Map();
  const depotsAvecLicence = [];
  const classesManquantes = new Set();
  const codeLocal = [...locaux].filter((f) => /^src\/.*\.(astro|s?css)$/.test(f)).map((f) => lire(f) ?? "").join("\n");
  for (const { depot, ref, chemins } of parDepot.values()) {
    const codes = chemins.map(lire);
    const besoins = [...new Set(codes.flatMap(variablesRequises))].filter((n) => !definies.has(n));
    // Classes écrites dans ces fichiers, stylées nulle part ici
    const classes = [...new Set(codes.flatMap(classesUtilisees))].filter((c) => !classeDefinie(c, codeLocal));
    const v = await version(depot, ref);
    if ([...v.fichiers].some((f) => /^(LICENSE|LICENCE)(\.\w+)?$/i.test(f))) depotsAvecLicence.push(depot);
    if (besoins.length || classes.length) {
      const feuilles = await Promise.all(feuillesDeStyle(v.fichiers).slice(0, 25).map((f) => contenuA(depot, v.sha, f)));
      // …mais stylées par les feuilles globales du site d'origine : elles ne sont pas venues avec
      classes.filter((c) => classeDefinie(c, feuilles.join("\n"))).forEach((c) => classesManquantes.add(c));
      const globales = feuilles.flatMap(variablesGlobales);
      const r = resoudre(besoins, globales, definies);
      entrees.push(...r.trouvees.filter((e) => !entrees.some((x) => x.nom === e.nom && JSON.stringify(x.contexte) === JSON.stringify(e.contexte))));
      r.introuvables.forEach((n) => introuvables.add(n));
    }
    const voulus = [...new Set(codes.flatMap(paquets))];
    if (voulus.length) {
      const ici = JSON.parse(lire("package.json") ?? "{}");
      const manque = voulus.filter((p) => !ici.dependencies?.[p] && !ici.devDependencies?.[p]);
      if (manque.length) {
        const leur = v.fichiers.has("package.json") ? JSON.parse(await contenuA(depot, v.sha, "package.json")) : {};
        for (const p of manque) npm.set(p, leur.dependencies?.[p] ?? leur.devDependencies?.[p]);
      }
    }
  }
  const avant = lire(VARIABLES);
  if (entrees.length || avant !== null) {
    const css = cssVariables(entrees, [...parDepot.values()].map((d) => d.depot).join(", "));
    if (lf(css) !== lf(avant ?? "")) {
      ecrire(VARIABLES, css);
      console.log(vert(`  ✓ ${VARIABLES} : ${new Set(entrees.map((e) => e.nom)).size} variable(s) reprise(s) du dépôt d'origine.`));
    }
    if (entrees.length) brancherVariables(fichiersLocaux());
  }

  liste("Variables CSS introuvables (définies ailleurs que dans les styles, par une police ou un script) : à définir vous-même", [...introuvables]);
  liste("Classes stylées par les styles globaux du site d'origine, absentes ici : à styler chez vous", [...classesManquantes].map((c) => `.${c}`));
  if (npm.size) liste("Paquets npm utilisés par ces fichiers, à installer :", [`npm install ${[...npm].map(([p, v]) => (v ? `${p}@${v}` : p)).join(" ")}`]);
  if (depotsAvecLicence.length) console.log(gris(`\nLicence : ${depotsAvecLicence.join(", ")} a un fichier LICENSE. Lisez-le avant de réutiliser ces fichiers (mention de l'auteur, usage commercial…).`));
  console.log(ecrits.length ? vert(`\n${ecrits.length} fichier(s) écrit(s), provenance notée dans imports-github.json.`) : "\nAucun fichier à changer.");
}

// ─── exporter ───────────────────────────────────────────────────────────────────────

/** Un nom de composant, un chemin de fichier ou un dossier → chemins du dépôt */
function trouver(nom, locaux) {
  const direct = [nom, `src/components/${nom}.astro`, `src/components/${nom}`].find((c) => locaux.has(c));
  if (direct) return [direct];
  const prefixe = nom.replace(/\\/g, "/").replace(/\/?$/, "/");
  const dossier = [...locaux].filter((f) => f.startsWith(prefixe));
  if (dossier.length) return dossier;
  const parNom = [...locaux].filter((f) => posix.basename(f).replace(/\.\w+$/, "") === nom);
  if (parNom.length === 1) return parNom;
  if (parNom.length > 1) throw new Error(`Plusieurs fichiers s'appellent ${nom} : ${parNom.join(", ")}. Donnez le chemin.`);
  throw new Error(`Fichier introuvable : ${nom}`);
}

function commandeExporter(args) {
  const i = args.indexOf("--dossier");
  const dossier = i >= 0 ? (args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : "export-composants") : null;
  const noms = args.filter((a, k) => !a.startsWith("--") && !(i >= 0 && k === i + 1 && a === dossier));
  if (args.includes("--tous")) noms.push("src/components/");
  if (!noms.length) throw new Error("Quoi exporter ? Exemple : npm run exporter -- Terme Fiche   (ou --tous)");

  const locaux = fichiersLocaux();
  const choisis = [...new Set(noms.flatMap((n) => trouver(n, locaux)))];
  const tous = [];
  const suivre = (f) => {
    if (tous.includes(f)) return;
    tous.push(f);
    dependances(f, lire(f) ?? "", locaux).forEach(suivre);
  };
  choisis.forEach(suivre);
  const dependants = tous.filter((f) => !choisis.includes(f));

  // Variables CSS : utilisées sans valeur de secours et non définies dans les fichiers exportés
  const codes = tous.map((f) => lire(f) ?? "");
  const definiesDedans = new Set(codes.flatMap(variablesDefinies));
  const besoins = [...new Set(codes.flatMap(variablesRequises))].filter((n) => !definiesDedans.has(n));
  const globales = feuillesDeStyle(locaux).flatMap((f) => variablesGlobales(lire(f) ?? ""));
  const { trouvees, introuvables } = resoudre(besoins, globales, definiesDedans);
  /** "#1e6a4e" ou "clair #1e6a4e · sombre #74cba3" */
  const valeurs = (nom) => {
    const parTheme = new Map();
    for (const e of trouvees.filter((e) => e.nom === nom)) parTheme.set(/dark|sombre/.test(e.contexte.join(" ")) ? "sombre" : "clair", e.valeur);
    return parTheme.size > 1 ? [...parTheme].map(([t, v]) => `${t} ${v}`).join(" · ") : [...parTheme.values()][0];
  };
  const ici = JSON.parse(lire("package.json") ?? "{}");
  const npm = [...new Set(codes.flatMap(paquets))].map((p) => {
    const v = ici.dependencies?.[p] ?? ici.devDependencies?.[p];
    return v ? `${p}@${v}` : p;
  });
  // Classes de global.scss… utilisées par les fichiers exportés : elles ne partent pas avec eux
  const styles = feuillesDeStyle(locaux).map((f) => lire(f) ?? "").join("\n");
  const tousLesCodes = codes.join("\n");
  const classes = [...new Set(codes.flatMap(classesUtilisees))].filter((c) => !classeDefinie(c, tousLesCodes) && classeDefinie(c, styles));

  console.log(gras(`\nExport de ${choisis.length} fichier(s)`));
  choisis.forEach((f) => console.log(`  ${f}`));
  liste("Arrivent avec (fichiers qu'ils importent) :", dependants);
  liste(
    "Variables CSS nécessaires (l'import les reprend toutes seules, clair et sombre, si la personne ne les a pas) :",
    [...new Set(trouvees.map((e) => e.nom))].map((n) => `${n}${gris(`  ${valeurs(n)}`)}`),
  );
  liste("Variables sans valeur dans vos styles (police, script…) : la personne devra les définir", introuvables);
  liste("Classes de vos styles globaux qu'ils utilisent (elles ne partent pas avec eux : la personne les stylera à sa façon)", classes.map((c) => `.${c}`));
  if (npm.length) liste("Paquets npm à installer chez la personne :", [`npm install ${npm.join(" ")}`]);

  if (dossier) return exporterDansDossier(dossier, tous, trouvees, introuvables, npm, classes);

  const origine = git("remote", "get-url", "origin").match(/github\.com[/:]([^/]+\/[^/.]+)/)?.[1];
  if (!origine) throw new Error("Le dépôt n'a pas de remote « origin » sur GitHub. Utilisez --dossier pour exporter sans GitHub.");
  let branche = "main";
  try {
    branche = git("symbolic-ref", "--short", "refs/remotes/origin/HEAD").replace(/^origin\//, "");
  } catch {}

  // Tout doit être sur GitHub, à jour : la personne importe depuis là-bas
  let pousse = true;
  try {
    const enLigne = new Set(git("ls-tree", "-r", "--name-only", `origin/${branche}`, "--", ...tous).split("\n"));
    git("diff", "--quiet", `origin/${branche}`, "--", ...tous);
    pousse = tous.every((f) => enLigne.has(f));
  } catch {
    pousse = false;
  }
  if (!pousse) console.log(jaune(`\n! Une partie de ces fichiers n'est pas encore sur GitHub (${branche}) : commit + push d'abord.`));

  // Un dossier entier exporté : une seule adresse suffit
  const entiers = noms.filter((n) => !n.includes(".") && trouver(n, locaux).length > 1).map((n) => n.replace(/\\/g, "/").replace(/\/?$/, "/"));
  const seuls = choisis.filter((f) => !entiers.some((d) => f.startsWith(d)));
  const adresses = [...entiers, ...seuls].map((c) => `${origine}/${c}`);

  console.log(gras(`\nÀ envoyer à la personne (à lancer à la racine de son projet) :\n`));
  console.log(`  curl --create-dirs -o scripts/partage.mjs https://raw.githubusercontent.com/${origine}/${branche}/scripts/partage.mjs`);
  console.log(`  node scripts/partage.mjs importer ${adresses.join(" ")}\n`);
  console.log(gris("La première ligne ne sert qu'une fois. Relancer la seconde récupère les nouvelles versions ;"));
  console.log(gris("« node scripts/partage.mjs importer » tout seul met à jour tout ce qui a été importé."));
  const nbComposants = tous.filter(estComposant).length;
  if (nbComposants) console.log(gris(`La doc des ${nbComposants} composant(s) sera écrite chez la personne dans ${DOCS}/ pendant l'import.`));
}

function exporterDansDossier(dossier, tous, trouvees, introuvables, npm, classes) {
  const cible = resolve(RACINE, dossier);
  const marque = ".export-partage";
  if (existsSync(cible) && readdirSync(cible).length && !existsSync(join(cible, marque)))
    throw new Error(`${dossier} existe déjà et n'est pas un export : choisissez un autre dossier (--dossier autre-nom).`);
  const auteur = (() => {
    try {
      return git("remote", "get-url", "origin").match(/github\.com[/:]([^/]+\/[^/.]+)/)?.[1] ?? posix.basename(RACINE);
    } catch {
      return posix.basename(RACINE);
    }
  })();
  rmSync(cible, { recursive: true, force: true });
  for (const f of tous) ecrire(f, lire(f), cible);
  if (trouvees.length) ecrire(VARIABLES, cssVariables(trouvees, `export de ${auteur}`), cible);
  const docs = ecrireDocs(tous, cible, () => `exporté de ${auteur}`);
  // La licence part avec les fichiers : elle exige de mentionner l'auteur
  const avecLicence = existsSync(join(RACINE, "LICENSE"));
  if (avecLicence) ecrire("LICENSE", lire("LICENSE"), cible);
  writeFileSync(join(cible, marque), "Dossier créé par scripts/partage.mjs exporter : il est remplacé à chaque export.\n");
  const licence = avecLicence ? `\n## Licence\n\nCes fichiers viennent de \`${auteur}\` et restent soumis à sa licence, copiée ici dans \`LICENSE\` : lisez-la avant de les réutiliser.\n` : "";
  const aStyler = classes.length ? `\n## Classes à styler chez vous\n\nUtilisées par ces fichiers, mais définies dans les styles globaux du site d'origine : ${classes.map((c) => `\`.${c}\``).join(", ")}.\n` : "";
  writeFileSync(
    join(cible, "LISEZMOI.md"),
    `# Composants exportés depuis ${auteur}

Créé le ${new Date().toISOString().slice(0, 10)} avec \`npm run exporter\`.

## Installer

1. Copiez le dossier \`src/\` d'ici à la racine de votre projet Astro (les chemins sont déjà les bons).
   Ne remplacez pas un fichier que vous avez déjà : gardez le vôtre.
${trouvees.length ? `2. Chargez les variables CSS dans votre layout, avant vos propres styles :
   \`import "../styles/variables-importees.css";\`
   Elles ne s'appliquent que si votre site ne définit pas déjà ces variables.
` : ""}${npm.length ? `${trouvees.length ? 3 : 2}. Installez les paquets npm utilisés : \`npm install ${npm.join(" ")}\`
` : ""}
## Fichiers

${tous.map((f) => `- \`${f}\``).join("\n")}
${docs.length ? `\n## Documentation\n\nUne page par composant dans \`${DOCS}/\` (paramètres, exemple, slots, variables CSS) : ${docs.map((d) => `[${posix.basename(d, ".md")}](${d})`).join(", ")}.\n` : ""}${introuvables.length ? `\n## À définir vous-même\n\nCes variables CSS sont utilisées mais n'ont pas de valeur dans les styles d'origine (police, script…) : ${introuvables.map((n) => `\`${n}\``).join(", ")}\n` : ""}${aStyler}${licence}`,
  );
  console.log(vert(`\n✓ ${tous.length} fichier(s) copié(s) dans ${dossier}/, avec LISEZMOI.md${docs.length ? `, ${docs.length} doc(s) dans ${DOCS}/` : ""}${trouvees.length ? ` et ${VARIABLES}` : ""}.`));
  console.log(gris("Zippez ce dossier ou copiez-le : la personne suit LISEZMOI.md. Pour les mises à jour automatiques, passez plutôt par GitHub (sans --dossier)."));
}

// ─── Lancement ──────────────────────────────────────────────────────────────────────

const [commande, ...args] = process.argv.slice(2);
try {
  if (commande === "importer") await commandeImporter(args.filter((a) => !a.startsWith("--")));
  else if ((commande === "exporter" || commande === "partager") && args.length) commandeExporter(args);
  else {
    console.log(readFileSync(new URL(import.meta.url), "utf8").match(/\/\*\*([\s\S]*?)\*\//)[1].replace(/^ \* ?/gm, ""));
    process.exit(commande && commande !== "aide" ? 1 : 0);
  }
} catch (e) {
  console.error(rouge(`✗ ${e.message}`));
  process.exit(1);
}
