# Rapport de remédiation

Date : 2 décembre 2026 · Branche `test` · **Rien n'a été commité, poussé ni déployé.**

L'arbre de travail contenait déjà 33 fichiers modifiés non commités, issus de travaux en cours.
Les corrections ci-dessous s'y ajoutent sans les annuler. Dans `git diff`, seules les lignes
décrites ici viennent de l'audit.

## Fichiers modifiés par l'audit

| Fichier | Changement |
| --- | --- |
| `src/layouts/Layout.astro` | Opt-in `@view-transition` dans un `<style is:inline>` ; script du `<head>` enveloppé dans une fonction immédiate ; thème réappliqué (`pageshow`, `prerenderingchange`, `storage`) ; rechargement unique si un fichier `/_astro/` échoue ; commentaires mis à jour |
| `src/styles/global.scss` | Retrait des deux règles `@view-transition`, déplacées dans le layout (les animations restent) |
| `src/components/Header.astro` | Libellé du bouton de thème suivi de l'évènement `theme-applique` ; menu refermé sur `pagehide` |
| `src/components/PdfViewer.astro` | Promesse d'import de pdf.js oubliée en cas d'échec ; helper `plusTard()` sans rejet non traité ; observateurs coupés avant un nouvel essai |
| `src/components/ExplorateurCode.astro` | Garde si aucun fichier ; défilement sans animation sous `prefers-reduced-motion` |
| `src/pages/cv.astro` | Bouton « Télécharger » : libellé d'origine lu une fois, minuteur unique |
| `astro.config.mjs` | Endpoint de dev `/__cv` : contrôle de `Origin` (même origine) et de `Host` (local) |
| `.github/workflows/verification.yml` | Actions épinglées par SHA, `persist-credentials: false`, étape `npm audit --audit-level=high` |
| `.github/workflows/deploy.yml` | `actions/deploy-pages` épinglée par SHA |
| `.github/dependabot.yml` | **Nouveau** : mises à jour npm (hebdomadaires) et actions (mensuelles) |
| `tests/e2e.mjs` | 4 nouveaux tests (section « Robustesse ») ; variable `BROWSER` pour lancer Edge |
| `tests/responsive.mjs` | **Nouveau** : balayage de 8 largeurs sur toutes les pages |
| `tests/perf.mjs` | **Nouveau** : LCP, CLS, TBT et poids sur mobile simulé |
| `package.json` | Scripts `test:responsive` et `test:perf` |
| `GUIDE.md` | Les deux nouvelles commandes, Edge, renvoi vers `docs/audits/` |
| `archive/projets_code/Fdlc2026-master/php/Connexion_fdlc.php` | Mot de passe MySQL remplacé par `''` |
| `docs/audits/*.md` | **Nouveau** : ces six rapports |

Aucun fichier supprimé. Aucune dépendance ajoutée, retirée ou mise à jour : `package-lock.json` est
inchangé.

## Dépendances

| Paquet | Version | Décision |
| --- | --- | --- |
| astro | 7.4.14 | Déjà au-delà de la correction 7.4.7 ; configuration statique non concernée |
| autres | inchangées | `npm audit` : 0 vulnérabilité |

## Avant / après

| Mesure | Avant | Après |
| --- | --- | --- |
| Erreur « ViewTransition opt-in disabled » quand le CSS manque | reproduite | absente (test) |
| Page sans style quand le CSS d'un ancien déploiement manque | reste sans style | rechargée une fois, stylée (test) |
| POST sur `/__cv` depuis un autre site (dev) | accepté (passait au traitement) | 403 |
| Actions GitHub | étiquettes `v7` / `v5` modifiables | SHA de commit |
| Audit npm en CI | absent | bloquant au niveau high |
| `npm run check` | 0 erreur | 0 erreur |
| `npm run verify` | OK | OK |
| `npm test` (Chrome) | 144 réussis | 148 réussis |
| `npm test` (Edge) | non lancé | 148 réussis |
| Responsive 320 → 1920 px | 320 px seulement en CI | 8 largeurs (script facultatif), 0 débordement |
| `npm audit` | 0 | 0 |

« Avant » pour les deux premières lignes : reproduit avec le build fait **avant** les corrections,
par un script Playwright jetable dont le scénario a été repris dans `tests/e2e.mjs`.

## Actions restantes

| Priorité | Action | Qui |
| --- | --- | --- |
| Haute | Changer le mot de passe MySQL exposé dans l'historique public (commit `e313d5c`) | propriétaire |
| Haute | Relire le diff, commit, pull request vers `main` | propriétaire |
| Moyenne | Vérifier *secret scanning* et *push protection* (Settings → Code security) | propriétaire |
| Moyenne | Après le déploiement : naviguer sur le site en ligne et vérifier la console | propriétaire |
| Basse | Tester Firefox et WebKit (`npx playwright install firefox webkit`, téléchargement d'environ 200 Mo) | à décider |
| Basse | Lighthouse sur le site en ligne | propriétaire |
| Basse | Mettre Node à jour en local (≥ 26.14.0, exigé par `engines`) | propriétaire |
| Basse | Mettre à jour la branche locale `main` (`git fetch`, elle est en retard sur `origin/main`) | propriétaire |
| Optionnelle | Conserver les fichiers `/_astro/` du déploiement précédent (voir `PRODUCTION_READINESS.md`) | à décider |
| Optionnelle | Charger le code de l'explorateur à la demande (HTML des fiches plus léger) | à décider |
