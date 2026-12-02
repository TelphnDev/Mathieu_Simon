

Voici un guide complet sur les **meilleures pratiques de performance et d'architecture avec Astro** :

---

## ⚡ Performance & Architecture Astro — Guide complet

### 1. Islands Architecture (le cœur d'Astro)

C'est la fonctionnalité la plus puissante. Par défaut, **zéro JS est envoyé au client**. Tu ne "hydrater" que ce qui en a besoin :

```astro
<!-- Hydraté seulement quand visible dans le viewport -->
<MyCarousel client:visible />

<!-- Hydraté seulement après que le navigateur est idle -->
<ChatWidget client:idle />

<!-- Hydraté immédiatement (éviter si possible) -->
<CriticalNav client:load />

<!-- Jamais hydraté — HTML statique pur -->
<Footer />
```

**Règle d'or** : utilise `client:visible` ou `client:idle` au lieu de `client:load` dès que possible.

---

### 2. Architecture des dossiers

```
src/
├── components/
│   ├── ui/          # Composants purement statiques (aucun client:*)
│   ├── islands/     # Composants interactifs (avec client:*)
│   └── layouts/     # Layout wrappers
├── pages/
├── content/         # Collections de contenu (MDX, JSON…)
├── utils/           # Helpers, fetch, formatters
└── styles/          # CSS global + design tokens
```

Séparer `ui/` et `islands/` est une convention très utile pour savoir d'un coup d'œil ce qui génère du JS.

---

### 3. Content Collections (Astro 2+)

Pour les blogs, docs, fiches produit — utilise les **Content Collections** avec des schémas Zod :

```ts
// src/content/config.ts
import { z, defineCollection } from 'astro:content';

const blog = defineCollection({
  schema: z.object({
    title: z.string(),
    pubDate: z.date(),
    draft: z.boolean().default(false),
  })
});

export const collections = { blog };
```

Avantages : type-safety, validation au build, pas de fetch runtime.

---

### 4. Rendu hybride (SSG + SSR)

Depuis Astro 2.0, tu peux mixer les modes sur la même app :

```astro
---
// Page statique par défaut
export const prerender = true;
---
```

```astro
---
// Cette page est SSR dynamique
export const prerender = false;
const { id } = Astro.params;
const data = await fetch(`/api/${id}`).then(r => r.json());
---
```

**Stratégie recommandée** :
- Pages marketing, blog → `prerender: true` (SSG)
- Dashboard, auth, données en temps réel → `prerender: false` (SSR)

---

### 5. Optimisation des images

Utilise **toujours** le composant `<Image>` d'Astro :

```astro
---
import { Image } from 'astro:assets';
import hero from '../assets/hero.jpg';
---

<Image src={hero} alt="Hero" width={800} format="webp" quality={80} />
```

Il génère automatiquement : WebP/AVIF, lazy loading, dimensions correctes (évite le CLS).

---

### 6. View Transitions

Pour des navigations ultra-fluides sans SPA :

```astro
---
// src/layouts/BaseLayout.astro
import { ViewTransitions } from 'astro:transitions';
---
<head>
  <ViewTransitions />
</head>
```

Transitions personnalisées sur un élément :

```astro
<h1 transition:name="page-title" transition:animate="slide">
  Mon titre
</h1>
```

---

### 7. Optimiser le CSS

**Évite** les CSS-in-JS. Préfère :

```astro
<style>
  /* Scoped automatiquement au composant — zéro conflit */
  .card { border-radius: 8px; }
</style>

<style is:global>
  /* Pour les resets et tokens globaux uniquement */
  :root { --spacing: 1rem; }
</style>
```

Pour Tailwind, ajoute `@astrojs/tailwind` et active `applyBaseStyles: false` pour éviter les doublons.

---

### 8. Prefetch & Link stratégique

```astro
// astro.config.mjs
export default defineConfig({
  prefetch: {
    prefetchAll: false, // Préférer le opt-in
    defaultStrategy: 'hover', // Précharge au hover
  }
});
```

Ensuite dans tes liens :

```astro
<a href="/about" data-astro-prefetch="viewport">À propos</a>
```

---

### 9. Config astro.config.mjs optimisée

```js
import { defineConfig } from 'astro/config';
import compress from 'astro-compress'; // HTML/CSS/JS/images

export default defineConfig({
  output: 'hybrid',
  compressHTML: true,
  build: {
    inlineStylesheets: 'auto', // Inline les petits CSS
  },
  vite: {
    build: {
      cssCodeSplit: true,
      rollupOptions: {
        output: {
          manualChunks: { // Split les vendors lourds
            'react-vendor': ['react', 'react-dom'],
          }
        }
      }
    }
  },
  integrations: [compress()],
});
```

---

### 10. Checklist performance résumée

| Priorité | Action |
|---|---|
| 🔴 Critique | Zéro `client:load` inutile |
| 🔴 Critique | `<Image>` pour toutes les images |
| 🟠 Important | Content Collections pour le contenu |
| 🟠 Important | `prerender: true` par défaut |
| 🟡 Utile | View Transitions pour la navigation |
| 🟡 Utile | Prefetch sur hover |
| 🟢 Bonus | `astro-compress` pour la prod |

---

### Outils de mesure

- **Astro Dev Toolbar** (intégré) → détecte les islands inutiles
- **Lighthouse / PageSpeed Insights** → Core Web Vitals
- **Bundle visualizer** : `npx astro build --reporter dot`

Tu as une stack particulière (React, Vue, Svelte…) ou un type de site (blog, e-commerce, app) ? Je peux affiner les conseils.