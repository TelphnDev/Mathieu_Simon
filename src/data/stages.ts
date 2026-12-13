/**
 * STAGES
 *
 * Un stage = un fichier .astro dans src/content/stages/, sur le même principe
 * que les projets : `export const infos = { … }` en haut, le texte en bas.
 * Les titres <h3> placés sous le <h2> « Missions… » forment la liste des
 * missions affichée sur la page Stages.
 */
import type { AstroComponentFactory } from "astro/runtime/server/index.js";
import type { ImageMetadata } from "astro";
import { documentsVisibles, type DocumentPdf } from "../utils";
import { verifierReferentiel, type CodeReferentiel } from "./referentiel";

/** Ce qu'on écrit dans `export const infos` d'un fichier stage. */
export interface StageInfos {
  /** Nom de l'entreprise : titre de la fiche */
  entreprise: string;
  /** Ville du lieu de stage */
  ville: string;
  /** Formation dans le cadre de laquelle le stage a eu lieu */
  cadre: string;
  /** Premier jour, au format "AAAA-MM-JJ" */
  debut: string;
  /** Dernier jour, au format "AAAA-MM-JJ" */
  fin: string;
  /** Une ou deux phrases (260 caractères maximum). */
  resume: string;
  /** Outils utilisés, affichés en pastilles */
  technologies?: string[];
  /** Site de l'entreprise */
  site?: string;
  /** true = visible avec npm run dev seulement */
  brouillon?: boolean;
  /**
   * Rapport, comptes rendus, attestation… : PDF dans public/documents/<id du stage>/.
   * Le premier est ouvert au départ. `brouillon: true` = pas encore relu, non publié.
   */
  documents?: DocumentPdf[];
  /** Compétences du référentiel du BTS SIO travaillées (stages de BTS seulement, ex. ["B1.3"]) */
  referentiel?: CodeReferentiel[];
  /** Photos ou captures, affichées en galerie (fichiers dans src/assets/stages/) */
  images?: { src: ImageMetadata; alt: string }[];
  /**
   * Points affichés sous le stage dans le CV généré, 3 au plus (facultatif).
   * Sans eux : les titres <h3> des missions. Une phrase avec le verbe et l'outil vaut mieux qu'un mot.
   */
  pointsCv?: string[];
}

export interface Stage extends Omit<Required<StageInfos>, "site" | "debut" | "fin" | "pointsCv"> {
  site?: string;
  pointsCv?: string[];
  id: string;
  url: string;
  debut: Date;
  fin: Date;
  /** Titres des missions (les <h3> sous « Missions… ») */
  missions: string[];
  /** Ce que la page Stages et le CV affichent : `pointsCv` s'il est écrit, sinon les missions (3 au plus) */
  points: string[];
  Contenu: AstroComponentFactory;
}

const fichiers = import.meta.glob<{ infos: StageInfos; default: AstroComponentFactory }>(
  "../content/stages/[^_]*.astro",
  { eager: true },
);
const sources = import.meta.glob<string>("../content/stages/[^_]*.astro", {
  eager: true,
  query: "?raw",
  import: "default",
});

/** Les <h3> qui suivent un <h2> commençant par « Missions » */
function lireMissions(source: string) {
  const partie = source.split(/<h2[^>]*>\s*Missions/i)[1]?.split(/<h2/)[0] ?? "";
  return [...partie.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => m[1].replace(/<[^>]+>/g, "").trim());
}

const tous: Stage[] = Object.entries(fichiers).map(([chemin, module]) => {
  const id = chemin.split("/").pop()!.replace(".astro", "");
  const i = module.infos;
  if (!i) throw new Error(`${chemin} : il manque « export const infos = { … } »`);
  if (i.resume.length > 260) throw new Error(`${chemin} : le résumé dépasse 260 caractères`);
  const debut = new Date(i.debut);
  const fin = new Date(i.fin);
  if (isNaN(+debut) || isNaN(+fin)) throw new Error(`${chemin} : dates au format AAAA-MM-JJ attendues`);
  const missions = lireMissions(sources[chemin] ?? "");
  return {
    technologies: [],
    brouillon: false,
    images: [],
    ...i,
    documents: documentsVisibles(i.documents),
    referentiel: verifierReferentiel(i.referentiel, chemin),
    debut,
    fin,
    id,
    url: `/stages/${id}/`,
    missions,
    points: (i.pointsCv?.length ? i.pointsCv : missions).slice(0, 3),
    Contenu: module.default,
  };
});

/** Stages publiés, du plus récent au plus ancien. */
export const stages = tous
  .filter((s) => import.meta.env.DEV || !s.brouillon)
  .sort((a, b) => b.debut.getTime() - a.debut.getTime());

const dateLongue = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const jourMois = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });
const moisAnnee = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

/** « Du 26 mai 2026 au 26 juin 2026 » */
export const periode = (s: Stage) => `Du ${dateLongue.format(s.debut)} au ${dateLongue.format(s.fin)}`.replace(/(Du|au) 1 /g, "$1 1er ");

/** « 1er juin – 3 juillet 2026 » (l'année n'est écrite qu'une fois si elle ne change pas) */
export const dates = (s: Stage) => {
  const memeAnnee = s.debut.getUTCFullYear() === s.fin.getUTCFullYear();
  const debut = (memeAnnee ? jourMois : dateLongue).format(s.debut);
  return `${debut} – ${dateLongue.format(s.fin)}`.replace(/(^|– )1 /g, "$11er ");
};

/** « Mai 2026 » */
export const mois = (s: Stage) => {
  const t = moisAnnee.format(s.debut);
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** « 5 semaines » */
export const duree = (s: Stage) => {
  const semaines = Math.max(1, Math.round((s.fin.getTime() - s.debut.getTime()) / (7 * 864e5)));
  return `${semaines} semaine${semaines > 1 ? "s" : ""}`;
};
