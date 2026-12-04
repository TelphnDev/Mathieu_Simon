# Audit, stratégie et bilan de la refonte

Date : 4 décembre 2026, branche `test`. Ce document remplace les rapports du dossier
`docs/audits/` (bugs, performance, sécurité, préparation à la production, plan de tests,
UI/UX et CV), dont les constats encore valables sont repris ici. Le dossier est retiré ; les six
rapports qui étaient suivis par Git restent consultables dans l’historique.

Plan : constats (§ 1 à 4), méthode de rédaction (§ 5), stratégie (§ 6), informations à confirmer
(§ 7), bilan final de la refonte (§ 8), textes réécrits (§ 9).

Méthode : lecture de tout `src/`, des scripts, des tests, de la configuration et de la
documentation ; historique Git et dossier `archive/` ; captures pleine page de chaque page à
1440 et 390 px, en thème clair et sombre ; `npm audit`, recherche de secrets ; mesures de
performance sur mobile simulé (`tests/perf.mjs`) ; extraction du texte des PDF du CV avec pdf.js.

---

## 1. Ce que contient le dépôt

- **Astro 7.4.14**, 100 % statique, TypeScript, SCSS compilé par Lightning CSS. Deux
  dépendances de production (`astro`, `pdfjs-dist`), aucun framework client.
- **Contenu** : un fichier `.astro` par projet (`src/content/projets/`, 22) et par stage
  (`src/content/stages/`, 3 publiés, 1 brouillon), chargés par `import.meta.glob` ; données
  centrales dans `src/data/` (personne, menu, compétences, parcours, veille, glossaire, CV).
- **Pages publiques** : accueil, À propos (4 sous-pages), Projets + 22 fiches, Stages + 3 fiches,
  Compétences, Veille, Contact, CV, 404, plus `llms.txt`, `rss.xml`, sitemap, manifeste.
- **Fonctionnalités** : filtres de projets par l’adresse, glossaire en infobulles (`<Terme>`),
  explorateur de code (Shiki, notes par ligne), lecteur PDF (pdf.js chargé à la demande),
  préchargement des pages, thème sombre, formulaire de contact qui prépare un e-mail (aucun
  serveur), CV généré depuis les pages (mise en page + version ATS, PDF fabriqués au build),
  score des projets calculé depuis l’API GitHub.
- **Outillage** : documentation de développement sur `/docs` (dev seulement), éditeur de CV
  (`/cv/editeur/`, dev seulement), `npm run validate` (astro check, build, vérification de `dist/`,
  169 tests Playwright + axe-core), test responsive (37 pages × 8 largeurs), mesures de
  performance, CI GitHub Actions (`verification.yml`) avant chaque déploiement sur GitHub Pages.

**Historique.** Le dépôt Git commence le 2 décembre 2026 (« first commit », 578 fichiers) : il
n’y a pas d’ancienne version du design dans l’historique. Le dossier `archive/` garde
d’anciennes pages (`cv.astro`, `stage.astro`, `veille.astro`), un ancien stage (FUJIMINE, retiré
volontairement), un kit de documentation abandonné et le code de trois projets. Rien d’utile à
réintroduire : l’ancienne page CV affichait un PDF d’une autre personne, l’ancienne veille et
l’ancienne page stage ont été réécrites depuis avec plus de faits.

## 2. Points forts à garder

- Socle technique propre et testé ; JavaScript limité à ce qui sert.
- **Les compétences sont reliées à des preuves** (projets et stages qui les utilisent) : aucune
  jauge, aucun pourcentage.
- **Textes déjà factuels**, à la première personne, avec un guide de voix (`VOIX.md`) qui
  interdit les formules creuses. La plupart des fiches projet décrivent ce qui a été fait, avec
  les dates de rendu et les limites (« la séquence 2 est en cours », « seul le module 1 est validé »).
- Explorateur de code avec notes : le meilleur signal pour un développeur qui visite le site.
- CV généré depuis les mêmes données que le site, en deux versions d’une page.

## 3. Problèmes, par gravité

