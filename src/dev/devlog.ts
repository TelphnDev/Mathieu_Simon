/**
 * Dev log : quand un composant ou un fichier a changé, et pourquoi.
 *
 * Affiché sur /docs/devlog/ et dans la partie « Historique » de la page de chaque fichier.
 * S'écrit à la main : copier un bloc en haut de la liste et le remplir. Le plus récent en premier.
 *
 * `fichiers` accepte le nom d'un composant ("Terme"), un nom de fichier ("global.scss")
 * ou un chemin depuis la racine ("src/data/glossaire.ts").
 * Les commits git de chaque fichier sont ajoutés tout seuls : ici, on écrit le POURQUOI.
 */

export interface EntreeDevlog {
  /** Date du changement, "AAAA-MM-JJ" */
  date: string;
  /** Composants ou fichiers concernés */
  fichiers: string[];
  /** ajout, modification, correction, suppression, import (fichier venu de GitHub) */
  type: "ajout" | "modification" | "correction" | "suppression" | "import";
  /** Ce qui a changé, en une phrase */
  quoi: string;
  /** Pourquoi : le problème réglé ou le besoin */
  pourquoi: string;
}

export const devlog: EntreeDevlog[] = [
  {
    date: "2026-12-02",
    fichiers: ["src/components/PdfViewer.astro"],
    type: "modification",
    quoi: "le lecteur",
    pourquoi: "bug affichage",
  },
];
