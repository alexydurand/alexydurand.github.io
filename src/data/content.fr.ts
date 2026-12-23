/** Tout le texte du site en français, tiré du CV d'Alexy (novembre 2026). */

export const person = {
  firstName: 'Alexy',
  lastName: 'Durand',
  email: 'alexy.drnd25@gmail.com',
  github: 'https://github.com/alexydurand',
  githubLabel: 'github.com/alexydurand',
  linkedin: 'https://www.linkedin.com/in/alexy-durand',
  linkedinLabel: 'linkedin.com/in/alexy-durand',
  cv: 'cv/CV-Alexy-Durand.pdf',
};

export const hero = {
  sentence:
    'Ce qui me plaît dans l’informatique, c’est d’apprendre en continu : chaque projet me fait découvrir un nouvel outil ou une nouvelle façon de faire.',
  action: 'Voir mes projets',
  secondary: 'Me contacter',
};

export const nav = [
  { href: '#outils', label: 'Outils' },
  { href: '#projets', label: 'Projets' },
  { href: '#bilan', label: 'Compétences' },
  { href: '#stage', label: 'Stage' },
  { href: '#loisirs', label: 'Loisirs' },
  { href: '#contact', label: 'Contact' },
];

/* ---------- Compétences ---------- */

// logo = file name in src/assets/logos (without .svg). On the keyboard (Mes outils), note = what I did with it
export type Skill = { name: string; logo: string };

export const skills = {
  heading: 'Mes outils',
  groups: [
    {
      title: 'Données',
      lead: true,
      items: [
        {
          name: 'Oracle SQL',
          logo: 'sqldeveloper',
          note: 'Modélisation de bases relationnelles, contraintes, requêtes',
        },
        {
          name: 'MariaDB',
          logo: 'mariadb',
          note: 'Base de Kill Keny, requêtes préparées',
        },
        {
          name: 'Supabase',
          logo: 'supabase',
          note: 'Base de PokéValeur, tables protégées ligne par ligne',
        },
        {
          name: 'Power BI',
          logo: 'powerbi',
          note: 'Conception de rapports et de tableaux de bord',
        },
        {
          name: 'SharePoint',
          logo: 'sharepoint',
          note: 'Source de données pour applications Power Apps',
        },
        {
          name: 'Neo4j',
          logo: 'neo4j',
          note: 'Bases orientées graphe, en cours d’apprentissage',
        },
      ],
    },
    {
      title: 'Web',
      items: [
        {
          name: 'HTML',
          logo: 'html5',
          note: 'Structure de sites et de pages',
        },
        {
          name: 'CSS',
          logo: 'css3',
          note: 'Mise en forme, pages responsive',
        },
        {
          name: 'Tailwind CSS',
          logo: 'tailwindcss',
          note: 'Mise en forme de ce portfolio',
        },
        {
          name: 'JavaScript',
          logo: 'javascript',
          note: 'Éléments interactifs, logique côté navigateur',
        },
        {
          name: 'TypeScript',
          logo: 'typescript',
          note: 'Applications typées, PokéValeur et ce portfolio',
        },
        {
          name: 'PHP',
          logo: 'php',
          note: 'Sites dynamiques reliés à une base de données',
        },
        {
          name: 'React',
          logo: 'react',
          note: 'Interfaces en composants, front d’applications',
        },
        {
          name: 'Vue',
          logo: 'vue',
          note: 'Front d’application, gestion d’état avec Pinia',
        },
        {
          name: 'Node.js',
          logo: 'nodejs',
          note: 'Back-end d’applications full-stack',
        },
        {
          name: 'Express',
          logo: 'express',
          note: 'API REST, authentification (bcrypt, JWT)',
        },
      ],
    },
    {
      title: 'Développement',
      items: [
        {
          name: 'Java',
          logo: 'java',
          note: 'Programmation objet, interfaces graphiques',
        },
        { name: 'Python', logo: 'python', note: 'Algorithmique' },
        {
          name: 'Godot',
          logo: 'godot',
          note: 'Jeu 3D : boucle de jeu, gestion des vies',
        },
        {
          name: 'Power Apps',
          logo: 'powerapps',
          note: 'Conception d’applications métier',
        },
        {
          name: 'Power Automate',
          logo: 'powerautomate',
          note: 'Automatisation de flux',
        },
        {
          name: 'Git',
          logo: 'git',
          note: 'Branches, pull requests, travail en équipe',
        },
        {
          name: 'GitHub',
          logo: 'github',
          note: 'Dépôts, mise en ligne automatique (Actions)',
        },
      ],
    },
  ] satisfies { title: string; lead?: boolean; items: (Skill & { note: string })[] }[],
  // Above the keyboard until a key is hovered or pressed
  hint: 'Appuie sur une touche',
  vibe: {
    title: 'Vibe coding',
    tool: {
      name: 'Claude Code',
      logo: 'claude',
      note: 'Prompting, skills / plugins, review',
      // The name leads to the certificate
      courses: {
        by: 'Claude Academy (Anthropic) :',
        items: [
          {
            name: 'AI Fluency',
            url: 'https://academy.claude.com/verify/28131bc7096fb558f31ecfb5b909fec1',
          },
          {
            name: 'Claude Code in Action',
            url: 'https://academy.claude.com/verify/25c845d45f50127aacbbf364489d34af',
          },
        ],
      },
    },
  },
  // Keys of the projects only (ProjectKeys): their tools that are not on the keyboard. `logo`: the key's name in
  // scene/keys.json, where those without a logo are listed (the key then shows the tool's name)
  extra: [
    { name: 'Oracle SQL Developer', logo: 'sqldeveloper' },
    { name: 'SQL', logo: 'sql' },
    { name: 'Pinia', logo: 'pinia' },
    { name: 'WordPress', logo: 'wordpress' },
    { name: 'GitHub Actions', logo: 'githubactions' },
    { name: 'Tesseract.js', logo: 'tesseract' },
    { name: 'GDScript', logo: 'gdscript' },
    { name: 'Three.js', logo: 'threedotjs' },
    { name: 'GSAP', logo: 'gsap' },
  ] satisfies Skill[],
};