### Critique

| # | Domaine | Constat |
| --- | --- | --- |
| C1 | Sécurité | **Un mot de passe de base de données est publié sur le site** : l’explorateur de code de la fiche Conduite Auto affiche `biblioAccesBDD.php` avec `$mdp = 'P@ssw0rd'` (compte MySQL local d’un TP). Le risque réel est faible (base locale), mais un recruteur technique y voit un mot de passe en clair dans un projet mis en avant. Le même fichier est dans le dépôt public `exo_cours_detaille`. |
| C2 | Recrutement | **L’accroche ne dit pas ce que fait Mathieu aujourd’hui.** Sur l’accueil et en tête du CV : « Je vis à Colmar, j’ai un bac pro Systèmes Numériques… ». Le BTS SIO en cours, l’information la plus utile, n’apparaît pas dans la phrase lue en premier. |

### Important

| # | Domaine | Constat |
| --- | --- | --- |
| I1 | Direction artistique | **Le même gabarit sur toutes les pages** : surtitre en capitales, titre géant en deux tons (« Me *contacter* », « Mon *parcours* », « Ce *portfolio* », « Stages *en entreprise* »), puis une phrase d’intro. Le surtitre répète souvent le titre (« Contact / Me contacter », « CV / Curriculum vitae »). Effet de série, et des titres trop grands pour des pages de contenu (jusqu’à deux lignes de 70 px sur les fiches). |
| I2 | Direction artistique | **Des cartes partout** : projets, stages, « Pour aller plus loin », projet précédent / suivant. Bordure, rayon et fond blanc sur chaque élément d’une liste : c’est l’apparence d’un modèle de site, et la liste de 22 projets reste longue à parcourir. |
| I3 | UI | **Pastilles dans deux polices** (régression de la refonte précédente) : les technologies présentes dans le glossaire s’affichent en Geist, les autres en Geist Mono, côte à côte (pages Stages, Ce portfolio, fiches). |
| I4 | Compétences | **Rien ne distingue ce qui est pratiqué souvent de ce qui a été vu une fois.** PHP (7 preuves) et Flutter (aucun projet publié) ont la même présentation. La page fait 6 000 px à 1440 px, sans vue d’ensemble. |
| I5 | Compétences | Doublons et incohérences : PowerShell est listé deux fois (Programmation, et « Linux et PowerShell »), TypeScript deux fois (mobile, outils) ; groupe « Hardware » en anglais ; « ordinateurs Desktop » ; le contexte de PowerShell (« configuration des postes ») ne correspond pas au stage GMA (« postes compatibles Windows 11 »). |
| I6 | Stages | Sur la page Stages, les missions de GMA et d’Origin sont les intertitres des fiches (« PowerShell », « Hardware », « Diagnostic ») au lieu des faits déjà écrits pour le CV (`pointsCv`). Fautes restantes dans la fiche Alsace Up’ (« en le relancant… a ma tutrice; »). |
| I7 | Rédaction | Phrases creuses ou maladroites (détail au § 5) : « L’informatique m’intéresse depuis l’enfance… » (exemple que `VOIX.md` classe lui-même dans les « avant »), « regarder sous le capot », « Une proposition qui correspond ? », note du téléphone qui répète « automatique ». |
| I8 | CV | Le profil du CV reprend l’accroche (C2). Il manque la langue maternelle (à confirmer, voir § 7). |

### Recommandé

| # | Domaine | Constat |
| --- | --- | --- |
| R1 | Projets | Plusieurs fiches restent minces faute d’information (Applications Ionic et Angular, PHP orienté objet, Pong et Pac-Man) : ni ce qui a été construit, ni ce qui a posé problème. Rien à inventer : ces manques sont listés au § 7. |
| R2 | Navigation | Projet précédent / suivant en grandes cartes, plus visibles que le contenu de la fiche. |
| R3 | Sécurité | Pas de Content-Security-Policy. GitHub Pages n’envoie pas d’en-têtes personnalisés ; seule une balise `<meta>` est possible (voir § 4). |
| R4 | Documentation | Sept rapports datés du 2 décembre décrivent un état dépassé (148 tests, police serif, cartes avec visuels) ; README minimal ; pas de documentation technique lisible hors du serveur de dev ; pas d’historique des changements. |
| R5 | Performance | `/cv/` fait 23 requêtes contre 8 à 10 ailleurs. La liste des requêtes montre que l’essentiel vient des cinq fichiers de police statique du CV, chargés à l’écran alors qu’ils ne servent qu’au PDF. Les autres pages sont rapides (§ 4). |

