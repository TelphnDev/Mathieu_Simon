# 📖 Guide Complet & Documentation du Portfolio

Bienvenue dans la documentation de votre portfolio développé avec **Astro 5**, **Svelte 5** et **TypeScript**.
Ce guide a été conçu pour être **simple à comprendre, rapide à éditer et accessible sans compétences poussées en code**.

---

## 🚀 1. Modifier vos informations personnelles en 2 minutes

Toutes les informations visibles du site sont centralisées dans un seul fichier :  
👉 **`src/config/site.ts`**

Vous pouvez y modifier :
- Votre nom, rôle et établissement scolaire
- Votre bio (les paragraphes de présentation)
- Votre adresse e-mail de contact
- Vos liens de réseaux sociaux (GitHub, LinkedIn...)
- Les éléments du menu de navigation

---

## 🎨 2. Personnaliser les couleurs et le style

Le design du site utilise des variables CSS centralisées :  
👉 **`src/styles/theme.scss`**

- `--color-accent` : Couleur principale d'accentuation (boutons, surlignages, liens actifs).
- `--site-background` : Couleur de fond du site (clair et sombre).
- `--card-glass-bg` : Fond des cartes.

Le site gère automatiquement le mode clair et le mode sombre selon les préférences de vos visiteurs.

---

## 💼 3. Ajouter ou modifier un Projet

Chaque projet possède sa propre page dans :  
👉 **`src/pages/projets/`** (par exemple `gestion-patients.astro`, `auto-ecole.astro`, `transcite.astro`...)

### Structure d'un projet type :
```astro
---
import Carte from "../../components/carte/Carte.astro";
import ProjetExplorateur from "../../components/ProjetExplorateur.astro";
---

<Carte
  page
  {...Astro.props}
  titre="Titre de votre projet"
  date="Date ou contexte"
  badges={["PHP", "HTML", "SQL"]}
  ordre={1}
>
  <!-- 1. Résumé affiché dans la liste /projet -->
  <Fragment slot="cartes">
    <p>Court résumé de votre projet visible par les recruteurs.</p>
  </Fragment>

  <!-- 2. Page complète de détails -->
  <Fragment slot="details">
    <h3>Présentation</h3>
    <p>Description détaillée du contexte et des objectifs.</p>

    <!-- Explorateur de code interactif -->
    <ProjetExplorateur
      dossier="src/projets_code/mon-projet"
      titre="mon-projet"
    />
  </Fragment>
</Carte>
```

### 📁 Ajouter votre code source dans l'explorateur :
1. Créez un dossier dans **`src/projets_code/<nom-du-projet>/`**
2. Glissez-y vos fichiers de code (`.py`, `.php`, `.sql`, `.js`, etc.)
3. Ils s'affichent automatiquement avec coloration syntaxique et navigation interactive dans la page du projet !

---

## 🏢 4. Ajouter ou modifier un Stage

Les stages fonctionnent de la même façon que les projets :  
👉 **`src/pages/stages/`** (ex : `fujimine-it.astro`)

Il suffit de dupliquer ou modifier ce fichier pour renseigner l'entreprise, les dates et la liste des missions effectuées.

---

## 🏷️ 5. Ajouter un nouveau Badge avec Infobulle (InfoTerm)

Quand vous ajoutez un badge dans une carte :
- Si vous utilisez un mot déjà connu (`WordPress`, `CSS`, `Python`, `FastAPI`, `Pandas`, `PHP`, `HTML`, `SQL`, `Os`), l'infobulle avec lien et description s'affiche **automatiquement**.
- Pour créer un nouveau badge avec explication :
  1. Créez un fichier **`src/infos/<NomTechno>.astro`** avec une courte phrase explicative.
  2. *(Optionnel)* Dans **`src/infos/utils/meta.ts`**, ajoutez le lien officiel de la technologie.

---

## 📄 6. Mettre à jour votre CV (PDF)

👉 Remplacez simplement le fichier **`public/cv.pdf`** par votre nouveau CV PDF en conservant le nom exact `cv.pdf`.  
Le lecteur interactif intégré dans la page `/cv` s'actualisera automatiquement.

---

## 🌐 7. Déploiement sur GitHub Pages

Le déploiement est prêt et configuré avec GitHub Actions :
1. Poussez votre code sur votre dépôt GitHub (`Mathieu` ou `main`).
2. Sur GitHub, allez dans **Settings** > **Pages**.
3. Sous **Source**, sélectionnez **GitHub Actions**.
4. Le site se compile et se déploie automatiquement en ligne.
