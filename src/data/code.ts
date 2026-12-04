/**
 * EXPLORATEUR DE CODE des fiches projet : arborescence des fichiers + code coloré + notes.
 *
 * Activé par le champ `code` d'un fichier projet :
 *
 *   code: {
 *     source: "https://github.com/TelphnDev/exo_cours_detaille/tree/main/php/transcite",
 *     ouvert: "leslignes.php",
 *     notes: {
 *       "bdd/connexion.php": "Connexion à la base, utilisée par toutes les pages.",
 *       "bdd/requettes.php": { fichier: "Toutes les requêtes SQL.", lignes: { "11-17": "GROUP BY…" } },
 *     },
 *   },
 *
 * `source` peut être :
 * - un dépôt GitHub ou un de ses dossiers (…/tree/branche/dossier) ;
 * - un dépôt GitLab ou un de ses dossiers (…/-/tree/branche/dossier), gitlab.com ou autre serveur ;
 * - un dossier de ce projet, chemin depuis la racine (ex. "archive/projets_code/transcite").
 * GitHub et GitLab : le code est téléchargé au build (archive .tar.gz, sans l'API GitHub et sa
 * limite de 60 requêtes par heure) et chaque fichier a un lien vers sa page sur le site distant,
 * au commit exact. Sans réseau, la dernière version téléchargée est réutilisée
 * (node_modules/.cache/explorateur/) ; sans elle, l'explorateur n'est simplement pas affiché.
 *
 * Les notes sont facultatives : une phrase par fichier, et/ou une par ligne ("12") ou groupe de
 * lignes ("12-18"). Elles s'affichent dans le code, sous les lignes concernées.
 */
import fs from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";

/** Ce qu'on écrit dans le champ `code` d'un fichier projet */
export interface CodeInfos {
  /** Lien GitHub ou GitLab (dépôt ou dossier), ou dossier de ce projet depuis la racine */
  source: string;
  /** Seulement ces fichiers (chemins depuis `source`) ; par défaut tous les fichiers texte */
  fichiers?: string[];
  /** Fichiers ou dossiers à ne pas montrer, en plus des dossiers techniques (vendor, node_modules…) */
  ignorer?: string[];
  /** Fichier affiché en premier (par défaut : le premier qui a une note, sinon le premier de la liste) */
  ouvert?: string;
  /** Notes par fichier : une phrase, ou { fichier: "…", lignes: { "12-18": "…" } } */
  notes?: Record<string, string | { fichier?: string; lignes?: Record<string, string> }>;
}

export interface NoteLignes {
  debut: number;
  fin: number;
  texte: string;
  /** Lien vers ces lignes sur GitHub / GitLab */
  lien?: string;
}

export interface FichierCode {
  /** Chemin depuis `source` */
  chemin: string;
  /** Langage pour la coloration (php, sql, ts…) */
  langue: string;
  code: string;
  lignes: number;
  /** Page du fichier sur GitHub / GitLab */
  lien?: string;
  description?: string;
  notes: NoteLignes[];
}

export interface CodeProjet {
  /** "GitHub", "GitLab" ou "Dossier local" */
  origine: string;
  /** Lien vers le dossier sur GitHub / GitLab */
  lien?: string;
  /** Commit téléchargé (7 caractères) */
  commit?: string;
  fichiers: FichierCode[];
  /** Fichier ouvert au départ */
  ouvert: string;
  /** Fichiers texte qui n'ont pas été affichés (au-delà de MAX_FICHIERS) */
  masques: number;
}

const MAX_FICHIERS = 80;
const MAX_OCTETS = 120_000;
const UNE_HEURE = 3600 * 1000;
const CACHE = path.resolve("node_modules/.cache/explorateur");

