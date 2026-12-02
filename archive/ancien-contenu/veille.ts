import type { VeilleData } from "../../types/site";

export const veilleData: VeilleData = {
  titre: "L'intelligence artificielle dans le développement logiciel",
  badge: "Veille Technologique",
  sommaire: [
    ["probleme", "Problématique"],
    ["adoption", "Adoption"],
    ["evolutions", "Évolutions"],
    ["productivite", "Productivité"],
    ["securite", "Sécurité"],
    ["emploi", "Impact sur l'emploi"],
    ["conclusion", "Conclusion"],
    ["sources", "Sources & Références"],
  ],
  organisation: [
    ["Fréquence", "1 à 2 heures par semaine"],
    ["Outils", "Agrégateur RSS, alertes Google 'AI coding', newsletters spécialisées"],
    ["Sources généralistes", "Stack Overflow Blog, IT Brief, CIO.com, GitLab"],
    ["Sources sécurité", "IOActive, Cloud Security Alliance, Veracode, OWASP"],
    ["Sources scientifiques", "arXiv (cs.SE, cs.CR), études METR et Anthropic"],
    ["Méthode", "Collecte continue, évaluation de la fiabilité, synthèse critique, archivage"],
  ],
  stats: [
    { valeur: "66 %", texte: "des développeurs utilisent un assistant ou agent de code" },
    { valeur: "63 %", texte: "utilisent un outil conversationnel IA généraliste" },
    { valeur: "17 %", texte: "n'utilisent pas encore d'outils IA au quotidien" },
    { valeur: "24 %", texte: "disposent d'une politique IA formalisée dans leur entreprise" },
  ],
  evolutions: [
    {
      titre: "De l'autocomplétion aux agents autonomes",
      texte:
        "Les assistants ont évolué de la simple complétion de code vers des agents capables d'analyser un dépôt complet, de planifier des tâches multi-fichiers, d'exécuter des tests et d'ouvrir des revues de code.",
    },
    {
      titre: "Le phénomène du 'vibe coding'",
      texte:
        "Formuler une intention fonctionnelle en langage naturel pour laisser l'IA générer la solution. Une approche très productive pour prototyper rapidement, exigeant une grande rigueur de contrôle en production.",
    },
    {
      titre: "Pilotage par les spécifications et l'architecture",
      texte:
        "Le rôle des développeurs se concentre de plus en plus sur la conception, l'architecture logicielle, la spécification d'exigences claires et la validation humaine critique.",
    },
  ],
  securite: [
    ["IOActive (2026)", "Sur près de 20 000 échantillons, 31,6 % du code généré comportait des faiblesses exploitables ; la relecture humaine reste indispensable."],
    ["Veracode (2025)", "45 % des échantillons de plus de 100 modèles échouaient à au moins un contrôle des vulnérabilités de l'OWASP Top 10."],
    ["Secure Code Warrior", "Une moyenne de vulnérabilités récurrentes sur les bases de code générées sans cadrage de sécurité strict."],
    ["AppSec Santa", "Une proportion significative d'échantillons avec des failles confirmées, soulignant l'importance de l'analyse statique automatique (SAST)."],
    ["Cloud Security Alliance", "Disparité notable entre la perception de sécurité des utilisateurs et la réalité des dettes techniques introduites."],
  ],
  sources: [
    { titre: "Stack Overflow — Résultats du Developer Survey 2026", url: "https://stackoverflow.blog/2026/10/06/the-results-of-the-2026-developer-survey-are-here/" },
    { titre: "Stack Overflow — Rétrospective de l'enquête 2023-2025", url: "https://stackoverflow.blog/2026/10/01/a-look-back-before-we-look-forward-a-developer-survey-retrospective/" },
    { titre: "IT Brief — Stack Overflow survey shows developers trust AI with caveats", url: "https://itbrief.co.uk/story/stack-overflow-survey-shows-developers-trust-ai-with-caveats" },
    { titre: "IOActive — The Security Gap in AI-Generated Code", url: "https://www.ioactive.com/the-security-gap-in-ai-generated-code/" },
    { titre: "Cloud Security Alliance — Vibe Coding Security Debt", url: "https://labs.cloudsecurityalliance.org/research/csa-research-note-ai-codegen-vulnerability-debt-2026" },
  ],
};