## 4. Mesures techniques (avant refonte)

- **Dépendances** : `npm audit` 0 vulnérabilité (production et développement). Seul paquet en
  retard : TypeScript 5.9 → 7.0, majeure non nécessaire (Astro l’embarque).
- **Secrets** : aucun jeton ni clé dans le dépôt ; `.env*` ignoré ; `GITHUB_TOKEN` seulement lu
  pendant le build (score et explorateur de code). Le mot de passe d’un ancien fichier
  (`archive/…/Connexion_fdlc.php`) reste dans l’historique Git (constat du 2 décembre, toujours
  vrai) ; C1 ci-dessus est un autre fichier.
- **XSS** : `set:html` seulement pour le texte des fiches (écrit dans le dépôt) et le JSON-LD
  (échappé). Formulaire de contact sans serveur : il construit un lien `mailto:` encodé.
- **En-têtes** : GitHub Pages ne permet ni CSP en en-tête, ni HSTS, ni `frame-ancestors`.
- **Performance** (`tests/perf.mjs`, mobile simulé, CPU ÷ 4, ~1,6 Mb/s) : LCP de 0,86 à 1,19 s,
  CLS 0 sur toutes les pages, TBT de 50 à 200 ms. Pages les plus lourdes : fiches avec
  explorateur de code (HTML de 364 Ko pour Transcité, le code y est inclus).
- **Accessibilité** : axe-core sans violation sur toutes les pages, dans les deux thèmes.

## 5. Rédaction : méthode

Chaque texte visible a été relu avec cinq questions : à quoi il sert, s’il est vrai, s’il est
clair, s’il sonne écrit par Mathieu, s’il sert à un recruteur. Repères : `VOIX.md` et les pages
Wikipédia sur les signes d’écriture par IA. La plupart des textes passent. Ceux qui ont été
réécrits sont listés au § 9 avec la raison.

## 6. Stratégie

### Positionnement

Une phrase qui se vérifie partout sur le site : **étudiant en deuxième année de BTS SIO (option
SLAM) à Colmar, qui code surtout en PHP et MySQL, publie ses TP sur GitHub et cherche une
alternance pour une licence professionnelle après le BTS, en 2027.** Pas de titre gonflé
(« développeur full-stack »), pas de promesse.

### Direction artistique

On garde l’identité « fiche technique » posée lors de la refonte précédente (papier chaud,
vert `#1e6a4e`, carré du favicon, Geist + Geist Mono), et on retire ce qui la faisait
ressembler à un modèle :

1. **Titres de page sobres** : un seul ton, une taille nettement plus petite que le nom de
   l’accueil, qui reste le seul très grand titre du site. Surtitre seulement quand il apporte une
   information (catégorie d’un projet, cadre d’un stage, nombre de travaux).
2. **Des registres plutôt que des cartes** : les projets et les stages deviennent des lignes
   séparées par des filets, comme un tableau de relevés : date et catégorie à gauche en chasse
   fixe, titre et résumé au centre, statut et lien vers le code à droite. Les surfaces (fond
   blanc, bordure) restent réservées aux documents : feuille du CV, explorateur de code.
3. **Pastilles cohérentes** : une seule police, glossaire ou pas.

### Compétences

