/**
 * Dev log : quand un composant ou un fichier a changé, et pourquoi.
 *
 * Affiché sur /docs/devlog/ (rangé par catégorie) et dans la partie « Historique » de la page
 * de chaque fichier. S'écrit à la main : copier un bloc en haut de la liste et le remplir.
 * Le plus récent en premier.
 *
 * `fichiers` accepte le nom d'un composant ("Terme"), un nom de fichier ("global.scss")
 * ou un chemin depuis la racine ("src/data/glossaire.ts").
 * Les commits git de chaque fichier sont ajoutés tout seuls : ici, on écrit le POURQUOI.
 */

/** Catégories du journal, dans l'ordre d'affichage, avec leur nom affiché */
export const categoriesDevlog = {
  ajout: "Ajout",
  update: "Update",
  patch: "Patch",
  refonte: "Refonte",
  suppression: "Suppression",
  import: "Import",
} as const;

/** État du fichier après ce changement, avec son nom affiché */
export const statutsDevlog = {
  latest: "Latest",
  stable: "Stable",
  beta: "Bêta",
  experimental: "Expérimental",
  deprecated: "Deprecated",
} as const;

export interface EntreeDevlog {
  /** Date du changement, "AAAA-MM-JJ" */
  date: string;
  /** Composants ou fichiers concernés */
  fichiers: string[];
  /**
   * ajout (nouveau fichier ou fonction), update (amélioration), patch (correction de bug),
   * refonte (réécrit en grande partie), suppression, import (fichier venu d'un autre dépôt)
   */
  categorie: keyof typeof categoriesDevlog;
  /**
   * État des fichiers après ce changement (facultatif) : latest (dernière version, à jour),
   * stable, beta (marche mais peut encore changer), experimental, deprecated (à ne plus utiliser).
   * Le statut de l'entrée la plus récente d'un fichier s'affiche sur sa page.
   */
  statut?: keyof typeof statutsDevlog;
  /** Ce qui a changé, en une phrase */
  quoi: string;
  /** Pourquoi : le problème réglé ou le besoin */
  pourquoi: string;
}

