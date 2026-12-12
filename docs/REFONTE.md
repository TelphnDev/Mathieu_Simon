# Refonte de décembre 2026

Branche `refonte-pro`, partie de `main` tel qu'il était en ligne le 2026-12-04 (commit `a94338e`).
Ce document résume l'audit, les choix, ce qui a changé et comment ça a été vérifié.

## 0. Sécurité du dépôt et retour arrière

| Élément | Rôle |
| --- | --- |
| tag `backup/prod-main-2026-12-04` | copie exacte de `origin/main` (version en ligne) |
| branche `wip/design-local-2026-12-04` (commit `a9b6a6c`) | les modifications locales non commitées qui existaient avant la refonte, mises de côté telles quelles |
| branche `refonte-pro` | la refonte, non poussée, rien de forcé |

Revenir à la version en ligne : `git switch main`. Retrouver l'ancien travail local :
`git switch wip/design-local-2026-12-04`.

## 1. Audit de la version en ligne

Pages relevées sur https://simon-mathieu.fr à 375, 768 et 1440 px, plus l'accueil en sombre
(captures dans `audit/captures/avant/`, dossier ignoré par git ; `node tests/captures.mjs <url> <dossier>`
les refait).

Ce qui marchait déjà et a été gardé :

- contenu vérifiable : chaque compétence reliée à des projets et stages, niveaux calculés ;
- registres de projets plutôt que des cartes, filtres par cadre / type / état ;
- CV généré depuis les données du site, en deux PDF (mise en page et ATS) ;
- base technique saine : site statique, CSP, accessibilité testée, Lighthouse déjà haut.

Ce qui ne marchait pas :

- **identité molle** : Geist partout à la même graisse, vert foncé discret, titres moyens ; rien
  qu'on retienne après avoir fermé l'onglet ;
- **hiérarchie plate** : intitulés de section en petite colonne grise à gauche, même poids visuel
  pour tout, l'œil ne sait pas où commencer ;
- **accueil** : le nom, l'accroche puis des listes ; la situation actuelle (ce que je cherche,
  où j'en suis) n'était pas lisible d'un coup d'œil pour un recruteur ;
- **projets** : 22 projets et des exercices sans recherche texte ;
- **contact** en bas de page noyé dans le pied de page clair ;
- **CV graphique** : frise d'icônes décorative, barre latérale à gauche qui passe avant
  l'expérience à la lecture (et dans l'ordre du texte extrait du PDF).

## 2. Benchmark

Portfolios de développeurs ouverts et parcourus (bureau et mobile) :

| Site | Points forts | Repris | Écarté |
| --- | --- | --- | --- |
| https://brittanychiang.com/ | colonne d'identité fixe, liste d'expériences très dense et lisible | une fiche d'identité courte à côté du nom, listes denses | le fond bleu nuit et le dégradé au curseur, très copiés |
| https://www.taniarascia.com/ | sobriété, contenu d'abord, typographie soignée | l'idée que le texte suffit quand il est bien hiérarchisé | le format blog, hors sujet ici |
| https://www.joshwcomeau.com/ | personnalité, détails d'interaction | le soin des petits états (copie, survol) | les illustrations et animations, coûteuses et hors ton |
| https://paco.me/ | minimalisme extrême, une seule colonne | la retenue sur les effets | trop peu d'information pour un recruteur |
| https://rauno.me/ | travail typographique, détails | le jeu sur la largeur et la graisse des titres | la navigation expérimentale |
| https://emilkowal.ski/ | pages courtes, liens clairs | des intitulés de section nets | — |

