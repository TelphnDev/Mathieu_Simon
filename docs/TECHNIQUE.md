# Documentation technique

Référence du fonctionnement du site. Pour les tâches courantes (ajouter un projet, modifier le CV,
publier), voir [GUIDE.md](../GUIDE.md). En développement, `/docs/` montre les mêmes informations
lues directement dans le code (paramètres des composants, tokens, liste des tests).

## 1. Architecture

| Élément | Choix |
| --- | --- |
| Générateur | Astro 7, `output: "static"` : des fichiers HTML, aucun serveur |
| Langages | TypeScript (données, scripts), SCSS compilé par Sass puis Lightning CSS |
| Hébergement | GitHub Pages, domaine `simon-mathieu.fr` (`public/CNAME`), URL avec slash final |
| Polices | Archivo variable avec axe de largeur (Google, via l'API Fonts d'Astro), Geist Mono (Fontsource) ; téléchargées au build et servies depuis `/_astro/fonts/` |
| JavaScript client | scripts Astro regroupés par Vite, sans framework ; pdf.js pour le lecteur PDF |

Chemin d'une page : un fichier de `src/pages/` lit les données de `src/data/` (et, pour les projets
et les stages, les fichiers de `src/content/` via `import.meta.glob`), les met en forme avec les
composants de `src/components/`, dans le gabarit `src/layouts/Layout.astro`.

```
src/content/projets/*.astro   un projet = un fichier : `export const infos` + le texte de la fiche
src/content/stages/*.astro    un stage = un fichier, même principe
src/data/site.ts              identité, présentation, liens, menu, SEO par défaut, CV
src/data/projets.ts           lecture, validation et tri des projets ; catégories, cadres, dates
src/data/stages.ts            lecture des stages ; missions (<h3>), points affichés, dates, durée
src/data/competences.ts       compétences, preuves trouvées dans projets et stages, niveaux
src/data/parcours.ts          chronologie des formations
src/data/veille.ts            textes de la veille technologique
src/data/cv.ts + cv.json      contenu du CV généré ; choix fait dans l'éditeur (dev)
src/data/code.ts              fichiers de code des dépôts GitHub pour l'explorateur
src/data/score.ts             statistiques GitHub des dépôts (score, date du premier commit)
src/data/glossaire.ts         définitions affichées par <Terme>
src/scripts/prefetch-fichiers.ts  préchargement des pages, PDF et images au survol
src/dev/                      documentation /docs et éditeur du CV, injectés par `astro dev` seulement
scripts/                      PDF du CV, contrôle de dist/, serveur local, images, audit, partage
tests/                        e2e.mjs, responsive.mjs, perf.mjs
archive/                      ancien contenu retiré du site, non publié
```

Les données sont validées au build : un résumé trop long, une date mal écrite ou un champ
`infos` manquant arrête `npm run build` avec un message qui nomme le fichier.

### Données extérieures au build

`score.ts` et `code.ts` interrogent l'API GitHub (variable `GITHUB_TOKEN` facultative). Les
réponses sont mises en cache dans `node_modules/.cache/` ; sans réseau, le dernier résultat
connu est réutilisé. Le code affiché passe par `masquerSecrets` (voir § 8).

## 2. Pages

| Adresse | Fichier | Contenu |
| --- | --- | --- |
| `/` | `pages/index.astro` | nom, accroche, recherche, faits vérifiables, 4 projets choisis, compétences les plus utilisées, parcours |
| `/projets/` | `pages/projets/index.astro` | tous les projets par catégorie ; filtre par adresse (`?cadre=perso`, `?type=exercices`, `?etat=en-cours`) |
| `/projets/<id>/` | `pages/projets/[slug].astro` | fiche : contexte, chiffres clés, texte, captures, explorateur de code, documents PDF, projets voisins |
| `/stage/` | `pages/stage.astro` | stages, du plus récent au plus ancien |
| `/stages/<id>/` | `pages/stages/[slug].astro` | fiche de stage |
| `/competences/` | `pages/competences.astro` | compétences par niveau, puis par groupe avec leurs preuves |
| `/veille/` | `pages/veille.astro` | veille technologique (sécurité des applications PHP) |
| `/cv/` | `pages/cv.astro` | CV en HTML (onglets mise en page / ATS) et téléchargement des PDF |
| `/contact/` | `pages/contact.astro` | recherche, formulaire `mailto:`, coordonnées |
| `/a_propos/` et sous-pages | `pages/a_propos/*.astro` | présentation, parcours, en dehors des cours, ce portfolio |
| `/404.html` | `pages/404.astro` | page d'erreur servie par GitHub Pages avec le statut 404 |
| `/rss.xml`, `/llms.txt`, `/robots.txt`, `/site.webmanifest` | `pages/*.ts` | fichiers générés |

