# Kit d'amélioration de portfolio

De quoi améliorer un autre portfolio étudiant (code, architecture, SEO, accessibilité,
performances) **sans changer son design**. Issu du portfolio de Mathieu SIMON ; rien dedans ne
dépend de ce site.

| Fichier | À quoi il sert |
|---|---|
| [AMELIORER.md](AMELIORER.md) | Le descriptif complet : rassembler le contenu (Moodle, projet FDLC, GitHub), architecture, technos, SEO, accessibilité, performances, tests, sécurité, ordre de travail. Se lit aussi comme une checklist. |
| [PROMPT.md](PROMPT.md) | Le texte à coller dans Claude Code, dans l'autre portfolio. |
| `fichiers/astro/` | Fichiers prêts à adapter pour un portfolio Astro (voir ci-dessous). |
| `fichiers/html-statique/` | Équivalents pour un portfolio en HTML simple : `<head>` SEO complet, `robots.txt`. |

## Utilisation

1. Copier tout le dossier `kit-portfolio/` à la racine de l'autre portfolio.
2. Ouvrir Claude Code dedans et coller le texte de `PROMPT.md`, crochets remplis.
3. Répondre à ses questions (parcours, stages, pages exigées, domaine).
4. Supprimer `kit-portfolio/` une fois le travail fini, ou le garder hors du build.

## Fichiers Astro

| Fichier | Destination | À adapter |
|---|---|---|
| `site.exemple.ts` | `src/data/site.ts` | toutes les valeurs |
| `Seo.astro` | `src/components/` | rien si `site.ts` suit le modèle ; appeler `<Seo {...props} />` dans le `<head>` du Layout |
| `utils.ts` | `src/utils.ts` | rien (`slugify`, `lienTelephone`, `idPersonne`, `ajouterIds` pour un sommaire) |
| `robots.txt.ts`, `llms.txt.ts`, `site.webmanifest.ts` | `src/pages/` | couleurs du manifeste ; listes à ajouter dans `llms.txt` |
| `Terme.astro` + `glossaire.exemple.ts` | `src/components/`, `src/data/glossaire.ts` | noms des variables CSS (tokens) du portfolio |
| `verify-dist.mjs` | `scripts/` | `SITE` (ou variable d'environnement), liste des fichiers attendus |
| `serve-dist.mjs` | `scripts/` | rien : sert `dist/` comme GitHub Pages (`node scripts/serve-dist.mjs 4324`) |
| `deploy.yml` | `.github/workflows/` | domaine dans le commentaire ; activer Pages → Source « GitHub Actions » |

Scripts à ajouter dans `package.json` :

```json
"check": "astro check",
"verify": "node scripts/verify-dist.mjs",
"validate": "npm run check && npm run build && npm run verify"
```

Dépendances : `@astrojs/check`, `typescript` (types), `@astrojs/sitemap` (sitemap) ;
`sass` seulement si le portfolio utilise SCSS.

## Récupérer un composant du portfolio de Mathieu

Plutôt que copier un fichier à la main, demandez la commande : `npm run exporter -- <Composant> [<Autre>…]`
dans son portfolio affiche deux lignes à lancer ici. Elles importent le composant avec ce dont il
a besoin, sans remplacer vos fichiers, et la seconde relancée récupère les nouvelles versions.
