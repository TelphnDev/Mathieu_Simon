# Guide de maintenance du portfolio

Ce guide explique comment modifier le site sans connaître toute son architecture.
**Règle d'or : le contenu se modifie dans `src/content/` (projets, stages) et `src/data/` (le reste), jamais dans les composants.**

Pour comprendre le code lui-même (fichier `.astro`, pages `[slug].astro`, chemin d'une fiche,
fichiers de style, SEO, messages d'erreur) : lancez `npm run dev` et ouvrez
**http://localhost:4321/docs/comprendre/**.

---

## 1. Comment le site est organisé

```
src/
├── content/              ← LES PROJETS ET LES STAGES (un fichier .astro chacun)
│   ├── projets/          transcite.astro, cas-momi.astro… + _modele.astro (à copier)
│   └── stages/           alsace-up-interim.astro + _modele.astro (à copier)
├── data/                 ← LE RESTE DU CONTENU
│   ├── site.ts           identité, présentation, liens, SEO, menu, CV
│   ├── projets.ts        catégories + lecture et tri des fichiers projet
│   ├── stages.ts         lecture et tri des fichiers stage, calcul des dates
│   ├── veille.ts         tous les textes de la veille technologique
│   ├── competences.ts    les compétences par groupe
│   └── parcours.ts       la chronologie (page À propos › Parcours)
├── pages/                une page = un fichier = une adresse
│   ├── index.astro       /             accueil
│   ├── a_propos/         /a_propos/…   présentation, parcours, engagements, ce portfolio
│   │                     (menu des sous-pages : sousPagesAPropos dans site.ts)
│   ├── cv.astro          /cv/          CV généré (mise en page et version ATS) ou public/cv.pdf
│   ├── stage.astro       /stage/       liste des stages
│   ├── stages/[slug].astro  /stages/<fichier>/   apparence de TOUTES les fiches stage
│   ├── projets/index.astro  /projets/            liste des projets
│   ├── projets/[slug].astro /projets/<fichier>/  apparence de TOUTES les fiches projet
│   ├── competences.astro, veille.astro, contact.astro, 404.astro
│   └── robots.txt.ts, site.webmanifest.ts
├── layouts/Layout.astro  gabarit commun (head, en-tête, pied de page)
├── components/           les briques d'affichage
│   ├── Header.astro      en-tête collant + menu mobile + bouton de thème
│   ├── Footer.astro      appel au contact + liens + mentions
│   ├── Seo.astro         toutes les balises <head> SEO + JSON-LD
│   ├── PageHeader.astro  titre des pages intérieures
│   ├── Section.astro     section « intitulé à gauche, contenu à droite »
│   ├── ProjectRow.astro  ligne d'un projet dans un registre (accueil, page Projets)
│   ├── Fiche.astro       mise en page « étude de cas » des fiches projet et stage
│   ├── PdfViewer.astro   lecteur PDF (pdf.js), mobile et accessible
│   ├── Documents.astro   PDF d'une fiche : un lecteur, ou une liste dépliable s'il y en a plusieurs
│   ├── Galerie.astro     captures / photos d'une fiche + visionneuse (clavier, glissement, taille réelle)
│   ├── ExternalLink.astro lien vers un autre site (nouvel onglet)
│   ├── TechList.astro    technologies en pastilles ou « PHP / MySQL »
│   ├── Terme.astro       mot expliqué par une infobulle (définitions : data/glossaire.ts)
│   ├── ExplorateurCode.astro  code source d'un projet, coloré et annoté
│   └── CvDocument.astro, CvAts.astro  le CV mis en page et sa version ATS
├── scripts/prefetch-fichiers.ts  préchargement des PDF, images… au survol
├── styles/
│   ├── tokens.scss       couleurs, tailles, espacements (thèmes clair et sombre)
│   ├── _breakpoints.scss points de rupture
│   └── global.scss       styles communs (grille, boutons, pastilles, prose…)
├── dev/docs.astro        documentation (/docs), visible seulement en développement
└── utils.ts              petites fonctions partagées
public/                   fichiers copiés tels quels : favicon, og.png, CNAME,
│                          documents/<fiche>/*.pdf (rapports, sujets…)
src/assets/projets/<fiche>/, src/assets/stages/<fiche>/   captures (converties en WebP au build)
scripts/                  vérification du build, serveur de test, images
tests/e2e.mjs             tests dans un vrai navigateur
archive/                  ancien contenu retiré du site (non publié)
```

Le site est **100 % statique** : `npm run build` produit des fichiers HTML dans `dist/`,
sans serveur ni base de données. Le JavaScript envoyé aux visiteurs sert au bouton
de thème, au menu mobile, au formulaire de contact, à la page 404 (afficher l'adresse
demandée), au préchargement des liens, aux filtres de la page Projets, aux infobulles, à
l'explorateur de code, au lecteur PDF et aux onglets du CV. Sans JavaScript, le contenu reste lisible.
L'architecture complète est décrite dans [docs/TECHNIQUE.md](docs/TECHNIQUE.md).

L'éditeur (VS Code) vérifie vos données grâce aux types écrits en haut de chaque fichier de
`src/data/` : un champ oublié ou mal orthographié est souligné en rouge.

---

## 2. Lancer le projet

Prérequis : [Node.js](https://nodejs.org) version 26.14 ou plus, et Google Chrome (ou Microsoft
Edge) pour les tests et la fabrication des PDF du CV.

```powershell
npm install
```

```powershell
npm run dev
```

Le site est alors disponible sur http://localhost:4321. Chaque modification est visible
immédiatement.

En développement uniquement, **http://localhost:4321/docs/** documente tout le site, avec une
sous-page par sujet (menu à gauche) :

- `/docs/recettes/` : les modifications courantes pas à pas (projet, stage, compétence, mot du
  glossaire, couleur, page du menu, redirection, publication) ;
- `/docs/architecture/` : le chemin des données et ce que contient chaque dossier ;
- `/docs/reglages/`, `/docs/configuration/`, `/docs/javascript/`, `/docs/tests/` : valeurs de
  `site.ts`, réglages d’Astro et redirections, chaque script envoyé aux visiteurs, liste des tests et
  étapes du déploiement ;
- `/docs/composants/<Nom>/` : une page par composant (rôle, exemple, paramètres avec type, valeur
  par défaut et rôle, slots, aperçu en direct, fichiers qui l’utilisent, code source numéroté) ;
- `/docs/fichiers/…` : une page par fichier de `src/` (types et leurs champs, fonctions exportées,
  qui l’utilise, ce qu’il utilise, code) ;
- `/docs/projets/`, `/docs/score/`, `/docs/stages/`, `/docs/competences/`, `/docs/glossaire/` :
  champs à remplir, détail du score, liens compétences ↔ projets, définitions des infobulles ;
- `/docs/tokens/`, `/docs/pages/`, `/docs/guide/` : design tokens, adresses du site, ce guide.

Le code qui lit tout cela est dans `src/dev/docs-lecture.ts`. **Chaque sous-page est un fichier de
`src/dev/pages/`** du même nom que son adresse (`/docs/score/` = `src/dev/pages/score.astro`) ;
`src/dev/docs.astro` ne fait que le cadre (menu, fil d’Ariane). Pour ajouter une page, copiez
`src/dev/pages/_modele.astro` : elle entre seule dans le menu. Les aperçus des composants sont dans
`src/dev/apercus.astro`.

**Dev log** : après avoir modifié un composant ou un fichier, notez à la main ce qui a changé et
pourquoi : un bloc `{ date, fichiers, type, quoi, pourquoi }` en haut de la liste de
`src/dev/devlog.ts` (modèle sur `/docs/devlog/`). Tout est visible sur `/docs/devlog/` et dans la
partie « Historique » de la page de chaque fichier, avec ses commits git.

**Exporter / importer des composants** (détails sur `/docs/partage/`) :

| Je veux… | Commande |
|---|---|
| donner un ou plusieurs composants | `npm run exporter -- Terme Fiche` (ou `--tous`) → affiche 2 lignes à envoyer |
| donner sans passer par GitHub | `npm run exporter -- Terme --dossier export-composants` → dossier à zipper |
| récupérer un composant d’un autre dépôt | `npm run importer -- proprietaire/depot/src/components/X.astro` |
| récupérer tout un dossier | `npm run importer -- proprietaire/depot/src/components/` |
| mettre à jour ce que j’ai importé | `npm run importer` |

Un composant importé arrive avec ce qu’il importe, et les variables CSS qui manquent ici (clair et
sombre) sont écrites dans `src/styles/variables-importees.css`, branché tout seul dans le layout.
Le terminal dit ce qui reste à faire (`npm install …`, classes à styler). Un fichier que vous avez déjà
n’est jamais remplacé, vos retouches sont gardées. Dépôt privé : `GITHUB_TOKEN` ou `gh auth login`.

Elle est lue **directement dans le code** : un composant ajouté dans `src/components/` y apparaît
tout seul. Pour que sa fiche soit complète, mettez un commentaire `/** … */` en haut du fichier
(avec une ligne d’exemple qui commence par `<`) et un commentaire au-dessus de chaque paramètre
de `interface Props`. Le mode d’emploi détaillé est sur la page elle-même.

Elle n’est **pas générée** par `npm run build` : elle n’existe pas sur le site en ligne.

---

## 3. Modifier mes informations personnelles

Fichier : **`src/data/site.ts`**, objet `personne`.

- `nomComplet`, `prenom`, `nom`, `ville`, `region`, `diplome`, `profil`.
- `email` : adresse affichée sur la page Contact et dans le pied de page ; elle active aussi
  le formulaire de contact. Vide (`""`) = masquée partout.
- `telephone` : écrit comme on le lit (`"06 21 66 62 88"`), le lien d'appel `tel:+33…` est
  calculé tout seul. `noteTelephone` : la phrase affichée dessous (filtrage, enregistrement).

Les réseaux sociaux sont dans `liens` :

```ts
export const liens: Lien[] = [
  { label: "GitHub", url: "https://github.com/TelphnDev" },
  { label: "LinkedIn", url: "https://www.linkedin.com/in/…" }, // exemple
];
```

Ils apparaissent automatiquement dans le pied de page et dans les données structurées.

---

## 4. Modifier ma présentation

Fichier : **`src/data/site.ts`**, objet `presentation`.

- `accroche` : le paragraphe sous le nom, sur l'accueil.
- `paragraphes` : le texte de la page À propos (un élément de la liste = un paragraphe).

---

## 5. Ajouter, modifier ou supprimer un projet

**Un projet = un fichier `.astro`** dans `src/content/projets/`. Le nom du fichier devient
l'adresse : `cas-momi.astro` → `/projets/cas-momi/`.

Le fichier a deux parties :

- **en haut**, entre les deux lignes `---`, les infos du projet (`export const infos = { … }`) :
  elles servent aux listes de projets, au tri et à l'en-tête de la fiche ;
- **en bas**, le texte de la fiche, en HTML. Chaque `<h2>` apparaît dans le sommaire
  « Sur cette page ». On peut y mettre n'importe quel composant du site.

```astro
---
import type { ProjetInfos } from "../../data/projets";
import capture from "../../assets/projets/capture.png";

export const infos: ProjetInfos = {
  titre: "Mon projet",
  resume: "Une phrase qui dit ce que c'est.",
  technologies: ["PHP", "MySQL"],
  categorie: "Développement web", // voir src/data/projets.ts
  contexte: "Travaux pratiques",
  annee: 2026,
  date: "2026-03",                 // facultatif : mois ou jour précis, affiché dans les listes
  debut: "2025-09",                // facultatif : début d’une série (période « sept. 2025 – mars 2026 »)
  type: "projet",                  // facultatif : "projet" | "exercices"
  cadre: "personnel",              // facultatif : "scolaire" (défaut) | "personnel"
  ordre: 3,                        // facultatif : ordre dans la catégorie
  depot: "https://github.com/…",   // facultatif (sert aussi au score)
  boost: 20,                       // facultatif : points ajoutés au score (fait monter le projet)
  shadow: 20,                      // facultatif : points retirés au score (fait descendre le projet)
  accueil: "toujours",             // facultatif : "toujours" = épinglé sur l'accueil, "jamais" = exclu
  brouillon: true,                 // facultatif : visible avec npm run dev seulement
  images: [{ src: capture, alt: "Ce que montre la capture" }], // facultatif
  documents: [{ label: "Sujet", href: "/documents/mon-projet/sujet.pdf" }], // facultatif
  referentiel: ["B2.1", "B2.3"],   // facultatif : compétences du BTS SIO travaillées (src/data/referentiel.ts)
  titreSeo: "Mon projet, application web PHP", // facultatif : titre de l'onglet et de Google si `titre` est trop court
};
---

<h2>Présentation</h2>
<p>Ce que j'ai fait…</p>

<h2>Fonctionnalités</h2>
<ul>
  <li>Ce que fait le programme</li>
</ul>
```

**Ajouter** : copiez `src/content/projets/_modele.astro`, renommez la copie (`mon-projet.astro`,
sans espace ni accent) et remplissez-la.

- Un champ oublié ou mal écrit est **souligné en rouge** dans VS Code. Une catégorie inconnue
  ou un résumé trop long affiche une erreur claire dans le terminal.
- **Captures** : placez l'image dans `src/assets/projets/<nom de la fiche>/` (noms en minuscules
  avec tirets : `liste-eleves.png`) et importez-la en haut du fichier.
  Astro la convertit en WebP à plusieurs tailles. La première image sert de couverture.
