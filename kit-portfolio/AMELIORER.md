# Améliorer un portfolio BTS SIO : code, architecture, SEO, accessibilité, performances

Ce document décrit ce qu'un portfolio étudiant doit faire **sous le capot** pour être propre,
bien référencé, accessible et facile à maintenir. Il vient du portfolio de Mathieu SIMON (Astro 7,
GitHub Pages), mais il s'applique à n'importe quel portfolio, quelle que soit sa techno.

**Le design n'est pas concerné.** Couleurs, polices, mise en page et animations restent ceux du
propriétaire du portfolio. On ne touche au visuel que pour corriger un vrai défaut (texte illisible,
contraste insuffisant, page qui déborde sur mobile, élément inutilisable au clavier).

Chaque point dit **quoi faire**, **pourquoi**, et **comment vérifier**. Les points marqués *(Astro)*
ont un équivalent pour les autres technos, indiqué juste après.

---

## 0. Avant de toucher au code : rassembler le contenu

Un portfolio bien codé avec un contenu vague ou faux ne sert à rien. Le contenu vient de trois
sources ; il faut les parcourir avant d'écrire quoi que ce soit.

### 0.1 Moodle du lycée

- Lister les cours où l'étudiant est inscrit (blocs 1, 2, 3, AP, préparation E5/E6…).
- Pour chaque cours : les séquences et séances, les documents fournis (sujets, fiches de savoirs) et
  **ce que l'étudiant a rendu** (page de chaque devoir : « Remis pour évaluation », fichiers déposés,
  note et commentaire s'il y en a).
- Lire les fichiers rendus (.docx, .odt, .xlsx, .pdf) pour savoir ce qui a vraiment été fait : les
  formules d'un tableur, les étapes d'un compte rendu, les captures.
- Relever les dates limites et les dates de rendu : elles servent aux dates des fiches.

Règles :

