/**
 * INFORMATIONS PERSONNELLES, PRÉSENTATION, LIENS, SEO, MENU
 * C'est le fichier à modifier en premier. Aucun composant à toucher.
 */

/** Un lien externe (réseau social, dépôt…). */
export interface Lien {
  label: string;
  url: string;
}

/** Une entrée du menu principal. */
export interface LienNavigation {
  label: string;
  /** Chemin interne avec le slash final, ex. "/projets/" */
  href: string;
  /** true = affiché en bouton, à droite du menu (le CV) */
  bouton?: boolean;
}

export const personne = {
  prenom: "Mathieu",
  nom: "Simon",
  /** Nom complet tel qu'il apparaît dans les titres et les métadonnées */
  nomComplet: "Mathieu SIMON",
  /** Courte description affichée sous le nom */
  profil: "Développement web et systèmes numériques",
  /** Formation en cours, en quelques mots : sous le nom dans l'en-tête */
  formationCourte: "BTS SIO · option SLAM",
  ville: "Colmar",
  region: "Alsace",
  pays: "France",
  diplome: "Bac professionnel Systèmes Numériques (SN)",
  /** Adresse e-mail publique. Vide ("") = lien et formulaire masqués partout. */
  email: "mathieusimon.pro@outlook.com",
  /** Téléphone. Vide ("") = masqué partout. Écrit comme on le lit, le lien est calculé. */
  telephone: "06 21 66 62 88",
  /** Phrase affichée sous le numéro (laisser vide pour ne rien afficher) */
  noteTelephone:
    "Les appels passent par un filtrage automatique et sont enregistrés.",
  /** Centres d'intérêt, repris dans le CV généré (src/data/cv.ts) */
  interets: ["Musculation", "Powerlifting", "Diététique"],
  /** Langues et niveau, repris dans le CV généré */
  langues: ["Anglais (A2)"],
  /** Engagements, repris dans le CV généré */
  engagements: [
    "Conseil municipal des jeunes de Habsheim (2020)",
    "Conseil des jeunes de la CEA (2025)",
  ],
};

/** Liens externes (pied de page, accueil, contact, données structurées). */
export const liens: Lien[] = [
  { label: "GitHub", url: "https://github.com/TelphnDev" },
  { label: "LinkedIn", url: "https://www.linkedin.com/in/mathieu-simon-17262a389/" },
];

/**
 * Présentation.
 * - `accroche` : la phrase d'introduction de la page d'accueil.
 * - `paragraphes` : le texte complet de la page Parcours.
 */
export const presentation = {
  accroche:
    "Je suis en deuxième année de BTS SIO, option SLAM, à Colmar, après un bac pro Systèmes Numériques. Je code surtout des applications web en PHP et MySQL, et mes TP sont publiés sur GitHub avec leur code commenté.",
  paragraphes: [
    "J’ai choisi mes formations pour faire de l’informatique. Mon bac pro Systèmes Numériques (SN) m’a donné une base technique sur les systèmes, les équipements numériques et les réseaux. Je suis maintenant en deuxième année de BTS SIO, option SLAM, au lycée Camille Sée à Colmar. Après le BTS, je vise une licence professionnelle en alternance.",
    "C’est le développement qui m’attire le plus. Mes travaux pratiques sont sur GitHub : deux applications web en PHP et MySQL, un modèle de base de données et des exercices Python, dans un dépôt où j’explique mes corrections aux camarades qui en ont besoin. Je commente beaucoup mon code, pour m’y retrouver plus tard et pour que d’autres puissent le relire.",
    "En juin 2026, j’ai fait mon stage de première année chez Alsace Up’ Intérim : le site WordPress de l’antenne de Colmar, puis un complément Excel en C#.",
    "J’ai construit ce portfolio moi-même, avec Astro, TypeScript et SCSS.",
    "En dehors de l’informatique, je fais de la musculation et du powerlifting, et je m’intéresse à la diététique.",
  ],
};

/** Sous-pages de « À propos », dans l'ordre de leur menu (pastilles sous le titre). */
export const sousPagesAPropos: (LienNavigation & { resume: string })[] = [
  { label: "Présentation", href: "/a_propos/", resume: "Qui je suis, ma formation et ce qui m’attire dans l’informatique." },
  { label: "Parcours", href: "/a_propos/parcours/", resume: "Mes formations, mon stage de BTS et la suite que je vise, de la plus récente à la plus ancienne." },
  { label: "En dehors des cours", href: "/a_propos/engagements/", resume: "Mes engagements de jeune citoyen, les langues que je parle et mes centres d’intérêt." },
  { label: "Ce portfolio", href: "/a_propos/portfolio/", resume: "Comment j’ai construit ce site : Astro, TypeScript, SCSS, tests automatiques et mise en ligne." },
];

/**
 * Menu principal (ordre d'affichage). Le nom en haut à gauche renvoie à l'accueil,
 * le plan du site en pied de page ajoute « Accueil ».
 */
export const navigation: LienNavigation[] = [
  { label: "À propos", href: "/a_propos/" },
  { label: "Projets", href: "/projets/" },
  { label: "Stages", href: "/stage/" },
  { label: "Compétences", href: "/competences/" },
  { label: "Veille", href: "/veille/" },
  { label: "Contact", href: "/contact/" },
  { label: "CV", href: "/cv/", bouton: true },
];

/**
 * CV. Par défaut, il est généré depuis les données du site (src/data/cv.ts, choix "genere"
 * dans src/data/cv.json). `fichier` ne sert qu'en mode "pdf" : un PDF déposé dans public/cv.pdf.
 */
export const cv = {
  fichier: "/cv.pdf",
  /** Nom proposé lors du téléchargement */
  nomTelechargement: "CV-Mathieu-SIMON.pdf",
  /** Titre sous le nom, dans le CV généré (et intitulé dans les données structurées) */
  titre: "Étudiant en BTS SIO option SLAM",
  /** Ce que je cherche, affiché en tête du CV généré (liste vide = rien) */
  recherche: ["Alternance pour une licence professionnelle, à partir de septembre 2027"],
};

/**
 * Valeurs SEO par défaut. Chaque page définit son propre titre et sa
 * description ; ces valeurs servent de repli et de modèle.
 */
export const seo = {
  /** Nom du site (Open Graph, manifeste) */
  nomSite: "Mathieu SIMON",
  /** Modèle de titre : %s est remplacé par le titre de la page */
  modeleTitre: "%s | Mathieu SIMON",
  /** Titre de l'accueil (environ 55 caractères au plus) : nom, métier visé, formation et ville,
   *  les mots qu'un recruteur de la région tape dans un moteur de recherche */
  titreAccueil: "Mathieu SIMON, développement web en BTS SIO à Colmar",
  description:
    "Portfolio de Mathieu SIMON, en BTS SIO option SLAM à Colmar : applications web PHP et MySQL, mobile avec Ionic, bases de données, réseaux et cybersécurité.",
  /** Image de partage (1200 × 630) placée dans public/ */
  image: "/og.png",
  imageAlt: "Mathieu SIMON, développement web et systèmes numériques, Colmar",
  langue: "fr",
  locale: "fr_FR",
};
