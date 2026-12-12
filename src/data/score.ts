/**
 * SCORE DES PROJETS : choisit les « Projets choisis » de l'accueil (et les projets du CV).
 *
 * Note sur 100, sur la même échelle avec ou sans dépôt GitHub :
 *
 *   base   = 40 × travail + 30 × récence + 30 × nature
 *   score  = base + popularité (0 à 20) + boost − shadow
 *
 * - travail (0 à 1) : avec GitHub, le nombre de commits (échelle log, 30 commits ≈ 1),
 *   seulement ceux du dossier du projet, et seulement ceux du compte `auteur` quand il est
 *   renseigné (dépôt d'équipe). La fiche sert aussi d'estimation et on garde la meilleure
 *   des deux : un dépôt avec peu de commits ne passe pas sous un projet sans dépôt.
 *   Sans GitHub : estimation depuis la fiche seule (longueur du texte, captures, PDF,
 *   explorateur de code) ;
 * - récence (0 à 1) : date de création (début de la série, sinon premier commit, sinon
 *   date du projet), comparée au projet le plus récent : divisée par deux tous les 12 mois ;
 * - nature (0 à 1) : projet complet plutôt que série d'exercices, pro ou perso plutôt
 *   que scolaire ;
 * - popularité (GitHub seulement, 0 à 20 points) : étoiles, forks et abonnés. C'est un
 *   bonus : un dépôt sans étoile ne perd rien face à un projet sans dépôt. Quand plusieurs
 *   projets partagent un dépôt (dossiers de exo_cours_detaille), elle est divisée entre eux ;
 * - boost / shadow (dans le fichier projet) : points ajoutés / retirés à la main.
 *   boost: 30 fait monter un projet dans les choisis, shadow: 30 le fait descendre.
 *
 * Pour forcer sans toucher au score : accueil: "toujours" (épinglé) ou "jamais" (exclu).
 *
 * La date du premier commit sert de date au projet quand il n'en a pas.
 * Sans réseau, le dernier résultat connu est réutilisé (cache d'une heure en dev).
 * Variable d'environnement GITHUB_TOKEN facultative (quota GitHub plus large).
 */
import fs from "node:fs";
import path from "node:path";

export interface StatsDepot {
  commits: number;
  etoiles: number;
  forks: number;
  abonnes: number;
  premierCommit?: string;
  dernierCommit?: string;
}

