# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Trois publics, à égalité (confirmé le 2026-12-13) :

- **Recruteurs d'alternance** : entreprises qui cherchent un alternant pour la licence professionnelle visée après le BTS. Ils veulent savoir vite qui est Mathieu, ce qu'il cherche, ce qu'il sait faire, et récupérer le CV.
- **Jury d'examen du BTS SIO** : lit les fiches projet et stage comme des preuves de compétences (ce qui a été fait, avec quels outils, ce qui reste à finir).
- **Recruteurs de stage** : tuteurs ou entreprises qui accueillent un stagiaire de BTS SIO SLAM.

Ils arrivent par un lien (CV, LinkedIn, GitHub, candidature) ou par un moteur de recherche, souvent sur mobile pour un premier coup d'œil, puis sur ordinateur pour lire une fiche ou le code.

## Product Purpose

Portfolio personnel de Mathieu SIMON, étudiant en deuxième année de BTS SIO option SLAM au lycée Camille Sée à Colmar, après un bac pro Systèmes Numériques. Il présente ses projets, ses stages, ses compétences reliées à des preuves, sa veille et son CV. Réussite : un visiteur comprend en quelques secondes le profil et la recherche (alternance pour une licence pro), trouve une preuve concrète (fiche, code commenté, document) et peut contacter ou télécharger le CV.

## Positioning

Tout ce qui est affirmé est vérifiable sur le site : chaque compétence renvoie aux projets et stages où elle a servi, le code des projets est consultable et annoté ligne par ligne, le CV est généré depuis les mêmes données que les pages. Pas de jauges de niveau, pas de formules creuses.

## Operating Context

- Site 100 % statique (Astro 7, TypeScript, SCSS), publié sur GitHub Pages au domaine https://simon-mathieu.fr ; CSP en balise meta (pas d'en-têtes HTTP possibles).
- Le contenu est modifié par Mathieu lui-même : un fichier `.astro` par projet ou stage (`src/content/`), le reste dans `src/data/`. Pas de MDX.
- CV généré au build en deux PDF (mise en page et ATS) par Chrome.
- Les modifications passent par `npm run validate` et la CI GitHub Actions avant déploiement depuis `main`.

## Capabilities and Constraints

- 22 fiches projet, 3 stages publiés (Alsace Up’ Intérim, GMA Solutions, Origin Info System), compétences, veille (sécurité des applications PHP), contact (formulaire qui prépare un e-mail, sans serveur), CV.
- Explorateur de code (Shiki, notes par ligne), lecteur PDF (pdf.js), galerie, glossaire en infobulles, filtres et recherche de projets, thème clair/sombre.
- Pages de développement (`/docs`, `/cv/editeur`) présentes seulement en `astro dev`.
- Astro reste la technologie principale ; pas de framework client sans justification.

## Brand Commitments

- Voix définie dans `VOIX.md` : première personne, le fait avant l'adjectif, outils nommés, ce qui n'est pas fini se dit, typographie française. Mots interdits listés dans ce fichier.
- Nom affiché « Mathieu SIMON ». Le stage FUJIMINE a été retiré volontairement et ne revient pas.

## Evidence on Hand

- Fiches projet et stage réelles avec dates de rendu, captures (`src/assets/`), documents PDF (`public/documents/`), dépôts GitHub (TelphnDev).
- Aucun témoignage, avis, recommandation ou chiffre d'audience : ne jamais en inventer.

## Product Principles

1. Toute affirmation renvoie à une preuve consultable sur le site.
2. Le recruteur pressé et le jury attentif doivent tous deux trouver leur niveau de lecture.
3. Le contenu reste modifiable par Mathieu sans toucher aux composants.
4. Rapide, accessible et lisible sans JavaScript.

## Accessibility & Inclusion

WCAG 2.2 niveau AA visé ; `prefers-reduced-motion` respecté ; navigation clavier complète, y compris infobulles, explorateur de code et lecteur PDF.
