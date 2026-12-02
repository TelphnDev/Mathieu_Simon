/**
 * MODÈLE de src/data/glossaire.ts : définitions des infobulles <Terme>.
 * Une définition = une ou deux phrases simples, pour un lecteur qui ne fait pas d'informatique.
 * Un mot utilisé dans <Terme> mais absent d'ici bloque le build avec un message clair.
 */
export const glossaire: Record<string, string> = {
  API: "Programme qui répond à d’autres programmes en échangeant des données, souvent au format JSON.",
  SQL: "Langage pour interroger et modifier une base de données.",
  GLPI: "Logiciel libre de gestion de parc informatique et de tickets d’assistance.",
};

/** Définition d'un mot, insensible à la casse. */
export const definition = (mot: string) => {
  const cle = Object.keys(glossaire).find((k) => k.toLowerCase() === mot.trim().toLowerCase());
  return cle ? glossaire[cle] : undefined;
};

let compteur = 0;
/**
 * Identifiant unique de bulle pour <Terme>. Le compteur vit dans ce module, pas dans le composant
 * (son code est relancé à chaque mot) : les identifiants restent les mêmes d'un build à l'autre.
 */
export const idTerme = () => `terme-${++compteur}`;
