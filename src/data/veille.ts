import type { Lien } from "./site";

/**
 * VEILLE TECHNOLOGIQUE (page /veille/)
 * Tous les textes de la page sont ici.
 *
 * Pour ajouter un article : une entrée en HAUT de `fil` (du plus récent au plus ancien).
 * Les sources en bas de page sont calculées à partir du fil, plus la liste `autresSources`.
 */

export interface ArticleVeille {
  /** "AAAA-MM-JJ" */
  date: string;
  /** Qui publie : CERT-FR, php.net, OWASP… */
  source: string;
  titre: string;
  url: string;
  /** Ce que dit l'article, en deux ou trois phrases */
  resume: string;
  /** Ce que j'en retiens pour mon travail */
  retenu: string;
}

export interface Veille {
  titre: string;
  intro: string;
  problematique: string;
  pourquoi: string;
  /** Tableau « Paramètre | Détail » de la méthode */
  methode: [string, string][];
  fil: ArticleVeille[];
  synthese: { titre: string; texte: string }[];
  /** Ce que je vérifie dans mes propres projets */
  actions: string[];
  conclusion: string;
  autresSources: Lien[];
}

export const veille: Veille = {
  titre: "La sécurité des applications web PHP",
  intro:
    "Je développe surtout en PHP avec MySQL. Cette veille suit ce qui menace ce type d’application et ce que je dois changer dans mon code en conséquence.",
  problematique:
    "Quelles failles visent les applications web PHP aujourd’hui, et que dois-je vérifier dans mes propres projets pour m’en protéger ?",
  pourquoi:
    "Mes deux applications web, Transcité et Conduite Auto, reçoivent des saisies d’utilisateurs et les envoient à une base MySQL. C’est le terrain des failles les plus courantes. Ce que j’apprends ici me sert directement quand j’écris du code.",
  methode: [
    ["Fréquence", "Une heure par semaine, et une lecture le jour même quand le CERT-FR publie une alerte"],
    ["Outils", "Lecteur de flux RSS, suivi des versions du dépôt php-src sur GitHub"],
    ["Sources officielles", "CERT-FR (ANSSI), php.net (versions et bulletins de sécurité), OWASP"],
    ["Presse spécialisée", "The Register, blogs d’éditeurs de sécurité (Qualys)"],
    ["Tri", "Je garde une information si elle vient d’une source officielle ou si deux sources la confirment"],
    ["Archivage", "Une fiche par article : date, source, résumé, ce que j’en retiens (le fil ci-dessous)"],
  ],
  fil: [
    {
      date: "2026-11-19",
      source: "CERT-FR",
      titre: "18 vulnérabilités corrigées dans PHP",
      url: "https://cert.cyber.gouv.fr/avis/CERTFR-2026-AVI-1580/",
      resume:
        "L’avis CERTFR-2026-AVI-1580 liste 18 vulnérabilités dans PHP. Certaines permettent une exécution de code à distance, d’autres une injection de code dans la page (XSS) ou un déni de service. Les versions corrigées sont 8.2.36, 8.3.37, 8.4.28 et 8.5.13.",
      retenu:
        "Un mois après l’alerte d’octobre, une nouvelle série de correctifs. PHP se met à jour plusieurs fois par an, et un serveur doit suivre.",
    },
    {
      date: "2026-11-19",
      source: "php.net",
      titre: "Sortie de PHP 8.6 et calendrier de support",
      url: "https://www.php.net/supported-versions.php",
      resume:
        "PHP 8.6 sort et recevra des correctifs de sécurité jusqu’au 31 décembre 2030. Le même tableau rappelle que PHP 8.2 ne reçoit plus que des correctifs de sécurité, et seulement jusqu’au 31 décembre 2026.",
      retenu: "Un serveur encore en PHP 8.2 doit changer de version avant la fin de l’année.",
    },
    {
      date: "2026-10-21",
      source: "CERT-FR",
      titre: "Alerte : failles PHP exploitées",
      url: "https://cert.cyber.gouv.fr/alerte/CERTFR-2026-ALE-014/",
      resume:
        "Deux failles (CVE-2026-109618 et CVE-2026-109619) permettent d’exécuter du code à distance. Toutes les versions 5.x à 8.1.x sont touchées, ainsi que les versions 8.2 à 8.5 non corrigées. Le 26 octobre, le CERT-FR constate des tentatives d’exploitation.",
      retenu:
        "Une version qui n’est plus maintenue ne recevra jamais le correctif : pour PHP 8.1 et avant, le CERT-FR conseille de migrer. En attendant, il propose des réglages du php.ini, ce qui montre que la configuration fait partie de la sécurité.",
    },
    {
      date: "2025-12-31",
      source: "PHP.Watch",
      titre: "Fin de vie de PHP 8.1",
      url: "https://php.watch/news/2025/12/php-81-eol",
      resume:
        "PHP 8.1 ne reçoit plus aucun correctif de l’équipe PHP. Seules certaines distributions Linux continuent de publier des mises à jour pour cette version.",
      retenu: "Avant de déployer un projet, je vérifie la version de PHP du serveur et sa date de fin de support.",
    },
    {
      date: "2025-11-20",
      source: "php.net",
      titre: "Sortie de PHP 8.5",
      url: "https://www.php.net/releases/8.5/index.php",
      resume:
        "PHP 8.5 ajoute l’opérateur pipe (|>), qui enchaîne des fonctions de gauche à droite, et une extension URI qui analyse les adresses web selon les normes RFC 3986 et WHATWG.",
      retenu:
        "Analyser une adresse avec un outil standard évite les erreurs d’un découpage fait à la main, souvent à l’origine de failles.",
    },
    {
      date: "2025-11-11",
      source: "OWASP",
      titre: "OWASP Top 10, édition 2025",
      url: "https://top10.owasp.org/2025/0x00_2025-Introduction/",
      resume:
        "Le contrôle d’accès défaillant reste en tête. La mauvaise configuration passe de la 5e à la 2e place. Deux catégories apparaissent : les failles de la chaîne d’approvisionnement logicielle et la mauvaise gestion des cas exceptionnels (erreurs, pannes). L’injection descend de la 3e à la 5e place.",
      retenu:
        "L’injection SQL reste dans le classement. Les erreurs de réglage montent, et la gestion des erreurs entre dans la liste.",
    },
  ],
  synthese: [
    {
      titre: "Les failles connues restent les plus fréquentes",
      texte:
        "Le Top 10 2025 garde le contrôle d’accès et l’injection dans les cinq premières places. Ces attaques sont connues depuis longtemps ; elles marchent encore parce que les mêmes erreurs de code reviennent d’un projet à l’autre.",
    },
    {
      titre: "La configuration compte autant que le code",
      texte:
        "La mauvaise configuration monte à la 2e place, et les solutions d’attente du CERT-FR en octobre passaient par le php.ini. Un code correct sur un serveur mal réglé reste vulnérable.",
    },
    {
      titre: "Suivre les versions fait partie du travail",
      texte:
        "En un an, PHP 8.1 a perdu son support, PHP 8.5 et 8.6 sont sorties et deux séries de failles ont été corrigées. Je dois savoir quelle version tourne sur le serveur et jusqu’à quand elle reçoit des correctifs.",
    },
  ],
  actions: [
    "Des requêtes préparées PDO partout où une saisie arrive dans une requête SQL (injection, A05).",
    "Chaque donnée affichée échappée avec htmlspecialchars (XSS, A05).",
    "Une action comme la suppression d’une leçon réservée à qui en a le droit (contrôle d’accès, A01).",
    "L’affichage des erreurs PHP coupé en production (display_errors = Off) : un message d’erreur peut révéler la structure de la base (A02, A10).",
    "La version de PHP utilisée notée dans le dépôt, avec sa date de fin de support.",
  ],
  conclusion:
    "Cette veille change ma façon de relire mon code. Quand je teste une page, j’essaie maintenant de saisir autre chose que ce que j’attends, pour voir ce qui se passe. Prochaine étape : reprendre Transcité et Conduite Auto avec la liste ci-dessus.",
  autresSources: [
    { label: "The Register : la nouvelle liste OWASP Top 10 (11 novembre 2025)", url: "https://www.theregister.com/2025/11/11/new_owasp_top_ten_broken/" },
    { label: "Qualys : ce qui change dans l’OWASP Top 10 2025 (15 juin 2026)", url: "https://blog.qualys.com/qualys-insights/2026/06/15/what-changed-in-owasp-top-10-2025-and-recommendations-for-each-category" },
    { label: "CERT-FR : toutes les alertes de sécurité", url: "https://cert.cyber.gouv.fr/alerte/" },
  ],
};
