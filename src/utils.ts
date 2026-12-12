/** Transforme un texte en identifiant d'URL : "Bases de données" → "bases-de-donnees" */
export const slugify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** "06 21 66 62 88" → "tel:+33621666288" */
export const lienTelephone = (numero: string) => `tel:${numero.replace(/[^\d+]/g, "").replace(/^0/, "+33")}`;

/**
 * Identifiant de la personne dans les données structurées (JSON-LD).
 * Les pages y font référence comme auteur : author: { "@id": idPersonne(Astro.site) }
 */
export const idPersonne = (site: URL | undefined) => new URL("/#personne", site).href;

/**
 * Donne un id à chaque <h2> et <h3> d'un texte HTML (pour les liens « #… »)
 * et renvoie la liste des <h2>, qui sert de sommaire.
 */
export function ajouterIds(html: string) {
  const titres: { slug: string; text: string }[] = [];
  const texte = html.replace(/<h([23])(\s[^>]*)?>([\s\S]*?)<\/h\1>/g, (balise, niveau, attributs = "", contenu) => {
    if (/\sid=/.test(attributs)) return balise;
    const text = contenu.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim();
    const slug = slugify(text);
    if (niveau === "2") titres.push({ slug, text });
    return `<h${niveau} id="${slug}"${attributs}>${contenu}</h${niveau}>`;
  });
  return { html: texte, titres };
}

/**
 * Un PDF joint à un projet ou à un stage (champ `documents`), affiché par <Documents>.
 * Le fichier va dans public/documents/<id du stage ou du projet>/.
 */
export interface DocumentPdf {
  /** Titre affiché : « Rapport de stage », « Compte rendu, semaine 1 »… */
  label: string;
  /** Chemin du PDF dans public/, ex. "/documents/mon-stage/rapport.pdf" */
  href: string;
  /** Une phrase sur ce que contient le document (facultatif) */
  description?: string;
  /**
   * true = pas encore relu : visible avec npm run dev seulement, et le fichier
   * n'est pas copié dans le site publié (voir l'intégration documents-relus, astro.config.mjs)
   */
  brouillon?: boolean;
}

/** Documents à afficher : les brouillons seulement en développement */
export const documentsVisibles = (documents: DocumentPdf[] = []) => documents.filter((d) => import.meta.env.DEV || !d.brouillon);

/**
 * Meta description d'au plus `max` caractères (au-delà, Google la coupe) :
 * les morceaux sont ajoutés tant qu'ils tiennent, le premier est raccourci au mot près si besoin.
 */
export function descriptionCourte(morceaux: string[], max = 160) {
  let texte = morceaux[0];
  if (texte.length > max) return `${texte.slice(0, max - 1).replace(/\s+\S*$/, "").replace(/[\s,;:]+$/, "")}…`;
  for (const m of morceaux.slice(1)) if (texte.length + 1 + m.length <= max) texte += ` ${m}`;
  return texte;
}
