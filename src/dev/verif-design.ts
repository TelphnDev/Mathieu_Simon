/**
 * Contrôle « est-ce que ce composant suit le design du site ? ».
 *
 * Utilisé par la doc (/docs/composants/<Nom>/ et /docs/partage/). Le design du site tient dans les variables CSS
 * (tokens.scss) : un composant qui n'utilise que des var(--…) existantes prend tout seul les
 * couleurs, tailles et thèmes du site. Ce qui peut le casser :
 * - une variable utilisée sans valeur de secours et définie nulle part (rien ne s'affiche) ;
 * - une couleur écrite en dur (elle ne suit ni le thème sombre ni un changement de --accent).
 */

/** Toutes les variables CSS définies dans un texte : `--nom: valeur` (CSS, SCSS, attribut style) */
export function variablesDefinies(code: string): Set<string> {
  return new Set([...code.matchAll(/(--[\w-]+)\s*:(?!:)/g)].map((m) => m[1]));
}

export interface RapportDesign {
  /** Variables CSS utilisées par le fichier */
  utilisees: string[];
  /** Utilisées sans valeur de secours et définies nulle part */
  manquantes: string[];
  /** Couleurs écrites en dur dans les styles (hors définition d'une variable) */
  couleurs: { ligne: number; texte: string }[];
}

/**
 * Analyse un fichier (.astro, .scss, .css).
 * `definies` : les variables qui existent déjà dans le site (tokens.scss, polices, autres composants).
 */
export function verifierDesign(code: string, definies: Set<string>): RapportDesign {
  const locales = variablesDefinies(code);
  const usages = [...code.matchAll(/var\(\s*(--[\w-]+)\s*(,)?/g)].map((m) => ({ nom: m[1], secours: !!m[2] }));
  const utilisees = [...new Set(usages.map((u) => u.nom))].sort();
  const manquantes = [...new Set(usages.filter((u) => !u.secours && !definies.has(u.nom) && !locales.has(u.nom)).map((u) => u.nom))].sort();

  // Couleurs en dur : seulement dans les blocs <style> (ou tout le fichier pour du CSS / SCSS)
  const couleurs: RapportDesign["couleurs"] = [];
  const lignes = code.replace(/\r/g, "").split("\n");
  let dansStyle = !/<style[\s>]/.test(code);
  lignes.forEach((ligne, i) => {
    if (/<style[\s>]/.test(ligne)) dansStyle = true;
    if (/<\/style>/.test(ligne)) dansStyle = false;
    if (!dansStyle) return;
    const sansCommentaire = ligne.replace(/\/\/.*$|\/\*.*?\*\//g, "");
    if (/^\s*--[\w-]+\s*:/.test(sansCommentaire)) return; // définir un token avec une couleur : normal
    if (/#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch|oklab|lab|lch)\(/i.test(sansCommentaire)) {
      couleurs.push({ ligne: i + 1, texte: ligne.trim() });
    }
  });
  return { utilisees, manquantes, couleurs };
}

