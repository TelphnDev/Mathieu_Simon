/**
 * COMPÉTENCES
 * Pas de pourcentage ni de niveau : chaque compétence dit ce que j'en ai fait,
 * et la page Compétences ajoute toute seule les liens vers les stages et les projets qui
 * l'utilisent (ceux dont la liste `technologies` contient son nom).
 *
 * Pour en ajouter une : une ligne { nom, contexte } dans le groupe voulu.
 * Si le nom diffère de celui écrit dans les projets, indiquez-le dans `techno`.
 */
import { projets, type Projet } from "./projets";
import { stages } from "./stages";

export interface Competence {
  nom: string;
  /** Ce que j'en ai fait, en quelques mots */
  contexte: string;
  /** Nom(s) de la technologie dans les fichiers projet, s'il diffère de `nom` */
  techno?: string | string[];
}

export interface GroupeCompetences {
  titre: string;
  /** Phrase courte qui explique le groupe */
  description: string;
  elements: Competence[];
}

export const competences: GroupeCompetences[] = [
  {
    titre: "Développement web",
    description: "Pages dynamiques reliées à une base de données, et API.",
    elements: [
      { nom: "PHP", contexte: "Pages qui lisent et modifient une base MySQL, puis une API JSON protégée par des tokens JWT" },
      { nom: "HTML et CSS", techno: ["HTML", "CSS"], contexte: "Mon CV, un site fait à trois, mes applications et ce portfolio" },
      { nom: "Responsive", techno: ["Media queries", "Flexbox", "Grid"], contexte: "Pages qui s’adaptent au téléphone, aussi pendant mon stage" },
      { nom: "Bootstrap 5", contexte: "Mise en page des applications PHP" },
      { nom: "Formulaires et sessions", techno: "Sessions PHP", contexte: "Ajout de commentaires, inscription d’élèves, confirmation de suppression" },
      { nom: "JavaScript", contexte: "Classe Personne, jeux Pong et Pac-Man, page qui appelle mon API" },
      { nom: "SEO et UI / UX", techno: ["SEO", "UI / UX", "WordPress"], contexte: "Référencement et ergonomie d’une page, puis du site WordPress de mon stage" },
    ],
  },
  {
    titre: "Développement mobile",
    description: "Applications pour téléphone, en équipe et seul.",
    elements: [
      { nom: "Ionic et Angular", techno: ["Ionic", "Angular"], contexte: "TP d’initiation, puis ma part du projet du Festival du livre" },
      { nom: "TypeScript", contexte: "Composants, services et modèles Angular" },
      { nom: "Flutter", techno: ["Flutter", "Dart"], contexte: "TLTool, mon application personnelle avec une base SQLite" },
    ],
  },
  {
    titre: "Bases de données",
    description: "De la conception du modèle aux requêtes.",
    elements: [
      { nom: "SQL", contexte: "Requêtes de lecture, d’agrégation (GROUP BY, COUNT) et d’insertion" },
      { nom: "MySQL", contexte: "Bases des applications web, réutilisées par l’application C#" },
      { nom: "PDO", contexte: "Connexion de PHP à la base, requêtes préparées contre l’injection SQL" },
      { nom: "Modélisation (MCD, MLD)", techno: ["MCD", "MLD"], contexte: "Modèles construits à partir d’un cahier des charges, rétroconception" },
    ],
  },
  {
    titre: "Programmation",
    description: "Programmation objet dans plusieurs langages.",
    elements: [
      { nom: "C#", contexte: "Programmes en console, application Windows reliée à MySQL, complément Excel en stage" },
      { nom: "Programmation objet", techno: "POO", contexte: "Classes, constructeurs et accesseurs en JavaScript, Java, TypeScript et PHP" },
      { nom: "Java", contexte: "Jeu en 2D à partir d’images fournies" },
      { nom: "Python", contexte: "Conditions, boucles, listes, dictionnaires, fonctions" },
      { nom: "PowerShell", contexte: "Script pour automatiser la configuration des postes de travail" },
    ],
  },
  {
    titre: "Réseaux et systèmes",
    description: "Le bloc 1 du BTS SIO : du matériel au parc informatique.",
    elements: [
      { nom: "Adressage IP", techno: ["Adressage IP", "DHCP", "DNS"], contexte: "Masques, sous-réseaux, serveur DHCP et DNS, réseau segmenté noté" },
      { nom: "Packet Tracer et Wireshark", techno: ["Packet Tracer", "Wireshark"], contexte: "Simulation de réseaux, routage, capture de trames" },
      { nom: "Linux et PowerShell", techno: ["Linux", "PowerShell"], contexte: "Processus, grep, enchaînement de commandes, droits sudo" },
      { nom: "Gestion de parc", techno: ["GLPI", "OCS Inventory"], contexte: "Inventaire automatique, groupes, habilitations, tickets" },
      { nom: "Architecture des ordinateurs", techno: ["Logisim", "Dauphin"], contexte: "Portes logiques, additionneurs, registres, langage machine" },
    ],
  },
  {
    titre: "Cybersécurité",
    description: "Comprendre les failles pour les corriger.",
    elements: [
      { nom: "Sécurité web", techno: ["JWT", "Injection SQL", "HTTP"], contexte: "Mots de passe hachés, tokens JWT, XSS et injection SQL corrigées dans mon API" },
      { nom: "Challenges", techno: ["Root-Me", "CTF"], contexte: "Onze challenges Root-Me, un CTF, des épreuves du FCSC" },
      { nom: "Bonnes pratiques", techno: ["ANSSI", "sudo"], contexte: "MOOC de l’ANSSI, délégation des droits d’administration" },
    ],
  },
  {
    titre: "Outils",
    description: "Ce que j’utilise pour travailler et publier.",
    elements: [
      { nom: "Git et GitHub", techno: ["Git", "GitHub", "GitHub Actions"], contexte: "Mes corrections pour la classe, branches et pull requests, compilation automatique" },
      { nom: "Looping", contexte: "Modélisation de données" },
      { nom: "uv", contexte: "Gestion d’un projet Python" },
      { nom: "Astro, TypeScript, SCSS", contexte: "Technologies de ce portfolio" },
    ],
  },
  {
    titre: "Hardware",
    description: "Montage, réparation et diagnostic de postes de travail.",
    elements: [
      { nom: "Montage et réparation", contexte: "Assemblage d’ordinateurs Desktop, remplacement de composants défectueux" },
      { nom: "Diagnostic", contexte: "Tests de composants, recherche de panne, remplacement ou réparation" },
    ],
  }
];

const noms = (c: Competence) => [c.techno ?? c.nom].flat().map((x) => x.toLowerCase());
const utilise = (c: Competence, technologies: string[]) => technologies.some((t) => noms(c).includes(t.toLowerCase()));

/** Projets dont la liste `technologies` contient cette compétence */
export const projetsDe = (c: Competence): Projet[] => projets.filter((p) => utilise(c, p.technologies));

/** Ce qui prouve une compétence : les stages d'abord (expérience en entreprise), puis les projets */
export const preuvesDe = (c: Competence) => [
  ...stages.filter((s) => utilise(c, s.technologies)).map((s) => ({ titre: s.entreprise, url: s.url, stage: true })),
  ...projetsDe(c).map((p) => ({ titre: p.titre, url: p.url, stage: false })),
];