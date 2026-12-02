/**
 * SCORE DES PROJETS
 *
 * Calculé au build à partir du lien `depot` de chaque projet (GitHub uniquement) :
 *
 *   score = (commits + 3 × étoiles + 5 × forks + 2 × abonnés) × multiplicateur
 *
 * - commits : ceux qui touchent le dossier du projet (ou tout le dépôt), et seulement
 *   ceux du compte `auteur` quand il est renseigné (dépôt d'équipe) ;
 * - étoiles, forks, abonnés : l'« influence » du dépôt. Quand plusieurs projets
 *   partagent un même dépôt (dossiers de exo_cours_detaille), elle est divisée
 *   entre eux pour ne pas compter plusieurs fois les mêmes étoiles ;
 * - multiplicateur : réglé à la main dans chaque fichier projet (1 par défaut) ;
 * - bonus (dans le fichier projet) : points ajoutés ensuite, négatifs pour faire descendre.
 *
 * Pour forcer la page d'accueil sans toucher au score : accueil: "toujours" ou "jamais".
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

/** Calcule le score de chaque projet. `partage` = nombre de projets qui utilisent ce dépôt. */
export function calculerScore(stats: StatsDepot | undefined, partage: number, multiplicateur: number) {
  if (!stats) return 0;
  const influence = (3 * stats.etoiles + 5 * stats.forks + 2 * stats.abonnes) / Math.max(1, partage);
  return Math.round((stats.commits + influence) * multiplicateur);
}
