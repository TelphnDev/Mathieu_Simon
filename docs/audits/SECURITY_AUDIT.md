# Audit de sécurité

Date : 2 décembre 2026. Références : OWASP Top 10 (2021), OWASP ASVS 4 (niveau 1, adapté à un site
statique), OWASP Cheat Sheets (XSS, CSRF, Secrets Management), recommandations de GitHub pour
durcir les workflows Actions.

Surface d'attaque : un site **100 % statique** (HTML, CSS, JS) servi par GitHub Pages. Il n'y a ni
serveur applicatif, ni base de données, ni authentification, ni formulaire envoyé à un serveur (le
formulaire de contact ouvre un `mailto:`). Les risques concernent surtout le build, la chaîne
d'approvisionnement, les secrets du dépôt et le poste de développement.

## Synthèse

| # | Criticité | Sujet | État |
| --- | --- | --- | --- |
| S1 | MEDIUM | CSRF sur l'endpoint de dev `/__cv` (réécriture de `cv.json` / `cv.pdf`) | corrigé |
| S2 | MEDIUM | Mot de passe de base de données dans `archive/`, dépôt public | masqué dans l'arbre de travail ; **reste dans l'historique** |
| S3 | MEDIUM | Workflows : actions sur étiquettes modifiables, jeton laissé dans `.git/config`, pas d'audit npm, pas de Dependabot | corrigé |
| S4 | INFO | Alerte Dependabot Astro (`/_image`) | non concerné (version et configuration) |
| S5 | INFO | En-têtes HTTP de sécurité absents | limite de GitHub Pages, documentée |
| S6 | INFO | XSS, scripts externes, sourcemaps, fichiers de debug | aucun problème |

## S1 — CSRF sur `/__cv` (serveur de dev) — MEDIUM — corrigé

`astro.config.mjs` ajoute en dev un middleware `POST /__cv` (écrit `src/data/cv.json`) et
`POST /__cv/pdf` (remplace `public/cv.pdf`). Le seul contrôle vérifiait que **l'adresse IP de la
connexion** était celle de l'ordinateur. Or, quand le développeur visite un site malveillant
pendant que `npm run dev` tourne, c'est son propre navigateur qui envoie la requête : l'IP est
locale. Un `POST` en `text/plain` est une requête « simple » qui part sans pré-vol CORS : un site
tiers pouvait donc réécrire le CV (OWASP A01, CSRF).

**Correction.** L'en-tête `Origin` doit exister et désigner le serveur lui-même (même `host`), et
l'en-tête `Host` doit être `localhost` ou une adresse de la machine. Ce second contrôle protège du
DNS rebinding.

**Vérification** (serveur de dev lancé, corps volontairement invalide pour ne rien écrire) :

| Requête | Résultat |
| --- | --- |
| `Origin: https://evil.example` | 403 |
| sans `Origin` | 403 |
| `Origin: http://localhost:4321` | 400 « not valid JSON » : le contrôle laisse passer, rien n'est écrit |
| `Host: attacker.example` | 403, bloqué dès Vite (`server.allowedHosts`) |

L'éditeur `/cv/editeur` utilise `fetch()` depuis la même origine : le navigateur envoie `Origin`,
donc il fonctionne toujours.

## S2 — Secret commité — MEDIUM — action manuelle requise

`archive/projets_code/Fdlc2026-master/php/Connexion_fdlc.php` contenait un mot de passe MySQL non
vide (serveur `localhost`) dans un dépôt **public** (`github.com/TelphnDev/Mathieu_Simon` répond 200).
La valeur n'apparaît dans aucun rapport.

