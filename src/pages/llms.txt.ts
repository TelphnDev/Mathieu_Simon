/**
 * /llms.txt : résumé du site en texte simple pour les agents et assistants IA
 * (format proposé sur llmstxt.org). Généré au build depuis src/data/ et src/content/ :
 * il se met à jour tout seul quand un projet ou un stage est ajouté.
 */
import type { APIRoute } from "astro";
import { personne, presentation, navigation, liens, cv, sousPagesAPropos } from "../data/site";
import { projets, dateProjet, cadres } from "../data/projets";
import { stages, periode } from "../data/stages";
import { veille } from "../data/veille";
import { competences } from "../data/competences";
import { cvGenere, fichierCvGenere, fichierCvAts } from "../data/cv";

export const GET: APIRoute = ({ site }) => {
  const url = (chemin: string) => new URL(chemin, site).href;
  const lignes = [
    `# ${personne.nomComplet}`,
    "",
    `> ${presentation.accroche}`,
    "",
    `${personne.profil}. ${personne.ville}, ${personne.region}, ${personne.pays}. Site en français.`,
    "",
    ...(cv.recherche.length ? ["## Je recherche", ...cv.recherche.map((r) => `- ${r}`), ""] : []),
    "## Pages",
    // Les sous-pages d'À propos sont rangées sous leur entrée du menu
    ...navigation.flatMap((n) => [
      `- [${n.label}](${url(n.href)})`,
      ...(n.href === "/a_propos/" ? sousPagesAPropos.slice(1).map((s) => `  - [${s.label}](${url(s.href)}) : ${s.resume}`) : []),
    ]),
    `- [CV en PDF](${url(cvGenere ? fichierCvGenere : cv.fichier)})`,
    ...(cvGenere ? [`- [CV en PDF, version texte seul (ATS)](${url(fichierCvAts)})`] : []),
    "",
    "## Projets",
    ...projets.map(
      (p) =>
        `- [${p.titre}](${url(p.url)}) : ${p.resume} Technologies : ${p.technologies.join(", ")}. ${p.cadre === "etudiant" ? p.contexte : cadres[p.cadre].long}${p.enCours ? " (en cours)" : ""}, ${dateProjet(p)}.` +
        (p.depot ? ` Code : ${p.depot}` : ""),
    ),
    "",
    "## Stages",
    ...stages.map((s) => `- [Stage chez ${s.entreprise}](${url(s.url)}) (${s.ville}, ${periode(s).toLowerCase()}) : ${s.resume}`),
    "",
    "## Compétences",
    ...competences.map((g) => `- ${g.titre} : ${g.elements.map((e) => e.nom).join(", ")}`),
    "",
    "## Veille technologique",
    `- [${veille.titre}](${url("/veille/")}) : ${veille.problematique}`,
    "",
    "## Contact",
    ...(personne.email ? [`- E-mail : ${personne.email}`] : []),
    ...(personne.telephone ? [`- Téléphone : ${personne.telephone}${personne.noteTelephone ? ` (${personne.noteTelephone})` : ""}`] : []),
    ...liens.map((l) => `- ${l.label} : ${l.url}`),
    `- [Page contact](${url("/contact/")}) : le formulaire prépare un e-mail dans la messagerie du visiteur (outil WebMCP « preparer_email »).`,
    "",
  ];
  return new Response(lignes.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