CV de développeurs : le modèle LaTeX https://github.com/jakegut/resume (une colonne, sections
courtes, très répandu chez les juniors) et les guides ATS de Jobscan et Teal
(https://www.jobscan.co/resume-examples/computer-engineering/software-developer-resume,
https://tealhq.com/resume-example/junior-software-developer). Repris : expérience et projets en
premier dans l'ordre de lecture, police standard pour la version ATS, aucun pictogramme porteur de
sens, liens cliquables. Écarté : les barres de niveau de compétence, que ces guides déconseillent.

## 3. Choix de conception

**Direction : un carnet d'atelier.** Papier blanc cassé, encre presque noire, un seul signal de
couleur, le minium (orange de peinture antirouille, `#b23d0c`, `#ff8a57` en sombre), utilisé sur
peu de surface : carré des titres de section, soulignés, survol, focus. Rappel du bac pro
Systèmes Numériques sans tomber dans le « circuit imprimé ».

- **Typographie** : Archivo variable en largeur. Texte à 100 %, titres élargis (108 %), grands
  titres à 118 % et en 800. Le contraste vient de la largeur et de la graisse, pas de la couleur.
  Geist Mono reste pour les dates, compteurs et pastilles.
- **Sections** : filet d'encre de 2 px, titre précédé du carré, lien « tout voir » à droite,
  introduction. Les pages restent différentes entre elles (registres, frise, panneaux, grille de
  niveaux) au lieu d'un empilement de cartes identiques.
- **Pied de page** en bloc d'encre, mêmes couleurs dans les deux thèmes : c'est là qu'on contacte,
  il doit se voir.
- **Mouvement** : survols et transitions de page seulement, rien en `prefers-reduced-motion`.

Parcours visés : le recruteur trouve en 10 secondes ce que je cherche, ma formation, mon dernier
stage et le CV (accueil) ; le développeur va au code (liens GitHub, fiches techniques, explorateur) ;
l'entreprise de stage trouve le contact sans chercher (pied de page, page Contact).

## 4. Ce qui a changé

Tokens et styles : `tokens.scss` réécrit (palette, `--night-*`, largeurs, tailles), `global.scss`
(classe `.display`, système de section, badges, `.button--inverse`). Police : `astro.config.mjs`.

| Composant / page | Changement |
| --- | --- |
| `Header` | nom + formation courte, filet permanent, page courante soulignée en minium |
| `Footer` | bloc d'encre : recherche, e-mail en grand avec bouton **Copier**, moyens de contact, plan |
| `Section`, `PageHeader` | nouveau système d'intitulé ; grand titre et intro à droite |
| `ProjectRow` | lignes plus aérées, survol, titre plus grand |
| `Fiche` | panneau « Fiche technique » et sommaire dans une colonne collante à droite |
| Accueil | nom en très grand, carte **En ce moment** (recherche, formation, dernier stage, code, compteurs), projet vedette + liste, compétences les plus utilisées avec un carré par preuve, frise du parcours horizontale |
| Projets | **recherche plein texte** (sans accents, combinée aux filtres, gardée dans l'adresse `?q=`), compteurs mis à jour, état vide |
| Stages | année en grand, panneaux à filet d'encre |
| Compétences | ancres par domaine, niveaux en grille, ligne visée (`:target`) marquée |
| Contact | deux colonnes : infos à gauche, formulaire à droite |
| CV (page) | panneau de téléchargement collant : deux formats expliqués (mise en page / ATS) |
| `CvDocument` | colonne principale à gauche, barre latérale à droite, titres à carré, sans frise d'icônes |
| `CvAts` | Arial (police standard des logiciels de recrutement) |
| Icônes, `og.png` | refaites aux nouvelles couleurs (`scripts/generate-images.mjs`) |

Fonctionnalités proposées et tri :

| Proposition | Valeur | Coût | Décision |
| --- | --- | --- | --- |
| Recherche dans les projets | forte (22 projets + exercices) | faible, sans dépendance | faite |
| Carte « En ce moment » | forte pour un recruteur | nulle (données existantes) | faite |
| Copier l'e-mail | moyenne | très faible | faite |
| Preuves en carrés sur l'accueil | moyenne, rend le calcul des niveaux visible | faible | faite |
| CV en anglais | moyenne | forte (tout le contenu à traduire et maintenir) | non |
| Mode « recruteur » qui masque les exercices | faible (les filtres le font) | moyen | non |
| Animations au défilement | nulle | moyen, nuit à l'accessibilité | non |

## 5. Vérifications

| Test | Résultat |
| --- | --- |
| `astro check` | 0 erreur |
| build + `npm run verify` | 47 fichiers HTML, 36 URL, aucun problème |
| `npm test` (Playwright + axe, clair et sombre, toutes les pages) | 170 réussis, 0 échec |
| `npm run test:responsive` | 37 pages × 8 largeurs (320 à 1920), aucun débordement |
| Lighthouse 13.7 (accueil, projets, CV) | 100 / 100 / 100 / 100 ; accueil LCP 1,2 s, CLS 0 |
| PDF (pdf.js) | 2 PDF d'une page A4 (595 × 842 pt), titres corrects, 7 liens actifs, texte extrait dans l'ordre (nom, contacts, colonne principale, barre latérale), polices TrueType intégrées |

Corrigé pendant la validation : nom accessible du lien d'accueil (axe), PDF ATS sur deux pages
(marge d'impression), bouton du pied de page étiré sur mobile, CLS de la recherche, cibles
tactiles des liens du CV.

## 6. Avant / après

Captures dans `audit/captures/avant/` et `audit/captures/apres/` (mêmes pages, mêmes largeurs).
Les mesures Lighthouse et axe étaient déjà bonnes avant ; le gain est surtout de lisibilité,
de hiérarchie et d'identité, plus la recherche et l'accès direct au contact.

## 7. Restes à faire

- Contenu à confirmer par moi : dates des projets Origin et Spinaly, lien LinkedIn, et
  `public/cv.pdf` (ancien CV manuel, d'une autre personne) à remplacer ou supprimer.
- Le CV ATS est imprimé à 90 % pour tenir sur une page : à surveiller si le contenu grandit.
- Pas testé : Firefox et Safari réels, déploiement GitHub Pages (rien n'est poussé).

## 8. Audit de production du 2026-12-12

Deuxième passe sur la refonte avant mise en ligne, avec un regard de recruteur et des mesures sur
le build servi comme GitHub Pages.

**Références revues** : https://brittanychiang.com/, https://www.taniarascia.com/, https://paco.me/,
https://leerob.com/, et deux portfolios d'étudiants en BTS SIO SLAM
(https://mathieugal.github.io/portfolio/, https://adien65.github.io/portfolio/). Les deux portfolios
BTS reprennent les codes des gabarits générés (fond sombre à dégradé violet, titre centré, pastilles
flottantes, photo en bulle) : la direction « carnet d'atelier » s'en distingue nettement et a été
gardée. Les sites de développeurs confirmés vont tous vers moins de blocs et des listes denses
datées ; c'est ce qui a guidé les suppressions ci-dessous.

**Décision** : pas de nouvelle refonte. L'identité (papier, encre, minium, Archivo élargi) tient la
comparaison ; les défauts étaient de structure et de finition, pas de direction.

| Défaut constaté | Correction |
| --- | --- |
| Carte du projet vedette étirée à la hauteur de la liste voisine, grand vide en bas | hauteur du contenu, collante en grand écran |
| Points de la frise du parcours à des hauteurs différentes | rangées de hauteur fixe |
| Projets : recherche + 6 filtres mélangeant cadre, type et état + 6 pastilles de catégorie | recherche + Tous / Applications / Exercices |
| Compétences : section « Par niveau » de quatre panneaux inégaux | légende repliable de la règle de calcul |
| À propos : « Pour aller plus loin » répétait le menu juste au-dessus | fiche « En bref » à côté du texte |
| Pied de page : titre plus grand que ceux des pages, contact répété sur la page Contact | titre de section, bloc masqué sur /contact/ |
| Rebond du pavé tactile : fond clair sous le pied de page sombre | `overscroll-behavior-y: none` |
| 320 px : bouton de thème hors écran ; « SecNumacadémie » coupé ; formule qui déborde | voir CHANGELOG |
| Texte « point vert » alors que les points sont orange | « point » |

**Mesures (build de production, `scripts/serve-dist.mjs`)**

| Test | Résultat |
| --- | --- |
| `npm run validate` (check, build, verify, e2e + axe clair/sombre) | 0 erreur, 170 tests réussis |
| `npm run test:responsive` (37 pages × 16 largeurs, 320 → 2560 px) | aucun débordement |
| Lighthouse 13.7 mobile : accueil, projets, Transcité, gestion de parc, compétences, à propos, contact, CV, stages, veille | 100 dans toutes les catégories ; LCP 0,8 à 1,5 s ; CLS 0 ; TBT 0 ms |

Le test responsive ne détectait rien avant cette passe : il s'arrêtait au premier parent en
`overflow-x: clip`, c'est-à-dire `html`. Il voit désormais les éléments rognés.

**Non vérifié** : Firefox et Safari réels (Chrome seulement), déploiement GitHub Pages réel (rien
n'est poussé), rendu sur un vrai téléphone.

## 9. Documents, visionneuse et explications des termes (2026-12-12)

Audit ciblé : couleurs et typographie, animations, explications des termes, visionneuses, rapports
de stage. La direction « carnet d'atelier » est gardée ; rien n'est changé sans gain mesurable.

**Couleurs et typographie : rien à refaire.** Toutes les couleurs passent par les tokens (aucune
couleur en dur dans les composants, contrastes notés dans `tokens.scss`, Lighthouse accessibilité
100 en clair et en sombre). En-tête, pied de page et pages partagent la même échelle. Seul écart
trouvé : l'explorateur de code utilisait une chasse fixe système au lieu de Geist Mono, la police
des pastilles et des dates ; corrigé.

**Animations : peu de changements.** Boutons, liens et transitions de page étaient déjà justes et
coupés en `prefers-reduced-motion`. Ajouts limités à ce qui répond à une action : apparition des
infobulles, ouverture de la visionneuse, rotation de la flèche des documents. Pas d'animation au
défilement.

**Explications des termes : trois approches comparées.**

| Approche | Pour | Contre | Décision |
| --- | --- | --- | --- |
| Infobulle sur le mot | comprise sans quitter la phrase, au survol, au clavier et au toucher | courte par nature | gardée comme base (existait) |
| Page interne par technologie | place pour développer | pages maigres qui recopient MDN, à maintenir ; la page Compétences fait déjà le lien techno → preuves | écartée |
| Lien vers une source externe | approfondir auprès d'une référence fiable | fait quitter le site | ajouté **dans** l'infobulle, pour 44 mots qui ont une documentation officielle (adresses vérifiées) |

**Visionneuses.**

| Visionneuse | Constat | Changement |
| --- | --- | --- |
| Code | coloration, numéros, notes, copie, plein écran, clavier : complet | police du site, retour à la ligne d'office sous 48rem, « Copié » annoncé |
| Captures | pile d'images pleine largeur, clic = nouvel onglet ; rien pour les stages | `Galerie` : vignettes en grille, `<dialog>` (Échap, focus, retour), flèches, glissement, taille réelle, voisines préchargées ; même composant pour projets et stages |
| PDF | lecteur complet (pages, zoom, plein écran, téléchargement, texte sélectionnable) | inchangé ; c'est l'empilement de plusieurs lecteurs qui posait problème → `Documents` |

**Rapports de stage.** `Documents` affiche un PDF seul tel quel, et plusieurs PDF en liste dépliable
(`<details name>`, un seul ouvert, aucun JavaScript pour la liste). Le lecteur d'un document fermé ne
télécharge rien. Ajouter un rapport = déposer le PDF dans `public/documents/<fiche>/` et écrire une
ligne dans `documents` : aucun composant à toucher.

**Points relevés avant publication** (les 5 documents d'Alsace Up' Intérim ont été ajoutés en
`brouillon: true` ; après lecture de ces points, je les ai passés à `false` : ils sont publiés) :

- aucune adresse, aucun téléphone, aucun nom de tiers : la tutrice et l'utilisatrice sont désignées
  par leur fonction ;
- **informations internes au client** : erreurs fatales de Gravity Forms, droits d'administration
  gardés par le prestataire, bandeau de cookies non conforme au RGPD. C'est l'état de leur site :
  à faire valider par l'entreprise (la convention de stage peut prévoir la confidentialité) ;
- **qualité** : semaines 3 et 4 avec de nombreuses fautes (« develloppement », « exel », « trvail »),
  la semaine 4 est titrée « Semaine 3 » et répète cinq fois « continuité de l'addin excel » ; la
  semaine 2 annonce « du 01/06 au 05/06 » (dates de la semaine 1) ; le rapport final contient
  quelques fautes. Pour un recruteur, publier le rapport final seul est le meilleur choix ;
- pas de compte rendu pour la semaine 5.

Pour retirer un document du site sans le supprimer : `brouillon: true` dans
`src/content/stages/alsace-up-interim.astro`.

**Pied de page en thème clair** : le bloc noir faisait trop dur sur le papier clair. Il devient un
papier en creux (`#ebe9e3`, la teinte de `--paper-sunken`) ouvert par un filet d'encre de 2 px,
comme les sections. Contrastes : texte 15,3:1, texte secondaire 5,6:1, liens minium 4,85:1. Le thème
sombre ne change pas.

**Vérifications** : `astro check` 0 erreur ; build + `npm run verify` sans problème (les 5 PDF
en brouillon sont bien retirés de `dist/`) ; `npm test` 171 réussis dont un nouveau test de la
visionneuse (clavier, glissement, Échap, focus, sans JavaScript) ; `npm run test:responsive`
37 pages × 16 largeurs sans débordement ; Lighthouse 13.7 mobile 100 partout sur Conduite Auto,
Alsace Up' Intérim et cas MOMI (LCP 0,9 à 1,4 s, CLS 0, TBT 0 ms). Contrôle visuel à 375, 768 et
1366 px, clair et sombre. Non vérifié : Safari et Firefox réels, vrai téléphone.
