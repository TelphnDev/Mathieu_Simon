# Audit des bugs

Date : 2 décembre 2026 · Branche : `test` · Astro 7.4.14 · Node 26.13.1 en local (26.x le plus récent en CI)

Méthode : lecture de tout le code client (`src/layouts`, `src/components`, `src/pages`, `src/scripts`),
de la configuration (`astro.config.mjs`, workflows), reproduction dans Chrome piloté par
playwright-core, puis test de non-régression pour chaque correction quand c'était possible.

## Contexte qui change le périmètre de la demande

- **Pas de Svelte dans le projet.** `package.json` ne contient ni `svelte` ni `@astrojs/svelte`, et
  il n'y a aucun fichier `.svelte`. Le site est en Astro pur : HTML statique et petits scripts
  `<script>` regroupés par Astro. Les points 3.3 (runes, stores, hydratation) sont donc sans objet.
- **Pas de `ClientRouter` ni de `<ViewTransitions />`.** Les transitions sont les View Transitions
  natives entre documents (`@view-transition { navigation: auto }`). Chaque navigation recharge
  une vraie page : aucun écouteur ni minuteur ne survit d'une page à l'autre, donc pas de fuite
  mémoire ni de double initialisation entre les pages.
- **Pas de pages `list`, `builder`, `components` ou `composante`.** Les pages internes sont
  `/docs/...` et `/cv/editeur`, injectées seulement par `astro dev` (intégration `dev-pages`).
  Elles n'existent pas dans `dist/` : c'est vérifié par `npm run verify` et par un test e2e.
- **Domaine.** La demande cite `mathieu-simon.fr`. Ce nom ne résout pas en DNS. Le site en ligne,
  `public/CNAME` et `SITE` dans `astro.config.mjs` utilisent tous **`simon-mathieu.fr`**, qui répond.
  Je n'ai rien changé.

## Erreurs relevées en production

### 1. `Layout.D8LjX5Ws.css` en 404 — HIGH — corrigé

| Question | Réponse |
| --- | --- |
| URL demandée | `https://simon-mathieu.fr/_astro/Layout.D8LjX5Ws.css` (404 vérifié avec curl) |
| URL attendue | celle du dernier build ; au moment de l'audit `Layout.VbEnkU5Q.css` (200) |
| Qui la référence | une page HTML **d'un déploiement précédent**, gardée par le navigateur |
| Présente dans le build ? | non : aucun build actuel ne produit ce nom |
| Présente dans l'artefact déployé ? | non : toutes les pages en ligne référencent `Layout.VbEnkU5Q.css` |
| Cache ou déploiement ? | oui, c'est la cause |
| Chemins mal configurés ? | non : pas de `base`, domaine à la racine, `/_astro/` correct partout |

**Cause racine.** GitHub Pages sert le HTML avec `Cache-Control: max-age=600`. Un déploiement
remplace tout le site d'un coup, y compris `/_astro/`, dont les noms de fichiers contiennent une
empreinte du contenu. Pendant 10 minutes après un déploiement, un navigateur peut réutiliser une
page HTML en cache qui demande des fichiers supprimés. La page s'affiche alors sans style. Le
pré-rendu au survol (`experimental.clientPrerender`) et les déploiements rapprochés (plusieurs le
2 décembre) rendent le cas plus fréquent.

**Correction** (`src/layouts/Layout.astro`). Un écouteur `error` en phase de capture, placé avant
les feuilles de style, détecte l'échec d'un CSS, d'un préchargement ou d'un script de `/_astro/`
sur le même domaine et recharge la page **une seule fois**. Le navigateur revalide alors le HTML et
reçoit la version à jour. Un garde-fou en `sessionStorage` (une tentative par adresse et par
minute) empêche toute boucle. Les `rel="prefetch"`, facultatifs, sont ignorés.

**Test** : `page en cache après un déploiement : CSS absent → rechargement unique…` dans `tests/e2e.mjs`
(le CSS répond 404 une fois, puis la page doit être stylée et sans erreur ; un CSS toujours absent
ne doit pas provoquer plus de deux chargements).

**Autres 404.** `npm run verify` contrôle tous les liens internes de `dist/`. Le test e2e
« ressources » charge les 31 pages et échoue sur toute requête ≥ 400. Les deux passent.

### 2. `InvalidStateError: Transition was aborted… ViewTransition opt-in disabled` — HIGH — corrigé

**Reproduit** : navigation de `/` vers `/projets/` avec le CSS `Layout.*.css` forcé en 404. Résultat
avant correction : `pageerror: Transition was aborted because of invalid state. ViewTransition opt-in disabled`.

**Cause racine.** L'opt-in `@view-transition { navigation: auto; }` était dans `global.scss`, donc
dans `Layout.*.css`. Il faut l'opt-in sur les deux pages. Quand le CSS de la page d'arrivée ne se
charge pas (erreur n°1), la page d'arrivée n'a plus d'opt-in et Chrome abandonne la transition
lancée par la page de départ. Les deux erreurs de la console ont donc **la même origine**.

Le script déjà présent (`.catch()` sur les promesses de `pageswap` et `pagereveal`) ne pouvait pas
suffire. L'instrumentation montre `pagereveal … vt=false` dans la page d'arrivée : la promesse
rejetée appartient à la transition de la page de **départ**, déjà déchargée, et aucun JavaScript
ne peut plus l'intercepter.