/* ---------- Projets ---------- */

export type Project = {
  id: 'killkeny' | 'pokevaleur' | 'bomberman' | 'tournoi' | 'bdd' | 'portfolio';
  // In its painting
  name: string;
  title: string;
  context: string;
  // Shown as a badge next to the context
  status?: string;
  stack: string[];
  // In place of the summary where there is little room (a phone)
  short: string;
  summary: string;
  did: string[];
  // What this project shows of each BUT skill it touched, in my own words (never the wording of the programme)
  competences: {
    // One of the names in bilan.skills: the link leads to that hill
    skill: string;
    how: string;
  }[];
};

// At the end of a project's details (ProjectDetail). Recruiters read this: "compétence" is the only BUT word
export const butLinks = {
  title: 'Compétences du BUT',
  intro:
    'Mon BUT Informatique me forme à six compétences : réaliser, optimiser, administrer, gérer, conduire et collaborer. Voici celles que ce projet m’a fait travailler.',
};

export const projects: Project[] = [
  {
    id: 'pokevaleur',
    name: 'PokéValeur',
    title: 'PokéValeur : ma collection Pokémon en euros',
    context: 'Projet personnel · 2026',
    stack: ['React', 'TypeScript', 'Supabase', 'GitHub Actions', 'Tesseract.js', 'Claude Code'],
    short: 'La valeur de ma collection de cartes, recalculée chaque nuit.',
    summary:
      'Une application installable (PWA) qui estime chaque jour la valeur de ma collection : cartes françaises, anglaises et japonaises, produits scellés et cartes gradées. Aucune application ne couvrait tout cela sans abonnement, alors je l’ai créée avec Claude Code, pour 0 € par mois.',
    did: [
      'Une tâche de nuit sur GitHub Actions lit les prix publics de Cardmarket (plus de 80 000 produits), garde ceux de ma collection et les écrit dans Supabase. En cas d’échec, les prix de la veille restent.',
      'Un tableau de bord : valeur totale, plus-value, courbes de 7 jours à 1 an et un badge de fiabilité sur chaque prix.',
      'Le scan d’une carte par photo : l’OCR lit le numéro imprimé en bas de la carte, directement dans le navigateur.',
      'Des montants en centimes entiers, des règles de prix couvertes par 139 tests et la sécurité par ligne sur toutes les tables.',
    ],
    competences: [
      {
        skill: 'Réaliser',
        how: 'Une application installable en React et TypeScript, que j’utilise chaque jour sur mon iPhone et mon Mac, avec un scan de cartes par photo.',
      },
      {
        skill: 'Optimiser',
        how: 'J’ai comparé les sources de prix, toutes payantes ou incomplètes, puis choisi une solution à 0 € : la tâche de nuit fait le travail lourd et l’application ne lit que sa base.',
      },
      {
        skill: 'Administrer',
        how: 'J’ai configuré Supabase, GitHub Actions et Cloudflare Pages. Chaque table est protégée ligne par ligne et les secrets restent côté serveur.',
      },
      {
        skill: 'Gérer',
        how: 'Six tables PostgreSQL, des montants en centimes entiers et un historique des prix qui alimente les courbes de valeur.',
      },
      {
        skill: 'Conduire',
        how: 'J’ai écrit le cahier des charges, puis avancé en cinq étapes, chacune validée avant la suivante, avec un journal de décisions.',
      },
    ],
  },
  {
    id: 'killkeny',
    name: 'Kill Keny',
    title: 'Kill Keny : site et application',
    context: 'SAE de 3e année · IUT de Blagnac · équipe de 5',
    status: 'En cours',
    stack: ['Vue', 'Pinia', 'Node.js', 'Express', 'MariaDB', 'WordPress', 'Git'],
    short: 'L’agenda, les setlists et les contrats d’un vrai groupe de reprises.',
    summary:
      'Pour Kill Keny, un vrai groupe de reprises, nous réalisons un site vitrine WordPress et une application web installable (PWA) qui centralisera agenda, setlists, contrats et matériel. Je travaille surtout sur l’application : front en Vue, back en Express.',
    did: [
      'Fait : cadrage avec la cliente, cahier des charges et maquettes, en méthode Scrum.',
      'Fait : inscription et connexion sécurisées (bcrypt, JWT en cookie httpOnly), navigation responsive, mode sombre.',
      'Fait : les groupes, où chaque membre n’accède qu’aux données de son groupe. À venir : agenda, setlists, contrats PDF.',
    ],
    competences: [
      {
        skill: 'Réaliser',
        how: 'Je développe le front en Vue et le back en Express d’une application installable, utilisable sur téléphone comme sur ordinateur.',
      },
      {
        skill: 'Gérer',
        how: 'Je protège les données des utilisateurs : mots de passe hachés avec bcrypt, et chaque membre n’accède qu’aux données de son groupe.',
      },
      {
        skill: 'Conduire',
        how: 'Avec la cliente, nous avons cadré le besoin, écrit le cahier des charges et les maquettes, puis avancé en Scrum.',
      },
      {
        skill: 'Collaborer',
        how: 'Nous sommes cinq : je travaille surtout sur l’application et nous partageons le code avec Git.',
      },
    ],
  },
  {
    id: 'bomberman',
    name: 'Bomberman',
    title: 'Bomberman 3D sous Godot',
    context: 'TP de 3e année · IUT de Blagnac · équipe de 4',
    stack: ['Godot', 'GDScript', 'Git'],
    short: 'Bombes, murs et ennemis en 3D. Ma part : la boucle de jeu.',
    summary:
      'En cinq séances, nous avons refait le principe de Bomberman en 3D : bombes qui explosent en croix, murs destructibles, ennemis autonomes et bonus. Chacun avait son domaine, réparti en user stories. Le mien : la boucle de jeu, des vies du joueur à la fin de partie.',
    did: [
      'Les vies : une explosion ou un ennemi retire une vie, et le joueur réapparaît à son point de départ.',
      'La fin de partie : un GameManager global compte les vies et les ennemis, puis déclare la défaite ou la victoire.',
      'L’interface : trois cœurs mis à jour par signal, et un écran de fin qui met le jeu en pause et permet de relancer.',
      'Le décor du niveau : l’herbe et les fleurs.',
    ],
    competences: [
      {
        skill: 'Réaliser',
        how: 'J’ai codé la boucle de jeu : les vies du joueur, sa réapparition, la fin de partie et l’interface.',
      },
      {
        skill: 'Optimiser',
        how: 'J’ai utilisé les méthodes propres au jeu vidéo sous Godot : un GameManager global et des signaux qui mettent l’interface à jour.',
      },
      {
        skill: 'Collaborer',
        how: 'À quatre, chacun avait son domaine, réparti en user stories, et nous partagions le code avec Git.',
      },
    ],
  },
  {
    id: 'tournoi',
    name: 'Tournois e-sport',
    title: 'Gestion de tournois e-sport',
    context: 'Projet universitaire · IUT de Blagnac',
    stack: ['Java'],
    short: 'Des tournois e-sport gérés dans une application Java.',
    summary:
      'Une application en Java pour gérer des tournois e-sport, avec une interface graphique.',
    did: [
      'Analyse des besoins avant de coder.',
      'Conception de l’application.',
      'Développement en Java d’une interface graphique fonctionnelle.',
    ],
    competences: [
      {
        skill: 'Réaliser',
        how: 'J’ai conçu puis développé en Java une application dotée d’une interface graphique qui fonctionne.',
      },
      {
        skill: 'Conduire',
        how: 'J’ai analysé les besoins avant d’écrire la moindre ligne de code.',
      },
    ],
  },
  {
    id: 'bdd',
    name: 'Base de données',
    title: 'Base de données relationnelle',
    context: 'Projet universitaire · IUT de Blagnac',
    stack: ['Oracle SQL Developer', 'SQL'],
    short: 'D’un cahier des charges à des requêtes SQL sous Oracle.',
    summary: 'Une base de données conçue à partir d’un cahier des charges, puis interrogée en SQL.',
    did: [
      'Lecture du cahier des charges et modélisation des données.',
      'Création des tables et des contraintes sous Oracle SQL Developer.',
      'Requêtes pour mettre à jour et interroger la base.',
    ],
    competences: [
      {
        skill: 'Gérer',
        how: 'J’ai modélisé les données, créé les tables et les contraintes sous Oracle, puis écrit les requêtes pour mettre à jour et interroger la base.',
      },
      {
        skill: 'Conduire',
        how: 'J’ai traduit les besoins décrits dans le cahier des charges en données à stocker.',
      },
    ],
  },
  {
    id: 'portfolio',
    name: 'Ce portfolio',
    title: 'Ce portfolio, en vibe coding',
    context: 'Projet personnel · 2026',
    stack: ['Claude Code', 'React', 'TypeScript', 'Tailwind CSS', 'Three.js', 'GSAP'],
    short: 'Le site que vous parcourez, construit avec Claude Code.',
    summary: 'Le site que vous parcourez : je l’ai construit avec Claude Code.',
    did: [
      'Des prompts détaillés : contenu, ordre des sections, effets voulus, références de design à suivre.',
      'Des skills et des plugins Claude : taste-skill, impeccable, ui-ux-pro-max, ponytail et les skills d’Emil Kowalski.',
      'Review et corrections de code : à chaque version, je relis tout et je liste précisément les améliorations à faire, jusqu’à ce résultat.',
    ],
    competences: [
      {
        skill: 'Réaliser',
        how: 'Un site complet en React et TypeScript, construit avec Claude Code : je vérifie qu’il reste utilisable au clavier et sans animation.',
      },
      {
        skill: 'Optimiser',
        how: 'La cascade peinte derrière mes loisirs ne se charge qu’à l’approche et ne se dessine qu’à l’écran, pour ménager les téléphones.',
      },
      {
        skill: 'Administrer',
        how: 'Je publie le site sur GitHub Pages : un workflow GitHub Actions le met en ligne à chaque envoi sur la branche principale.',
      },
      {
        skill: 'Conduire',
        how: 'À chaque version, je relis tout et je liste les corrections à faire, jusqu’au résultat voulu.',
      },
    ],
  },
];

