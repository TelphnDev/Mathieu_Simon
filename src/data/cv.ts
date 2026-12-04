/**
 * CV GÉNÉRÉ AUTOMATIQUEMENT
 *
 * Le CV est construit à partir de ce qui est déjà écrit sur le site :
 * site.ts (identité, accroche, recherche, langues, intérêts, engagements), parcours.ts (formations),
 * les fichiers stages (missions et outils), les 2 meilleurs projets des cadres choisis
 * (contexte, technologies, points clés) et competences.ts.
 * Les stages qui n'ont pas encore de fiche publiée sont dans `stagesSansFiche` plus bas.
 * Ajouter un stage ou un projet met donc le CV à jour tout seul (les brouillons n'y sont jamais).
 *
 * Le choix est enregistré dans cv.json par l'éditeur (npm run dev, puis /cv/editeur/) :
 * - "genere" : la page /cv/ affiche ce CV, imprimable en PDF ;
 * - "pdf"    : proposition refusée, la page /cv/ affiche public/cv.pdf comme avant.
 * `cadres` (cv.json) choisit les projets du CV : ["etudiant", "pro", "perso"] par défaut,
 * ["perso"] pour ne montrer que les projets personnels, etc. (cases à cocher dans l'éditeur).
 * Tant que `contenu` vaut null, le CV suit les pages. Dès qu'il est modifié dans
 * l'éditeur, la version modifiée est gardée telle quelle dans cv.json.
 */
import { personne, liens, presentation, cv } from "./site";
import { parcours } from "./parcours";
import { stages, mois, duree } from "./stages";
import { projetsParScore, cadres, type Cadre, type Projet } from "./projets";
import { competences } from "./competences";
import enregistre from "./cv.json";

/** Une ligne du CV : un stage, une formation, un projet, un groupe de compétences… */
export interface CvEntree {
  titre: string;
  /** Lieu, cadre ou technologies, sous le titre */
  sousTitre: string;
  periode: string;
  texte: string;
  /** Liste à puces (missions d'un stage…) */
  points: string[];
}

export interface CvSection {
  titre: string;
  /** "principale" = colonne large, "laterale" = colonne étroite */
  colonne: "principale" | "laterale";
  entrees: CvEntree[];
}

export interface CvDonnees {
  nom: string;
  titre: string;
  /** Ville, e-mail, téléphone, site, GitHub… une ligne chacun */
  contacts: string[];
  profil: string;
  /** Ce que je cherche (stage, alternance…), mis en avant sous le profil */
  recherche: string[];
  sections: CvSection[];
}

export interface CvEnregistre {
  choix: "genere" | "pdf";
  /** Version modifiée dans l'éditeur, null = le CV suit les pages */
  contenu: CvDonnees | null;
  /** Empreinte de la proposition automatique au moment de l'enregistrement */
  empreinte: string | null;
  /** Cadres des projets repris dans le CV (tous si absent) */
  cadres?: Cadre[];
}

export const cvEnregistre = enregistre as CvEnregistre;

/** Cadres retenus pour le CV, dans l'ordre de `cadres` (projets.ts) */
export const cadresCv = (Object.keys(cadres) as Cadre[]).filter((c) => !cvEnregistre.cadres || cvEnregistre.cadres.includes(c));

/** Projets du CV : épinglés puis meilleurs scores (comme l'accueil), limités aux cadres choisis */
const projetsCv = [...projetsParScore.filter((p) => p.accueil === "toujours"), ...projetsParScore.filter((p) => !p.accueil)].filter(
  (p) => !p.brouillon && cadresCv.includes(p.cadre),
);

const sansProtocole = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

const entree = (e: Partial<CvEntree> & { titre: string }): CvEntree => ({
  sousTitre: "",
  periode: "",
  texte: "",
  points: [],
  ...e,
});

/**
 * Stages sans fiche publiée sur le site (repris de mes anciens CV).
 * Dès qu'une fiche du même nom est publiée dans src/content/stages/, elle la remplace ici.
 */
const stagesSansFiche = [
  {
    entreprise: "GMA Solutions",
    ...entree({
      titre: "Stage chez GMA Solutions",
      sousTitre: "Cernay · Stage de bac pro (PFMP)",
      periode: "Mai 2025 · 5 semaines",
      points: [
        "Montage, réparation et maintenance d’ordinateurs",
        "Installation d’un réseau, configuration de switch et tests de sécurité",
        "Programmation shell et web",
      ],
    }),
  },
  // Sans date : regroupés en une entrée « Autres stages » (le CV doit tenir sur une page)
  { entreprise: "Origine Info Système", ...entree({ titre: "Stage chez Origine Info Système", points: ["Développement de jeux 3D pour le web"] }) },
  { entreprise: "Spinaly Design", ...entree({ titre: "Stage chez Spinaly Design", points: ["Développement web"] }) },
];

