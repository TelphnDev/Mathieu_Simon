/**
 * /rss.xml : flux RSS 2.0 du portfolio (projets, stages, articles de veille), du plus récent
 * au plus ancien. Généré au build depuis src/content/ et src/data/ : un projet ajouté y apparaît
 * tout seul. Les brouillons n'y sont pas (ils ne sont déjà pas dans `projets` ni `stages`).
 * Annoncé dans le <head> de chaque page et en pied de page.
 */
import type { APIRoute } from "astro";
import { personne, presentation, seo } from "../data/site";
import { projets } from "../data/projets";
import { stages, periode } from "../data/stages";
import { veille } from "../data/veille";

interface Element {
  titre: string;
  lien: string;
  date: Date;
  description: string;
  categorie: string;
  /** Identifiant stable si `lien` est partagé par plusieurs éléments */
  guid?: string;
}

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const GET: APIRoute = ({ site }) => {
  const url = (chemin: string) => new URL(chemin, site).href;
  const elements: Element[] = [
    ...projets.map((p) => ({
      titre: p.titre,
      lien: url(p.url),
      date: p.date,
      description: `${p.resume} Technologies : ${p.technologies.join(", ")}.`,
      categorie: p.categorie,
    })),
    ...stages.map((s) => ({
      titre: `Stage chez ${s.entreprise}`,
      lien: url(s.url),
      date: s.fin,
      description: `${periode(s)}, ${s.ville}. ${s.resume}`,
      categorie: "Stage",
    })),
    ...veille.fil.map((a) => ({
      titre: `Veille : ${a.titre}`,
      lien: url("/veille/"),
      guid: a.url,
      date: new Date(`${a.date}T12:00:00Z`),
      description: `${a.source}. ${a.resume} Ce que j’en retiens : ${a.retenu}`,
      categorie: "Veille technologique",
    })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  const items = elements.map(
    (e) => `    <item>
      <title>${xml(e.titre)}</title>
      <link>${xml(e.lien)}</link>
      <guid isPermaLink="${e.guid ? "false" : "true"}">${xml(e.guid ?? e.lien)}</guid>
      <pubDate>${e.date.toUTCString()}</pubDate>
      <category>${xml(e.categorie)}</category>
      <description>${xml(e.description)}</description>
    </item>`,
  );

  const corps = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(personne.nomComplet)} : portfolio</title>
    <link>${url("/")}</link>
    <atom:link href="${url("/rss.xml")}" rel="self" type="application/rss+xml" />
    <description>${xml(presentation.accroche)}</description>
    <language>${seo.langue}</language>
    <lastBuildDate>${(elements[0]?.date ?? new Date()).toUTCString()}</lastBuildDate>
${items.join("\n")}
  </channel>
</rss>
`;
  return new Response(corps, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
};