- On n'écrit « rendu » que si Moodle affiche « Remis pour évaluation ».
- On ne publie pas les documents des professeurs (sujets, corrections) : on les cite.
- On ne publie jamais un flag, un mot de passe, une clé, ni le nom d'un camarade.
- On ne s'inscrit pas à un cours et on ne dépose rien à la place de l'étudiant.
- Un document qui contient des données personnelles (attestation de stage, CV d'un autre) ne va
  pas sur le site.

### 0.2 Le projet FDLC (Foire du Livre de Colmar)

C'est en général le plus gros projet d'équipe de l'année. Il faut retrouver :

- le dépôt (GitHub ou archive), la partie codée par l'étudiant (ses commits, ses fichiers) ;
- l'architecture : front (Angular / Ionic ?), API PHP, base de données, authentification ;
- ce qui est original : sécurité (requêtes préparées, rôles, journal), appels à une API externe
  (BnF…), gestion des droits ;
- des captures d'écran propres, sans données personnelles réelles.

Sur la fiche du portfolio, distinguer clairement **ce que l'étudiant a fait** de ce que l'équipe a
fait. Si le dépôt est commun, le score ou les statistiques ne doivent compter que ses commits.

### 0.3 GitHub

- Lister les dépôts publics du compte (nom, description, langage, date du premier et du dernier
  commit, nombre de commits de l'étudiant).
- Un dépôt = un projet potentiel. Un dépôt vide, un fork non modifié ou un exercice de 10 lignes ne
  méritent pas une fiche ; on peut les regrouper dans une fiche « exercices ».
- Lire le README et le code pour décrire le projet avec des faits : ce qu'il fait, comment, ce qui a
  posé problème.
- Lien vers le dépôt sur chaque fiche concernée.

### 0.4 Ce qu'il faut demander à l'étudiant

Ne jamais inventer. Demander directement :

- parcours exact (diplômes, années, établissements), stages (entreprise, ville, dates, missions) ;
- coordonnées à publier (e-mail pro, téléphone ou non, LinkedIn, GitHub) ;
- le CV en PDF **à jour et à son nom** ;
- les pages exigées par le lycée (ne jamais en supprimer une) ;
- le domaine ou l'adresse de publication.

---

## 1. Architecture du code

### 1.1 Séparer le contenu de l'affichage

**Quoi.** Toutes les informations (nom, liens, textes, projets, compétences, stages) vivent dans
des fichiers de données. Les composants et les pages ne contiennent aucun texte personnel en dur.

**Pourquoi.** On modifie le contenu sans risquer de casser la mise en page, et une seule
modification se propage partout (en-tête, pied de page, SEO, données structurées).

**Comment.**

- un fichier d'identité (`site.ts` ou `site.json`) : nom, profil, ville, e-mail, liens, menu,
  valeurs SEO par défaut, chemin du CV ;
- un fichier par projet et par stage, avec ses métadonnées en haut et son texte en bas ;
- les listes (compétences, parcours, veille, glossaire) dans leurs propres fichiers.

**Vérifier.** Chercher le nom de l'étudiant dans `src/components/` : il ne doit apparaître nulle part.

### 1.2 Un fichier par projet, une page générée

**Quoi.** Ajouter un projet = créer un fichier, rien d'autre. La liste, la carte, la fiche, le
sitemap et les liens entre pages se mettent à jour seuls.

**Comment** *(Astro)* : un dossier `src/content/projets/`, un fichier par projet qui exporte ses
infos, un module qui les lit tous avec `import.meta.glob`, et une page `src/pages/projets/[slug].astro`
avec `getStaticPaths()`. Un fichier `_modele.astro` (ignoré grâce au `_`) sert de point de départ.
Les content collections d'Astro conviennent aussi.

*Autres technos* : un tableau de projets en JSON lu par une boucle (JS, PHP, React). Éviter de
dupliquer une page HTML par projet à la main.

**Vérifier.** Copier le modèle, le remplir, lancer le site : la nouvelle fiche apparaît partout sans
autre modification.

### 1.3 Valider les données au build

**Quoi.** Le build échoue avec un message clair si une donnée est fausse : champ manquant, date mal
écrite, catégorie inconnue, résumé trop long, mot de glossaire absent.

**Pourquoi.** Une erreur repérée sur son PC ne part pas en ligne.

**Comment.** Types TypeScript pour les métadonnées (l'éditeur souligne un champ oublié) et
`throw new Error("<fichier> : …")` dans le module qui lit les fichiers.

### 1.4 Des composants courts et documentés

- un composant = une responsabilité (carte de projet, liste de technologies, lien externe, SEO) ;
- un commentaire en tête qui dit à quoi il sert, avec un exemple d'utilisation ;
- un commentaire sur chaque paramètre (`interface Props` en Astro, PropTypes ou types en React) ;
- pas de bannière décorative en commentaire (`// ─────────`), pas de commentaire qui répète le code.

### 1.5 Les styles

- **tokens** : toutes les couleurs, tailles, espacements et durées en variables CSS dans un seul
  fichier ; thème sombre en redéfinissant ces variables ;
- **points de rupture** dans un seul fichier (variables SCSS ou commentaires) ;
- **styles globaux** limités à la base et aux classes vraiment partagées ;
- le reste dans le style du composant (scoped en Astro et Vue, CSS modules en React) ;
- un tableau ou un bloc de code large dans une grille : `min-width: 0` sur son parent et
  `overflow-x: auto` sur un conteneur, sinon toute la page déborde sur mobile.

On garde les valeurs du design existant : il s'agit de les **ranger** dans des variables.

### 1.6 Moins de fichiers, moins de dépendances

- supprimer le code mort, les anciennes versions, les fichiers « copie » (les ranger dans `archive/`
  hors du build s'il faut les garder) ;
- aucune bibliothèque côté visiteur sans raison forte (pas de jQuery pour un menu, pas de bibliothèque
  d'animation pour un fondu) ;
- **pas de défilement « fluide » maison** au JavaScript : les navigateurs lissent déjà la molette, et
  ces scripts provoquent des bugs (la page remonte, se bloque, se bat avec les ancres). Pour les
  ancres, `scroll-behavior: smooth` en CSS suffit, désactivé avec `prefers-reduced-motion`.

### 1.7 Une page de documentation pour le développeur

Une page visible seulement en développement (en Astro : une route injectée uniquement par
`astro dev`) qui explique l'architecture, chaque composant, les champs d'un projet et les recettes
courantes, en lisant le code lui-même. Sinon, au minimum, un `GUIDE.md` : où modifier quoi.

---

## 2. Technologies recommandées

Si le portfolio est déjà fait dans une autre techno et fonctionne, **on le garde** et on applique
les points de ce document dans cette techno. Pour un nouveau départ :

| Besoin | Choix conseillé | Pourquoi |
|---|---|---|
| Générateur | **Astro** (rendu statique) | HTML pur en sortie, zéro JavaScript par défaut, composants, TypeScript |
| Langage | TypeScript | erreurs vues dans l'éditeur |
| Styles | CSS ou SCSS + variables CSS | pas de framework CSS imposé au design existant |
| Hébergement | GitHub Pages (ou Netlify, Vercel) | gratuit, HTTPS, déploiement à chaque push |
| Déploiement | GitHub Actions | build + vérifications avant publication |
| Images | `astro:assets` (`<Image>`) | WebP, tailles multiples, dimensions fixées |
| Polices | auto-hébergées (`fonts` d'Astro, Fontsource) | pas d'appel à Google Fonts (RGPD, vitesse) |
| PDF | pdf.js chargé à la demande | les PDF intégrés ne s'affichent pas sur mobile |
| Formulaire | `mailto:` pré-rempli, ou Formspree / Web3Forms | GitHub Pages n'a pas de serveur |

Garder les dépendances à jour (`npm outdated`) et fixer la version de Node (`.nvmrc` + `engines`).

---

## 3. SEO

### 3.1 Dans chaque page

- un `<title>` unique et descriptif : « Projet X | Prénom NOM » ;
- une `meta description` unique, 140 à 160 caractères, qui dit ce qu'on trouve sur la page ;
- `<html lang="fr">` ;
- un seul `<h1>`, puis des `<h2>` et `<h3>` dans l'ordre, sans sauter de niveau ;
- une URL canonique absolue (`<link rel="canonical" href="https://domaine/page/">`) ;
- Open Graph et Twitter Card : titre, description, image 1200 × 630 avec texte alternatif, URL ;
- `noindex` sur la 404 et les pages de test.

Tout cela dans **un seul composant SEO** alimenté par le fichier d'identité ; chaque page ne lui
passe que son titre, sa description et son fil d'Ariane. Voir `fichiers/astro/Seo.astro`.

### 3.2 Données structurées (JSON-LD)

- `Person` (nom, métier, ville, liens `sameAs`, diplôme) et `WebSite` sur toutes les pages ;
- `BreadcrumbList` sur les pages intérieures ;
- `SoftwareSourceCode` ou `CreativeWork` sur une fiche projet, avec l'auteur qui renvoie à la `Person`
  par son `@id`.

Échapper `<` dans le JSON (`.replace(/</g, "\\u003c")`). Vérifier avec le validateur schema.org.

### 3.3 Fichiers générés

- `sitemap-index.xml` (intégration `@astrojs/sitemap`), sans la 404 ni les redirections ;
- `robots.txt` qui pointe vers le sitemap ;
- `llms.txt` : résumé du site en Markdown pour les assistants IA, généré depuis les données ;
- `site.webmanifest`, favicon SVG + ICO, `apple-touch-icon.png`.

Le domaine n'est écrit **qu'une fois** (constante `SITE` dans la config) et tout le reste en dépend.

### 3.4 Adresses

- des URL lisibles en minuscules avec tirets (`/projets/gestion-de-parc/`) ;
- une seule forme : avec ou sans slash final, partout pareil (GitHub Pages sert `page/index.html`
  et redirige `/page` vers `/page/`) ;
- quand une adresse change, une redirection depuis l'ancienne. Attention : une redirection passe
  avant une vraie page de même adresse.

### 3.5 Le texte

- dire les choses concrètement : techno, contexte (BTS SIO, bloc, stage), résultat ;
- pas de remplissage (« passionné par les nouvelles technologies ») ni de mots-clés répétés ;
- ville et formation dans la description d'accueil (recherche locale de recruteurs et de jurys).

---

## 4. Accessibilité (WCAG 2.2 niveau AA)

- **contraste** : 4,5:1 pour le texte, 3:1 pour les grands titres et les contours de boutons, dans
  les deux thèmes ;
- **clavier** : tout s'utilise avec Tab, Entrée, Échap ; un lien « Aller au contenu » en premier ;
  focus toujours visible (`:focus-visible`) ;
- **images** : `alt` qui décrit ce que montre l'image ; `alt=""` si elle est décorative ;
- **liens** : texte qui a du sens hors contexte (pas « cliquez ici ») ; un lien externe le signale
  (`target="_blank"` + `rel="noopener"` + mention « nouvel onglet » pour les lecteurs d'écran) ;
- **formulaires** : un `<label>` par champ, erreurs annoncées, `autocomplete` renseigné ;
- **menu mobile** : bouton avec `aria-expanded` et `aria-controls`, fermeture par Échap, page derrière
  bloquée tant qu'il est ouvert ;
- **mouvement** : toutes les animations coupées avec `prefers-reduced-motion: reduce` ;
- **cibles tactiles** d'au moins 44 × 44 px ;
- **mots techniques** : une infobulle accessible (bouton + `popover`, voir
  `fichiers/astro/Terme.astro`) aide un jury non spécialiste. Une seule fois par mot et par page, et
  la bulle doit tenir dans l'écran d'un téléphone.

**Vérifier.** axe DevTools ou Lighthouse (score accessibilité ≥ 95), navigation complète au clavier,
zoom à 200 %, lecteur d'écran (NVDA) sur l'accueil et une fiche.

---

## 5. Performances

Objectif : Lighthouse ≥ 95 partout, LCP < 2,5 s, CLS < 0,1, INP < 200 ms.

- site **statique** : HTML prêt, aucun rendu côté client pour du contenu fixe ;
- **images** : WebP/AVIF, `width` et `height` (évite les sauts de mise en page), `loading="lazy"`
  sauf pour l'image principale, `srcset` pour les tailles ;
- **polices** : auto-hébergées, un ou deux fichiers variables, `font-display: swap`, préchargement de
  la police principale seulement ;
- **CSS** : minifié, petit CSS mis directement dans la page (`inlineStylesheets: "auto"` en Astro) ;
- **JavaScript** : uniquement ce qui sert (menu, thème) ; les gros scripts (pdf.js) chargés seulement
  sur les pages qui en ont besoin, quand l'élément approche de l'écran ;
- **préchargement** des pages au survol (`prefetch` d'Astro, Speculation Rules) ;
- écouteurs de défilement `passive: true` ; pas de travail à chaque pixel de défilement.

**Vérifier.** Lighthouse en navigation privée, mode mobile ; `ANALYZE=true npm run build` avec
`rollup-plugin-visualizer` pour voir le poids des scripts.

---

## 6. Qualité et vérifications automatiques

Trois niveaux, enchaînés par une commande `npm run validate` :

1. **types** : `astro check` (ou `tsc --noEmit`) ;
2. **build + vérification de `dist/`** (script sans dépendance, voir `fichiers/astro/verify-dist.mjs`) :
   titre, description, canonical et `h1` unique sur chaque page, titres et descriptions non dupliqués,
   liens internes et fichiers existants, `alt` sur chaque image, sitemap cohérent, `robots.txt`,
   404, pages de développement absentes ;
3. **tests dans un vrai navigateur** (Playwright) : chaque page sans erreur console, aucun débordement
   horizontal sur mobile, menu au clavier, thème mémorisé, redirections, formulaire.

Le workflow GitHub Actions (`fichiers/astro/deploy.yml`) lance les types, le build et la vérification
**avant** de publier : un site cassé ne part pas en ligne.

Tester aussi comme un visiteur : téléphone réel, mode sombre, connexion lente (DevTools « Slow 4G »),
tous les liens du menu, tous les boutons, un PDF, le formulaire, une adresse qui n'existe pas.

---

## 7. Sécurité et vie privée

- aucun secret dans le dépôt (clé d'API, mot de passe) ; variables d'environnement côté build ;
- pas de données personnelles d'autres personnes (CV, attestations, noms de camarades) ;
- e-mail affiché seulement si l'étudiant le veut ; téléphone avec son accord explicite ;
- liens externes avec `rel="noopener noreferrer"` ;
- pas de traceur ni de Google Analytics sans bannière de consentement ; préférer rien, ou une
  solution sans cookie ;
- HTTPS forcé (case « Enforce HTTPS » de GitHub Pages).

---

## 8. Contenu attendu d'un portfolio BTS SIO

À adapter aux consignes du lycée. **Ne jamais supprimer une page demandée** : si son contenu manque,
la garder et signaler ce qu'il faut fournir.

- Accueil : qui, quelle formation, où, projets choisis, contact ;
- À propos / parcours : diplômes et années ;
- CV en PDF (lecteur intégré + téléchargement) ;
- Stages : une fiche par stage (entreprise, ville, dates, missions, outils, documents) ;
- Projets : fiches classées par catégorie, avec code, captures, contexte et ce que l'étudiant a fait ;
- Compétences, reliées aux projets qui les prouvent ;
- Veille technologique : un sujet, des sources datées, une synthèse ;
- Contact ; page 404.

---

## 9. Ordre de travail conseillé

1. Lire tout le code existant et lancer le site tel quel.
2. Rassembler le contenu (section 0) et poser les questions à l'étudiant.
3. Mettre en place la séparation contenu / affichage et les fichiers de données.
4. SEO (composant unique, fichiers générés).
5. Accessibilité, puis performances.
6. Vérifications automatiques et déploiement.
7. Audit final comme un visiteur, sur téléphone et ordinateur.
8. Documenter (`GUIDE.md` ou page de doc) pour que l'étudiant puisse continuer seul.

À chaque étape : le design visible ne change pas, sauf correction d'un défaut réel.