/* ---------- Bilan des compétences ---------- */

export type BilanProof = { label: string; project?: Project['id']; href?: string };
export type BilanStep = { when: string; text: string; proofs?: BilanProof[] };

const STAGE: BilanProof = { label: 'Voir le stage chez Orange', href: '#stage' };
const KILLKENY: BilanProof = { label: 'Voir Kill Keny', project: 'killkeny' };
const BOMBERMAN: BilanProof = { label: 'Voir Bomberman', project: 'bomberman' };
const TOURNOI: BilanProof = { label: 'Voir le tournoi e-sport', project: 'tournoi' };
const BDD: BilanProof = { label: 'Voir la base de données', project: 'bdd' };
const PORTFOLIO: BilanProof = { label: 'Voir ce portfolio', project: 'portfolio' };

// In my own words: the grading grid forbids copying the programme, and "compétence" is the only BUT word allowed
export const bilan = {
  heading: 'Mes compétences',
  skills: [
    {
      name: 'Réaliser',
      promise: 'Transformer un besoin en application qui fonctionne.',
      steps: [
        {
          when: '1re année',
          text: 'Une application Java de gestion de tournois e-sport, de l’analyse des besoins à l’interface graphique.',
          proofs: [TOURNOI],
        },
        {
          when: '2e année',
          text: 'Chez Orange, je passe aux outils internes d’une vraie entreprise : deux applications Power Apps et deux sites web, dont un full-stack.',
          proofs: [STAGE],
        },
        {
          when: 'Aujourd’hui',
          text: 'Une application installable pour un vrai groupe de musique, du front en Vue au back en Express, et la boucle de jeu d’un Bomberman 3D.',
          proofs: [KILLKENY, BOMBERMAN],
        },
      ],
    },
    {
      name: 'Optimiser',
      promise: 'Chercher ce qui convient le mieux, pas seulement ce qui marche.',
      steps: [
        {
          when: '1re année',
          text: 'Comparer plusieurs approches algorithmiques sur un même problème, plutôt que de garder la première qui marche.',
        },
        {
          when: 'Aujourd’hui',
          text: 'Un GameManager et des signaux pour organiser Bomberman. Et sur ce portfolio, les scènes lourdes ne se chargent qu’à l’approche et ne se dessinent qu’à l’écran.',
          proofs: [BOMBERMAN, PORTFOLIO],
        },
      ],
    },
    {
      name: 'Administrer',
      promise: 'Mettre un service en ligne et le garder sûr.',
      steps: [
        { when: '1re année', text: 'Installer et configurer mon poste de développement.' },
        {
          when: 'Aujourd’hui',
          text: 'Sur Kill Keny, des mots de passe hachés, des cookies httpOnly et des requêtes préparées. Et ce portfolio se met en ligne tout seul sur GitHub Pages à chaque mise à jour.',
          proofs: [KILLKENY, PORTFOLIO],
        },
      ],
    },
    {
      name: 'Gérer',
      promise: 'Organiser les données pour qu’elles servent à décider.',
      steps: [
        {
          when: '1re année',
          text: 'Une base relationnelle conçue à partir d’un cahier des charges, puis interrogée en SQL sous Oracle.',
          proofs: [BDD],
        },
        {
          when: '2e année',
          text: 'Chez Orange, un rapport Power BI pour analyser l’inventaire du parc de serveurs, et des applications connectées à SharePoint.',
          proofs: [STAGE],
        },
        {
          when: 'Aujourd’hui',
          text: 'Les données de Kill Keny sous MariaDB, où chaque membre n’accède qu’à celles de son groupe. J’apprends aussi Neo4j.',
          proofs: [KILLKENY],
        },
      ],
    },
    {
      name: 'Conduire',
      promise: 'Comprendre ce que veut le client, puis tenir le cap.',
      steps: [
        {
          when: '1re année',
          text: 'Recueillir et formaliser des besoins, et les analyser avant d’écrire la moindre ligne de code.',
          proofs: [TOURNOI],
        },
        {
          when: 'Aujourd’hui',
          text: 'Pour Kill Keny : deux réunions avec la cliente, un cahier des charges, des maquettes, puis un suivi en Scrum sur cinq sprints.',
          proofs: [KILLKENY],
        },
      ],
    },
    {
      name: 'Collaborer',
      promise: 'Trouver ma place dans une équipe et avancer avec elle.',
      steps: [
        {
          when: '2e année',
          text: 'Chez Orange, je découvre le travail en entreprise, avec un site diffusé sur les canaux internes du groupe.',
          proofs: [STAGE],
        },
        {
          when: 'Aujourd’hui',
          text: 'À cinq sur Kill Keny, avec un Scrum Master et un Product Owner : chaque fonctionnalité passe par une branche et une pull request. À quatre sur Bomberman, chacun son domaine.',
          proofs: [KILLKENY, BOMBERMAN],
        },
      ],
    },
  ] satisfies {
    name: string;
    promise: string;
    steps: BilanStep[];
  }[],
};