Un **niveau calculé à partir des preuves publiées**, avec la règle affichée sur la page, au lieu
d’un niveau déclaré : « utilisé souvent » (au moins 4 projets ou stages, dont une application
ou un stage), « utilisé en projet » (au moins une application ou un stage), « pratiqué en TP »
(seulement des séries d’exercices), « en cours d’apprentissage » (seulement des travaux en cours),
« sans projet publié ». Le mot « maîtrise » n’est jamais calculé : Mathieu peut forcer un niveau
dans `competences.ts` s’il veut le déclarer lui-même. Une vue d’ensemble par niveau ouvre la page.

### Organisation des contenus

Les pages restent les mêmes (aucune page principale supprimée). Changements : accroche
réécrite (accueil, CV, métadonnées), page Stages en registre avec les faits du CV, fiches projet
avec navigation discrète, page Compétences avec niveaux, page Ce portfolio sans formule.

### Technique

- Masquer automatiquement les mots de passe dans l’explorateur de code (C1).
- CSP en `<meta>` avec empreintes des scripts si elle ne casse rien (R3), sinon décision documentée.
- Polices statiques du CV réservées à l’impression (R5).
- Documentation regroupée : `README.md` (installer, lancer, construire, vérifier, déployer),
  `GUIDE.md` (modifier le contenu), `docs/TECHNIQUE.md` (architecture, composants, design system,
  SEO, sécurité, tests), `CHANGELOG.md`, et ce document.

## 7. Informations à confirmer par Mathieu

Rien de ce qui suit n’a été inventé ni modifié ; ce sont des manques ou des incohérences.

- **Dates des stages de bac pro** : GMA Solutions (2025), Origin Info System (2024) et Spinaly
  Design (2022, brouillon) ont tous les trois les mêmes jours, du 26 mai au 27 juin, probablement
  recopiés d’une fiche à l’autre. La page Stages n’affiche plus que le mois et la durée ; les dates
  exactes restent sur les fiches.
- **Origin Info System** : entreprise présentée comme vendeur de matériel, stage décrit comme du
  développement de jeux web 3D, outils « Réseau, Windows ».
- **Fiche GMA, partie Organisation** : parle de Moodle et des compétences du bloc 1 alors que ce
  stage date du bac pro.
- **Langues** : seul « Anglais (A2) » est indiqué. Le français (langue maternelle ?) n’apparaît
  nulle part ; un CV l’indique d’habitude.
- **Flutter** : cité dans les compétences (« TLTool, mon application personnelle ») sans projet
  publié. Soit une fiche TLTool, soit le niveau « sans projet publié » reste affiché.
- **Fiches minces** : Applications Ionic et Angular, PHP orienté objet, Pong et Pac-Man,
  Conduite Auto C# (date et contexte vagues). Il manque ce qui a été construit, les difficultés
  et ce qui en a été retenu.
- **`public/cv.pdf`** est encore le CV d’une autre personne. Il n’est pas publié tant que le CV
  généré est choisi, mais repasser en mode « PDF » le publierait.
- **Mot de passe de l’ancienne archive** dans l’historique Git : à changer s’il sert encore.
- **Deux ajouts à vérifier** : « Responsive » ajouté aux technologies du stage Alsace Up’ Intérim
  (la fiche décrit « l’adaptation des pages au téléphone ») ; la compétence « Astro et SCSS » a pour
  preuve la page « Ce portfolio ». Retirez-les si vous ne les jugez pas justes.

---

## 8. Bilan final de la refonte

### A. Bilan général

Le site part d’un socle sain (statique, testé, textes déjà factuels). Les défauts étaient surtout
de présentation et de lecture : un gabarit répété, des cartes partout, des compétences toutes au
même niveau, une accroche qui taisait le BTS en cours, et un mot de passe affiché dans un projet.
Tous les points critiques et importants du § 3 sont traités, sauf ceux qui demandent une
information que seul Mathieu possède (§ 7). Aucune page principale n’a été supprimée, aucune
expérience, compétence, date ou réalisation n’a été ajoutée sans source dans le dépôt.