export const devlog: EntreeDevlog[] = [
  {
    date: "2026-12-04",
    fichiers: ["astro.config.mjs", "tests/e2e.mjs"],
    categorie: "ajout",
    statut: "latest",
    quoi: "Content Security Policy en <meta> sur toutes les pages : scripts limités au site et aux empreintes calculées par Astro.",
    pourquoi: "Un script injecté dans une page ne doit pas pouvoir s’exécuter ; GitHub Pages ne permet pas d’en-têtes HTTP.",
  },
  {
    date: "2026-12-04",
    fichiers: ["src/data/code.ts", "scripts/verify-dist.mjs"],
    categorie: "patch",
    statut: "stable",
    quoi: "Les mots de passe écrits en dur dans le code des TP sont remplacés par ******** dans l’explorateur.",
    pourquoi: "La fiche Conduite Auto affichait le mot de passe MySQL d’un TP.",
  },
  {
    date: "2026-12-04",
    fichiers: ["src/data/competences.ts", "src/pages/competences.astro"],
    categorie: "ajout",
    statut: "beta",
    quoi: "Niveau de chaque compétence calculé à partir des projets et des stages, avec la règle affichée et une vue par niveau.",
    pourquoi: "PHP et Flutter avaient la même présentation alors que l’un a sept preuves et l’autre aucune.",
  },
  {
    date: "2026-12-04",
    fichiers: ["ProjectRow", "src/pages/stage.astro", "src/pages/projets/[slug].astro"],
    categorie: "refonte",
    statut: "latest",
    quoi: "Projets et stages en registres (lignes séparées par des filets) ; ProjectRow remplace ProjectCard.",
    pourquoi: "Des cartes sur chaque élément donnaient l’allure d’un modèle de site et allongeaient la liste.",
  },
  {
    date: "2026-12-04",
    fichiers: ["PageHeader"],
    categorie: "refonte",
    statut: "stable",
    quoi: "Titre d’un seul ton et plus petit, surtitre facultatif ; la prop accent est supprimée.",
    pourquoi: "Toutes les pages avaient le même titre géant en deux tons, souvent répété par le surtitre.",
  },
  {
    date: "2026-12-04",
    fichiers: ["CvDocument", "CvAts"],
    categorie: "update",
    statut: "stable",
    quoi: "Police variable du site à l’écran, police statique seulement à l’impression.",
    pourquoi: "La page CV chargeait cinq fichiers de police qui ne servent qu’au PDF.",
  },
  {
    date: "2026-12-02",
    fichiers: ["Fiche"],
    categorie: "patch",
    statut: "stable",
    quoi: "Le texte reste dans la grande colonne et le sommaire s’affiche dès un seul titre.",
    pourquoi: "Sur les fiches à un seul <h2> (jeux JavaScript, PHP objet…), il n’y avait pas de sommaire et le texte se serrait dans la petite colonne.",
  },
  {
    date: "2026-12-02",
    fichiers: [".github/workflows/verification.yml", ".github/workflows/deploy.yml"],
    categorie: "update",
    statut: "latest",
    quoi: "Après une vérification réussie d’une branche, une pull request vers main s’ouvre toute seule.",
    pourquoi: "Proposer chaque branche vérifiée à la fusion, que je fais moi-même.",
  },
  {
    date: "2026-12-02",
    fichiers: ["src/pages/index.astro", "src/pages/contact.astro"],
    categorie: "ajout",
    statut: "stable",
    quoi: "« Je recherche » (cv.recherche) affiché sur l’accueil et la page contact.",
    pourquoi: "L’information n’était que dans le CV.",
  },
  {
    date: "2026-12-02",
    fichiers: ["ExplorateurCode", "src/data/code.ts", "src/pages/projets/[slug].astro"],
    categorie: "ajout",
    statut: "beta",
    quoi: "Explorateur de code sur les fiches projet : arborescence, code coloré au build, notes par fichier et par lignes.",
    pourquoi: "Montrer le code des projets sur le site public, depuis GitHub, GitLab ou un dossier local.",
  },
  {
    date: "2026-12-02",
    fichiers: ["Terme", "TechList", "src/data/glossaire.ts"],
    categorie: "update",
    statut: "stable",
    quoi: "Les pastilles de technologies affichent leur définition en infobulle (variante pastille de Terme).",
    pourquoi: "Infotermes sur les badges, comme dans l'ancienne version du site.",
  },
  {
    date: "2026-12-02",
    fichiers: ["src/data/cv.ts", "src/pages/cv.astro", "scripts/cv-pdf.mjs", "PdfViewer"],
    categorie: "update",
    statut: "stable",
    quoi: "CV plus détaillé, PDF fabriqué au build et téléchargé directement, barre du lecteur PDF sur une ligne sur téléphone.",
    pourquoi: "Le bouton ouvrait la fenêtre d'impression, et la barre du lecteur prenait deux lignes sur mobile.",
  },
  {
    date: "2026-12-02",
    fichiers: ["src/pages/rss.xml.ts", "scripts/partage.mjs"],
    categorie: "ajout",
    statut: "latest",
    quoi: "Flux RSS (projets, stages, veille) et doc Markdown jointe aux composants exportés ou importés.",
    pourquoi: "Suivre le portfolio dans un lecteur RSS ; un composant partagé doit arriver avec son mode d'emploi.",
  },
  {
    date: "2026-12-02",
    fichiers: ["src/styles/global.scss"],
    categorie: "patch",
    statut: "stable",
    quoi: "Barre de progression et apparition des blocs écrites avec les propriétés animation-* séparées.",
    pourquoi: "En production, Lightning CSS fusionnait animation et animation-timeline en un raccourci refusé par Chrome : la barre restait pleine.",
  },
  {
    date: "2026-12-02",
    fichiers: ["src/scripts/prefetch-fichiers.ts", "astro.config.mjs"],
    categorie: "update",
    statut: "latest",
    quoi: "Préchargement des pages limité à 10 par page visitée, le clic passant toujours.",
    pourquoi: "Avec prefetchAll et le pré-rendu de Chrome, survoler le menu et les cartes chargeait des dizaines de pages.",
  },
  {
    date: "2026-12-02",
    fichiers: [".github/workflows/verification.yml", ".github/workflows/deploy.yml"],
    categorie: "ajout",
    statut: "latest",
    quoi: "Vérification sur toutes les branches et les pull requests, réutilisée par le déploiement de main.",
    pourquoi: "Pouvoir exiger le check « Vérification » avant de fusionner dans main (ruleset GitHub).",
  },
  {
    date: "2026-12-02",
    fichiers: ["src/components/PdfViewer.astro"],
    categorie: "update",
    quoi: "Le lecteur.",
    pourquoi: "Bug d'affichage.",
  },
];