/* ---------- Stage ---------- */

// file = name in src/assets/missions (without .webp), size = its width and height
export type Shot = { file: string; size: [number, number]; alt: string; caption: string };
export type Part = { title: string; text: string; shots?: Shot[] };
// tab: its short name, in the list of missions. summary and parts: its details
export type Mission = {
  title: string;
  tab: string;
  detail: string;
  tools: string[];
  when: string;
  summary: string;
  parts: Part[];
  url?: string;
};

export const stage = {
  heading: ['Mon stage chez', 'Orange'],
  // Non-breaking hyphen: the line never breaks inside "Full-Stack"
  role: 'Développeur Full‑Stack & Power Platform',
  year: '2026',
  // Above the title of each mission's details, before its dates
  context: 'Stage chez Orange',
  intro:
    'Mon stage de 2e année s’est déroulé chez Orange, à Balma. J’y ai construit des outils internes avec la Power Platform de Microsoft et travaillé sur deux sites web.',
  missions: [
    {
      title: 'Deux applications Power Apps',
      tab: 'Applications Power Apps',
      detail: 'Connectées à SharePoint, avec des flux automatisés grâce à Power Automate.',
      tools: ['Power Apps', 'SharePoint', 'Power Automate'],
      when: 'Mars à mai 2026',
      summary:
        'L’une suit des requêtes, l’autre envoie un message dans Teams à partir d’un formulaire. J’ai créé la première dès le début du stage, puis je l’ai enrichie en semaine 10.',
      parts: [
        {
          title: 'Suivre des requêtes',
          text: 'L’application liste les requêtes, les filtre par statut (active ou inactive) et permet d’en créer, d’en modifier ou d’en supprimer. Les données sont stockées dans des listes SharePoint.',
          shots: [
            {
              file: 'apps-requetes',
              size: [1089, 614],
              alt: 'Application Power Apps : la liste des requêtes avec leur date et leur statut',
              caption: 'La liste des requêtes dans Power Apps',
            },
          ],
        },
        {
          title: 'Automatiser les mises à jour',
          text: 'Quand une requête est créée, modifiée ou supprimée, un flux Power Automate met à jour la liste SharePoint et un fichier Excel centralisé.',
          shots: [
            {
              file: 'apps-flux',
              size: [805, 671],
              alt: 'Flux Power Automate : une ligne est ajoutée dans Excel, puis la requête est rangée selon son statut',
              caption: 'Le flux lancé à la création d’une requête',
            },
          ],
        },
        {
          title: 'Visualiser les requêtes',
          text: 'Ce fichier Excel alimente un tableau de bord Power BI : nombre de requêtes, statuts et évolution par mois.',
          shots: [
            {
              file: 'apps-powerbi',
              size: [1425, 796],
              alt: 'Tableau de bord Power BI : nombre de requêtes actives, inactives et modifiées, et graphiques par mois',
              caption: 'Le tableau de bord, avec des requêtes de test',
            },
          ],
        },
        {
          title: 'Prévenir une équipe dans Teams',
          text: 'La seconde application est un formulaire. Dès qu’il est envoyé, un flux publie son contenu dans une conversation Teams : les membres sont prévenus sans intervention manuelle.',
          shots: [
            {
              file: 'apps-formulaire',
              size: [1127, 638],
              alt: 'Application Power Apps : un formulaire avec un titre, une date, une personne et un choix',
              caption: 'Le formulaire dans Power Apps',
            },
            {
              file: 'apps-teams',
              size: [660, 371],
              alt: 'Conversation Teams : les messages publiés automatiquement après l’envoi du formulaire',
              caption: 'Les messages reçus dans Teams',
            },
          ],
        },
      ],
    },
    {
      title: 'Un rapport Power BI',
      tab: 'Rapport Power BI',
      detail: 'Un rapport complet pour analyser et visualiser l’inventaire du parc de serveurs.',
      tools: ['Power BI'],
      when: 'À partir d’avril 2026',
      summary:
        'Un rapport pour visualiser et analyser le parc de serveurs d’une entité d’Orange France.',
      parts: [
        {
          title: 'Montrer l’état du parc',
          text: 'Une vue d’ensemble, puis une page pour Windows et une pour Linux. On y voit combien de serveurs sont conformes, bientôt obsolètes ou obsolètes.',
          shots: [
            {
              file: 'powerbi',
              size: [988, 554],
              alt: 'Rapport Power BI : nombre de serveurs Windows et Linux, et leur état par graphique',
              caption: 'La vue d’ensemble du rapport. Les chiffres affichés sont fictifs.',
            },
          ],
        },
        {
          title: 'Réunir les données',
          text: 'Les serveurs étaient décrits dans deux fichiers Excel. Je les ai consolidés avec Power Query.',
        },
        {
          title: 'Calculer les indicateurs',
          text: 'Des mesures donnent le nombre total de serveurs et la répartition entre Windows et Linux.',
        },
      ],
    },
    {
      title: 'Un site de sensibilisation cyber',
      tab: 'Site cyber',
      detail:
        'Un site généré par IA, restructuré et amélioré pour être diffusé sur les canaux internes d’Orange.',
      tools: ['HTML', 'CSS', 'JavaScript'],
      when: 'Avril 2026',
      summary:
        'Un site qui apprend à reconnaître le phishing. Je l’ai reçu généré par une IA : j’ai repris son code, puis je l’ai amélioré.',
      parts: [
        {
          title: 'Le point de départ',
          text: 'Tout le site tenait dans un seul fichier HTML, sans organisation.',
          shots: [
            {
              file: 'cyber-avant',
              size: [1600, 715],
              alt: 'La page principale du site avant mon travail',
              caption: 'La page principale, avant',
            },
          ],
        },
        {
          title: 'Un code réorganisé',
          text: 'J’ai séparé le HTML, le CSS et le JavaScript en plusieurs fichiers, rangés dans des dossiers cohérents et plus faciles à maintenir.',
          shots: [
            {
              file: 'cyber-fichiers',
              size: [350, 529],
              alt: 'L’arborescence du projet : dossiers assets, css, js et pages',
              caption: 'L’arborescence, après',
            },
          ],
        },
        {
          title: 'Quatre langues, tous les écrans',
          text: 'Le site existe en français, en anglais, en espagnol et en arabe. J’ai aussi créé une page d’accueil et adapté l’affichage à toutes les tailles d’écran.',
          shots: [
            {
              file: 'cyber-accueil',
              size: [1600, 702],
              alt: 'La page d’accueil : « Mettez votre vigilance à l’épreuve contre le phishing ! »',
              caption: 'La nouvelle page d’accueil',
            },
            {
              file: 'cyber-arabe',
              size: [1600, 776],
              alt: 'La page principale en arabe',
              caption: 'La page principale en arabe',
            },
          ],
        },
        {
          title: 'Une accessibilité mesurée',
          text: 'J’ai évalué le site avec des outils comme WAVE, qui vérifie notamment le contraste des couleurs, la taille des polices et le sous-titrage des vidéos.',
          shots: [
            {
              file: 'cyber-apres',
              size: [1600, 772],
              alt: 'La page principale du site après mon travail',
              caption: 'La page principale, après',
            },
          ],
        },
      ],
      url: 'https://sitewebcyber.z43.web.core.windows.net/pages/index.html',
    },
    {
      title: 'Un site portfolio full-stack',
      tab: 'Portfolio full-stack',
      detail: 'Front en React, back en Node.js et Express, avec une API REST.',
      tools: ['React', 'Node.js', 'Express', 'API REST'],
      when: 'Mars et avril 2026',
      summary: 'Un site qui présente mes missions, les équipes et mon expérience chez Orange.',
      parts: [
        {
          title: 'Présenter le stage',
          text: 'Chaque mission a sa page de détail. Depuis le site, on peut en ajouter, les modifier ou les filtrer par encadrant.',
          shots: [
            {
              file: 'portfolio-accueil',
              size: [1440, 810],
              alt: 'La page d’accueil du portfolio : « Bienvenue sur mon site »',
              caption: 'La page d’accueil',
            },
          ],
        },
        {
          title: 'Relier le front et le back',
          text: 'Le front en React appelle une API REST en Node.js et Express. Elle lit, ajoute, modifie et supprime les missions, enregistrées dans un fichier JSON.',
          shots: [
            {
              file: 'portfolio-architecture',
              size: [1680, 892],
              alt: 'Schéma : le navigateur affiche le front en React, qui échange en HTTP avec l’API Express et son fichier missions.json',
              caption: 'L’architecture du site',
            },
          ],
        },
      ],
    },
  ] satisfies Mission[],
  takeaway:
    'Ce stage m’a donné envie d’aller plus loin dans la donnée : c’est l’orientation que je cherche pour mon stage de 3e année.',
};