/** Stages sans fiche : ceux qui ont une période en entier, les autres réunis dans « Autres stages » */
function stagesAnciens() {
  const restants = stagesSansFiche.filter((e) => !aUneFiche(e.entreprise));
  const dates = restants.filter((e) => e.periode).map(({ entreprise: _, ...e }) => e);
  const autres = restants.filter((e) => !e.periode);
  if (!autres.length) return dates;
  const points = autres.map((e) => `${e.entreprise} : ${e.points.join(", ").replace(/^./, (c) => c.toLowerCase())}`);
  return [...dates, entree({ titre: "Autres stages", points })];
}

/** Texte brut des fiches projet, pour en lire les titres <h3> */
const sourcesProjets = import.meta.glob<string>("../content/projets/[^_]*.astro", { eager: true, query: "?raw", import: "default" });

/** Points clés d'un projet : `pointsCv` s'il est écrit, sinon les <h3> de sa fiche (sans « 1. »), 3 au plus */
function pointsProjet(p: Projet) {
  if (p.pointsCv?.length) return p.pointsCv.slice(0, 3);
  const source = Object.entries(sourcesProjets).find(([chemin]) => chemin.endsWith(`/${p.id}.astro`))?.[1] ?? "";
  return [...source.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)]
    .map((m) => m[1].replace(/<[^>]+>/g, "").replace(/^\s*\d+[.)]\s*/, "").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .slice(0, 3);
}

/** « Outils : WordPress, Excel, C#. » (5 au plus), ou rien */
const outils = (liste: string[]) => (liste.length ? ` Outils : ${liste.slice(0, 5).join(", ")}.` : "");

/** Les étapes du parcours qui ont déjà leur propre fiche (stage, projet) n'y sont pas répétées. */
const formations = parcours.filter((e) => !e.objectif && (!e.lien || !/^\/(stages\/|projets\/[^/]+\/)/.test(e.lien.href)));

const stagesPublies = stages.filter((s) => !s.brouillon);
const aUneFiche = (entreprise: string) => stagesPublies.some((s) => s.entreprise.toLowerCase() === entreprise.toLowerCase());

export const cvAuto: CvDonnees = {
  nom: personne.nomComplet,
  titre: cv.titre,
  contacts: [
    `${personne.ville}, ${personne.region}`,
    personne.email,
    personne.telephone,
    sansProtocole(import.meta.env.SITE ?? ""),
    ...liens.map((l) => sansProtocole(l.url)),
  ].filter(Boolean),
  profil: presentation.accroche,
  recherche: cv.recherche,
  sections: [
    {
      titre: "Expérience",
      colonne: "principale",
      entrees: [
        ...stagesPublies.map((s) =>
          entree({
            titre: `Stage chez ${s.entreprise}`,
            sousTitre: `${s.ville} · ${s.cadre}`,
            periode: `${mois(s)} · ${duree(s)}`,
            texte: s.resume + outils(s.technologies),
            points: s.missions,
          }),
        ),
        ...stagesAnciens(),
      ],
    },
    {
      titre: "Formation",
      colonne: "principale",
      entrees: formations.map((e) => entree({ titre: e.titre, sousTitre: e.lieu ?? "", periode: e.periode, texte: e.description })),
    },
    {
      titre: "Projets",
      colonne: "principale",
      entrees: projetsCv
        .slice(0, 2)
        .map((p) =>
          entree({
            titre: p.titre,
            sousTitre: `${p.cadre === "etudiant" ? p.contexte : cadres[p.cadre].long} · ${p.technologies.slice(0, 5).join(", ")}`,
            periode: String(p.date.getUTCFullYear()),
            texte: p.resume,
            points: pointsProjet(p),
          }),
        ),
    },
    {
      titre: "Compétences",
      colonne: "laterale",
      entrees: competences.map((g) => entree({ titre: g.titre, texte: g.elements.map((c) => c.nom).join(" · ") })),
    },
    { titre: "Langues", colonne: "laterale", entrees: personne.langues.length ? [entree({ titre: "", points: personne.langues })] : [] },
    { titre: "Centres d’intérêt", colonne: "laterale", entrees: personne.interets.length ? [entree({ titre: "", points: personne.interets })] : [] },
    { titre: "Engagement", colonne: "laterale", entrees: personne.engagements.length ? [entree({ titre: "", points: personne.engagements })] : [] },
  ].filter((s) => s.entrees.length > 0) as CvSection[],
};

/** Empreinte courte d'un CV : sert à savoir si les pages ont changé depuis la dernière modification. */
export function empreinte(d: CvDonnees) {
  let h = 5381;
  for (const c of JSON.stringify(d)) h = ((h << 5) + h + c.charCodeAt(0)) | 0;
  return (h >>> 0).toString(36);
}

/** Le CV affiché sur le site : la version modifiée si elle existe, sinon la proposition. */
export const cvSite: CvDonnees = cvEnregistre.contenu ? { ...cvEnregistre.contenu, recherche: cvEnregistre.contenu.recherche ?? [] } : cvAuto;

/** true = la page /cv/ affiche le CV généré, false = le PDF de public/ */
export const cvGenere = cvEnregistre.choix === "genere";

/** PDF du CV généré, fabriqué à la fin du build par scripts/cv-pdf.mjs (absent avec npm run dev) */
export const fichierCvGenere = "/cv-genere.pdf";
