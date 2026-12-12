# Archive (non publiée)

Ce dossier conserve l'ancien code retiré lors de la refonte. Les pages CV, Stages et Veille ont
depuis été **remises en ligne** avec le nouveau design (contenu dans `src/data/`) ; les fichiers
ci-dessous ne servent plus que de référence. Rien ici n'est lu par
Astro ni publié : il peut être supprimé une fois vérifié. Tout reste aussi disponible
dans l'historique Git (commit `3469b31`).

## `stages/alsace-up-interim/`

Comptes rendus originaux (.odt) des semaines 1, 3 et 4, autrefois publiés à `/up-interim/`.
Leur version PDF est dans `public/documents/alsace-up-interim/`.

## `ancien-contenu/`

Contenu de l'ancienne version, rédigé au nom de **Merve YASAR** (BTS SIO SLAM, Strasbourg) :
il ne correspond pas au parcours de Mathieu SIMON et ne pouvait donc pas être publié sous
son nom.

- `cv-merve-yasar.pdf` : CV de Merve YASAR (était publié à `/cv.pdf`) ;
- `stage.astro`, `stages/` : stage chez FUJIMINE IT ;
- `veille.astro`, `veille.ts` : veille technologique sur l'IA ;
- `cv.astro` : page CV (lecteur PDF) ;
- `photo/`, `cas_momi.pdf` : captures et sujet utilisés par les anciennes fiches projets ;
- `doc-kit/`, `github-config/` : fichiers qui étaient copiés par erreur dans `public/`
  (donc publiés en ligne).

## `projets_code/`

Code source copié dans l'ancien `src/` (≈ 390 fichiers) :

- `cas_momi`, `conduiteAuto`, `transcite` : copies des travaux aussi présents sur
  https://github.com/TelphnDev/exo_cours_detaille (le site renvoie désormais vers ce dépôt) ;
- `conduiteAuto_CSharp` : application C# absente du dépôt GitHub ;
- `Fdlc2026-master` : application Ionic/Angular + PHP (Fête du livre), absente du dépôt GitHub.

Ces deux derniers projets ne sont pas affichés : leur auteur n'a pas pu être confirmé.
S'ils sont les vôtres, publiez-les sur GitHub puis ajoutez-les dans `src/data/projets.ts`.

## `notes/`

Anciennes notes de travail et ancienne documentation (remplacée par `GUIDE.md`).