/* ---------- Loisirs ---------- */

// games: logos in src/assets/logos (Wikimedia Commons, see legal.logos)
export type Hobby = {
  id: 'jeux' | 'musique' | 'f1' | 'echecs' | 'voyages';
  title: string;
  // Neither text nor records: the row does not open (Voyages, whose pictures follow right below). A \n in the text
  // starts a new line
  text?: string;
  // event: its big event, on the game's ticket
  games?: { name: string; event: string; logo: string }[];
  // cover = file name in src/assets/music
  records?: { album: string; artist: string; cover: string }[];
  // Logo shown with the text (src/assets/logos)
  logo?: { name: string; file: string };
  // Shown under the picture on the right (F1 circuit)
  caption?: string;
};

export const loisirs: { heading: string; hobbies: Hobby[] } = {
  heading: 'Mes loisirs',
  hobbies: [
    {
      id: 'jeux',
      title: 'Esports',
      text: 'Je regarde principalement les grands événements de quatre jeux, pour le niveau des meilleures équipes et l’ambiance des salles pleines.',
      games: [
        { name: 'League of Legends', event: 'Worlds', logo: 'lol' },
        { name: 'Counter-Strike 2', event: 'Major', logo: 'cs2' },
        { name: 'Valorant', event: 'Champions', logo: 'valorant' },
        { name: 'Rocket League', event: 'RLCS', logo: 'rocketleague' },
      ],
    },
    {
      id: 'musique',
      title: 'Musique',
      records: [
        { album: 'Currents', artist: 'Tame Impala', cover: 'currents' },
        { album: 'Social Cues', artist: 'Cage the Elephant', cover: 'social-cues' },
        { album: '444 Nuits', artist: 'Népal', cover: 'nepal' },
      ],
    },
    {
      id: 'f1',
      title: 'Formule 1',
      logo: { name: 'Formula 1', file: 'f1' },
      text: 'Je suis chaque Grand Prix, des qualifications à l’arrivée : le départ, les stratégies d’arrêt aux stands, les données de télémétrie, les duels jusqu’au dernier tour.',
      caption: 'Circuit de Monza, Italie',
    },
    {
      id: 'echecs',
      title: 'Échecs',
      text: 'Anticiper, calculer, choisir le bon coup.\nIci, la « partie de l’Opéra » de Paul Morphy (1858).',
    },
    { id: 'voyages', title: 'Voyages' },
  ] satisfies Hobby[],
};