| # | Traitement |
| --- | --- |
| C1 | mots de passe masqués dans l’explorateur, contrôle dans `verify` et dans les tests |
| C2 | accroche réécrite (accueil, CV, métadonnées) |
| I1 | titres de page sobres, surtitre seulement quand il informe |
| I2, R2 | registres au lieu de cartes (projets, stages, liens, navigation entre fiches) |
| I3 | pastilles du glossaire dans la même police |
| I4 | niveaux calculés, vue par niveau en tête de page |
| I5 | doublons et termes anglais corrigés, contexte de PowerShell aligné sur le stage |
| I6 | page Stages avec les points du CV ; fautes de la fiche Alsace Up’ corrigées |
| I7 | phrases réécrites (§ 9) |
| I8 | profil du CV corrigé par C2 ; langue maternelle à confirmer (§ 7) |
| R1 | fiches minces : manques listés au § 7, rien d’inventé |
| R3 | CSP en `<meta>` sur toutes les pages |
| R4 | documentation refaite (F) |
| R5 | polices du CV à l’écran : 2 fichiers au lieu de 6 ; `/cv/` passe de 23 à 19 requêtes et de 206 à 153 Ko |

### B. Principaux choix

- **Garder l’identité, retirer le modèle.** Papier chaud, vert circuit, carré du favicon, Geist et
  Geist Mono restent ; disparaissent les titres en deux tons, les surtitres redondants et les
  cartes. Le nom de l’accueil reste le seul très grand titre.
- **Registres** : une liste de travaux se parcourt comme un relevé (date et catégorie en chasse
  fixe, titre, résumé, statut). Les surfaces blanches sont réservées aux objets « documents ».
- **Niveaux calculés, pas déclarés** : un recruteur peut vérifier chaque niveau en un clic.
  « Maîtrisé » n’est jamais calculé ; aucune compétence n’en a reçu.
- **CSP avec styles en ligne autorisés** : passer de Shiki à Prism aurait supprimé les notes par
  ligne de l’explorateur. Les scripts, seul vecteur d’attaque réel ici, sont strictement limités.
- **Dates des stages au mois** sur la page de liste : moins de risque d’afficher en grand des jours
  peut-être faux (§ 7), même format que le CV.
- **Aucune dépendance ajoutée.** Lighthouse a été lancé avec `npx` pour la mesure, sans l’installer.
  Aucun skill ni outil externe n’a été installé pendant cette mission.

### C. Fonctionnalités ajoutées ou modifiées

- Niveau de chaque compétence, vue par niveau, ancre par compétence (`/competences/#c-php`),
  champs `niveau` et `liens` dans `competences.ts`.
- Page Stages en registre avec les points du CV ; champ calculé `points` dans `stages.ts`.
- Composant `ProjectRow` (remplace `ProjectCard`) ; navigation entre projets voisins sous un filet.
- Masquage des mots de passe dans l’explorateur de code (`masquerSecrets`).
- Content Security Policy sur toutes les pages.
- CV : police statique réservée à l’impression ; version ATS (refonte précédente, conservée).
- Descriptions des fiches de stage limitées à 160 caractères.

### D. Changements techniques

| Fichier | Changement |
| --- | --- |
| `astro.config.mjs` | `security.csp` (directives, empreintes de scripts, `'inline-speculation-rules'`), `markdown.syntaxHighlight: false` |
| `src/data/code.ts` | `masquerSecrets` appliqué au code de chaque fichier |
| `src/data/competences.ts` | `Preuve`, `niveaux`, `niveauDe`, `toutesCompetences` ; contextes corrigés |
| `src/data/stages.ts`, `src/data/cv.ts` | champ `points` partagé par la page Stages et le CV |
| `src/components/ProjectRow.astro` | nouveau (renommé depuis `ProjectCard.astro`, réécrit) |
| `src/components/PageHeader.astro` | prop `accent` supprimée, titre plus petit, intro alignée sur la grille |
| `src/components/CvDocument.astro`, `CvAts.astro` | variable `--cv-police` : police variable à l’écran, statique à l’impression |
| `src/pages/stage.astro`, `competences.astro`, `projets/[slug].astro`, `stages/[slug].astro`, `a_propos/index.astro`, `index.astro` | refonte des listes, niveaux, navigation, descriptions |
| `src/data/site.ts` | accroche, présentation, note du téléphone ; `cv.situation` supprimé |
| `scripts/verify-dist.mjs` | contrôle des mots de passe dans le code affiché |
| `tests/e2e.mjs` | test CSP et mot de passe masqué ; contextes axe en `bypassCSP` |

