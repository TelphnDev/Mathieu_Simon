# Portfolio de Mathieu SIMON

Portfolio et CV en ligne d'un étudiant en BTS SIO option SLAM, publié sur
[simon-mathieu.fr](https://simon-mathieu.fr) : projets et TP avec leur code, stages, compétences
reliées à leurs preuves, veille technologique, CV en deux versions (mise en page et ATS).

- **Astro 7** en rendu 100 % statique, **TypeScript**, **SCSS**
- Un fichier `.astro` par projet et par stage (`src/content/`), le reste du contenu dans `src/data/`
- CV généré depuis les pages du site, imprimé en PDF à la fin du build
- Déployé sur **GitHub Pages** par GitHub Actions, après vérification automatique

## Prérequis

- **Node.js 26.14 ou plus** (version fixée dans `.nvmrc`, vérifiée par `engines` dans `package.json`)
- **Google Chrome** (ou Microsoft Edge) : les tests et la fabrication des PDF du CV le pilotent
  avec `playwright-core`, qui ne télécharge aucun navigateur

## Installer et lancer

```powershell
npm install
```

```powershell
npm run dev
```

Le site s'ouvre sur http://localhost:4321. En développement seulement :

- **http://localhost:4321/docs/** documente l'architecture, chaque composant, les design tokens,
  les pages, les projets et les tests, à partir du code ;
- **http://localhost:4321/cv/editeur/** permet de choisir et d'ajuster le CV.

Ces pages ne sont jamais publiées (`npm run verify` le contrôle).

## Construire, vérifier, tester

```powershell
npm run validate
```

Enchaîne `check` (TypeScript et Astro), `build` (site dans `dist/` et PDF du CV), `verify`
(contrôles de `dist/`) et `test` (tests dans un vrai Chrome). S'arrête à la première erreur.

| Commande | Rôle |
| --- | --- |
| `npm run dev` | serveur de développement |
| `npm run build` | site statique dans `dist/`, puis `cv-genere.pdf` et `cv-ats.pdf` |
| `npm run preview` | aperçu de `dist/` |
| `npm run check` | erreurs TypeScript et Astro |
| `npm run verify` | liens, métadonnées, sitemap, 404, pages de dev absentes, aucun mot de passe en clair |
| `npm test` | pages, accessibilité (axe), CSP, CV, lecteur PDF, explorateur de code, clavier… |
| `npm run test:responsive` | chaque page à 8 largeurs, de 320 à 1920 px |
| `npm run test:perf` | LCP, CLS, TBT et poids de 10 pages sur mobile simulé |
| `npm run audit` | build puis rapport de poids détaillé (`scripts/audit-build.mjs`) |

Pour servir `dist/` exactement comme GitHub Pages (page 404 comprise) :

```powershell
node scripts/serve-dist.mjs
```

## Variables d'environnement

Toutes sont facultatives. Aucun fichier `.env` n'est nécessaire (les fichiers `.env*` sont ignorés par Git).

| Variable | Utilisée par | Effet |
| --- | --- | --- |
| `GITHUB_TOKEN` | `src/data/score.ts`, `src/data/code.ts`, `scripts/partage.mjs` | lecture des dépôts GitHub (score des projets, explorateur de code) sans la limite de 60 requêtes par heure. Fourni automatiquement en CI. |
| `ANALYZE=true` | `astro.config.mjs` | `stats.html` : poids des bundles JavaScript |
| `BROWSER=msedge` | `tests/e2e.mjs` | lance les tests dans Edge |
| `CHECK_EXTERNAL=1` | `tests/e2e.mjs` | vérifie aussi que les liens GitHub répondent |

Sans réseau, le build réutilise le dernier résultat connu des dépôts GitHub (cache dans
`node_modules/.cache/`).

## Déployer

Rien à lancer à la main. `.github/workflows/verification.yml` vérifie chaque branche
(`npm ci`, `npm audit`, `check`, `build`, `verify`, `test`) ; `deploy.yml` publie `main` sur
GitHub Pages après cette vérification. Les réglages à faire une fois sur GitHub sont dans
[GUIDE.md](GUIDE.md#12-déploiement-github-pages).

## Documentation

| Document | Contenu |
| --- | --- |
| [GUIDE.md](GUIDE.md) | maintenance au quotidien : modifier le contenu, ajouter un projet ou un stage, CV, SEO, déploiement |
| [docs/TECHNIQUE.md](docs/TECHNIQUE.md) | architecture, composants, design system, pages, responsive, SEO, sécurité, tests, dépendances |
| [VOIX.md](VOIX.md) | comment écrire les textes du site |
| [docs/AUDIT.md](docs/AUDIT.md) | audit du site, stratégie de la refonte, informations à confirmer, rapport final |
| [CHANGELOG.md](CHANGELOG.md) | historique des changements |

## Licence

Réutilisation du code autorisée **sans usage commercial** et **en mentionnant l’auteur**
(sauf comptes autorisés) ; le contenu personnel (CV, textes, photos) n’est pas réutilisable.
Détails dans [LICENSE](LICENSE).