Les anciennes adresses (`/projet`, `/projets/casMomi`, `/stages/fujimine-it`…) sont redirigées
(`redirects` dans `astro.config.mjs`). Le build produit 37 pages HTML.

## 3. Composants

| Composant | Rôle |
| --- | --- |
| `Layout.astro` (layouts) | `<head>`, thème appliqué avant affichage, transitions natives entre pages, barre de progression de lecture, en-tête, pied |
| `Seo.astro` | title, description, canonical, Open Graph, Twitter, JSON-LD (Person, WebSite, BreadcrumbList) |
| `Header.astro` | en-tête collant, menu mobile (bouton, Échap), bouton de thème |
| `Footer.astro` | coordonnées, plan du site, mentions |
| `PageHeader.astro` | titre `h1` des pages intérieures, introduction, surtitre facultatif, slot (boutons, sous-menu) |
| `Section.astro` | intitulé `h2` à gauche (collant sur grand écran), contenu à droite |
| `ProjectRow.astro` | ligne d'un projet dans un registre : date et catégorie, titre, résumé, technologies, statut, lien vers le code |
| `Fiche.astro` | mise en page des fiches projet et stage : en-tête, chiffres clés, sommaire, texte |
| `TechList.astro` | technologies en pastilles, avec définition au survol quand le glossaire en a une |
| `Terme.astro` | mot expliqué par une infobulle (popover HTML + positionnement par ancre CSS) |
| `ExternalLink.astro` | lien vers un autre site (nouvel onglet, `rel`, mention pour les lecteurs d'écran) |
| `ExplorateurCode.astro` | arborescence et fichiers d'un dépôt, colorés par Shiki, avec notes ; fonctionne sans JavaScript |
| `PdfViewer.astro` | lecteur PDF (pdf.js) : canvas et calque de texte, zoom, mobile, liens de repli sans JavaScript |
| `CvDocument.astro` | CV mis en page, une feuille A4 |
| `CvAts.astro` | même contenu en une colonne, sans décor, pour les logiciels de recrutement |

## 4. Design system

**Direction** (refonte de décembre 2026, détails dans [REFONTE.md](REFONTE.md)) : un carnet
d'atelier. Papier blanc cassé, encre presque noire, un seul signal couleur minium (orange de
peinture antirouille) sur peu de surface, grands titres élargis, filets épais en tête de section,
repères en chasse fixe. Le carré du favicon revient comme repère (titres de section, niveaux, logo).
Le pied de page est un bloc d'encre (`--night-*`), identique dans les deux thèmes. Tout est dans
`src/styles/tokens.scss`.

| Token | Clair | Sombre | Usage |
| --- | --- | --- | --- |
| `--paper` | `#f5f4f0` | `#0f1113` | fond |
| `--paper-raised` | `#ffffff` | `#171a1d` | panneaux, feuille du CV, explorateur, pastilles |
| `--ink` | `#111315` | `#eeece7` | texte |
| `--ink-muted` | `#5a5f66` (5,9:1) | `#a0a5ab` (7,6:1) | texte secondaire |
| `--rule` | `#dddad2` | `#262a2e` | filets |
| `--accent` | `#b23d0c` (5,4:1) | `#ff8a57` (8:1) | minium : repères, survol, focus, soulignés |

- **Typographie** : Archivo (texte et titres) et Geist Mono (dates, repères, pastilles, code).
  Archivo est variable en largeur : 100 % pour le texte, `--wdth-title` (108) pour les titres,
  `--wdth-display` (118) pour les très grands titres (classe `.display`). `--text-2xl` va de 36 à
  64 px, `--text-display` jusqu'à 8,5rem. Le CV imprimé utilise Archivo en fichiers statiques
  (`--font-cv`) pour que Chrome intègre de vraies polices TrueType au PDF ; la version ATS est en Arial.