### E. Tests réalisés

| Contrôle | Résultat |
| --- | --- |
| `npm run validate` (check, build, verify, e2e) | 0 erreur de type ; `dist/` conforme ; **170 tests sur 170** |
| Accessibilité (axe-core, WCAG 2.2 AA + bonnes pratiques) | aucune violation sur les 37 pages, thèmes clair et sombre |
| `npm run test:responsive` | 37 pages × 8 largeurs (320 à 1920 px) : aucun débordement |
| `npm run test:perf` (10 pages, mobile simulé) | LCP 0,79 à 1,22 s, CLS 0, TBT 60 à 230 ms, 8 à 19 requêtes |
| Lighthouse 13.7 (accueil, Projets, Compétences, CV ; mobile et bureau) | 100 / 100 / 100 / 100 partout (performance, accessibilité, bonnes pratiques, SEO) |
| PDF du CV (pdf.js) | `cv-genere.pdf` et `cv-ats.pdf` d’une page, polices Geist TrueType intégrées, texte extractible |
| CSP | script injecté bloqué ; lecteur PDF, explorateur, pré-rendu et transitions sans erreur console |
| Captures | pages modifiées à 1440 px (clair) et 390 px (sombre), relues une à une |

Non couvert : le déploiement réel sur GitHub Pages (aucun push fait), Firefox et Safari (les
tests pilotent Chrome ou Edge), un essai manuel avec un lecteur d’écran.

### F. Documentation

| Document | État |
| --- | --- |
| `README.md` | réécrit : prérequis, installation, commandes, variables d’environnement, déploiement, index des documents |
| `GUIDE.md` | mis à jour : arborescence, niveaux de compétence, stages et CV, polices, vérifications, Lighthouse, CSP |
| `docs/TECHNIQUE.md` | nouveau : architecture, pages, composants, design system, responsive, fonctionnalités, CV, sécurité, SEO, performance, tests, dépendances et licences |
| `CHANGELOG.md` | nouveau |
| `docs/AUDIT.md` | ce document |
| `VOIX.md` | exemple « après » aligné sur la nouvelle accroche |
| `/docs` (dev) | niveaux sur la page Compétences, formulations « cartes » corrigées |
| `docs/audits/` | supprimé (contenu repris ici) |

### G. Commandes pour la production

```powershell
npm install
```

```powershell
npm run dev
```

```powershell
npm run build
```

```powershell
npm run verify
```

```powershell
npm run validate
```

```powershell
node scripts/serve-dist.mjs
```

Le déploiement se fait en fusionnant dans `main` : `deploy.yml` relance la vérification puis
publie sur GitHub Pages. Rien n’a été poussé ni publié pendant cette mission.

### H. Actions restantes

1. Répondre aux points du § 7 (dates des stages, langue maternelle, Origin Info System, fiches
   minces, Flutter) ; les champs à remplir sont indiqués dans `GUIDE.md`.
2. Remplacer `public/cv.pdf` par votre propre CV, ou le supprimer.
3. Relire le diff, puis commiter et pousser vous-même.
4. Changer le mot de passe de l’ancienne archive s’il sert encore ailleurs.
5. Plus tard : passer à TypeScript 7 (version majeure) après l’avoir essayé avec `npm run check`.

### Contrôle final

Question posée avant de rendre : un recruteur technique qui lit le site en deux minutes peut-il
dire ce que Mathieu sait faire, à quel niveau, et le vérifier ? Oui pour l’essentiel : l’accroche
dit la formation et la spécialité, la page Compétences relie chaque niveau à des travaux ouverts en
un clic, les fiches montrent le code. Ce qui reste faible est connu et listé : trois ou quatre fiches
minces et des dates de stage à confirmer. Ce sont des informations à fournir, pas du design à refaire.

