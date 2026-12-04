/**
 * PROJETS
 *
 * Un projet = un fichier .astro dans src/content/projets/.
 * Le haut du fichier exporte ses infos (`export const infos = { … }`),
 * le bas contient le texte de la fiche en HTML.
 * Le nom du fichier devient l'adresse : transcite.astro → /projets/transcite/.
 * Les fichiers qui commencent par « _ » sont ignorés (ex. _modele.astro).
 */
import type { ImageMetadata } from "astro";
import type { AstroComponentFactory } from "astro/runtime/server/index.js";
import { statsDepots, calculerScore, lireLienGithub, cleStats, type StatsDepot } from "./score";
import type { CodeInfos } from "./code";
import { idPersonne } from "../utils";

/** Catégories, dans l'ordre d'affichage de la page Projets. */
export const categories = [
  "Développement web",
  "Développement mobile",
  "Bases de données",
  "Programmation",
  "Réseaux et systèmes",
  "Cybersécurité",
] as const;
/** Une des valeurs de `categories` */
export type Categorie = (typeof categories)[number];

/** Cadres d'un projet, dans l'ordre des filtres, avec leur libellé. */
export const cadres = {
  etudiant: { court: "Étudiant", long: "Projet étudiant", detail: "Scolaire (BTS SIO)" },
  pro: { court: "Pro", long: "Projet professionnel", detail: "Professionnel" },
  perso: { court: "Perso", long: "Projet personnel", detail: "Projet personnel" },
} as const;
export type Cadre = keyof typeof cadres;

/** Ce qu'on écrit dans `export const infos` d'un fichier projet. */
export interface ProjetInfos {
  /** Nom du projet : titre de la fiche et de la carte. */
  titre: string;
  /** Une phrase qui dit ce que c'est (220 caractères maximum). */
  resume: string;
  /** Outils et langages, affichés en pastilles ; servent aussi à relier le projet aux compétences. */
  technologies: string[];
  /** Une des catégories ci-dessus : range le projet sur la page Projets. */
  categorie: Categorie;
  /** "projet" = application complète, "exercices" = série d'exercices de cours. */
  type?: "projet" | "exercices";
  /**
   * "etudiant" = fait en cours (BTS SIO), "pro" = fait pour une entreprise (stage, travail),
   * "perso" = fait de moi-même ("etudiant" par défaut). Sert aussi au filtre /projets/?cadre=…
   */
  cadre?: Cadre;
  /** true = projet pas encore terminé : badge « En cours » sur la carte et la fiche. */
  enCours?: boolean;
  /** Où et comment il a été fait (« BTS SIO 2, bloc 1 »), affiché dans les chiffres clés. */
  contexte: string;
  /** Année, utilisée seulement si aucune date plus précise n'est connue. */
  annee: number;
  /**
   * Date précise : "AAAA-MM" ou "AAAA-MM-JJ" (facultatif).
   * Sans elle : date du premier commit du dépôt, sinon 1er janvier de annee.
   */
  date?: string;
  /**
   * Début, pour une série étalée dans le temps : "AAAA-MM" ou "AAAA-MM-JJ" (facultatif).
   * Affiché « septembre 2025 – mai 2026 » ; `date` est alors la fin.
   */
  debut?: string;
  /** Ordre dans une même catégorie, le plus petit en premier (100 par défaut). */
  ordre?: number;
  /** Lien vers le code source. Un lien GitHub sert aussi à calculer le score. */
  depot?: string;
  /** Dépôt d'équipe : ne compter que les commits de ce compte GitHub (ex. "TelphnDev"). */
  auteur?: string;
  /** Multiplie le score calculé depuis le dépôt (1 par défaut, voir src/data/score.ts). */
  multiplicateur?: number;
  /** Points ajoutés (ou retirés si négatif) au score, après le multiplicateur (0 par défaut). */
  bonus?: number;
  /**
   * Place sur la page d'accueil, quel que soit le score :
   * "toujours" = épinglé dans les projets choisis, "jamais" = jamais affiché sur l'accueil.
   */
  accueil?: "toujours" | "jamais";
  /** Visible avec `npm run dev` seulement. */
  brouillon?: boolean;
  /** Captures : la première sert de couverture. */
  images?: { src: ImageMetadata; alt: string }[];
  /** PDF placés dans public/, affichés avec le lecteur du site. */
  documents?: { label: string; href: string }[];
  /**
   * Points clés affichés sous le projet dans le CV généré, 3 au plus (facultatif).
   * Sans eux : les titres <h3> de la fiche.
   */
  pointsCv?: string[];
  /**
   * Explorateur de code affiché sur la fiche (facultatif) : arborescence, code coloré et notes.
   * Source GitHub, GitLab ou dossier local : voir src/data/code.ts.
   */
  code?: CodeInfos;
}