- **Forme** : 6 px (`--radius`) pour les boutons et panneaux, 3 px pour les étiquettes, 8 px pour
  les grands panneaux. Filet de tête de section : `--rule-bold` (2 px, encre).
- **Sections** : un filet d’encre de 2 px, puis le titre (précédé du carré), un lien éventuel et
  l’introduction ; le contenu dessous sur toute la largeur (conteneur de 80rem). Points de rupture dans `src/styles/_breakpoints.scss` : 40rem, 56rem, 72rem.
- **Registres plutôt que cartes** : projets, stages et liens se suivent en lignes séparées par des
  filets. Les surfaces blanches sont réservées aux objets « documents » (CV, code, PDF).
- **Niveaux de compétence** : libellé en chasse fixe précédé d'un carré plein (utilisé en projet ou
  en stage) ou vide (pratiqué en TP, sans projet publié). Pas de jauge ni de pourcentage.
- **Mouvement** : transitions courtes (`--duration`, `--duration-fast`), coupées par
  `prefers-reduced-motion`. Les animations CSS sont écrites en propriétés séparées
  (`animation-name`, `animation-timeline`…) : Lightning CSS casse le raccourci avec `scroll()`.

## 5. Responsive

Conçu d'abord pour le téléphone. Une colonne sous 56rem ; la grille de 12 colonnes au-dessus ; les
registres passent en trois colonnes (date, contenu, statut) à partir de 72rem. Cibles tactiles d'au
moins 44 px sur mobile. `npm run test:responsive` charge les 37 pages (et la 404) à 320, 375, 430, 768, 1024,
1280, 1440 et 1920 px et échoue au moindre défilement horizontal.

## 6. Fonctionnalités côté navigateur

- thème clair / sombre (préférence système, choix mémorisé, synchronisé entre onglets) ;
- menu mobile, barre de progression de lecture, transitions natives entre pages (`@view-transition`) ;
- préchargement au survol (10 pages au plus par page) et pré-rendu via Speculation Rules
  (`experimental.clientPrerender`) ;
- filtres de la page Projets par adresse ;
- infobulles du glossaire, explorateur de code, lecteur PDF ;
- onglets du CV (`#ats` ouvre la version ATS), bouton de téléchargement qui confirme l'action ;
- formulaire de contact transformé en e-mail pré-rempli (`mailto:`), rien n'est envoyé à un serveur.

Sans JavaScript, tout le contenu reste lisible : l'explorateur affiche le fichier demandé par
l'ancre, le lecteur PDF propose le téléchargement, le CV montre la version mise en page.

## 7. CV

`src/data/cv.ts` construit le CV à partir des pages du site (identité, accroche, stages et leurs
`pointsCv`, deux meilleurs projets, compétences, formations, langues, centres d'intérêt).
L'éditeur `/cv/editeur/` (dev) enregistre les choix dans `src/data/cv.json`.

À la fin de `npm run build`, `scripts/cv-pdf.mjs` sert `dist/`, ouvre `/cv/` dans Chrome et
l'imprime deux fois : `cv-genere.pdf` (mise en page) et `cv-ats.pdf` (`/cv/#ats`). Si le contenu
dépasse une page, l'échelle `--cv-echelle` est réduite (jusqu'à 0,86) ; le build signale un CV qui
déborde encore. Les PDF sont balisés (tagged PDF) et leur titre est celui de la page.
Si l'éditeur choisit le PDF manuel, `/cv/` affiche `public/cv.pdf` dans le lecteur.

## 8. Sécurité

