/**
 * RÉFÉRENTIEL DU BTS SIO (option SLAM) : blocs et compétences.
 * Un projet ou un stage s'y rattache par son champ `referentiel` (ex. ["B2.1", "B2.3"]) ;
 * la page Compétences et la fiche technique de chaque fiche en sont tirées.
 * Pour rattacher un projet : ajouter le code dans `infos.referentiel` de son fichier.
 */

export const blocs = [
  {
    code: "B1",
    titre: "Bloc 1 : support et mise à disposition de services informatiques",
    competences: [
      { code: "B1.1", intitule: "Gérer le patrimoine informatique" },
      { code: "B1.2", intitule: "Répondre aux incidents et aux demandes d’assistance et d’évolution" },
      { code: "B1.3", intitule: "Développer la présence en ligne de l’organisation" },
      { code: "B1.4", intitule: "Travailler en mode projet" },
      { code: "B1.5", intitule: "Mettre à disposition des utilisateurs un service informatique" },
      { code: "B1.6", intitule: "Organiser son développement professionnel" },
    ],
  },
  {
    code: "B2",
    titre: "Bloc 2 : conception et développement d’applications (option SLAM)",
    competences: [
      { code: "B2.1", intitule: "Concevoir et développer une solution applicative" },
      { code: "B2.2", intitule: "Assurer la maintenance corrective ou évolutive d’une solution applicative" },
      { code: "B2.3", intitule: "Gérer les données" },
    ],
  },
  {
    code: "B3",
    titre: "Bloc 3 : cybersécurité des services informatiques",
    competences: [
      { code: "B3.1", intitule: "Protéger les données à caractère personnel" },
      { code: "B3.2", intitule: "Préserver l’identité numérique de l’organisation" },
      { code: "B3.3", intitule: "Sécuriser les équipements et les usages des utilisateurs" },
      { code: "B3.4", intitule: "Garantir la disponibilité, l’intégrité et la confidentialité des services et des données" },
      { code: "B3.5", intitule: "Assurer la cybersécurité d’une solution applicative et de son développement" },
    ],
  },
] as const;

/** Code d'une compétence du référentiel : "B1.1" … "B3.5" */
export type CodeReferentiel = (typeof blocs)[number]["competences"][number]["code"];

const intitules = new Map<string, string>(blocs.flatMap((b) => b.competences.map((c) => [c.code, c.intitule])));

/** Intitulé d'une compétence (« Gérer les données ») */
export const intituleCompetence = (code: CodeReferentiel) => intitules.get(code)!;

/** Vérifie les codes écrits dans un fichier projet ou stage (faute de frappe = build en erreur) */
export function verifierReferentiel(codes: string[] = [], chemin: string): CodeReferentiel[] {
  for (const c of codes) if (!intitules.has(c)) throw new Error(`${chemin} : compétence du référentiel inconnue « ${c} » (B1.1 à B3.5)`);
  return [...new Set(codes)].sort() as CodeReferentiel[];
}