- **Documents PDF** (rapport, comptes rendus, attestation, sujet…) : placez le fichier dans
  `public/documents/<nom de la fiche>/` et ajoutez une ligne dans `documents`. Un seul document
  s'affiche directement dans le lecteur ; à partir de deux, une liste dépliable (un ouvert à la fois,
  nombre de pages et poids lus au build). Même chose pour les stages.
  Un document secondaire (compte rendu hebdomadaire, par exemple) prend `annexe: true` : il passe
  dans une section « Annexes » repliée, sous le document principal.
- **Référentiel BTS SIO** : `referentiel` liste les codes des compétences travaillées (`B1.1` à
  `B1.6`, `B2.1` à `B2.3`, `B3.1` à `B3.5`, intitulés dans `src/data/referentiel.ts`). Ils
  s'affichent dans la fiche technique et alimentent le tableau « Référentiel du BTS SIO » de la
  page Compétences. Un code inconnu arrête le build. Même champ pour les stages.
- **Technologies dans la liste** : la page Projets en montre 5 par projet ; les autres sont
  regroupées dans une pastille « +n » (prop `max` de `TechList`).
  Tant qu'un document n'est pas relu, mettez `brouillon: true` : il n'apparaît qu'avec
  `npm run dev` et son fichier est retiré du site publié (intégration `documents-relus`).
  Un .odt ou .docx se convertit en PDF avec LibreOffice :
  `soffice --headless --convert-to pdf --outdir public/documents/<fiche> fichier.odt`.