export const contact = { greeting: 'Écrivez-moi', place: 'Toulouse · Blagnac' };

export const credits = [
  {
    what: 'La tour Eiffel à l’heure bleue (photo de Paris, Voyages)',
    who: 'Nick-D',
    licence: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Eiffel_Tower_during_the_evening_blue_hour_April_2019.jpg',
  },
  {
    what: 'Le château Saint-Georges et les toits de Lisbonne (photo recadrée, Voyages)',
    who: 'Dale Cruse',
    licence: 'CC BY 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Castelo_de_S%C3%A3o_Jorge_and_25_de_Abril_Bridge_Over_Lisbon_Rooftops_(54739478432).jpg',
  },
  {
    what: 'Le centre de Montréal vu du mont Royal (photo de Voyages)',
    who: 'Andre Carrotflower',
    licence: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:20160903_-_02_-_Montreal_(Mount_Royal_Park).jpg',
  },
  {
    what: 'Toronto la nuit (photo recadrée, Voyages)',
    who: 'Andrew Gosine',
    licence: 'CC0',
    url: 'https://commons.wikimedia.org/wiki/File:Night_skyline_of_Toronto,_Canada_374759.jpg',
  },
  {
    what: 'Le centre de Shenzhen la nuit (photo de Voyages)',
    who: 'Sparktour',
    licence: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Civic_Center,_Shenzhen_Lianhuashan_Park_(2018.9)_Night_(cropped).jpg',
  },
  {
    what: 'Les tours de Hong Kong de nuit (photo de Voyages, image tirée d’une vidéo)',
    who: 'Henry sur Pexels',
    licence: 'licence Pexels',
    url: 'https://www.pexels.com/video/aerial-footage-of-buildings-at-night-5396825/',
  },
];

