/**
 * GLOSSAIRE des mots techniques, affichés en infobulle par le composant <Terme>.
 *
 * Une définition = une ou deux phrases simples, pour quelqu'un qui ne fait pas d'informatique.
 * La clé est le mot tel qu'il est écrit dans le texte (majuscules sans importance).
 * Un mot utilisé dans <Terme> mais absent d'ici bloque le build avec un message clair.
 *
 * Règle d'usage : seulement à la première apparition du mot dans une fiche.
 */
export const glossaire: Record<string, string> = {
  // Développement web
  PHP: "Langage qui fabrique les pages d’un site côté serveur, souvent à partir d’une base de données.",
  PDO: "Outil de PHP pour se connecter à une base de données et lui envoyer des requêtes de façon sûre.",
  API: "Programme qui répond à d’autres programmes (et non à un humain) en échangeant des données, souvent au format JSON.",
  JSON: "Format de texte pour échanger des données entre programmes, lisible par un humain.",
  JWT: "JSON Web Token : jeton signé que le serveur donne à la connexion et que le navigateur renvoie ensuite pour prouver qui il est.",
  HTTP: "Protocole qu’utilisent le navigateur et le serveur pour échanger les pages et les données.",
  CMS: "Logiciel pour gérer un site sans tout coder (WordPress, par exemple).",
  SEO: "Référencement naturel : ce qu’on fait pour qu’un site apparaisse mieux dans Google.",
  "UI / UX": "UI : l’interface (boutons, couleurs, mise en page). UX : l’expérience, c’est-à-dire la facilité à faire ce qu’on est venu faire.",
  responsive: "Mise en page qui s’adapte à la taille de l’écran (téléphone, tablette, ordinateur).",
  "media queries": "Règles CSS qui changent la mise en page selon la largeur de l’écran.",
  Bootstrap: "Bibliothèque CSS qui fournit une grille et des composants prêts à l’emploi.",
  framework: "Ensemble d’outils et de règles qui donne une structure toute prête pour écrire une application.",
  Ionic: "Framework pour créer des applications mobiles avec les technologies du web.",
  Angular: "Framework de Google qui organise une application web en composants écrits en TypeScript.",
  TypeScript: "JavaScript avec des types : l’éditeur signale les erreurs avant l’exécution.",
  POO: "Programmation orientée objet : on regroupe les données et les actions dans des « classes ».",
  "requête préparée": "Requête SQL envoyée en deux temps (la requête, puis les valeurs) : une saisie ne peut pas être exécutée comme du code.",
  Composer: "Gestionnaire de bibliothèques pour PHP.",
  session: "Mémoire que le serveur garde pour un visiteur entre deux pages (ex. : ce qu’il a sélectionné).",

  // Bases de données
  SQL: "Langage pour interroger et modifier une base de données.",
  MySQL: "Logiciel de base de données très utilisé avec PHP.",
  MCD: "Modèle conceptuel de données : schéma des informations à stocker et de leurs liens, avant de créer la base.",
  MLD: "Modèle logique de données : le MCD traduit en tables, colonnes et clés.",
  cardinalités: "Nombres minimum et maximum de liens entre deux éléments d’un MCD (ex. : un client passe 0 à n commandes).",
  rétroconception: "Retrouver le modèle d’une base de données à partir des tables qui existent déjà.",
  Looping: "Logiciel gratuit pour dessiner un MCD et générer le MLD et le SQL.",
  "GROUP BY": "Instruction SQL qui regroupe les lignes pour calculer un total, une moyenne ou un nombre par groupe.",

  // Réseaux et systèmes
  "adresse IP": "Numéro qui identifie un appareil sur un réseau, comme une adresse postale.",
  masque: "Nombre qui indique quelle partie d’une adresse IP désigne le réseau et quelle partie désigne l’appareil.",
  CIDR: "Écriture courte du masque : /24 signifie que les 24 premiers bits désignent le réseau.",
  "adresse MAC": "Identifiant gravé dans la carte réseau d’un appareil.",
  DHCP: "Service qui donne automatiquement une adresse IP aux appareils qui se connectent.",
  DNS: "Annuaire d’Internet : il traduit un nom (exemple.fr) en adresse IP.",
  routeur: "Appareil qui relie plusieurs réseaux et fait passer les données de l’un à l’autre.",
  trame: "Petit paquet de données envoyé sur un réseau local, avec l’adresse de l’expéditeur et du destinataire.",
  "Packet Tracer": "Simulateur de réseau de Cisco : on y place des ordinateurs, des switchs et des routeurs, puis on les configure.",
  Wireshark: "Logiciel qui capture et affiche tout ce qui passe sur une carte réseau.",
  ICMP: "Protocole des messages de contrôle du réseau, utilisé par la commande ping.",
  "machine virtuelle": "Ordinateur simulé dans un logiciel, à l’intérieur d’un vrai ordinateur.",
  PowerShell: "Ligne de commande et langage de script de Windows.",
  processus: "Programme en cours d’exécution, repéré par un numéro (PID).",
  GLPI: "Logiciel libre de gestion de parc informatique et de tickets d’assistance.",
  "OCS Inventory": "Logiciel qui inventorie automatiquement le matériel et les logiciels des ordinateurs d’un réseau.",
  "gestion de parc": "Suivi de tout le matériel et les logiciels d’une organisation : ce qu’elle possède, où, et pour qui.",
  agent: "Petit programme installé sur un ordinateur, qui envoie tout seul des informations à un serveur.",
  VirtualBox: "Logiciel gratuit d’Oracle qui fait tourner des machines virtuelles.",
  MariaDB: "Logiciel de base de données libre, très proche de MySQL.",
  "NB.SI.ENS": "Fonction de tableur (COUNTIFS en anglais) qui compte les lignes respectant plusieurs conditions à la fois.",
  habilitations: "Droits d’accès donnés à chaque utilisateur ou groupe selon son rôle.",
  ALU: "Unité arithmétique et logique : la partie du processeur qui fait les calculs.",
  registre: "Toute petite mémoire très rapide à l’intérieur du processeur.",
  bus: "Ensemble de fils qui transportent les données entre les composants d’un ordinateur.",
  Logisim: "Logiciel pour dessiner et tester des circuits logiques.",
  sudo: "Commande Linux qui lance une autre commande avec les droits d’administrateur.",

  // Cybersécurité
  ANSSI: "Agence nationale de la sécurité des systèmes d’information, l’organisme public français de la cybersécurité.",
  XSS: "Faille qui permet d’injecter du code JavaScript dans une page vue par d’autres visiteurs.",
  "injection SQL": "Faille où une saisie est exécutée comme une requête SQL, par exemple pour se connecter sans mot de passe.",
  CTF: "Capture The Flag : compétition où l’on résout des épreuves de sécurité pour trouver un « drapeau » caché.",
  "Root-Me": "Plateforme française d’exercices de cybersécurité.",
  hachage: "Transformation à sens unique d’un mot de passe : on peut vérifier un mot de passe sans le stocker en clair.",
  bcrypt: "Méthode de hachage volontairement lente, qui rend le cassage des mots de passe très long.",
  CORS: "Règle du navigateur qui empêche un site d’appeler une API d’un autre site sans son accord.",
  RGPD: "Règlement européen sur la protection des données personnelles.",
  obfuscation: "Code rendu volontairement illisible pour cacher ce qu’il fait.",
  chiffrement: "Transformation de données pour que seule la personne qui a la clé puisse les lire.",
  SSI: "Sécurité des systèmes d’information : protéger les données et les outils informatiques d’une organisation.",
  authentification: "Vérifier qui est la personne qui se connecte (mot de passe, code reçu, jeton…).",

  // Langages et outils (servent aussi aux pastilles des projets)
  HTML: "Langage qui décrit le contenu d’une page web : titres, paragraphes, liens, images, formulaires.",
  CSS: "Langage qui donne son apparence à une page web : couleurs, polices, mise en page.",
  JavaScript: "Langage exécuté par le navigateur pour rendre une page interactive (menus, jeux, appels à une API).",
  Flexbox: "Mise en page CSS qui aligne des éléments sur une ligne ou une colonne et répartit l’espace entre eux.",
  Grid: "Mise en page CSS en grille, avec des lignes et des colonnes.",
  WordPress: "CMS le plus utilisé au monde pour créer un site sans tout coder.",
  "Yoast SEO": "Extension WordPress qui aide à régler le référencement de chaque page.",
  "Search Console": "Outil gratuit de Google qui montre comment un site apparaît dans les résultats de recherche.",
  Lighthouse: "Outil de Chrome qui note une page sur la vitesse, l’accessibilité et le référencement.",
  WCAG: "Règles internationales pour rendre un site utilisable par les personnes handicapées.",
  accessibilité: "Faire en sorte qu’un site soit utilisable par tous, y compris avec un lecteur d’écran ou au clavier.",
  "C#": "Langage de Microsoft, proche de Java, utilisé pour des applications Windows, des jeux et des serveurs.",
  ".NET": "Plateforme de Microsoft qui fait tourner les programmes écrits en C#.",
  Java: "Langage orienté objet très utilisé en entreprise et sur Android.",
  Python: "Langage simple à lire, utilisé pour les scripts, les données et l’apprentissage de la programmation.",
  Tkinter: "Bibliothèque de Python pour créer des fenêtres avec des boutons et des champs.",
  uv: "Outil récent qui installe Python et les bibliothèques d’un projet.",
  Git: "Logiciel qui garde l’historique de chaque modification du code et permet de travailler à plusieurs.",
  GitHub: "Site qui héberge des dépôts Git en ligne, pour partager son code et travailler en équipe.",
  Markdown: "Façon simple d’écrire du texte mis en forme avec quelques symboles (# pour un titre, * pour une liste).",
  Excel: "Tableur de Microsoft : calculs, tableaux et graphiques.",
  Linux: "Système d’exploitation libre, très utilisé sur les serveurs.",
  Debian: "Distribution Linux libre et stable, courante sur les serveurs.",
  Windows: "Système d’exploitation de Microsoft, le plus répandu sur les ordinateurs de bureau.",
  "adressage IP": "Choix des adresses IP et des masques d’un réseau, pour que chaque appareil ait la sienne.",
  "circuits logiques": "Assemblages de portes (ET, OU, NON) qui calculent avec des 0 et des 1 : la base d’un processeur.",
  assembleur: "Langage très proche du processeur : chaque ligne correspond à une instruction de la machine.",
  "mémoire RAM": "Mémoire de travail de l’ordinateur, rapide mais vidée à l’extinction.",
  Dauphin: "Simulateur d’un petit ordinateur pédagogique, pour apprendre l’assembleur et voir le processeur travailler.",
  powershell: "Ligne de commande et langage de script de Windows.",
};