- **Mots techniques** : `<Terme>mot</Terme>` affiche la définition de `src/data/glossaire.ts`.
  Pour un lien « Pour aller plus loin », ajoutez l'adresse de la documentation officielle dans
  `sources` (même fichier). Pas de page interne par technologie : la page Compétences joue ce rôle.
- **Tri** : la page Projets (`src/pages/projets/index.astro`) range les projets par catégorie,
  puis par `ordre`.
- **Accueil** : les 4 « Projets choisis » sont les meilleurs scores. Pour forcer : `accueil: "toujours"`
  (épinglé, passe devant les scores) ou `accueil: "jamais"` (jamais sur l'accueil). Le score n'est
  pas affiché dans les listes, seulement sur `/docs` et dans les chiffres clés des fiches.
- **Score** (sur 100, calculé au build) : 40 points pour le travail (commits du dossier GitHub,
  ou, sans dépôt, une estimation tirée de la fiche : longueur du texte, captures, PDF, code
  montré), 30 pour la récence (date de création, divisée par deux tous les 12 mois), 30 pour la
  nature (projet complet, pro ou perso), plus jusqu'à 20 points de popularité GitHub (étoiles,
  forks, abonnés). On ajoute ensuite `boost` et on retire `shadow`. La formule est en haut de
  `src/data/score.ts`, le détail par projet sur `/docs/score/` (en dev). Sans connexion, le dernier
  résultat GitHub connu est réutilisé. Pour un quota GitHub plus large, définissez la variable
  d’environnement `GITHUB_TOKEN`.