/** Dossiers et fichiers jamais montrés : dépendances, réglages d'éditeur, builds */
const DOSSIERS_IGNORES = /(^|\/)(\.git|\.idea|\.vscode|\.angular|node_modules|vendor|dist|build|bin|obj|www|coverage|__pycache__|\.venv|\.gradle)(\/|$)/;
// .env : secrets (mots de passe, clés) jamais publiés, même s'ils sont dans le dépôt
const FICHIERS_IGNORES = /(^|\/)(package-lock\.json|composer\.lock|yarn\.lock|pnpm-lock\.yaml|uv\.lock|\.DS_Store|Thumbs\.db|\.env(\..*)?)$|\.(min\.js|map)$/i;
const BINAIRES = /\.(png|jpe?g|gif|webp|avif|ico|bmp|svg|pdf|zip|rar|7z|gz|tar|exe|dll|so|woff2?|ttf|otf|eot|mp3|mp4|webm|mov|wav|docx?|xlsx?|pptx?|odt|ods|loo|db|sqlite|jar|class|pyc)$/i;

const LANGUES: Record<string, string> = {
  php: "php", js: "javascript", mjs: "javascript", cjs: "javascript", ts: "typescript", tsx: "tsx", jsx: "jsx",
  html: "html", htm: "html", css: "css", scss: "scss", sql: "sql", py: "python", cs: "csharp", java: "java",
  json: "json", md: "markdown", xml: "xml", sh: "bash", ps1: "powershell", bat: "bat", vue: "vue", astro: "astro",
  c: "c", h: "c", cpp: "cpp", dart: "dart", yml: "yaml", yaml: "yaml", ini: "ini", csproj: "xml", sln: "txt",
};
const langue = (chemin: string) => LANGUES[chemin.split(".").pop()!.toLowerCase()] ?? "txt";

