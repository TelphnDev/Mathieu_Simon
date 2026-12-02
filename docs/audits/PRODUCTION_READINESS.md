# Préparation à la production

Date : 2 décembre 2026. Les résultats « local » viennent du build de cette branche servi par
`scripts/serve-dist.mjs` (qui imite GitHub Pages). Les résultats « en ligne » viennent de
`https://simon-mathieu.fr`, qui sert **l'ancien déploiement** : les corrections de cet audit ne
sont pas encore publiées.

## Verdict

**Prêt pour le prochain déploiement**, à deux conditions :

1. relire et fusionner les changements (rien n'a été commité ni poussé) ;
2. changer le mot de passe exposé dans l'historique (voir `SECURITY_AUDIT.md`, S2). Cela ne bloque
   pas le site, mais c'est la seule action de sécurité qui reste ouverte.

## Architecture

- Astro 7.4.14, `output: "static"`, `build.format: "directory"`, `trailingSlash: "always"` en build.
- Contenu dans `src/data/*.ts` et une page `.astro` par projet ou stage (`src/content/`).
- JavaScript client limité : menu, thème, sommaire, explorateur de code, infobulles, lecteur PDF
  (pdf.js chargé à la demande), préchargement avec un budget de 10 pages.
- Pas de framework d'îlots (ni Svelte, ni React) : aucune directive `client:*`.
- Intégrations : `@astrojs/sitemap`, `dev-pages` (pages de dev en `astro dev` seulement), `cv-pdf`
  (PDF du CV imprimé par Chrome à la fin du build).

## Build

| Contrôle | Résultat (local) |
| --- | --- |
| `npm ci` | non relancé (voir « Limites ») ; `npm ls` cohérent avec le lockfile |
| `npm run check` | 0 erreur, 0 avertissement (100 fichiers) |
| `npm audit` | 0 vulnérabilité |
| `npm run build` | 32 pages, environ 5 s, `cv-genere.pdf` créé (1 page) |
| `npm run verify` | 42 fichiers HTML, 31 URL dans le sitemap, aucun problème |
| `npm test` (Chrome) | 148 réussis, 0 échec |
| `npm test` (Edge) | 148 réussis, 0 échec |
| `npm run test:responsive` | 32 pages × 8 largeurs, aucun débordement |

Avertissement de build connu : un chunk de plus de 500 Ko (`pdf.*.js`, la bibliothèque pdf.js). Il
n'est chargé que près d'un lecteur PDF, c'est acceptable.

Avertissement local : `engines.node >= 26.14.0` alors que Node 26.13.1 est installé sur ce poste
(`npm` affiche EBADENGINE). La CI prend la dernière 26.x (`check-latest: true`). Mettre Node à jour
en local.

## Déploiement

- `deploy.yml` (push sur `main`) appelle `verification.yml` (audit npm, types, build, verify, tests
  navigateur) puis `actions/deploy-pages`. Le déploiement n'a lieu que si toute la vérification passe.
- Permissions minimales par job ; actions épinglées par SHA (nouveau) ; `persist-credentials: false`
  (nouveau) ; Dependabot (nouveau).
- `public/CNAME` = `simon-mathieu.fr` ; `www.simon-mathieu.fr` redirige en 301 vers l'apex (en ligne).

### Fichiers `/_astro/` supprimés à chaque déploiement

GitHub Pages remplace l'artefact entier et sert le HTML avec `max-age=600`. Une page en cache peut
donc demander des fichiers qui n'existent plus. Corrigé côté client (rechargement unique, voir
`BUG_AUDIT.md` n°1). Une amélioration est possible, non faite pour garder le pipeline simple :
recopier dans `dist/_astro/` les fichiers du déploiement en ligne avant l'envoi de l'artefact. Les
pages périmées s'afficheraient alors directement, sans rechargement. À envisager seulement si le
rechargement gêne.

## Routes

- 31 pages dans le sitemap. La 404 renvoie le statut 404 sur une adresse inconnue, sans redirection
  (testé), avec `noindex, follow`.
- 10 anciennes adresses redirigées par pages statiques (`/projet` → `/projets/`, etc.), exclues du
  sitemap.
- Pages de dev `/docs/…` et `/cv/editeur` : **absentes de `dist/`**, et pas seulement exclues du
  sitemap (testé par `verify` et par le test e2e « page de documentation absente en production »).

## SEO

Vérifié par `verify-dist.mjs` et les tests : `<title>` et meta description uniques, canonical
absolu avec slash final, Open Graph et Twitter Cards (`og.png`), JSON-LD `Person` valide, `robots.txt`
avec le sitemap, `sitemap-index.xml`, flux RSS, `llms.txt`, `lang="fr"`, un seul `h1` par page.
Aucune page dupliquée : les redirections sont hors sitemap.

## Performance

Voir `PERFORMANCE_AUDIT.md`. En résumé : LCP de 0,84 à 1,32 s sur mobile simulé, CLS = 0 partout,
TBT de 61 à 179 ms. Les fiches avec explorateur de code ont un HTML lourd (jusqu'à 349 Ko non
compressé).

## Accessibilité

axe-core (WCAG 2.0/2.1/2.2 A et AA, plus les bonnes pratiques) sur les 31 pages, en thème clair et
sombre : 0 violation. Lien d'évitement, focus visible, `aria-current`, `prefers-reduced-motion`
(animations et transitions coupées) testés. Pas de défilement horizontal de 320 à 1920 px.

## Stabilité

- Erreurs console en production : causes établies et corrigées (voir `BUG_AUDIT.md`).
- Interactions rapides (navigation enchaînée, double clic) couvertes par des tests.
- Pas de fuite d'écouteurs entre pages (site multipage, pas de routeur client).

## Limites de cet audit

- **`npm ci` non relancé** : il supprime `node_modules` pendant qu'un autre serveur de dev tourne
  dans ce dossier. `npm ls` ne signale aucune incohérence, et la CI fait toujours un `npm ci`.
- **Firefox et Safari/WebKit non testés** : playwright-core utilise les navigateurs installés (Chrome,
  Edge, tous deux Chromium). Tester Firefox et WebKit demanderait de télécharger leurs binaires
  (`npx playwright install firefox webkit`). Je ne l'ai pas fait sans accord. Les View Transitions
  entre documents n'existent que dans Chromium et Safari 18.2+ ; Firefox affiche une navigation
  normale.
- **Lighthouse non lancé** (paquet absent, téléchargement non autorisé). Les mesures du rapport de
  performance sont faites avec Playwright et ne remplacent pas un score Lighthouse.
- Le site en ligne n'a pas été redéployé : la disparition des erreurs en production sera à vérifier
  après le prochain déploiement.

## Avant le prochain déploiement

1. Relire le diff, puis commit et pull request vers `main` (la CI rejouera tout).
2. Changer le mot de passe exposé (S2).
3. Vérifier dans Settings → Code security que *secret scanning* et *push protection* sont actifs.
4. Après le déploiement : ouvrir le site, naviguer entre deux pages, vérifier la console.
5. Facultatif : Lighthouse dans Chrome DevTools sur `/`, `/projets/` et `/projets/transcite/`.