- **Explorateur de code** : avec le champ `code`, la fiche affiche une partie « Code source » :
  l'arborescence des fichiers, le code coloré et vos notes (une phrase par fichier, et/ou une
  note sous des lignes précises : `lignes: { "12-18": "…" }`). `source` est un lien GitHub ou
  GitLab (dépôt ou dossier) ou un dossier de ce projet (`"archive/projets_code/transcite"`).
  Pour GitHub et GitLab, chaque fichier et chaque note a un lien « Voir sur GitHub » vers le
  fichier exact. Le code est téléchargé au build ; sans réseau, la dernière version est réutilisée.
  Exemple complet dans `src/content/projets/transcite.astro`, explications en haut de `src/data/code.ts`.
  Un mot de passe écrit en dur dans un fichier (`$mdp = '…'`, `password: "…"`) est remplacé par
  `********` à l'affichage ; `npm run verify` échoue si l'un d'eux apparaît en clair.
- **CV** : `pointsCv` (3 au plus) choisit les points affichés sous le projet dans le CV généré ;
  sans lui, ce sont les `<h3>` de la fiche.
- **Catégories** : liste `categories` de `src/data/projets.ts`, dans l'ordre d'affichage.
- **Apparence** des fiches : `src/pages/projets/[slug].astro` (s'applique à toutes les fiches).
- **Supprimer** : effacez le fichier. **Masquer temporairement** : `brouillon: true`.

> Ne décrivez que ce qui existe réellement dans le code publié.

---

## 6. Ajouter une compétence

Fichier : **`src/data/competences.ts`**. Ajoutez une ligne dans le groupe voulu :

```ts
{ nom: "JavaScript", contexte: "Validation de formulaires côté navigateur" },
```

- `contexte` dit **ce que vous en avez fait**, en quelques mots.
- Les liens vers les projets s’ajoutent **tout seuls** : la page Compétences cherche les projets
  dont la liste `technologies` contient ce nom. Si le nom est écrit autrement dans les projets,
  ajoutez `techno: "Nom dans les projets"`.
- Pour créer un groupe, copiez un bloc `{ titre, description, elements }`.

Il n’y a volontairement ni pourcentage ni jauge. Le **niveau** affiché se calcule à partir des preuves :

| Niveau | Règle |
| --- | --- |
| Utilisé souvent | au moins 4 stages ou travaux, dont au moins un stage ou une application complète |
| Utilisé en projet | au moins un stage ou une application complète (`type: "projet"`) |
| Pratiqué en TP | seulement des séries d’exercices (`type: "exercices"`) |
| En cours d’apprentissage | seulement des travaux marqués `enCours: true` |
| Sans projet publié | aucun projet ni stage ne l’utilise encore |

Pour le fixer vous-même : `niveau: "apprentissage"` (ou `"maitrise"`, `"souvent"`, `"projet"`, `"tp"`,
`"sans-preuve"`). « Maîtrisé » n’apparaît que si vous l’écrivez : réservez-le à ce que vous pouvez montrer.
Une preuve qui n’est ni un projet ni un stage (une page du site, par exemple) s’ajoute avec
`liens: [{ titre: "Ce portfolio", url: "/a_propos/portfolio/" }]`.

---

## 7. Modifier mon parcours

Fichier : **`src/data/parcours.ts`**. Les étapes vont **de la plus récente à la plus ancienne**.

```ts
{
  periode: "2026 – 2028",
  titre: "Nom de la formation",
  lieu: "Établissement, ville",          // facultatif
  description: "Une ou deux phrases.",
  lien: { label: "Voir", href: "/projets/" }, // facultatif
},
```

---

## 7 bis. Stages, veille, CV et contact

- **Stages** : un fichier `.astro` par stage dans `src/content/stages/` (copiez
  `_modele.astro`), sur le même principe que les projets. Dates au format `"AAAA-MM-JJ"`
  (`debut`, `fin`) : la période et la durée sont calculées automatiquement. La page Stages et le
  CV affichent `pointsCv` (3 phrases au plus, verbe et outil) ; sans lui, les `<h3>` placés sous le
  `<h2>Missions réalisées</h2>`.
  Un rapport ou une attestation en PDF peut être ajouté avec `documents`.
  Apparence : `src/pages/stages/[slug].astro`.
- **Veille** : tous les textes sont dans `src/data/veille.ts`. Pour ajouter un article lu,
  ajoutez une entrée **en haut** de `fil` (date, source, titre, lien, résumé, ce que vous en
  retenez) : la période, le compteur et la liste des sources se mettent à jour tout seuls.
  Pensez à faire évoluer la synthèse quand un article change votre avis.
- **CV** : deux possibilités, choisies dans l'éditeur (`npm run dev`, puis `/cv/editeur/`) :
  - CV généré depuis les pages du site (`src/data/cv.ts`) : à la fin de `npm run build`, Chrome
    l'imprime en `cv-genere.pdf` (une page A4) et le bouton « Télécharger le CV » le propose
    directement. Une version ATS (une colonne, sans décor, pour les logiciels de recrutement) est
    imprimée en même temps dans `cv-ats.pdf` et s'affiche dans l'onglet « Version ATS ». Le build
    réduit un peu le texte si le CV dépasse une page, et prévient s'il déborde encore ;
  - votre propre PDF : remplacez `public/cv.pdf` (gardez le nom `cv.pdf`).
  Le nom proposé au téléchargement se règle dans `src/data/site.ts` (`cv.nomTelechargement`).
- **Flux RSS** : `/rss.xml` (projets, stages et articles de veille), généré tout seul par
  `src/pages/rss.xml.ts`.
- **Contact** : `email` et `telephone` dans `src/data/site.ts`. Avec un e-mail, le formulaire apparaît sur
  `/contact/`. Il ouvre la messagerie du visiteur avec le message pré-rempli (aucun serveur
  nécessaire, compatible GitHub Pages). Sans e-mail, la page affiche seulement vos liens.

> ⚠ Le fichier `public/cv.pdf` vient encore de l'ancienne version du site (CV d'une autre personne).
> Tant que le site affiche le CV généré, il n'est pas publié (`npm run verify` le contrôle).
> Remplacez-le par votre propre CV avant de choisir le PDF manuel dans l'éditeur.