| Mesure | Détail |
| --- | --- |
| Content Security Policy | balise `<meta>` générée par Astro (`security.csp`) : `default-src 'self'`, scripts limités au site et aux empreintes sha256 des scripts en ligne, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`. Styles en ligne autorisés : Shiki colore le code avec des attributs `style`. GitHub Pages ne permet pas d'en-têtes HTTP, donc ni `frame-ancestors` ni HSTS personnalisés. |
| Secrets dans le code affiché | `masquerSecrets` (`src/data/code.ts`) remplace par `********` les mots de passe écrits en dur (`$mdp = '…'`, `password: "…"`) avant affichage ; `npm run verify` et un test e2e échouent si l'un d'eux réapparaît. |
| Injection HTML | `set:html` réservé au texte des fiches (écrit dans le dépôt) et au JSON-LD échappé. |
| Pages de développement | `/docs` et `/cv/editeur` n'existent qu'avec `astro dev` ; l'écriture de `cv.json` n'accepte que les requêtes de l'ordinateur local, même origine et même hôte (protection CSRF et DNS rebinding). |
| Dépendances | `npm audit --audit-level=high` en CI ; 0 vulnérabilité connue au dernier audit. |
| Données personnelles | pas d'adresse postale publiée ; le téléphone est signalé comme filtré et enregistré. |
| Fichiers publiés | `verify` refuse `public/cv.pdf` quand le CV généré est affiché, et tout fichier de `src/dev/`. |

## 9. SEO et partage

Titre et description propres à chaque page (description limitée à 160 caractères par
`descriptionCourte`), canonical absolu, Open Graph et image `og.png`, JSON-LD, fil d'Ariane,
sitemap (`@astrojs/sitemap`, sans la 404), `robots.txt`, flux RSS, `llms.txt` pour les agents,
manifeste web. `verify` contrôle l'unicité des titres et descriptions et la présence d'un seul `h1`.

## 10. Performance

HTML compressé, petits CSS intégrés à la page (`inlineStylesheets: "auto"`), polices
auto-hébergées, images converties en WebP par `astro:assets`, pdf.js chargé seulement quand un
lecteur devient visible. Mesures (serveur local, `npm run test:perf`, mobile simulé) : LCP entre
0,8 et 1,2 s, CLS 0, TBT de 60 à 230 ms (il varie d'un passage à l'autre), 8 à 19 requêtes et
106 à 465 Ko transférés selon les pages (les fiches avec explorateur de code sont les plus lourdes :
le code est dans le HTML). Lighthouse 13.7 (lancé par `npx`, non installé dans le
projet) donne 100 en performance, accessibilité, bonnes pratiques et SEO sur l'accueil, Projets,
Compétences et CV, en mobile et en bureau.

## 11. Tests

| Outil | Ce qui est vérifié |
| --- | --- |
| `npm run check` | types TypeScript et templates Astro |
| `npm run verify` (`scripts/verify-dist.mjs`) | fichiers attendus, sitemap, RSS, métadonnées, `h1` unique, liens internes, `alt`, pages de dev absentes, PDF du CV présents, raccourci `animation` interdit, mots de passe masqués |
| `npm test` (`tests/e2e.mjs`, Playwright + axe-core) | chaque page : statut, titre, `h1`, aucune erreur console, axe WCAG 2.2 AA en clair et en sombre, pas de débordement à 320 px ; 404, redirections, menu mobile, images, CV et PDF d'une page, onglet ATS au clavier, lecteur PDF, préchargement, explorateur de code avec et sans JS, CSP, thème, clavier, `aria-current`, mouvement réduit, JSON-LD, robustesse (navigation enchaînée, cache après déploiement, double clic) |
| `npm run test:responsive` | 37 pages × 8 largeurs |
| `npm run test:perf` | LCP, CLS, TBT, requêtes et poids de 10 pages |

Les contextes de test qui injectent axe sont ouverts avec l'option `bypassCSP` de Playwright :
sans elle, la CSP du site bloque l'injection (c'est le comportement voulu en production).

## 12. Dépendances

| Paquet | Rôle | Licence |
| --- | --- | --- |
| `astro` | générateur du site | MIT |
| `pdfjs-dist` | lecteur PDF | Apache-2.0 |
| `@astrojs/sitemap` | sitemap | MIT |
| `@astrojs/check`, `typescript` | vérification des types | MIT, Apache-2.0 |
| `sass`, `lightningcss`, `postcss` | compilation et minification du CSS | MIT, MPL-2.0, MIT |
| `playwright-core` | pilotage de Chrome (tests, PDF du CV) | Apache-2.0 |
| `axe-core` | tests d'accessibilité | MPL-2.0 |
| `cheerio` | lecture du HTML dans les scripts d'audit | MIT |
| `rollup-plugin-visualizer` | carte du poids des bundles (`ANALYZE=true`) | MIT |

Lighthouse a servi à l'audit via `npx lighthouse@13.7.0` (Apache-2.0, dépôt GoogleChrome/lighthouse) ;
il n'est pas ajouté aux dépendances.