/** Jusqu'où une date est connue */
export type Precision = "jour" | "mois" | "annee";

export interface Projet extends Required<Omit<ProjetInfos, "depot" | "auteur" | "date" | "debut" | "accueil" | "pointsCv" | "code">> {
  pointsCv?: string[];
  code?: CodeInfos;
  depot?: string;
  /** Début d'une série (voir ProjetInfos.debut) */
  debut?: { date: Date; precision: Precision };
  /** Précision de `date` : le jour, le mois, ou seulement l'année */
  precision: Precision;
  accueil?: "toujours" | "jamais";
  auteur?: string;
  /** Date précise (date, sinon premier commit, sinon 1er janvier de annee) */
  date: Date;
  /** Score (voir src/data/score.ts) */
  score: number;
  /** Chiffres GitHub qui ont servi au score */
  stats?: StatsDepot;
  /** Nom du fichier, sans .astro */
  id: string;
  url: string;
  /** Le texte de la fiche */
  Contenu: AstroComponentFactory;
}

const precisionDe = (texte: string): Precision => (texte.length >= 10 ? "jour" : texte.length >= 7 ? "mois" : "annee");

const formats = {
  jour: new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
  mois: new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }),
  annee: new Intl.DateTimeFormat("fr-FR", { year: "numeric", timeZone: "UTC" }),
};
const formatsCourts = {
  jour: new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }),
  mois: new Intl.DateTimeFormat("fr-FR", { month: "short", year: "numeric", timeZone: "UTC" }),
  annee: formats.annee,
};
/** « 1er » au lieu de « 1 » devant le mois */
const premier = (texte: string) => texte.replace(/^1 /, "1er ");
const ecrire = (d: Date, p: Precision, court: boolean) => premier((court ? formatsCourts : formats)[p].format(d));

/**
 * Date d'un projet, aussi précise que possible :
 * « 24 novembre 2026 », « octobre 2026 », « 2026 », ou une période « septembre 2025 – mai 2026 ».
 * `court` abrège les mois (« 24 nov. 2026 ») pour les cartes.
 */
export function dateProjet(p: Projet, court = false) {
  const fin = ecrire(p.date, p.precision, court);
  if (!p.debut) return fin;
  // Même année : elle n'est écrite qu'à la fin (« 29 oct. – 4 nov. 2026 »)
  const { date, precision } = p.debut;
  const memeAnnee = date.getUTCFullYear() === p.date.getUTCFullYear() && precision !== "annee";
  const debut = memeAnnee
    ? premier(new Intl.DateTimeFormat("fr-FR", { ...(precision === "jour" && { day: "numeric" }), month: court ? "short" : "long", timeZone: "UTC" }).format(date))
    : ecrire(date, precision, court);
  return `${debut} – ${fin}`;
}

/** Date ISO pour l'attribut datetime de <time> (« 2026-11-24 », « 2026-11 » ou « 2026 ») */
export const dateIso = (d: Date, p: Precision) => d.toISOString().slice(0, p === "jour" ? 10 : p === "mois" ? 7 : 4);

const fichiers = import.meta.glob<{ infos: ProjetInfos; default: AstroComponentFactory }>(
  "../content/projets/[^_]*.astro",
  { eager: true },
);

const entrees = Object.entries(fichiers);
const sources = entrees.flatMap(([, m]) => (m.infos?.depot ? [{ url: m.infos.depot, auteur: m.infos.auteur }] : []));
const liens = sources.map((s) => s.url);
const stats = await statsDepots(sources);
/** Nombre de projets par dépôt GitHub, pour partager son influence */
const parDepot = new Map<string, number>();
for (const u of liens) {
  const d = lireLienGithub(u)?.depot;
  if (d) parDepot.set(d, (parDepot.get(d) ?? 0) + 1);
}