---

## 7 ter. Lecteur PDF et préchargement

- **Lecteur PDF** (`src/components/PdfViewer.astro`) : affiche un PDF avec pdf.js, sans CDN
  (fonctionne sur GitHub Pages), y compris sur iPhone et Android qui n'affichent pas les PDF
  intégrés. Pages à la largeur de l'écran, zoom, saut de page, plein écran, téléchargement ;
  le texte du PDF reste sélectionnable et lisible par les lecteurs d'écran. pdf.js n'est
  téléchargé que lorsque le lecteur approche de l'écran. Sans JavaScript, des boutons
  « Télécharger » et « Ouvrir » le remplacent. Dans une page :

  ```astro
  <PdfViewer src="/mon-fichier.pdf" title="Mon fichier (PDF)" />
  ```

- **Préchargement** :
  - pages : au survol, au focus ou au toucher d'un lien, **10 pages au plus** depuis une même
    page (`BUDGET_PAGES` dans `src/scripts/prefetch-fichiers.ts`) ; le clic passe toujours. Sur
    Chrome et Edge, la page est même pré-rendue en entier (CSS issu du SCSS, polices, images) ;
  - fichiers (PDF, images, archives…) : `src/scripts/prefetch-fichiers.ts` met en cache un
    fichier lié au survol, au focus clavier ou au toucher. `data-prefetch="viewport"` sur un lien
    le précharge dès qu’il est visible, `data-no-prefetch` l’exclut ;
  - annexes des pages : au survol d’un lien vers une page, les fichiers de cette page marqués
    `data-annexe="/fichier.pdf"` sont préchargés aussi (le lecteur PDF le fait tout seul). Sur la
    page ouverte, ses annexes sont préchargées dès que le navigateur est libre.
  Rien n’est préchargé en mode économie de données ou en 2G.