## 9. Textes réécrits

| Où | Avant | Après | Pourquoi |
| --- | --- | --- | --- |
| Accueil, CV, métadonnées (accroche) | Je vis à Colmar, j’ai un bac pro Systèmes Numériques et je code surtout des applications web en PHP et MySQL. Mes travaux pratiques sont publiés sur GitHub, avec leur code commenté. | Je suis en deuxième année de BTS SIO, option SLAM, à Colmar, après un bac pro Systèmes Numériques. Je code surtout des applications web en PHP et MySQL, et mes TP sont publiés sur GitHub avec leur code commenté. | la formation en cours, l’information la plus utile, manquait (C2) |
| À propos, présentation | L’informatique m’intéresse depuis l’enfance, et j’ai choisi toutes mes formations en fonction. | J’ai choisi mes formations pour faire de l’informatique. Mon bac pro Systèmes Numériques (SN) m’a donné une base technique sur les systèmes, les équipements numériques et les réseaux… | formule toute faite, déjà citée comme « avant » dans `VOIX.md` |
| À propos, introduction | Je vis à Colmar (Alsace) et j’ai un bac pro… | Je vis à Colmar, en Alsace. Ma formation, ce qui m’attire dans l’informatique et ce que je fais à côté. | redite de l’accroche ; l’intro annonce maintenant le contenu de la page |
| Ce portfolio, introduction | Je l’ai construit moi-même. Voici comment il fonctionne, pour qui voudrait regarder sous le capot. | Je l’ai construit moi-même, avec Astro et TypeScript. Voici comment il fonctionne. | image familière remplacée par les outils |
| Contact | Une proposition qui correspond ? Le formulaire ci-dessous prépare l’e-mail pour vous. | (supprimé) | formule d’interface, le formulaire suit juste après |
| Contact, téléphone | Les appels passent par le filtrage automatique de mon téléphone et sont enregistrés automatiquement. | Les appels passent par un filtrage automatique et sont enregistrés. | « automatique » répété |
| Titres de page | Me *contacter*, Mon *parcours*, Compétences *techniques*, Curriculum *vitae*… | Contact, Parcours, Compétences, CV… | gabarit répété, surtitres redondants (I1) |
| Pong et Pac-Man, résumé | Deux jeux à coder en JavaScript dans le navigateur, à partir d’un protocole de TP et d’images fournies. | Un ping-pong et un Pac-Man codés en JavaScript pendant les séances, à partir d’un protocole de TP et d’images fournies. | dire lesquels et ce qui a été fait (« à coder » laissait croire à un sujet non réalisé) |
| Compétence PowerShell | Script pour automatiser la configuration des postes de travail | Script qui repère les postes compatibles avec Windows 11 (stage), exercices et rendu noté en TP | ne correspondait pas au stage GMA (I5) |
| Compétences, groupe | Hardware ; ordinateurs Desktop | Matériel ; ordinateurs de bureau | termes anglais |
| Fiche Alsace Up’ Intérim | …en le relancant et faisant un rapport a ma tutrice; | …suivi l’incident avec lui en le relançant, et fait un rapport à ma tutrice ; | fautes d’orthographe et de typographie |
| Stages, introduction | Ce que j’ai fait pendant mes périodes en entreprise. | Ce que j’ai fait pendant mes périodes en entreprise. Chaque stage a sa fiche, avec le détail des missions. | dire où trouver le détail, la liste ne montre que l’essentiel |
| Compétences, introduction | Pour chaque technologie : ce que j’en ai fait, et les stages ou projets où vous pouvez le vérifier. | … où vous pouvez le vérifier, et un niveau qui découle de ces preuves. | annoncer les niveaux et leur origine |
| CV, introduction | À lire ci-dessous ou à télécharger en PDF. | Une page, à lire ici ou à télécharger. La version ATS reprend le même contenu sans mise en page, pour les logiciels de recrutement. | expliquer la deuxième version |