/* ---------- Mentions légales (page mentions-legales.html) ---------- */

export const legal = {
  title: 'Mentions légales',
  updated: 'Dernière mise à jour : décembre 2026',
  host: {
    name: 'GitHub Pages, un service de GitHub, Inc.',
    address: '88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis',
    url: 'https://support.github.com/contact',
    urlLabel: 'support.github.com/contact',
  },
  ip: 'Les textes, la mise en page et le code de ce site appartiennent à Alexy Durand, sauf les éléments crédités ci-dessous. Ils ne peuvent pas être reproduits sans son accord.',
  extra: [
    'Pochettes des albums Currents (Tame Impala), Social Cues (Cage the Elephant) et 444 Nuits (Népal) : droits réservés à leurs auteurs.',
    'Logo Formula 1 via Wikimedia Commons (domaine public), marque de Formula One Licensing B.V.',
    'Logo Orange via Wikimedia Commons (domaine public), marque d’Orange SA.',
    'Tracé du circuit de Monza d’après la carte de Will Pittenger, Wikimedia Commons (CC BY-SA 3.0), redessiné.',
    'Pièces d’échecs par Cburnett, Wikimedia Commons (CC BY-SA 3.0).',
  ],
  logos:
    'Logos : Devicon (licence MIT) ; logos blancs des touches (Mes outils, projets) : Simple Icons (CC0) ; Power BI, Power Apps, Power Automate, SharePoint, Counter-Strike 2, League of Legends et Valorant via Wikimedia Commons (domaine public) ; Rocket League par Psyonix via Wikimedia Commons (CC BY-SA 4.0). Ce sont des marques de leurs propriétaires, utilisées seulement pour désigner les outils et les jeux.',
  font: 'Police : Hanken Grotesk (SIL Open Font License), hébergée avec le site.',
  privacy:
    'Ce site ne dépose aucun cookie, n’utilise aucun outil de mesure d’audience et ne contient aucun formulaire : je ne collecte aucune donnée personnelle. Seuls vos choix de thème (clair ou sombre) et de langue restent dans votre navigateur (stockage local), sans être envoyés nulle part. Comme tout hébergeur, GitHub peut enregistrer des données techniques de connexion, dont l’adresse IP, pour la sécurité du service.',
  privacyLinks: [
    {
      label: 'Déclaration de confidentialité de GitHub',
      url: 'https://docs.github.com/fr/site-policy/privacy-policies/github-general-privacy-statement',
    },
  ],
  links:
    'Les liens vers d’autres sites (GitHub, LinkedIn, OpenStreetMap, Wikimedia Commons) sont donnés pour information : leur contenu ne dépend pas de moi.',
};

