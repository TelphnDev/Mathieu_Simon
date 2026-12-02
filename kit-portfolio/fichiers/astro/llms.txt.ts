/**
 * /llms.txt : résumé du site en Markdown pour les assistants IA (format llmstxt.org).
 * À placer dans src/pages/. Généré au build depuis src/data/site.ts.
 * Ajoutez vos listes (projets, stages, compétences) en important leurs modules, sur le
 * modèle de la section « Pages » : une ligne « - [titre](url) : résumé » par élément.
 */
import type { APIRoute } from "astro";
import { personne, presentation, navigation, liens, cv } from "../data/site";

export const GET: APIRoute = ({ site }) => {
  const url = (chemin: string) => new URL(chemin, site).href;
  const lignes = [
    `# ${personne.nomComplet}`,
    "",
    `> ${presentation.accroche}`,
    "",
    `${personne.profil}. ${personne.ville}, ${personne.region}, ${personne.pays}. Site en français.`,
    "",
    "## Pages",
    ...navigation.map((n) => `- [${n.label}](${url(n.href)})`),
    `- [CV en PDF](${url(cv.fichier)})`,
    "",
    "## Contact",
    ...(personne.email ? [`- E-mail : ${personne.email}`] : []),
    ...liens.map((l) => `- ${l.label} : ${l.url}`),
    "",
  ];
  return new Response(lignes.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
