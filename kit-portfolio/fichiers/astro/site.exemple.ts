/**
 * MODÈLE de src/data/site.ts : identité, liens, menu, SEO.
 * Seo.astro, site.webmanifest.ts et llms.txt.ts lisent ces valeurs.
 * Renommez en site.ts, placez-le dans src/data/ et remplacez chaque valeur.
 */

export interface Lien {
  label: string;
  url: string;
}

export interface LienNavigation {
  label: string;
  /** Chemin interne avec le slash final, ex. "/projets/" */
  href: string;
}

export const personne = {
  prenom: "Prénom",
  nom: "Nom",
  /** Tel qu'il apparaît dans les titres et les métadonnées */
  nomComplet: "Prénom NOM",
  /** Courte description affichée sous le nom (et jobTitle du JSON-LD) */
  profil: "Étudiant en BTS SIO option SLAM",
  ville: "Colmar",
  region: "Alsace",
  pays: "France",
  /** Diplôme le plus élevé obtenu (JSON-LD hasCredential) */
  diplome: "Baccalauréat …",
  /** Vide ("") = masqué partout */
  email: "",
  /** Vide ("") = masqué partout. Écrit comme on le lit ; le lien tel: est calculé. */
  telephone: "",
};

/** Réseaux et dépôts : pied de page, contact et `sameAs` du JSON-LD */
export const liens: Lien[] = [{ label: "GitHub", url: "https://github.com/mon-compte" }];

export const presentation = {
  /** Phrase d'introduction de l'accueil (reprise dans llms.txt) */
  accroche: "Une ou deux phrases concrètes : qui, quelle formation, où, ce que je code.",
};

export const navigation: LienNavigation[] = [
  { label: "Accueil", href: "/" },
  { label: "Projets", href: "/projets/" },
  { label: "Contact", href: "/contact/" },
];

export const cv = {
  fichier: "/cv.pdf",
  nomTelechargement: "CV-Prenom-NOM.pdf",
};

export const seo = {
  nomSite: "Prénom NOM",
  /** %s est remplacé par le titre de la page */
  modeleTitre: "%s | Prénom NOM",
  /** Description de repli (140 à 160 caractères) */
  description: "Portfolio de Prénom NOM, étudiant en BTS SIO à Colmar : projets web, bases de données, réseaux, stages.",
  /** Image de partage 1200 × 630 dans public/ */
  image: "/og.png",
  imageAlt: "Prénom NOM, étudiant en BTS SIO à Colmar",
  langue: "fr",
  locale: "fr_FR",
};