- Fait : la valeur est remplacée par `''` dans l'arbre de travail.
- Non fait (règle : ne pas réécrire l'historique) : le mot de passe reste visible dans le commit
  `e313d5c` et ceux qui suivent.
- À faire : **changer ce mot de passe** partout où il sert encore (même mot de passe réutilisé
  ailleurs ?). Une réécriture d'historique (`git filter-repo`) n'aurait de sens qu'après ce
  changement, et c'est une décision à prendre séparément.
- Aucun autre secret trouvé (recherche de motifs `ghp_`, `github_pat_`, `AKIA…`, clés privées,
  `api_key=`). `.env*` est ignoré par `.gitignore`.

## S3 — GitHub Actions — corrigé

État avant : permissions par défaut déjà minimales (`contents: read`, puis `pages: write` et
`id-token: write` seulement dans le job de déploiement), `npm ci`, concurrence maîtrisée,
déploiement après vérification. C'était déjà sain.

Changements :

1. **Actions épinglées par SHA de commit** (avec la version en commentaire). Une étiquette comme
   `v7` peut être déplacée par l'éditeur de l'action (attaque `tj-actions/changed-files`, mars 2025) :
   - `actions/checkout@3d3c42e…` (v7.0.1)
   - `actions/setup-node@8fccf15…` (v7.2.0)
   - `actions/upload-pages-artifact@fc324d3…` (v5.0.0)
   - `actions/deploy-pages@368f825…` (v5.0.1)

   Les SHA viennent de `git ls-remote` sur les dépôts officiels `actions/*`.
2. **`persist-credentials: false`** sur `checkout` : le `GITHUB_TOKEN` n'est plus écrit dans
   `.git/config`, où les scripts npm (dépendances comprises) pouvaient le lire.
3. **`npm audit --audit-level=high`** avant le build : une faille haute ou critique bloque la
   vérification, donc le déploiement.
4. **`.github/dependabot.yml`** : npm chaque semaine (mineures groupées), actions chaque mois. Sans
   lui, des actions épinglées par SHA ne seraient jamais mises à jour.

Risque résiduel accepté : le build reçoit `GITHUB_TOKEN` (lecture seule) pour lire l'API GitHub
(score, explorateur de code). Une dépendance malveillante exécutée pendant le build pourrait le lire.
Sa portée est faible (`contents: read`, expiration à la fin du job).

Non ajouté, volontairement : un scanner de secrets tiers (gitleaks…). Le *secret scanning* et la
*push protection* de GitHub sont gratuits pour les dépôts publics. Il suffit de vérifier qu'ils sont
activés (Settings → Code security).

## S4 — Alerte Dependabot Astro (`/_image`) — non concerné

Conditions de la faille : `@astrojs/node`, rendu à la demande, système de fichiers sensible à la
casse avec un répertoire frère correspondant.

- Version installée : **astro 7.4.14** (`npm ls`), supérieure à la version corrigée 7.4.7. Le
  `package-lock.json` de `origin/main` contient aussi 7.4.14.
- Configuration : `output: "static"`, pas d'adaptateur, pas de `@astrojs/node`. Aucun endpoint
  `/_image` n'existe en production : les images sont optimisées au build.
- L'alerte vient probablement d'un ancien état de `main` (la branche locale `main` est encore en
  7.4.5). Elle devrait se fermer seule sur GitHub. Aucune mise à jour n'était nécessaire.

`npm audit` : **0 vulnérabilité** (avant et après).

## S5 — En-têtes HTTP

GitHub Pages ne permet de configurer **aucun** en-tête de réponse. Constat sur le site en ligne :
ni CSP, ni HSTS, ni `X-Frame-Options`, ni `X-Content-Type-Options`, ni `Referrer-Policy`. HTTP
redirige bien vers HTTPS (301).

| Protection | Faisable sur GitHub Pages ? | Recommandation |
| --- | --- | --- |
| CSP | seulement en `<meta http-equiv>` | Possible avec `security.csp` d'Astro (empreintes des scripts), mais il faut auditer les attributs `style=""` (variables CSS) et le worker pdf.js. Non activé : risque de casser le site sans gain réel sur un site sans données utilisateur. |
| HSTS | non (ni en `<meta>`) | Cocher « Enforce HTTPS » dans Settings → Pages. Pour un vrai HSTS, il faudrait un proxy (Cloudflare…). |
| Anti-clickjacking | non (`frame-ancestors` est ignoré en `<meta>`) | Risque faible : le site n'a aucune action à déclencher par un clic piégé. |
| X-Content-Type-Options | non | GitHub sert des `Content-Type` corrects. |
| Referrer-Policy | oui, en `<meta name="referrer">` | Facultatif : les navigateurs appliquent déjà `strict-origin-when-cross-origin` par défaut. |

## S6 — Autres contrôles

- **XSS** : pas d'`innerHTML` côté client. `set:html` ne reçoit que du HTML déjà échappé ou du JSON
  échappé (`<` devient `<`). Le code des dépôts GitHub affiché par l'explorateur passe par
  l'échappement d'Astro. Le formulaire de contact encode sujet et corps (`encodeURIComponent`).
- **Scripts externes** : aucun. Polices auto-hébergées (`/_astro/fonts`), pdf.js et son worker
  servis depuis le site, pas de CDN.
- **Sourcemaps et debug** : aucun `.map` dans `dist/`. Les pages de dev sont absentes du build.
- **Liens externes** : `ExternalLink` ajoute `rel="noopener"` (et `me` pour les profils).
- **Données personnelles** : le téléphone et l'e-mail affichés sont des choix éditoriaux du
  propriétaire.

## Risques résiduels

1. Mot de passe de l'archive encore présent dans l'historique Git public (S2).
2. Pas de CSP ni de HSTS (limite de la plateforme).
3. Le jeton du build reste lisible par les dépendances pendant `npm run build`.
4. Aucune garantie de sécurité absolue : cet audit réduit les risques connus, il ne les supprime pas.
