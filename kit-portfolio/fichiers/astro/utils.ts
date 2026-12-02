/** Transforme un texte en identifiant d'URL : "Bases de données" → "bases-de-donnees" */
export const slugify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** "06 12 34 56 78" → "tel:+33612345678" */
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
