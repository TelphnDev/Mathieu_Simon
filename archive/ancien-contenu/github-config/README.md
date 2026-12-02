# Kit de documentation de composants (Astro / Svelte)

Pages de doc internes, même design que le site (variables de `commun.scss`, thème clair/sombre automatique).

## Installation

Copie dans ton projet en gardant l'arborescence :

```
src/components/doc/        ← tout le kit (tu peux déplacer le dossier, seuls les imports changent)
src/pages/list.astro       ← remplace ton list.astro (utilise <DocIndex />)
src/pages/composante/scrollreveal.astro   ← ta doc ScrollReveal portée sur le kit (exemple complet)
src/pages/composante/guide.astro          ← le guide : comment utiliser chaque composant du kit (page de doc du kit lui-même)
src/pages/composante/_guide-snippets.ts   ← les extraits de code affichés par le guide (ignoré par la liste)
src/data/doc-devlog/*.json                ← un devlog par page (versions, dates, changements)
.github/workflows/deploy-pages.yml        ← publication sur GitHub Pages
astro.config.example.mjs                  ← réglages site/base pour GitHub Pages
```

Puis ouvre `src/components/doc/docConfig.ts` : dossier des pages (`composante`), adresse de la liste (`/list`), libellés.
Aucun autre fichier de config : la liste et la barre latérale se construisent en lisant les `<DocPage …>` de chaque page.

## Créer une nouvelle page de doc

Un fichier dans `src/pages/composante/` :

```astro
---
import DocPage from "../../components/doc/DocPage.astro";
import DocSection from "../../components/doc/DocSection.astro";
import DocExample from "../../components/doc/DocExample.astro";
import MonComposant from "../../components/MonComposant.svelte";
---

<DocPage
  title="MonComposant"
  description="Ce que fait le composant, en une phrase."
  category="Formulaires"
  framework="svelte"
  status="beta"
  order={2}
  source="src/components/MonComposant.svelte"
  importLine='import MonComposant from "../components/MonComposant.svelte";'
>
  <DocSection id="exemple" title="Exemple">
    <DocExample id="base">
      <MonComposant client:load label="Salut" />
    </DocExample>
  </DocSection>
</DocPage>
```

Règle importante : `title`, `description`, `category`, `status`, `framework` et `order` doivent être écrits avec des guillemets
(`title="…"`, `order={2}`), pas avec des expressions calculées : la liste et la barre latérale les lisent dans le texte du fichier.
Évite les accents graves (`) dans la `description` de `<DocPage>` (elle sert aussi de texte brut sur les cartes).

## Les composants

| Composant | Rôle |
|---|---|
| `DocPage` | Coque de page : Layout du site, barre latérale toujours visible, en-tête, fiche (fichier + import), précédent/suivant |
| `DocChangelog` | Devlog d'un composant, lu dans `src/data/doc-devlog/<page>.json` (donne aussi la version, la date et le nombre de mises à jour) |
| `DocSidebar` | Liste déroulante « Aller à une page », catégories repliables, sommaire de la page courante. Menu sur mobile |
| `DocIndex` | Page de liste : cartes par catégorie principale, recherche, filtres cumulables (catégorie, langage, version) et tris (nom, nombre de mises à jour, date) |
| `DocSection` | Section avec ancre (`level={3}` pour une sous-section). Alimente le sommaire |
| `DocProps` | Tableau de props groupé et filtrable, colonnes personnalisables (`columns`), valeurs cliquables (`options`). `[[nomDeProp]]` = lien vers sa ligne |
| `DocExample` | Aperçu vivant + code **extrait automatiquement** du source de la page. Onglets (`variants`, `script`), surlignage (`highlight`, `mark`), bouton `trigger` pour les ScrollReveal manual |
| `DocCode` | Bloc de code coloré avec bouton « Copier » et surlignage (`highlight`, `mark`) |
| `DocCallout` | Encadré `note`, `tip`, `warning`, `danger` |

### DocProps

```ts
const props: DocProp[] = [
  { group: "Base", name: "delay", type: "number", default: "0", description: "Délai en `ms`. Voir [[duration]].", example: "delay={300}" },
];
```
Marche aussi pour des événements, slots ou variables CSS (`nameLabel="Variable"`, `idPrefix="css-"`).

### DocExample

- `id` : sert à retrouver le code dans le fichier. Sans `id` (ou avec `code="…"`), il faut fournir le code à la main.
- `replay` : bouton « Rejouer » pour les animations ScrollReveal.
- `layout="row" | "center"`, `minHeight="240px"`, `open={false}` (code replié), `lang="svelte"`.

Pour un snippet long dans `DocCode`, déclare-le dans le frontmatter (`const snippet = `…``) et évite d'y écrire une ligne `---`
(Astro la prendrait pour la fin du frontmatter).

## Remarques

- Le kit n'utilise pas les balises `<header>`, `<nav>`, `<main>` : `commun.scss` les stylise globalement.
- Les pages restent publiques si quelqu'un connaît l'adresse. Pour les masquer vraiment : ajoute `Disallow: /composante/` et `Disallow: /list` dans `public/robots.txt`,
  une balise `<meta name="robots" content="noindex">` dans ton Layout, et pour les exclure de la version en ligne, ne génère ces routes qu'en dev (`import.meta.env.DEV`) via une intégration Astro.
- La barre latérale se construit à partir des fichiers `.astro` du dossier (pas des `.md`/`.mdx`). `index.astro` et les fichiers commençant par `_` sont ignorés.

## Catégories, versions, sous-dossiers, GitHub Pages

- `category="Animation, Interaction"` : la première est la catégorie principale (rangement de la liste), les autres sont des catégories secondaires (barre latérale et filtre).
- Version, dernière mise à jour et nombre de mises à jour viennent du devlog `src/data/doc-devlog/<chemin de la page>.json`.
- Les pages et les composants peuvent être dans des sous-dossiers : ça ne change pas les catégories.
- GitHub Pages : renseigne `site` et `base` dans `astro.config.mjs` (voir `astro.config.example.mjs`), copie le workflow, puis Settings > Pages > Source : GitHub Actions. La doc devient alors publique.