---

## 8. Modifier les métadonnées SEO

- **Valeurs générales** : `src/data/site.ts`, objet `seo` (nom du site, modèle de titre,
  description par défaut, image de partage).
- **Par page** : chaque page passe son titre et sa description au gabarit :

  ```astro
  <Layout title="Projets" description="Description unique de la page, 150 caractères environ.">
  ```

- **Image de partage** (`public/og.png`, 1200 × 630) et icônes : générées par
  `node scripts/generate-images.mjs` (à relancer si le nom ou le profil change).
- **Domaine** : une seule valeur, `SITE` dans `astro.config.mjs`. Canonical, sitemap,
  robots.txt et Open Graph en dépendent. Pensez aussi à `public/CNAME`.

Le sitemap (`/sitemap-index.xml`) et `robots.txt` sont générés automatiquement.

**Agents IA** (assistants qui lisent ou utilisent le site à la place d’une personne) :

- `/llms.txt` (`src/pages/llms.txt.ts`) : résumé du site en texte simple, généré depuis les
  données. Rien à mettre à jour à la main.
- Le formulaire de contact porte les attributs WebMCP `toolname` et `tooldescription` : dans
  Chrome, un agent peut le remplir comme un outil ; la personne garde la main sur l’envoi.
- Les données structurées (JSON-LD) décrivent la personne (e-mail, téléphone), les projets et la
  page À propos (`ProfilePage`). Le HTML reste sémantique et accessible, ce qui sert aussi aux agents.