/** Lien GitHub découpé : dépôt + dossier éventuel */
export function lireLienGithub(url: string) {
  const m = url.match(/^https:\/\/github\.com\/([^/]+)\/([^/#?]+)(?:\/tree\/([^/]+)\/?(.*))?/);
  if (!m) return null;
  return { depot: `${m[1]}/${m[2]}`, branche: m[3], dossier: decodeURIComponent(m[4] ?? "") };
}

const CACHE = path.resolve("node_modules/.cache/scores-github.json");
const UNE_HEURE = 3600 * 1000;
type Cache = Record<string, { quand: number; stats: StatsDepot }>;

const lireCache = (): Cache => {
  try {
    return JSON.parse(fs.readFileSync(CACHE, "utf8"));
  } catch {
    return {};
  }
};

async function api(chemin: string) {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "portfolio-build" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const r = await fetch(`https://api.github.com/${chemin}`, { headers, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`GitHub ${r.status} sur ${chemin}`);
  return r;
}

/** Numéro de la dernière page dans l'en-tête Link (= nombre d'éléments quand per_page=1) */
const dernierePage = (r: Response) => Number(r.headers.get("link")?.match(/[?&]page=(\d+)>; rel="last"/)?.[1] ?? 0);

/** Clé du cache et des résultats : le lien, plus l'auteur s'il y en a un */
export const cleStats = (url: string, auteur?: string) => (auteur ? `${url}#${auteur}` : url);

async function telecharger(url: string, auteur?: string): Promise<StatsDepot> {
  const lien = lireLienGithub(url)!;
  const repo = await (await api(`repos/${lien.depot}`)).json();
  const filtre = new URLSearchParams({ per_page: "1", ...(lien.branche && { sha: lien.branche }), ...(lien.dossier && { path: lien.dossier }), ...(auteur && { author: auteur }) });
  const r = await api(`repos/${lien.depot}/commits?${filtre}`);
  const dernier = (await r.json())[0];
  const commits = dernierePage(r) || (dernier ? 1 : 0);
  let premier = dernier;
  if (commits > 1) {
    filtre.set("page", String(commits));
    premier = (await (await api(`repos/${lien.depot}/commits?${filtre}`)).json())[0];
  }
  return {
    commits,
    etoiles: repo.stargazers_count ?? 0,
    forks: repo.forks_count ?? 0,
    abonnes: repo.subscribers_count ?? 0,
    premierCommit: premier?.commit?.committer?.date,
    dernierCommit: dernier?.commit?.committer?.date,
  };
}

/** Statistiques de plusieurs liens GitHub (les autres liens sont ignorés), rangées par `cleStats`. */
export async function statsDepots(sources: { url: string; auteur?: string }[]) {
  const cache = lireCache();
  const resultats = new Map<string, StatsDepot>();
  let modifie = false;
  for (const { url, auteur } of sources.filter((s) => lireLienGithub(s.url))) {
    const cle = cleStats(url, auteur);
    if (resultats.has(cle)) continue;
    const connu = cache[cle];
    if (connu && (import.meta.env.DEV && Date.now() - connu.quand < UNE_HEURE)) {
      resultats.set(cle, connu.stats);
      continue;
    }
    try {
      const stats = await telecharger(url, auteur);
      cache[cle] = { quand: Date.now(), stats };
      resultats.set(cle, stats);
      modifie = true;
    } catch (e) {
      console.warn(`[score] ${cle} : ${(e as Error).message}${connu ? " (dernier résultat connu réutilisé)" : ""}`);
      if (connu) resultats.set(cle, connu.stats);
    }
  }
  if (modifie) {
    fs.mkdirSync(path.dirname(CACHE), { recursive: true });
    fs.writeFileSync(CACHE, JSON.stringify(cache, null, 2));
  }
  return resultats;
}

/** Poids de la note de base (total 100) et plafond du bonus de popularité */
export const POIDS = { travail: 40, recence: 30, nature: 30, popularite: 20 } as const;
/** Demi-vie de la récence, en mois */
const DEMI_VIE = 12;

/** 0 à 1 sur une échelle logarithmique : `plein` (ou plus) donne 1 */
const echelleLog = (n: number, plein: number) => Math.min(1, Math.log1p(Math.max(0, n)) / Math.log1p(plein));

/** Ce que le calcul sait d'un projet */
export interface EntreeScore {
  stats?: StatsDepot;
  /** Nombre de projets qui utilisent le même dépôt */
  partage: number;
  /** Texte source de la fiche (.astro), pour estimer le travail */
  source: string;
  images: number;
  documents: number;
  code: boolean;
  type: "projet" | "exercices";
  cadre: "etudiant" | "pro" | "perso";
  /** Date de création */
  creation: Date;
  /** Date de création du projet le plus récent (référence de la récence) */
  reference: Date;
  boost: number;
  shadow: number;
}

/** Détail du score, affiché sur /docs/score/ */
export interface DetailScore {
  /** Travail retenu, 0 à 1, et d'où il vient */
  travail: number;
  sourceTravail: "commits" | "fiche";
  /** Estimation depuis la fiche seule, 0 à 1 */
  fiche: number;
  /** Nombre de mots de la fiche */
  mots: number;
  recence: number;
  nature: number;
  /** Points de popularité (0 à POIDS.popularite) */
  popularite: number;
  /** Note de base sur 100 */
  base: number;
  boost: number;
  shadow: number;
  total: number;
}

/** Nombre de mots du texte d'une fiche (sans l'en-tête, les styles, scripts, balises et expressions) */
export function motsFiche(source: string) {
  const corps = source
    .replace(/^\s*---[\s\S]*?\n---/, "")
    .replace(/<(style|script)[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\{[^}]*\}/g, " ");
  return corps.split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length;
}

const arrondi = (n: number) => Math.round(n * 100) / 100;

/** Score d'un projet, avec son détail. */
export function calculerScore(e: EntreeScore): DetailScore {
  const mots = motsFiche(e.source);
  // Estimation depuis la fiche : texte (800 mots ≈ plein), captures (3 ≈ plein), PDF ou code montré
  const fiche = 0.7 * echelleLog(mots, 800) + (0.15 * Math.min(e.images, 3)) / 3 + 0.15 * (e.documents > 0 || e.code ? 1 : 0);
  const commits = e.stats ? echelleLog(e.stats.commits, 30) : 0;
  const travail = Math.max(commits, fiche);
  const mois = Math.max(0, (+e.reference - +e.creation) / (30.44 * 24 * 3600 * 1000));
  const recence = 0.5 ** (mois / DEMI_VIE);
  const nature = 0.6 * (e.type === "projet" ? 1 : 0.4) + 0.4 * { pro: 1, perso: 0.85, etudiant: 0.6 }[e.cadre];
  const influence = e.stats ? (3 * e.stats.etoiles + 5 * e.stats.forks + 2 * e.stats.abonnes) / Math.max(1, e.partage) : 0;
  const popularite = POIDS.popularite * echelleLog(influence, 30);
  const base = POIDS.travail * travail + POIDS.recence * recence + POIDS.nature * nature;
  return {
    travail: arrondi(travail),
    sourceTravail: e.stats && commits >= fiche ? "commits" : "fiche",
    fiche: arrondi(fiche),
    mots,
    recence: arrondi(recence),
    nature: arrondi(nature),
    popularite: Math.round(popularite),
    base: Math.round(base),
    boost: e.boost,
    shadow: e.shadow,
    total: Math.round(base + popularite + e.boost - e.shadow),
  };
}
