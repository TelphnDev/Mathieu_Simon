# Historique des changements

Les dates suivent le format AAAA-MM-JJ. Le détail des choix et des mesures est dans
[docs/AUDIT.md](docs/AUDIT.md).

## Fichiers publics et images 2026-12-12 (branche `refonte-pro`)

- Même rangement partout : `public/documents/<fiche>/` pour les PDF, `src/assets/projets/<fiche>/`
  pour les captures, noms en minuscules avec tirets. `/cas_momi.pdf` devient
  `/documents/cas-momi/sujet.pdf` ; captures de Conduite Auto renommées (`liste-eleves`,
  `fiche-eleve`, `ajout-eleve`), MCD du cas MOMI dans `cas-momi/mcd.png`.
- Captures recompressées sans perte (pixels identiques, vérifiés) : la couverture de Conduite Auto
  passe de 6,7 Mo à 51 Ko dans le dépôt ; canal alpha inutile retiré des captures opaques.
- `og.png` et icônes : même compression dans `scripts/generate-images.mjs` (og.png 46 → 39 Ko,
  icon-512 12 → 6 Ko).
- Sujet du cas MOMI : nom de l'auteur du sujet retiré des métadonnées du PDF (champ Auteur et XMP),
  sans toucher au contenu.

## Documents de stage, visionneuse et infobulles 2026-12-12 (branche `refonte-pro`)

Détail : [docs/REFONTE.md](docs/REFONTE.md), § 9.

- Documents : nouveau composant `Documents` pour les projets et les stages. Plusieurs PDF
  forment une liste dépliable (un seul lecteur ouvert, pdf.js chargé à l'ouverture), avec le
  nombre de pages et le poids. Champ `brouillon` par document : visible en dev seulement, fichier
  retiré du build par l'intégration `documents-relus`.
- Stage Alsace Up' Intérim : rapport final et comptes rendus des semaines 1 à 4 publiés
  (relus et validés par moi). Les .odt convertis en PDF (3 Mo → 100 Ko chacun),
  originaux déplacés dans `archive/stages/` : ils ne sont plus publiés à `/up-interim/`.
- Captures : nouveau composant `Galerie` (projets et stages, champ `images`). Vignettes sur deux
  colonnes au lieu d'une pile pleine largeur, visionneuse en `<dialog>` : flèches, clavier,
  glissement du doigt, « Taille réelle », image en grand chargée seulement à l'ouverture.
  Sans JavaScript, la vignette reste un lien vers l'image.
- Infobulles : lien « Pour aller plus loin » vers la documentation officielle (MDN, php.net, CNIL,
  OWASP…) pour 44 mots ; ouverture au survol après un court arrêt ; apparition en fondu.
- Pied de page en thème clair : papier en creux (#ebe9e3) ouvert par un filet d'encre de 2 px,
  au lieu d'un bloc noir jugé trop dur. Thème sombre inchangé ; la visionneuse garde ses propres
  couleurs sombres.
- Explorateur de code : police du site (Geist Mono), retour à la ligne d'office sur téléphone,
  « Copié » annoncé aux lecteurs d'écran.

## Score des projets choisis 2026-12-12 (branche `refonte-pro`)

- Nouveau score sur 100 (`src/data/score.ts`) : travail (commits GitHub, ou estimation tirée de la
  fiche sans dépôt), récence de la date de création, nature du projet, plus un bonus de popularité
  GitHub (étoiles, forks, abonnés). Les projets sans dépôt ne sont plus tous à 0.
- `boost` et `shadow` (points ajoutés / retirés) remplacent `bonus` et `multiplicateur` ;
  `accueil: "toujours" | "jamais"` est inchangé. Détail par projet sur `/docs/score/`.

## Audit de production 2026-12-12 (branche `refonte-pro`)

Détail : [docs/REFONTE.md](docs/REFONTE.md), § 8.

- Accueil : la carte du projet vedette garde la hauteur de son contenu (plus de grand vide) et
  reste visible pendant la lecture de la liste ; points de la frise du parcours alignés.
- Projets : une seule rangée de filtres (Tous / Applications / Exercices) sous la recherche ; les
  pastilles de catégories, qui doublaient les titres de section, sont retirées. Les adresses
  `?cadre=` et `?etat=` marchent toujours et leur nom s'affiche dans la ligne d'état.
- Compétences : la section « Par niveau » (quatre panneaux de hauteurs inégales) devient une
  légende repliable sous l'en-tête.
- À propos : la section « Pour aller plus loin », qui répétait le menu des sous-pages, est
  remplacée par une fiche « En bref » à côté du texte.
- Pied de page : titre ramené à la taille d'un titre de section ; sur la page Contact, il ne
  répète plus les moyens de contact déjà affichés ; e-mail coupé proprement après « @ ».
- Rebond du pavé tactile en haut et en bas de page désactivé (il découvrait un fond clair sous le
  pied de page sombre).
- Téléphone (320 px) : bouton de thème qui sortait de l'écran, titre « SecNumacadémie » coupé au
  milieu, formule NB.SI.ENS qui débordait (désormais dans un cadre défilant, accessible au clavier).
- SEO : titre de l'accueil « Mathieu SIMON, développement web en BTS SIO à Colmar ».
- Tests : `npm run test:responsive` voyait passer les débordements (rognés par `overflow-x: clip`)
  et compte maintenant 16 largeurs de 320 à 2560 px ; `serve-dist.mjs` compresse en gzip comme
  GitHub Pages, pour des mesures Lighthouse fidèles.

## Refonte 2026-12-04 (branche `refonte-pro`)

Détail, benchmark et mesures : [docs/REFONTE.md](docs/REFONTE.md).

- Nouvelle identité : Archivo à largeur variable, accent minium `#b23d0c`, filets d'encre en tête
  de section, pied de page en bloc d'encre ; icônes et image de partage refaites.
- Accueil : carte « En ce moment », projet vedette, preuves des compétences, frise du parcours.
- Projets : recherche plein texte combinée aux filtres (`?q=`).
- Fiches : panneau « Fiche technique » et sommaire à droite. Contact sur deux colonnes.
- CV : panneau de téléchargement à deux formats, colonne principale à gauche, ATS en Arial.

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