/**
 * Pour aller plus loin : la documentation officielle ou une référence reconnue, en français quand
 * elle existe. Affichée en lien sous la définition. Seulement quand la source apporte vraiment
 * plus que la définition : un mot sans source reste une simple infobulle.
 * Adresses vérifiées le 2026-12-12.
 */
export const sources: Record<string, string> = {
  PHP: "https://www.php.net/manual/fr/introduction.php",
  PDO: "https://www.php.net/manual/fr/book.pdo.php",
  "requête préparée": "https://www.php.net/manual/fr/pdo.prepared-statements.php",
  Composer: "https://getcomposer.org/doc/00-intro.md",
  API: "https://developer.mozilla.org/fr/docs/Glossary/API",
  JSON: "https://developer.mozilla.org/fr/docs/Glossary/JSON",
  JWT: "https://www.jwt.io/introduction",
  HTTP: "https://developer.mozilla.org/fr/docs/Web/HTTP",
  CMS: "https://developer.mozilla.org/fr/docs/Glossary/CMS",
  SEO: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=fr",
  responsive: "https://developer.mozilla.org/fr/docs/Glossary/Responsive_web_design",
  "media queries": "https://developer.mozilla.org/fr/docs/Web/CSS/Guides/Media_queries/Using",
  Bootstrap: "https://getbootstrap.com/docs/5.3/getting-started/introduction/",
  Ionic: "https://ionicframework.com/docs",
  Angular: "https://angular.dev/overview",
  TypeScript: "https://www.typescriptlang.org/docs/",
  SQL: "https://developer.mozilla.org/fr/docs/Glossary/SQL",
  "adresse IP": "https://developer.mozilla.org/fr/docs/Glossary/IP_Address",
  DNS: "https://developer.mozilla.org/fr/docs/Glossary/DNS",
  "Packet Tracer": "https://www.netacad.com/cisco-packet-tracer",
  Wireshark: "https://www.wireshark.org/docs/",
  PowerShell: "https://learn.microsoft.com/fr-fr/powershell/scripting/overview",
  GLPI: "https://glpi-project.org/fr/",
  ANSSI: "https://cyber.gouv.fr/",
  XSS: "https://owasp.org/www-community/attacks/xss/",
  "injection SQL": "https://owasp.org/www-community/attacks/SQL_Injection",
  CORS: "https://developer.mozilla.org/fr/docs/Web/HTTP/Guides/CORS",
  RGPD: "https://www.cnil.fr/fr/reglement-europeen-protection-donnees",
  HTML: "https://developer.mozilla.org/fr/docs/Web/HTML",
  CSS: "https://developer.mozilla.org/fr/docs/Web/CSS",
  JavaScript: "https://developer.mozilla.org/fr/docs/Web/JavaScript",
  Flexbox: "https://developer.mozilla.org/fr/docs/Learn_web_development/Core/CSS_layout/Flexbox",
  Grid: "https://developer.mozilla.org/fr/docs/Web/CSS/Guides/Grid_layout",
  WordPress: "https://wordpress.org/documentation/",
  "Search Console": "https://support.google.com/webmasters/answer/9128668?hl=fr",
  Lighthouse: "https://developer.chrome.com/docs/lighthouse/overview?hl=fr",
  WCAG: "https://www.w3.org/WAI/standards-guidelines/wcag/fr",
  accessibilité: "https://developer.mozilla.org/fr/docs/Web/Accessibility",
  "C#": "https://learn.microsoft.com/fr-fr/dotnet/csharp/tour-of-csharp/",
  ".NET": "https://learn.microsoft.com/fr-fr/dotnet/core/introduction",
  Python: "https://docs.python.org/fr/3/tutorial/",
  Git: "https://git-scm.com/book/fr/v2",
  GitHub: "https://docs.github.com/fr",
  Markdown: "https://www.markdownguide.org/basic-syntax/",
};

/** Source d'un mot du glossaire (clé exacte), avec le nom du site affiché dans le lien */
export const source = (cle: string) => {
  const url = sources[cle];
  return url ? { url, site: new URL(url).hostname.replace(/^www\./, "") } : undefined;
};

/** Définition d'un mot, insensible à la casse. */
export const definition = (mot: string) => {
  const cle = cleGlossaire(mot);
  return cle ? glossaire[cle] : undefined;
};

/**
 * Clé du glossaire pour un mot (insensible à la casse), ou undefined.
 * Un numéro de version à la fin est ignoré : « Bootstrap 5 » trouve « Bootstrap ».
 */
export const cleGlossaire = (mot: string) => {
  const cherche = (m: string) => Object.keys(glossaire).find((k) => k.toLowerCase() === m.trim().toLowerCase());
  return cherche(mot) ?? cherche(mot.replace(/\s+v?\d+(\.\d+)*$/i, ""));
};

let compteur = 0;
/**
 * Identifiant unique de bulle pour <Terme>. Le compteur vit dans ce module (et non dans le
 * composant, dont le code est relancé à chaque mot) : les identifiants restent les mêmes
 * d'un build à l'autre, contrairement à Math.random().
 */
export const idTerme = () => `terme-${++compteur}`;
