# Plan de tests

## Choix de l'outillage

Le projet utilisait déjà **playwright-core** avec le Chrome installé, axe-core et un petit lanceur
maison (`tests/e2e.mjs`). Ajouter `@playwright/test` aurait téléchargé des navigateurs et dupliqué ce
lanceur, sans gain réel pour 150 tests séquentiels. J'ai donc étendu l'existant.

## Tests automatisés

### En CI à chaque push (`verification.yml`)

| Étape | Commande | Couvre |
| --- | --- | --- |
| Audit | `npm audit --audit-level=high` | failles connues des dépendances |
| Types | `npm run check` | TypeScript strict + Astro (100 fichiers) |
| Build | `npm run build` | rendu statique, images, polices, PDF du CV |
| dist/ | `npm run verify` | liens internes, métadonnées, canonical, sitemap, robots, CNAME, 404, pages de dev absentes |
| Navigateur | `npm test` | voir ci-dessous |

### `npm test` — 148 tests

- **Chaque page du sitemap** (31) : statut 200, titre, un seul `h1`, aucune erreur console ; axe en
  thème clair et sombre ; pas de défilement horizontal à 320 px.
- **404** : statut 404 sans redirection, adresse affichée, liens utiles, `noindex`, styles chargés
  depuis une adresse profonde ; `/docs` absent ; anciennes adresses redirigées.
- **Contenu et interactions** : 22 projets et leurs liens GitHub, menu mobile (ouverture, Échap),
  images WebP avec `alt`, CV (PDF d'une page A4), lecteur PDF (rendu, zoom, repli), préchargement
  (PDF au survol, budget de 10 pages), barre de progression, infobulles, explorateur de code (avec
  et sans JS), thème (bascule et mémorisation), Tab vers le lien d'évitement, `aria-current`,
  `prefers-reduced-motion`, JSON-LD, canonical et Open Graph, toutes les requêtes en succès.
- **Robustesse (nouveau)** :
  1. navigation enchaînée (4 clics espacés de 60 ms pendant les transitions), retour, retour, avance :
     aucune erreur ;
  2. page périmée après un déploiement : CSS en 404 → un seul rechargement, page stylée, aucune
     erreur de transition ; CSS toujours absent → pas de boucle (au plus 2 chargements) ;
  3. thème changé dans un autre onglet : appliqué, libellé du bouton compris ;
  4. double clic sur « Télécharger » (CV) : le libellé revient à la normale.

Environnements : Chrome (par défaut) et Edge (`$env:BROWSER="msedge"; npm test`). Tous deux sont
Chromium.

### Facultatifs, en local

| Commande | Couvre | Dernier résultat |
| --- | --- | --- |
| `npm run test:responsive` | 32 pages × 320, 375, 430, 768, 1024, 1280, 1440, 1920 px : défilement horizontal et éléments qui sortent de l'écran | aucun débordement |
| `npm run test:perf` | LCP, CLS, TBT, requêtes et poids sur 10 pages, mobile simulé | voir `PERFORMANCE_AUDIT.md` |

## Tests manuels

| Scénario | Étapes | Résultat attendu |
| --- | --- | --- |
| Thème et retour arrière (bfcache) | Page A → page B, changer de thème, « Retour » | A s'affiche avec le nouveau thème, bouton bien libellé |
| Menu et retour arrière | Téléphone : ouvrir le menu, quitter par un lien externe, revenir | Menu fermé |
| Pré-rendu | Chrome : survoler un lien du menu, changer de thème, cliquer le lien | Page d'arrivée dans le nouveau thème |
| Après un déploiement | Dans les 10 minutes qui suivent, naviguer sur le site ouvert avant | Aucune page sans style (au pire un rechargement bref), console sans `InvalidStateError` |
| Firefox | Parcourir les pages | Pas de transition entre pages (non prise en charge), le reste identique |
| Safari (iPhone) | Parcourir, menu, lecteur PDF | Transitions (Safari 18.2+), lecteur PDF utilisable |
| Clavier seul | Tab dans toutes les pages, Échap dans le menu, flèches dans le lecteur PDF | Focus toujours visible, aucune impasse |
| Éditeur du CV (dev) | `npm run dev`, `/cv/editeur`, enregistrer | Enregistrement accepté |
| CSRF (dev) | POST sur `http://localhost:4321/__cv` avec `Origin: https://exemple.com` | 403 |

## Scénarios de régression à garder

Pour toute modification de `Layout.astro`, `global.scss` ou des workflows :

1. `npm run validate` (types, build, verify, tests) ;
2. `npm run test:responsive` si la mise en page change ;
3. vérifier qu'aucune règle `@view-transition` n'est revenue dans un fichier SCSS (elle doit rester
   dans le `<style is:inline>` du layout).

## Non couvert

- Firefox et WebKit automatisés : binaires non téléchargés (voir `PRODUCTION_READINESS.md`).
- bfcache et pré-rendu (Speculation Rules) : inactifs dans Chrome piloté par Playwright, d'où les
  tests manuels ci-dessus.
- Le site en ligne : les tests portent sur `dist/` servi en local.
