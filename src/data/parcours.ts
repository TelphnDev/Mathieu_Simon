/**
 * PARCOURS (du plus récent au plus ancien)
 * `periode` est un texte libre : "2026", "2023 – 2025", etc.
 * Pour ajouter une formation ou une expérience, ajouter un objet
 * en haut de la liste.
 */

export interface EtapeParcours {
  /** Période libre : "2026", "2022 – 2025", "Depuis l'enfance"… */
  periode: string;
  titre: string;
  /** Établissement, lieu ou cadre (facultatif) */
  lieu?: string;
  description: string;
  /** Lien interne ou externe facultatif */
  lien?: { label: string; href: string };
  /** true = étape à venir (formation visée) : signalée « Objectif », absente du CV */
  objectif?: boolean;
}

export const parcours: EtapeParcours[] = [
  {
    periode: "Septembre 2027",
    titre: "Licence professionnelle en alternance",
    description: "La suite que je vise après le BTS : une année de licence professionnelle, en alternance dans une entreprise.",
    objectif: true,
  },
  {
    periode: "2025 – 2027",
    titre: "BTS Services Informatiques aux Organisations (SIO), option SLAM",
    lieu: "Lycée Camille Sée, Colmar",
    description:
      "Deux ans de cours et de TP en formation initiale : développement web et mobile, bases de données, réseaux, systèmes et cybersécurité. Je suis en deuxième année.",
    lien: { label: "Voir les projets", href: "/projets/" },
  },
  {
    periode: "Juin 2026",
    titre: "Stage chez Alsace Up’ Intérim",
    lieu: "Colmar",
    description:
      "Cinq semaines : audit, vitesse et SEO du site WordPress de l’antenne de Colmar, puis un complément Excel écrit en C#.",
    lien: { label: "Lire la fiche du stage", href: "/stages/alsace-up-interim/" },
  },
  {
    periode: "Avril 2026",
    titre: "Corrections d’exercices pour ma classe",
    lieu: "GitHub",
    description:
      "Dépôt exo_cours_detaille : mes corrections de TP, expliquées et commentées, pour les camarades qui avaient du mal.",
    lien: { label: "Voir le projet", href: "/projets/exo-cours-detaille/" },
  },
  {
    periode: "Mai 2025",
    titre: "Stage chez GMA Solutions",
    lieu: "Cernay",
    description: "Cinq semaines de période en entreprise du bac pro : un script PowerShell qui repère les postes compatibles avec Windows 11, montage et réparation d’ordinateurs.",
    lien: { label: "Lire la fiche du stage", href: "/stages/gmasolution/" },
  },
  {
    periode: "Mai 2024",
    titre: "Stage chez Origin Info System",
    lieu: "Thann",
    description: "Cinq semaines de période en entreprise du bac pro : un jeu web en 3D et le diagnostic d’un ordinateur en panne.",
    lien: { label: "Lire la fiche du stage", href: "/stages/origininfosys/" },
  },
  {
    periode: "2023 – 2025",
    titre: "Bac professionnel Systèmes Numériques (SN)",
    lieu: "Lycée Charles Pointet, Thann",
    description:
      "Option Réseaux informatiques et systèmes communicants (RISC) : formation technique sur les systèmes, les équipements numériques et les réseaux.",
    lien: { label: "Voir le lycée", href: "https://lycee-charlespointet-thann.fr/" },
  },
];
