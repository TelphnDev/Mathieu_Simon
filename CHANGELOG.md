# Historique des changements

Les dates suivent le format AAAA-MM-JJ. Le détail des choix et des mesures est dans
[docs/AUDIT.md](docs/AUDIT.md).

## Non publié (depuis le commit `b44d5c0`)

### Contenu et textes

- Accroche réécrite : elle dit d'abord la formation en cours (2e année de BTS SIO, option SLAM,
  à Colmar), puis le bac pro et ce que je code. Même texte en tête du CV.
- Phrases génériques ou trop vendeuses relues une par une (accueil, à propos, contact, projets,
  stages) ; liste avant / après dans `docs/AUDIT.md`, § 9.
- Titres de page sobres : « Compétences », « Parcours », « Stages en entreprise »… au lieu des
  titres en deux tons (« Compétences *techniques* »).
- Coquille corrigée dans la fiche Alsace Up' Intérim ; groupe « Hardware » renommé « Matériel » ;
  doublon « Linux et PowerShell » ramené à « Linux » (PowerShell a déjà sa ligne, reliée au stage
  chez GMA Solutions).
- Stage Alsace Up' Intérim : « Responsive » ajouté à ses technologies (la fiche décrit
  l'adaptation des pages au téléphone).
- Ligne « Situation » retirée de l'accueil (redite de l'accroche) et champ `cv.situation` supprimé.

### Interface

- Projets et stages présentés en registres (lignes séparées par des filets) au lieu de cartes :
  nouveau composant `ProjectRow.astro` (remplace `ProjectCard.astro`), page Stages refaite.
- La page Stages affiche les points du CV (`pointsCv`) plutôt que des intitulés d'un mot.
- Navigation entre projets voisins et liens « Pour aller plus loin » sans cartes.
- `PageHeader` : un seul ton de titre, surtitre seulement quand il informe (prop `accent` supprimée).
- Pied de page : coordonnées en liste (e-mail, téléphone, GitHub, LinkedIn) et plan du site.
- Police serif des titres retirée : Geist et Geist Mono partout.
- Pastilles du glossaire dans la même police que les autres pastilles.
- Dates des projets et des stages qui ne se coupent plus au milieu.

### Compétences

- Niveau affiché pour chaque compétence, calculé à partir des preuves : « Utilisé souvent »,
  « Utilisé en projet », « Pratiqué en TP », « En cours d'apprentissage », « Sans projet publié ».
  La règle de chaque niveau est écrite sur la page. « Maîtrisé » n'est jamais calculé (champ
  `niveau` à remplir soi-même).
- Vue par niveau en tête de la page Compétences ; chaque compétence a son ancre (`#c-php`), utilisée
  par l'accueil.

### CV

- Deuxième version du CV, pour les logiciels de recrutement (ATS) : onglet sur `/cv/` et
  `cv-ats.pdf`.
- PDF : plus de chevauchement en cas de deuxième page (mise en page en bloc à l'impression), titre
  du document correct, polices TrueType intégrées (Geist statique) au lieu de polices Type 3.
- À l'écran, le CV utilise la police variable déjà chargée : 2 fichiers de police au lieu de 6.

### Sécurité

- Content Security Policy sur toutes les pages (`security.csp` d'Astro) : scripts limités au site
  et aux empreintes des scripts en ligne.
- Mots de passe écrits en dur dans le code des TP masqués dans l'explorateur de code
  (`masquerSecrets`), contrôlés par `npm run verify` et par un test e2e.
- Coloration Shiki du Markdown désactivée (aucune page en Markdown).

### Tests et documentation

- Nouveaux tests : CSP (script injecté bloqué, code toujours coloré), mot de passe masqué, onglet
  ATS au clavier et PDF ATS d'une page.
- README, GUIDE et documentation `/docs` mis à jour ; nouveaux `docs/TECHNIQUE.md`,
  `docs/AUDIT.md` et ce fichier. Les anciens rapports de `docs/audits/` sont retirés (leur contenu
  utile est repris dans `docs/AUDIT.md`).