---

## 9. Ajouter une nouvelle page

1. Créez `src/pages/ma-page.astro` (l'adresse sera `/ma-page/`) :

   ```astro
   ---
   import Layout from "../layouts/Layout.astro";
   import PageHeader from "../components/PageHeader.astro";
   import Section from "../components/Section.astro";
   ---

   <Layout
     title="Ma page"
     description="Description unique de la page."
     breadcrumb={[{ name: "Ma page", path: "/ma-page/" }]}
   >
     <PageHeader title="Ma page" intro="Une phrase d'introduction." />
     <Section title="Première partie" id="partie">
       <p>Contenu…</p>
     </Section>
   </Layout>
   ```

2. Pour l'ajouter au menu : `src/data/site.ts`, liste `navigation`
   (`{ label: "Ma page", href: "/ma-page/" }`).

Les liens internes s'écrivent toujours avec un **slash final** : `/ma-page/`.

---

## 9 bis. Liens vers d'autres sites

Utilisez toujours le composant `ExternalLink` (`src/components/ExternalLink.astro`) : il ouvre
un nouvel onglet et l'annonce aux lecteurs d'écran, sans rien à recopier.

```astro
import ExternalLink from "../components/ExternalLink.astro";

<ExternalLink href="https://github.com/TelphnDev" me>GitHub</ExternalLink>
```

`me` signale un de vos profils ; `precision="…"` ajoute un texte lu seulement à l'écran
quand plusieurs liens ont le même libellé (ex. « Code sur GitHub » sur chaque projet).

---

## 10. Changer les couleurs ou la typographie

- Couleurs, tailles, espacements : **`src/styles/tokens.scss`** (thème clair en haut,
  thème sombre en dessous).
- Polices : `fonts` dans `astro.config.mjs`, auto-hébergées au build : Archivo pour le texte et
  les titres (largeur variable), Geist Mono pour les dates, repères, pastilles et le code, et
  Archivo en fichiers statiques (`--font-cv`) pour le CV imprimé (le PDF intègre ainsi de vraies polices).
- Après un changement de couleur : `node scripts/generate-images.mjs` refait l'image de partage
  (og.png) et les icônes à partir de `public/favicon.svg`.
- Principes (registres plutôt que cartes, minium sur peu de surface, carré du favicon comme repère) :
  [docs/TECHNIQUE.md](docs/TECHNIQUE.md#4-design-system).

Vérifiez le résultat sur http://localhost:4321/docs#tokens en mode développement.

---

## 11. Construire et vérifier avant de publier

Une seule commande lance tout (check, build, verify, tests) et s'arrête à la première erreur :

```powershell
npm run validate
```

Ou étape par étape :

```powershell
npm run check
```

```powershell
npm run build
```

```powershell
npm run verify
```

```powershell
npm test
```

| Commande          | Ce qu'elle fait                                                          |
| ----------------- | ------------------------------------------------------------------------ |
| `npm run validate`| les quatre commandes ci-dessous, dans l'ordre                            |
| `npm run check`   | erreurs TypeScript et Astro                                              |
| `npm run build`   | génère le site dans `dist/`                                              |
| `npm run verify`  | liens internes, métadonnées, sitemap, 404, pages de dev absentes, mots de passe masqués |
| `npm test`        | tests dans Chrome : pages, 404, accessibilité (axe), thème, clavier…     |
| `npm run test:responsive` | (facultatif) chaque page à 8 largeurs, de 320 à 1920 px          |
| `npm run test:perf` | (facultatif) LCP, CLS, TBT et poids sur mobile simulé                  |
| `npm run preview` | aperçu de `dist/`                                                        |

`$env:BROWSER="msedge"; npm test` (PowerShell) lance la même suite dans Edge. L'audit et le rapport
de la refonte sont dans `docs/AUDIT.md`.

Lighthouse n'est pas installé dans le projet. Pour une mesure ponctuelle, sur le site servi par
`node scripts/serve-dist.mjs` :

```powershell
npx lighthouse@13.7.0 http://localhost:4323/ --view
```

### Sécurité (Content Security Policy)

Chaque page porte une CSP (`security` dans `astro.config.mjs`) : seuls les scripts du site et ceux
qu'Astro a lui-même empreintés s'exécutent. Conséquences pratiques :

- un `<script>` écrit dans un composant fonctionne normalement (Astro calcule son empreinte) ;
- un script, une police, une image ou une iframe venant d'un **autre site** est bloqué : ajoutez son
  adresse dans `security.csp.directives` (par exemple `"img-src 'self' data: https://exemple.fr"`) ;
- la CSP ne s'applique pas avec `npm run dev` : testez avec `npm run build` puis `npm test`.

Pour voir le build exactement comme sur GitHub Pages (y compris la 404) :

```powershell
node scripts/serve-dist.mjs
```

---

## 12. Déploiement (GitHub Pages)

Deux workflows dans `.github/workflows/` :

- `verification.yml` : à chaque `push` sur une autre branche que `main` et à chaque pull request
  vers `main`, il lance `check`, `build`, `verify` et `test`. Rien n'est mis en ligne ;
- `deploy.yml` : à chaque `push` sur `main`, il appelle `verification.yml` puis publie le site.

Réglages à faire une seule fois sur GitHub :

- **Settings → Pages → Source** : « GitHub Actions » ;
- **Settings → Pages → Custom domain** : `simon-mathieu.fr` (et « Enforce HTTPS ») ;
- **Settings → Rules → Rulesets → New branch ruleset** sur la branche par défaut :
  « Require a pull request before merging » et « Require status checks to pass » avec le
  check `Vérification`. Une branche ne rentre alors dans `main` que si sa vérification est verte.
  Ne cochez pas « Restrict updates » ni « Require deployments to succeed » : ils bloquent toute fusion ;
- **Settings → Actions → General → Workflow permissions** : « Allow GitHub Actions to create and
  approve pull requests ». Après chaque vérification réussie d'une branche, une pull request vers
  `main` s'ouvre toute seule ; vous la fusionnez vous-même.

La page 404 est le fichier `dist/404.html` : GitHub Pages l'affiche automatiquement, avec
le statut HTTP 404, pour toute adresse qui n'existe pas. L'adresse demandée reste affichée
(ce n'est pas une redirection vers l'accueil).