const tous: Projet[] = entrees.map(([chemin, module]) => {
  const id = chemin.split("/").pop()!.replace(".astro", "");
  const i = module.infos;
  if (!i) throw new Error(`${chemin} : il manque « export const infos = { … } »`);
  if (i.resume.length > 220) throw new Error(`${chemin} : le résumé dépasse 220 caractères`);
  const s = i.depot ? stats.get(cleStats(i.depot, i.auteur)) : undefined;
  const date = new Date(i.date ?? s?.premierCommit ?? `${i.annee}-01-01`);
  if (isNaN(+date)) throw new Error(`${chemin} : date au format "AAAA-MM" ou "AAAA-MM-JJ" attendue`);
  const precision: Precision = i.date ? precisionDe(i.date) : s?.premierCommit ? "jour" : "annee";
  const debut = i.debut ? { date: new Date(i.debut), precision: precisionDe(i.debut) } : undefined;
  if (debut && isNaN(+debut.date)) throw new Error(`${chemin} : debut au format "AAAA-MM" ou "AAAA-MM-JJ" attendu`);
  if (!categories.includes(i.categorie)) throw new Error(`${chemin} : catégorie inconnue « ${i.categorie} »`);
  if (i.cadre && !(i.cadre in cadres)) throw new Error(`${chemin} : cadre « ${i.cadre} » inconnu (${Object.keys(cadres).join(", ")})`);
  return {
    type: "projet",
    cadre: "etudiant",
    enCours: false,
    ordre: 100,
    brouillon: false,
    images: [],
    documents: [],
    multiplicateur: 1,
    bonus: 0,
    ...i,
    date,
    debut,
    precision,
    stats: s,
    score: calculerScore(s, parDepot.get(lireLienGithub(i.depot ?? "")?.depot ?? "") ?? 1, i.multiplicateur ?? 1) + (i.bonus ?? 0),
    id,
    url: `/projets/${id}/`,
    Contenu: module.default,
  };
});

/** Projets publiés (les brouillons seulement en dev), triés par catégorie puis par ordre. */
export const projets = tous
  .filter((p) => import.meta.env.DEV || !p.brouillon)
  .sort(
    (a, b) =>
      categories.indexOf(a.categorie) - categories.indexOf(b.categorie) ||
      a.ordre - b.ordre ||
      a.titre.localeCompare(b.titre, "fr"),
  );

/** Projets regroupés par catégorie (catégories vides retirées). */
export const projetsParCategorie = categories
  .map((categorie) => ({ categorie, items: projets.filter((p) => p.categorie === categorie) }))
  .filter((g) => g.items.length > 0);

/** Un badge de projet : classe = suffixe de .badge--… (global.scss), href = liste filtrée */
export interface BadgeProjet {
  texte: string;
  classe: string;
  href?: string;
  titre?: string;
}

/** Badges d'un projet, dans le même ordre sur la carte et sur la fiche */
export const badgesProjet = (p: Projet): BadgeProjet[] => [
  ...(p.enCours ? [{ texte: "En cours", classe: "cours", href: "/projets/?etat=en-cours", titre: "Voir les projets en cours" }] : []),
  { texte: cadres[p.cadre].long, classe: p.cadre, href: `/projets/?cadre=${p.cadre}`, titre: `Voir tous les projets « ${cadres[p.cadre].court} »` },
  ...(p.type === "exercices"
    ? [{ texte: "Série d’exercices", classe: "exercices", href: "/projets/?type=exercices", titre: "Voir toutes les séries d’exercices" }]
    : []),
  ...(p.brouillon ? [{ texte: "Brouillon", classe: "exercices" }] : []),
];

/** Projets du meilleur score au plus faible. */
export const projetsParScore = [...projets].sort((a, b) => b.score - a.score || a.titre.localeCompare(b.titre, "fr"));

/**
 * Les quatre projets de la page d'accueil : d'abord ceux marqués accueil: "toujours",
 * puis les meilleurs scores, sans ceux marqués accueil: "jamais".
 */
export const projetsEnAvant = [
  ...projetsParScore.filter((p) => p.accueil === "toujours"),
  ...projetsParScore.filter((p) => !p.accueil),
].slice(0, 4);

/**
 * Données structurées d'un projet : SoftwareSourceCode quand du code est publié,
 * CreativeWork sinon (MOOC, maquettes, inventaire… ne sont pas des logiciels).
 */
export const schemaProjet = (p: Projet, site: URL | undefined) => {
  const code = Boolean(p.depot || p.code);
  return {
    "@type": code ? "SoftwareSourceCode" : "CreativeWork",
    name: p.titre,
    description: p.resume,
    url: new URL(p.url, site).href,
    dateCreated: dateIso(p.debut?.date ?? p.date, p.debut?.precision ?? p.precision),
    ...(code ? { programmingLanguage: p.technologies } : { keywords: p.technologies.join(", ") }),
    ...(p.depot ? { codeRepository: p.depot } : {}),
    creativeWorkStatus: p.enCours ? "En cours" : "Terminé",
    inLanguage: "fr",
    author: { "@id": idPersonne(site) },
  };
};