/** Source découpée : GitHub, GitLab ou dossier local */
function lireSource(source: string) {
  const gh = source.match(/^https:\/\/github\.com\/([^/]+)\/([^/#?]+?)(?:\.git)?(?:\/tree\/([^/]+)\/?(.*))?\/?$/);
  if (gh) {
    const depot = `${gh[1]}/${gh[2]}`;
    return {
      type: "github" as const,
      archive: `https://codeload.github.com/${depot}/tar.gz/${gh[3] ?? "HEAD"}`,
      dossier: decodeURIComponent(gh[4] ?? ""),
      fichierDistant: (commit: string, chemin: string) => `https://github.com/${depot}/blob/${commit}/${encodeURI(chemin)}`,
      ancreLignes: (debut: number, fin: number) => (debut === fin ? `#L${debut}` : `#L${debut}-L${fin}`),
    };
  }
  const gl = source.match(/^(https:\/\/[^/]*gitlab[^/]*)\/(.+?)(?:\/-\/tree\/([^/]+)\/?(.*))?\/?$/);
  if (gl) {
    const [, hote, projet, ref = "HEAD", dossier = ""] = gl;
    const parametres = new URLSearchParams({ sha: ref, ...(dossier && { path: decodeURIComponent(dossier) }) });
    return {
      type: "gitlab" as const,
      archive: `${hote}/api/v4/projects/${encodeURIComponent(projet)}/repository/archive.tar.gz?${parametres}`,
      dossier: decodeURIComponent(dossier),
      fichierDistant: (commit: string, chemin: string) => `${hote}/${projet}/-/blob/${commit}/${encodeURI(chemin)}`,
      ancreLignes: (debut: number, fin: number) => (debut === fin ? `#L${debut}` : `#L${debut}-${fin}`),
    };
  }
  if (/^https?:/.test(source)) throw new Error(`source non reconnue (GitHub, GitLab ou dossier local) : ${source}`);
  return { type: "local" as const, dossier: source.replace(/\\/g, "/").replace(/\/$/, "") };
}

/** Fichiers d'une archive .tar.gz : { chemin (sans le dossier racine), contenu }, plus le commit si l'archive le donne */
function lireArchive(tgz: Buffer) {
  const tar = gunzipSync(tgz);
  const fichiers: { chemin: string; contenu: Buffer }[] = [];
  let commit: string | undefined;
  let nomLong: string | undefined;
  const texte = (debut: number, longueur: number) => tar.subarray(debut, debut + longueur).toString("utf8").replace(/\0.*$/s, "");
  const pax = (bloc: Buffer) => Object.fromEntries([...bloc.toString("utf8").matchAll(/\d+ ([^=]+)=([^\n]*)\n/g)].map((m) => [m[1], m[2]]));
  for (let i = 0; i + 512 <= tar.length; ) {
    const nom = texte(i, 100);
    if (!nom) break;
    const taille = parseInt(texte(i + 124, 12).trim() || "0", 8);
    const type = String.fromCharCode(tar[i + 156]);
    const prefixe = texte(i + 345, 155);
    const contenu = tar.subarray(i + 512, i + 512 + taille);
    if (type === "g") commit = pax(contenu).comment ?? commit;
    else if (type === "x") nomLong = pax(contenu).path;
    else {
      const chemin = nomLong ?? (prefixe ? `${prefixe}/${nom}` : nom);
      nomLong = undefined;
      if (type === "0" || type === "\0") fichiers.push({ chemin: chemin.split("/").slice(1).join("/"), contenu });
    }
    i += 512 + Math.ceil(taille / 512) * 512;
  }
  return { fichiers, commit };
}

/** Tous les fichiers d'un dossier local, chemins relatifs avec des / */
function lireDossier(dossier: string): { chemin: string; contenu: Buffer }[] {
  const racine = path.resolve(dossier);
  if (!fs.existsSync(racine)) throw new Error(`dossier introuvable : ${dossier}`);
  const sortie: { chemin: string; contenu: Buffer }[] = [];
  const parcourir = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      const relatif = path.relative(racine, p).replace(/\\/g, "/");
      if (DOSSIERS_IGNORES.test(relatif)) continue;
      if (e.isDirectory()) parcourir(p);
      else sortie.push({ chemin: relatif, contenu: fs.readFileSync(p) });
    }
  };
  parcourir(racine);
  return sortie;
}

type Brut = { commit?: string; fichiers: { chemin: string; code: string }[]; masques: number };

/**
 * Mot de passe écrit en dur dans le code affiché (connexion à la base d'un TP…) : la valeur est
 * remplacée par des astérisques. La ligne garde sa place, les notes par ligne restent alignées.
 * Vise `$mdp = '…'`, `$password = "…"`, `password: "…"` ; une valeur vide ou calculée
 * (`"PASSWORD=" + password`) n'est pas touchée.
 */
const MOT_DE_PASSE = /(\$?\b(?:mdp|motdepasse|pass(?:word|wd)?|pwd)\b\s*[:=]\s*)(['"])([^'"\s+][^'"\n+]*)\2/gi;
export const masquerSecrets = (code: string) => code.replace(MOT_DE_PASSE, (_t, avant, q) => `${avant}${q}********${q}`);

/** Garde les fichiers texte du dossier voulu, triés, MAX_FICHIERS au plus */
function filtrer(entrees: { chemin: string; contenu: Buffer }[], dossier: string, infos: CodeInfos): Omit<Brut, "commit"> {
  const prefixe = dossier ? `${dossier}/` : "";
  const ignores = (infos.ignorer ?? []).map((i) => i.replace(/\/$/, ""));
  const gardes = entrees
    .filter((e) => e.chemin.startsWith(prefixe))
    .map((e) => ({ chemin: e.chemin.slice(prefixe.length), contenu: e.contenu }))
    .filter(({ chemin, contenu }) => {
      if (!chemin || DOSSIERS_IGNORES.test(chemin) || FICHIERS_IGNORES.test(chemin) || BINAIRES.test(chemin)) return false;
      if (ignores.some((i) => chemin === i || chemin.startsWith(`${i}/`))) return false;
      if (infos.fichiers && !infos.fichiers.includes(chemin)) return false;
      return contenu.length <= MAX_OCTETS && !contenu.includes(0);
    })
    .sort((a, b) => a.chemin.localeCompare(b.chemin, "fr"));
  return {
    fichiers: gardes.slice(0, MAX_FICHIERS).map((f) => ({ chemin: f.chemin, code: f.contenu.toString("utf8").replace(/\r\n/g, "\n").replace(/\n+$/, "") })),
    masques: Math.max(0, gardes.length - MAX_FICHIERS),
  };
}

async function telecharger(url: string) {
  const headers: Record<string, string> = { "User-Agent": "portfolio-build" };
  if (process.env.GITHUB_TOKEN && url.includes("github.com")) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const r = await fetch(url, { headers, redirect: "follow", signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${r.status} en téléchargeant ${url}`);
  return Buffer.from(await r.arrayBuffer());
}

/** Plage "12" ou "12-18" → [12, 12] ou [12, 18] */
function plage(texte: string, chemin: string, max: number): [number, number] {
  const m = texte.trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
  if (!m) throw new Error(`note de ${chemin} : lignes "${texte}" illisibles (écrire "12" ou "12-18")`);
  const debut = Number(m[1]);
  const fin = Number(m[2] ?? m[1]);
  if (debut < 1 || fin < debut || fin > max) throw new Error(`note de ${chemin} : lignes ${texte} hors du fichier (${max} lignes)`);
  return [debut, fin];
}

/**
 * Code d'un projet pour l'explorateur, ou null s'il n'a pas pu être lu (message dans la console du build).
 * `id` sert de nom au cache.
 */
export async function chargerCode(id: string, infos: CodeInfos): Promise<CodeProjet | null> {
  const src = lireSource(infos.source);
  const fichierCache = path.join(CACHE, `${id}.json`);
  let brut: Brut | undefined;

  if (src.type === "local") {
    brut = filtrer(lireDossier(src.dossier), "", infos);
  } else {
    const cache = (() => {
      try {
        const c = JSON.parse(fs.readFileSync(fichierCache, "utf8"));
        return c.source === infos.source ? (c as { quand: number; brut: Brut }) : undefined;
      } catch {
        return undefined;
      }
    })();
    if (cache && import.meta.env.DEV && Date.now() - cache.quand < UNE_HEURE) brut = cache.brut;
    else {
      try {
        const { fichiers, commit } = lireArchive(await telecharger(src.archive));
        // GitLab met le dossier demandé dans l'archive à partir de la racine du dépôt
        brut = { commit, ...filtrer(fichiers, src.dossier, infos) };
        fs.mkdirSync(CACHE, { recursive: true });
        fs.writeFileSync(fichierCache, JSON.stringify({ source: infos.source, quand: Date.now(), brut }));
      } catch (e) {
        console.warn(`[explorateur] ${id} : ${(e as Error).message}${cache ? " (dernière version téléchargée réutilisée)" : " : explorateur non affiché"}`);
        brut = cache?.brut;
      }
    }
  }
  if (!brut?.fichiers.length) return null;

  const commit = brut.commit;
  const distant = src.type !== "local" && commit ? src : undefined;
  const lienFichier = (chemin: string) => distant?.fichierDistant(commit!, [src.dossier, chemin].filter(Boolean).join("/"));

  const notes = infos.notes ?? {};
  for (const chemin of Object.keys(notes)) {
    if (!brut.fichiers.some((f) => f.chemin === chemin)) throw new Error(`projet ${id} : note sur « ${chemin} », fichier absent de l'explorateur`);
  }

  const fichiers: FichierCode[] = brut.fichiers.map((f) => {
    const note = notes[f.chemin];
    const lignes = f.code.split("\n").length;
    const lien = lienFichier(f.chemin);
    return {
      chemin: f.chemin,
      langue: langue(f.chemin),
      code: masquerSecrets(f.code),
      lignes,
      lien,
      description: typeof note === "string" ? note : note?.fichier,
      notes: Object.entries(typeof note === "object" ? (note.lignes ?? {}) : {})
        .map(([p, texte]) => {
          const [debut, fin] = plage(p, f.chemin, lignes);
          return { debut, fin, texte, lien: lien && distant ? lien + distant.ancreLignes(debut, fin) : undefined };
        })
        .sort((a, b) => a.debut - b.debut),
    };
  });

  const ouvert = infos.ouvert ?? fichiers.find((f) => f.description || f.notes.length)?.chemin ?? fichiers[0].chemin;
  if (!fichiers.some((f) => f.chemin === ouvert)) throw new Error(`projet ${id} : ouvert: « ${ouvert} » n'est pas dans l'explorateur`);

  return {
    origine: src.type === "github" ? "GitHub" : src.type === "gitlab" ? "GitLab" : "Dossier local",
    lien: src.type === "local" ? undefined : infos.source,
    commit: commit?.slice(0, 7),
    fichiers,
    ouvert,
    masques: brut.masques,
  };
}