/* ---------- Textes de l’interface (boutons, libellés d’accessibilité) ---------- */

export const ui = {
  skip: 'Aller au contenu',
  mainNav: 'Navigation principale',
  menu: 'Menu',
  close: 'Fermer',
  downloadCv: 'Télécharger mon CV',
  backToTop: 'Revenir en haut de la page',
  intro: 'Présentation',
  projects: 'Mes projets',
  github: 'Mon GitHub',
  seeProject: 'Voir le détail',
  allProjects: 'Retour',
  nextProject: 'Suivant',
  did: 'Ce que j’ai fait',
  toProjects: 'Ces outils, je les ai mis en pratique dans mes projets',
  orangeLogo: 'Logo Orange',
  missions: 'Mes missions',
  seeMission: 'Voir en détail',
  nextMission: 'Mission suivante',
  seeSite: 'Voir le site',
  email: 'E-mail',
  map: 'Carte',
  travel: 'Photos de voyage',
  // Voyages: name under each photo, and its description
  cities: {
    hk: ['Hong Kong', 'Les tours du centre de Hong Kong la nuit, vues du ciel'],
    lisbonne: ['Lisbonne', 'Le château Saint-Georges au-dessus des toits de Lisbonne'],
    paris: ['Paris', 'La tour Eiffel illuminée au-dessus de la Seine, à l’heure bleue'],
    montreal: ['Montréal', 'Les tours du centre-ville de Montréal vues du mont Royal'],
    'toronto-nuit': ['Toronto', 'Toronto la nuit, reflétée dans le lac Ontario'],
    shenzhen: ['Shenzhen', 'Le centre de Shenzhen illuminé, la nuit'],
  } as Record<string, [string, string]>,
  footer: {
    label: 'Pied de page',
    legal: 'Mentions légales et crédits',
    top: 'Retour en haut',
  },
};
