# Audit de performance

Date : 2 décembre 2026.

## Méthode

`npm run test:perf` (`tests/perf.mjs`) charge chaque page de `dist/` dans Chrome, servie en local :

- mobile simulé : 412 × 823, densité 2,6, tactile ;
- CPU ralenti × 4, réseau à environ 1,6 Mb/s avec 150 ms de latence (proche du « Slow 4G » de Lighthouse) ;
- LCP et CLS mesurés par `PerformanceObserver` ; TBT calculé comme la somme des dépassements de
  50 ms des tâches longues ; poids transféré et nombre de requêtes lus par CDP.

**Ce ne sont pas des scores Lighthouse.** Lighthouse n'est pas installé et je ne l'ai pas téléchargé.
Le serveur local ne compresse pas les réponses, alors que GitHub Pages sert le HTML, le CSS et le JS
en gzip : le poids réel en ligne est nettement plus faible.

## Mesures (build de cette branche)

| Page | LCP (ms) | CLS | TBT (ms) | Requêtes | Transféré (Ko, non compressé) | HTML (Ko) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 1324 | 0,000 | 179 | 9 | 144 | 61 |
| `/projets/` | 1128 | 0,000 | 85 | 9 | 228 | 132 |
| `/a_propos/` | 856 | 0,000 | 103 | 8 | 103 | 26 |
| `/competences/` | 996 | 0,000 | 126 | 8 | 138 | 61 |
| `/stage/` | 872 | 0,000 | 102 | 8 | 105 | 28 |
| `/veille/` | 940 | 0,000 | 157 | 8 | 115 | 39 |
| `/contact/` | 840 | 0,000 | 83 | 8 | 103 | 26 |
| `/cv/` | 1052 | 0,000 | 168 | 18 | 130 | 31 |
| `/projets/transcite/` | 988 | 0,000 | 61 | 10 | 443 | 349 |
| `/projets/cas-momi/` | 1116 | 0,000 | 131 | 13 | 310 | 40 |

Seuils « bons » des Core Web Vitals : LCP ≤ 2,5 s, CLS ≤ 0,1, INP ≤ 200 ms (le TBT sert
d'approximation en laboratoire). **Toutes les pages sont sous ces seuils.** L'INP réel ne se mesure
qu'avec de vrais visiteurs : les gestionnaires d'évènements sont courts (bascule de classes), donc
pas de risque identifié.

## Ce qui est déjà bien fait

- Une seule police préchargée (Geist), auto-hébergée, avec des polices de repli aux métriques
  ajustées (pas de saut de mise en page). La serif d'accent n'est pas préchargée.
- Images converties en WebP à plusieurs tailles (`srcset`), `aspect-ratio` réservé : CLS = 0.
- pdf.js (500 Ko) et son worker (1,3 Mo) ne sont chargés qu'à l'approche d'un lecteur PDF
  (`IntersectionObserver`, marge de 800 px) ou au survol.
- Petit CSS mis directement dans la page (`inlineStylesheets: "auto"`). CSS principal de 20 Ko
  (non compressé).
- Préchargement limité à 10 pages par page visitée, désactivé en mode « économie de données » et en 2G.
- Défilement : écouteurs `passive`, calculs limités à une image par `requestAnimationFrame`, pas de
  `backdrop-filter` sur l'en-tête collant.

## Problèmes identifiés

| # | Criticité | Constat | Recommandation |
| --- | --- | --- | --- |
| P1 | MEDIUM | HTML des fiches avec explorateur de code : 349 Ko (`transcite`), 273 Ko (`conduite-auto`), 198 Ko (`api-notes-securisee`). Tout le code source est dans la page, coloré. | Le gzip de GitHub Pages divise ce poids par 5 à 8 environ. Pour aller plus loin : charger le contenu des fichiers à l'ouverture (un JSON par fichier). C'est un changement de fonctionnement, pas fait dans cet audit. |
| P2 | LOW | `/projets/` : 132 Ko de HTML (22 cartes avec leurs détails) | Acceptable. |
| P3 | LOW | TBT de 179 ms sur l'accueil avec un CPU ralenti × 4 | Sous le seuil. Pistes si besoin : les animations d'entrée de l'accueil. |
| P4 | INFO | Chunk pdf.js de plus de 500 Ko (avertissement Vite) | Chargé à la demande, rien à faire. |

## Optimisations faites pendant l'audit

Aucune optimisation de performance pure : les mesures n'en justifiaient pas. Deux corrections ont
un effet indirect :

- une page périmée n'attend plus indéfiniment un CSS en 404 : elle se recharge une fois ;
- l'opt-in des View Transitions est dans le HTML (quelques dizaines d'octets), ce qui supprime
  l'abandon de transition.

## Objectifs Lighthouse

Non mesurés (voir Méthode). Vu les mesures ci-dessus et les 0 violation axe, des scores supérieurs
à 90 en Performance et à 95 en Accessibilité, Bonnes pratiques et SEO sont plausibles, sans
garantie. À confirmer avec Lighthouse dans Chrome DevTools sur le site en ligne après déploiement.