**Correction.** L'opt-in (et sa désactivation sous `prefers-reduced-motion`) est maintenant dans une
balise `<style is:inline>` du `<head>` de `Layout.astro`. Il est écrit dans chaque page HTML et ne
dépend plus d'un fichier externe. Les animations (`::view-transition-old/new`) restent dans
`global.scss`. Les transitions sont conservées.

**Tests** : le test de l'erreur n°1 vérifie aussi l'absence de `pageerror`. Le test « transitions
entre pages : navigation enchaînée, retour et avance sans erreur » enchaîne quatre clics espacés de
60 ms, puis deux retours et une avance.

**Limite.** Les pages de redirection générées par Astro (`/projet/`, `/competence/`…) n'ont pas
d'opt-in. Aucun lien interne n'y mène : seule une ancienne adresse tapée ou un ancien favori peut
y conduire, avec au pire un message dans la console.

### 3. `unpaywall.js: got settings Object` — INFORMATIONAL — rien à faire

Ce message vient de l'**extension de navigateur Unpaywall**. Le mot n'apparaît nulle part dans le
dépôt (`git grep -i unpaywall` : 0 résultat) ni dans `dist/`. Le projet n'a pas été modifié.

## Autres bugs trouvés

| # | Criticité | Bug | Cause racine | Fichier | Correction | Test |
| --- | --- | --- | --- | --- | --- | --- |
| 4 | MEDIUM | Thème périmé sur une page rouverte par « Retour », sur une page pré-rendue au survol puis affichée, ou dans un autre onglet | Le thème n'était lu qu'une fois, au chargement. bfcache, pré-rendu et onglets ne relancent pas ce script | `Layout.astro`, `Header.astro` | `appliquerTheme()` relancé sur `pageshow` (persisted), `prerenderingchange` et `storage` ; libellé du bouton mis à jour (évènement `theme-applique`) | « thème : un changement dans un autre onglet est appliqué » |
| 5 | LOW | Double clic sur « Télécharger » (page CV) : le bouton reste bloqué sur « Téléchargement lancé » | Le second clic lisait le libellé déjà modifié comme libellé d'origine ; deux minuteurs concurrents | `src/pages/cv.astro` | Libellé d'origine lu une seule fois, minuteur annulé avant d'être relancé | « page CV : double clic sur Télécharger » |
| 6 | LOW | Lecteur PDF : après un échec de chargement de pdf.js, « Réessayer » échoue à chaque fois ; promesses rejetées non traitées au survol, au plein écran et au changement de page | La promesse d'`import()` rejetée restait en mémoire ; appels `void loadPdfJs().then(...)` sans gestion d'erreur | `PdfViewer.astro` | Promesse oubliée en cas d'échec ; helper `plusTard()` qui ignore les échecs facultatifs | couvert par le test existant du lecteur PDF (pas de régression) |
| 7 | LOW | Lecteur PDF : un nouvel essai après un échec partiel laissait les observateurs du premier essai actifs | `build()` recréait `IntersectionObserver` et `ResizeObserver` sans couper les anciens | `PdfViewer.astro` | `disconnect()` au début de `build()` | idem |
| 8 | LOW | Explorateur de code : exception si un dépôt n'a aucun fichier lisible | `depart.id` sur `undefined` | `ExplorateurCode.astro` | Garde `if (!depart) continue` | test existant de l'explorateur |
| 9 | LOW | Explorateur de code sur téléphone : défilement animé même avec « réduire les animations » | `scrollIntoView({ behavior: "smooth" })` passe outre `scroll-behavior` | `ExplorateurCode.astro` | `auto` si `prefers-reduced-motion: reduce` | — |
| 10 | LOW | Menu mobile resté ouvert sur une page rouverte par « Retour » (page figée) | État du menu figé avec la page dans le bfcache | `Header.astro` | Fermeture sur `pagehide` | — (le bfcache ne s'active pas dans Chrome piloté) |
| 11 | LOW | Script inline du `<head>` : constantes déclarées dans la portée globale | `const` au niveau supérieur d'un script classique | `Layout.astro` | Fonction immédiate | — |

## Points vérifiés sans défaut

- `set:html` : utilisé seulement pour le HTML de slot déjà échappé par Astro (`Fiche.astro`) et pour
  le JSON-LD, où `<` est échappé en `<` (`Seo.astro`). Aucun `innerHTML` côté client.
- Écouteurs de défilement : tous `passive`, limités à une image par `requestAnimationFrame`
  (`Fiche.astro`) ou ne modifiant une classe qu'au changement d'état (`Header.astro`).
- Accès à `window` et `document` : uniquement dans des `<script>` client, jamais dans le
  frontmatter rendu au build.
- Différences dev/prod : `trailingSlash` vaut `ignore` en dev et `always` en build, ce qui est
  voulu et documenté. Les pages de dev sont absentes du build (vérifié).
- Débordements horizontaux : aucun sur 32 pages × 8 largeurs (voir `TEST_PLAN.md`).

## Bugs restants

- Pas de conservation des fichiers `/_astro/` du déploiement précédent : une page HTML périmée se
  recharge une fois au lieu de s'afficher directement (voir `PRODUCTION_READINESS.md`).
- Chemin bfcache des points 4 et 10 : corrigé dans le code, mais non reproductible en automatisation
  (Chrome piloté par Playwright ne met pas les pages en bfcache). Vérification manuelle conseillée :
  ouvrir une page, aller sur une autre, changer de thème, revenir en arrière.
