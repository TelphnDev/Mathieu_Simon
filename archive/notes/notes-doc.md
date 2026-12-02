# circle
Avec images/SVG pour les langages :

    ---
    import SkillCircles from '../components/SkillCircles.svelte';
    --- 
    <SkillCircles
        client:visible
        competences={[
            { nom: 'Travail équipe', niveau: 90, couleur: '#10b981', icone: '../../public/favicon.svg', iconeType: 'img' },
            { nom: 'Curiosité',      niveau: 95, couleur: '#6366f1', icone: '../../public/favicon.ico', iconeType: 'img' },
        ]}
        titre="Soft Skills"
    />

---
Avec emojis pour les soft skills :

    ---
    import SkillCircles from '../components/SkillCircles.svelte';
    ---
    <SkillCircles
        client:visible
        competences={[
            { nom: 'Travail équipe', niveau: 90, couleur: '#10b981', icone: '🤝', iconeType: 'emoji' },
            { nom: 'Curiosité',      niveau: 95, couleur: '#6366f1', icone: '🔍', iconeType: 'emoji' },
            { nom: 'Autonomie',      niveau: 80, couleur: '#f59e0b', icone: '⚡', iconeType: 'emoji' },
        ]}
        titre="Soft Skills"
    />

---

Sans icône (juste le % au centre) :

    ---
    import SkillCircles from '../components/SkillCircles.svelte';
    ---
    <SkillCircles
        client:visible
        competences={[
            { nom: 'Figma',   niveau: 55, couleur: '#f24e1e' },
            { nom: 'VS Code', niveau: 90, couleur: '#007acc' },
        ]}
        titre="Soft Skills"
    />

# Github actions
    
    name: Deploy to GitHub Pages
    
    on:
      push:
        branches: [main]
    
    jobs:
      deploy:
        runs-on: ubuntu-latest
        permissions:
          contents: read
          pages: write
          id-token: write
        environment:
          name: github-pages
          url: ${{ steps.deployment.outputs.page_url }}
        steps:
          - uses: actions/checkout@v4
          - uses: actions/setup-node@v4
            with:
              node-version: 20
          - run: npm install
          - run: npm run build
          - uses: actions/upload-pages-artifact@v3
            with:
              path: dist/
          - uses: actions/deploy-pages@v4
            id: deployment


# Acordéon 
    ---
    import Accordeon from '../components/Accordeon.svelte';
    
    const faq = [
        { question: "Qu'est-ce que le BTS SIO ?",       reponse: "Le BTS Services Informatiques aux Organisations..." },
        { question: "Quelle option as-tu choisie ?",     reponse: "J'ai choisi l'option SLAM (Solutions Logicielles et Applications Métiers)..." },
        { question: "Quel est ton projet professionnel ?", reponse: "Je souhaite me spécialiser dans le développement web..." },
    ];
    ---
    <Accordeon client:visible items={faq} titre="Questions fréquentes" />


# slider
    ---
    import SliderProjets from '../components/SliderProjets.svelte';
    
    const projets = [
        {
            titre: "Portfolio",
            description: "Site portfolio réalisé avec Astro et Svelte.",
            tags: ["Astro", "Svelte", "CSS"],
            couleur: "#e94560",
            lien: "https://github.com/...",
        },
        {
            titre: "Projet BTS",
            description: "Application de gestion développée en PHP/MySQL.",
            tags: ["PHP", "MySQL", "HTML"],
            couleur: "#264de4",
        },
        {
            titre: "Site vitrine",
            description: "Site vitrine pour une association locale.",
            image: "/images/projet3.jpg",   // ou omets la ligne pour utiliser la couleur
            tags: ["HTML", "CSS", "JS"],
            couleur: "#10b981",
        },
    ];
    ---
    <SliderProjets client:visible projets={projets} titre="Mes projets" />

modifier astro config pour le nom du repos


ajouter dans ASTRO CONFIG

    site: 'https://ton-pseudo.github.io',
    base: '/nom-du-repo',