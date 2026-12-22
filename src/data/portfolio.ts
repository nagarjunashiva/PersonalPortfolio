import type { BrainHubMeta, PortfolioProfile, ProjectItem } from '../types/portfolio';

export const PORTFOLIO_PROFILE: PortfolioProfile = {
  name: 'NAGARJUNA SHIVA A',
  role: 'Web Developer · Front-End & CSE Graduate',
  location: 'Madurai, Tamil Nadu',
  timezone: 'Asia/Kolkata',
  birthDate: '05.09.2001',
  email: 'nagarjunashiva5901@gmail.com',
  phone: '+91 9080813367',
  portfolioUrl: 'https://restart-woad.vercel.app',
  headline:
    'Building visually engaging, user-centered web experiences through clean code, modern frameworks and thoughtful design.',
  philosophy:
    'With a dedicated approach to problem-solving and a drive for excellence — I create visually engaging and user-centered designs that enhance the overall experience. Every pixel serves a purpose. Every interaction tells a story.',
  quote: {
    text: '"Code is like humor. When you have to explain it, it\'s bad."',
    author: 'Cory House',
  },
  services: [
    {
      numeral: 'I',
      title: 'Web Design',
      description: 'Crafting visually appealing and responsive websites using HTML, CSS, and JavaScript.',
    },
    {
      numeral: 'II',
      title: 'Web Development',
      description: 'Building full-stack applications with modern frameworks and scalable architecture.',
    },
    {
      numeral: 'III',
      title: 'App Design',
      description: 'Creating intuitive, user-centric interfaces for mobile platforms.',
    },
  ],
  bio: [
    'Computer Science graduate and front-end developer focused on building engaging web experiences with HTML, CSS, JavaScript, and React.js. With a background in motion graphics, video editing, and photography, I combine creativity with technical problem-solving.',
    'From production deployments on Vercel to full-stack MERN workflows, every project pairs clean engineering structure with intentional motion craft.',
  ],
  skillGroups: [
    {
      category: 'AI & Modern Dev Workflows',
      items: [
        'LLM API Integration (Gemini / OpenAI APIs)',
        'Prompt Engineering',
        'Structured JSON Outputs',
        'AI-Assisted Coding (Cursor, GitHub Copilot)',
        'RAG Fundamentals',
      ],
    },
    {
      category: 'Frontend & Web',
      items: [
        'React.js',
        'TypeScript',
        'JavaScript (ES6+)',
        'Vite',
        'Tailwind CSS',
        'HTML5 & CSS3',
        'Responsive UI Architecture',
      ],
    },
    {
      category: 'Backend & Databases',
      items: ['Python', 'MongoDB', 'RESTful APIs', 'IndexedDB', 'Node.js & SQL'],
    },
    {
      category: 'Tools, Cloud & Security',
      items: ['Git', 'GitHub', 'Vercel', 'CI/CD Basics', 'Postman', 'Web App Security Fundamentals'],
    },
  ],
  experience: [
    {
      role: 'Freelance Web Developer',
      company: 'Independent Studio',
      period: '2023 – Present',
      mode: 'Remote',
      points: [
        'Architected, developed, and deployed responsive React, TypeScript, and Tailwind CSS applications focused on clean UI systems and performance.',
        'Adopted AI-augmented workflows (Cursor, GitHub Copilot, structured prompt engineering) to accelerate prototyping, refactoring, and edge-case testing.',
        'Managed end-to-end delivery including API integration, cross-browser responsiveness, and production Vercel deployments.',
      ],
    },
    {
      role: 'Web Development Intern',
      company: 'Smartknower',
      period: 'Internship',
      mode: 'Remote',
      points: [
        'Built full-stack web modules using modern JavaScript, React, and database-backed workflows following structured project sprints.',
        'Collaborated on frontend component design, form validation, and bug resolution across responsive layouts.',
      ],
    },
  ],
  education: {
    degree: 'B.E. in Computer Science and Engineering',
    institution: 'PSNA College of Engineering and Technology',
    period: '2019 – 2023',
    score: 'CGPA: 7.9 / 10',
  },
  certifications: [
    {
      title: 'The Complete 2024 Web Development Bootcamp',
      issuer: 'Udemy',
    },
    {
      title: 'Python Programming Certification (Grade A)',
      issuer: 'SSI Institution',
    },
  ],
  socials: [
    { label: 'GitHub', handle: '@nagarjunashiva', href: 'https://github.com/nagarjunashiva' },
    {
      label: 'LinkedIn',
      handle: 'Nagarjuna Shiva A',
      href: 'https://www.linkedin.com/in/nagarjuna-shiva-a-34b35a217/',
    },
    {
      label: 'Instagram',
      handle: '@nagarjuna_shiva_',
      href: 'https://www.instagram.com/nagarjuna_shiva_?igsh=YWRrcXQweDBhcmhw',
    },
    { label: 'Portfolio', handle: 'restart-woad.vercel.app', href: 'https://restart-woad.vercel.app' },
  ],
};

export const BRAIN_HUBS: BrainHubMeta[] = [
  {
    id: 'projects',
    code: '11 BUILDS · SET I',
    title: 'Flagship Products',
    subtitle: 'Keeper, Tala Cacao, CiNE, VLTG, HMS & Kovil',
    accent: 'cyan',
    anchorX: -250,
    anchorY: -145,
  },
  {
    id: 'projects-ii',
    code: '11 BUILDS · SET II',
    title: 'Web Systems Archive',
    subtitle: 'Food Delivery, Grievance Portal, Gym, WeatherWise & Tic Tac Toe',
    accent: 'vermilion',
    anchorX: -120,
    anchorY: -145,
  },
  {
    id: 'philosophy',
    code: 'DESIGN / DEVELOP',
    title: 'Philosophy',
    subtitle: 'Every pixel serves a purpose. Every interaction tells a story.',
    accent: 'vermilion',
    anchorX: 250,
    anchorY: -145,
  },
  {
    id: 'skills',
    code: 'TECHNICAL ARSENAL',
    title: 'Skills',
    subtitle: 'AI workflows, React/TypeScript UI engineering & cloud deployment stack.',
    accent: 'cyan',
    anchorX: 0,
    anchorY: 145,
  },
  {
    id: 'about',
    code: 'WHAT I DO',
    title: 'About & Arsenal',
    subtitle: 'Crafting at the intersection of design & engineering',
    accent: 'cyan',
    anchorX: -250,
    anchorY: 145,
  },
  {
    id: 'contact',
    code: 'OPEN TO WORK',
    title: 'Get In Touch',
    subtitle: "Let's build something great — Madurai · Available Relocation",
    accent: 'vermilion',
    anchorX: 250,
    anchorY: 145,
  },
];

export const PORTFOLIO_PROJECTS: ProjectItem[] = [
  // SET I — Flagship Products (6)
  {
    id: 'proj-keeper',
    hub: 'projects',
    title: 'Keeper Vault',
    subtitle: 'Personal Purchase & Warranty Manager',
    year: '2026',
    role: 'Product Designer & Frontend Engineer',
    durationOrStack: 'React · TypeScript · Tailwind CSS',
    tagline: 'Centralized dashboard tracking purchases, active warranties, return deadlines, wallet cards, and upcoming reminders.',
    summary:
      'Built Keeper Vault OS to organize receipts, warranties, subscriptions, return eligibility windows, and interactive monthly warranty timelines under a refined dark command interface.',
    challenge:
      'Replacing scattered invoice PDFs and forgotten return windows with an instant search/timeline view and structured category telemetry.',
    execution:
      'Engineered sidebar view routing (Purchases, Subscriptions, Wallet & Cards, Receipts, Analytics), quick-search palette shortcuts, and calendar-driven expiry timelines deployed on Vercel.',
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Vercel'],
    deliverables: ['Warranty Timeline', 'Receipt Vault UI', 'Reminder Engine'],
    metrics: [
      { label: 'Category', value: 'Product Suite' },
      { label: 'Stack', value: 'React + TS' },
      { label: 'Deployment', value: 'Vercel Live' },
    ],
    imageUrl: '/projects/keeper.png',
    previewVariant: 'shader-grid',
    accentToken: 'cyan',
    links: [
      { label: 'Launch App', href: 'https://keeper-website-psi.vercel.app/', kind: 'live' },
    ],
    isStarterTemplate: false,
  },
  {
    id: 'proj-tala-cacao',
    hub: 'projects',
    title: 'Tala Cacao',
    subtitle: 'Single-Origin Bean-to-Bar Storefront',
    year: '2026',
    role: 'Creative Frontend Developer',
    durationOrStack: 'React · Craft Editorial UI · Animation',
    tagline: 'Bespoke artisanal luxury commerce storytelling wild-fermented Idukki 72% single-origin cacao.',
    summary:
      'Designed an editorial craft commerce experience combining sculptural 3D bar illustration, origin storytelling, tasting flight navigation, and tactile cart interactions.',
    challenge:
      'Giving an artisanal CPG brand physical print-magazine warmth and silky motion without heavy page bloat.',
    execution:
      'Built custom warm cream paper typography tokens, interactive tasting sections, and streamlined checkout state transitions.',
    techStack: ['React', 'TypeScript', 'Editorial Motion', 'Vercel'],
    deliverables: ['Brand Flagship UI', 'Tasting Flight', 'Cart Drawer'],
    metrics: [
      { label: 'Origin', value: '72% Idukki' },
      { label: 'Domain', value: 'Specialty D2C' },
      { label: 'Deployment', value: 'Vercel Live' },
    ],
    imageUrl: '/projects/tala_cacao.png',
    previewVariant: 'spatial-essay',
    accentToken: 'vermilion',
    links: [
      { label: 'Launch App', href: 'https://tala-cacao.vercel.app/', kind: 'live' },
    ],
    isStarterTemplate: false,
  },
  {
    id: 'proj-cine',
    hub: 'projects',
    title: 'CiNE..',
    subtitle: 'Discover · Explore · Watchlist Platform',
    year: '2026',
    role: 'Frontend Developer',
    durationOrStack: 'React · TMDB API · Search & Watchlist',
    tagline: 'Streaming-grade film & series discovery hub featuring live spotlight heroes, search, trending carousels, and personal watchlists.',
    summary:
      'Engineered a dark cinema platform integrating live TMDB discovery feeds, trending release spotlights, global instant search across titles/cast, and persistent watchlists.',
    challenge:
      'Keeping rich backdrop photography, multi-carousel discovery lanes, and debounced search queries crisp across viewports.',
    execution:
      'Built modular media carousels, keyboard-friendly search bar routing, rating badges, and trailer inspection flows.',
    techStack: ['React', 'JavaScript (ES6+)', 'TMDB REST API', 'Vercel'],
    deliverables: ['Trending Hero', 'Explore Filters', 'Watchlist Sync'],
    metrics: [
      { label: 'API Feed', value: 'TMDB Live' },
      { label: 'Domain', value: 'Media & Film' },
      { label: 'Deployment', value: 'Vercel Live' },
    ],
    imageUrl: '/projects/cine_cinema.png',
    previewVariant: 'timeline-cut',
    accentToken: 'vermilion',
    links: [
      { label: 'Launch App', href: 'https://cine-cinema-iota.vercel.app/', kind: 'live' },
    ],
    isStarterTemplate: false,
  },
  {
    id: 'proj-vltg',
    hub: 'projects',
    title: 'VLTG Fashion',
    subtitle: 'Luxury Streetwear & Lookbook Store',
    year: '2026',
    role: 'UI & Motion Developer',
    durationOrStack: 'React · Editorial Commerce · GSAP',
    tagline: 'Minimalist avant-garde fashion storefront featuring SS26 lookbook archives, kinetic preloader, and shopping bag flows.',
    summary:
      'Created VLTG, an editorial streetwear storefront driven by monochrome luxury typography, kinetic loading curtains, category pill filters, and interactive garment browsing.',
    challenge:
      'Balancing stark high-fashion whitespace and animated silhouette transitions with effortless cart/bag interactions.',
    execution:
      'Implemented progressive percentage curtain preloading, collection filtering (SS26, New Arrivals, Limited Edition), lookbook sections, and instant bag drawer state.',
    techStack: ['React', 'GSAP Motion', 'TypeScript', 'Vercel'],
    deliverables: ['SS26 Lookbook', 'Kinetic Curtain', 'Bag & Store Flow'],
    metrics: [
      { label: 'Collection', value: 'SS26 Drop' },
      { label: 'Domain', value: 'Luxury Retail' },
      { label: 'Deployment', value: 'Vercel Live' },
    ],
    imageUrl: '/projects/ecommerce_demo.png',
    previewVariant: 'kinetic-titles',
    accentToken: 'cyan',
    links: [
      { label: 'Launch App', href: 'https://e-commerce-demo-alpha-ruddy.vercel.app/', kind: 'live' },
    ],
    isStarterTemplate: false,
  },
  {
    id: 'proj-hms',
    hub: 'projects',
    title: 'HMS-Demo',
    subtitle: 'Multispeciality Hospital & Institute',
    year: '2026',
    role: 'Lead Web Developer',
    durationOrStack: 'React · Healthcare Portal · Motion UI',
    tagline: 'Comprehensive medical institute platform highlighting 9 centres of excellence, specialist booking, kids zone & patient stories.',
    summary:
      'Built an accessible multispeciality healthcare institute portal combining clinical trust typography, ECG entrance motion, specialist directory routes, and 24/7 visit booking.',
    challenge:
      'Organizing complex institutional information (specialities, doctors, health checks, FAQs, emergency hotlines) into calm, navigable journeys.',
    execution:
      'Paired high-contrast editorial serif headings with structured appointment CTAs, specialty sections, and animated metric highlights.',
    techStack: ['React', 'TypeScript', 'Healthcare UI', 'Vercel'],
    deliverables: ['Institute Portal', 'Doctor & Care Routes', 'Visit Booking'],
    metrics: [
      { label: 'Scale', value: '9 Centres' },
      { label: 'Domain', value: 'Healthcare' },
      { label: 'Deployment', value: 'Vercel Live' },
    ],
    imageUrl: '/projects/hms_demo.png',
    previewVariant: 'halftone-lab',
    accentToken: 'cyan',
    links: [
      { label: 'Launch App', href: 'https://hms-demo-lime.vercel.app/', kind: 'live' },
    ],
    isStarterTemplate: false,
  },
  {
    id: 'proj-kovil',
    hub: 'projects',
    title: 'Kovil Heritage',
    subtitle: 'Tamil Nadu Temple Heritage & Trust',
    year: '2026',
    role: 'Full-Stack Creative Engineer',
    durationOrStack: 'Next.js · TypeScript · PostgreSQL',
    tagline:
      'Sacred temple heritage showcase and digital administration platform highlighting The Living Gopurams of Madurai with darshan timings and e-hundi flows.',
    summary:
      'Engineered an architectural dark-and-gold temple portal celebrating Tamil Nadu Dravidian heritage alongside live pooja schedules, e-hundi offerings, and festival calendars.',
    challenge:
      'Marrying solemn temple stone-and-gold aesthetics with responsive schedule lookup and structured relational data for devotees and administrators.',
    execution:
      'Built a Next.js App Router + Drizzle PostgreSQL application featuring atmospheric hero framing, structured darshan timings, and Vercel edge deployment.',
    techStack: ['Next.js', 'TypeScript', 'PostgreSQL', 'Drizzle ORM'],
    deliverables: ['Heritage Storyteller', 'Darshan Schedule', 'E-Hundi Portal'],
    metrics: [
      { label: 'Region', value: 'Madurai · TN' },
      { label: 'Stack', value: 'Next + Postgres' },
      { label: 'Deployment', value: 'Vercel Live' },
    ],
    imageUrl: '/projects/temple.png',
    previewVariant: 'spatial-essay',
    accentToken: 'vermilion',
    links: [
      { label: 'Launch App', href: 'https://temple-six-ebon.vercel.app/', kind: 'live' },
      {
        label: 'Git Branch URL',
        href: 'https://temple-git-main-nagarjuna-shiva-as-projects.vercel.app/',
        kind: 'source',
      },
    ],
    isStarterTemplate: false,
  },

  // SET II — Core Web Systems Archive (5)
  {
    id: 'proj-food-delivery',
    hub: 'projects-ii',
    title: 'Food Delivery App',
    subtitle: 'Madurai Samayal Food Ordering',
    year: '2025',
    role: 'Full Stack Developer',
    durationOrStack: 'React · Node · MongoDB',
    tagline: 'Full-featured authentic food ordering platform with real-time tracking, categories, and seamless cart operations.',
    summary:
      'Engineered an end-to-end Madurai food ordering web application covering dynamic menu categories, persistent cart state, and live order tracking backed by Node.js and MongoDB.',
    challenge:
      'Synchronizing real-time cart quantity mutations with category filters and multi-step order status transitions without slowing mobile interaction.',
    execution:
      'Built modular React state containers paired with RESTful Node/Express order endpoints and responsive layouts deployed on Vercel.',
    techStack: ['React', 'Node.js', 'MongoDB', 'REST API'],
    deliverables: ['Live Order Tracking', 'Category Filter Flow', 'Cart Persistence'],
    metrics: [
      { label: 'Category', value: 'Full Stack' },
      { label: 'Database', value: 'MongoDB' },
      { label: 'Deployment', value: 'Vercel Live' },
    ],
    imageUrl: '/projects/food_delivery.png',
    previewVariant: 'shader-grid',
    accentToken: 'cyan',
    links: [
      { label: 'Launch App', href: 'https://food-tracker-nine-indol.vercel.app/', kind: 'live' },
      { label: 'GitHub', href: 'https://github.com/nagarjunashiva', kind: 'source' },
    ],
    isStarterTemplate: false,
  },
  {
    id: 'proj-grievance',
    hub: 'projects-ii',
    title: 'Grievance Redressal',
    subtitle: 'Institutional Complaint Portal',
    year: '2024',
    role: 'Web Platform Developer',
    durationOrStack: 'HTML · CSS · JavaScript',
    tagline: 'Anonymous submission and live ticket tracking platform designed for institutional transparency and dispute resolution.',
    summary:
      'Built a clean institutional complaint portal allowing students to lodge trackable tickets securely and review transparent resolution statuses.',
    challenge:
      'Replacing unstructured paper complaints with an accessible, anonymous submission workflow and auditable status visibility.',
    execution:
      'Structured ticket lifecycle states, priority queues, and role-focused moderation views hosted on Vercel.',
    techStack: ['HTML5', 'CSS3', 'JavaScript', 'Vercel'],
    deliverables: ['Anonymous Filing', 'Live Ticket Tracking', 'Audit Views'],
    metrics: [
      { label: 'Category', value: 'Web Platform' },
      { label: 'Access', value: 'Role-Based' },
      { label: 'Deployment', value: 'Vercel Live' },
    ],
    imageUrl: '/projects/grievance.png',
    previewVariant: 'spatial-essay',
    accentToken: 'cyan',
    links: [
      { label: 'Launch App', href: 'https://college-grievance.vercel.app/', kind: 'live' },
    ],
    isStarterTemplate: false,
  },
  {
    id: 'proj-gym',
    hub: 'projects-ii',
    title: 'Gym Management',
    subtitle: 'Elite Fitness Operations System',
    year: '2024',
    role: 'Frontend Developer',
    durationOrStack: 'React · CSS · JavaScript',
    tagline: 'Comprehensive dashboard for member memberships, attendance tracking, and administrative gym workflows.',
    summary:
      'Designed an operational fitness dashboard centralizing membership renewals, plan tiers, daily attendance logs, and administrative metrics.',
    challenge:
      'Consolidating noisy spreadsheet tracking into fast, scannable views for coaches and front-desk administrators.',
    execution:
      'Built reusable React status cards, quick search filtering across active memberships, and plan management workflows deployed on Vercel.',
    techStack: ['React', 'JavaScript', 'CSS3', 'Dashboard UI'],
    deliverables: ['Member Registry', 'Plan Tracking', 'Attendance Logs'],
    metrics: [
      { label: 'Category', value: 'Management' },
      { label: 'Stack', value: 'React + JS' },
      { label: 'Deployment', value: 'Vercel Live' },
    ],
    imageUrl: '/projects/gym.png',
    previewVariant: 'audio-reactive',
    accentToken: 'vermilion',
    links: [
      { label: 'Launch App', href: 'https://gym-gamma-gules.vercel.app/', kind: 'live' },
    ],
    isStarterTemplate: false,
  },
  {
    id: 'proj-weatherwise',
    hub: 'projects-ii',
    title: 'WeatherWise',
    subtitle: 'Real-time Meteorological Assistant',
    year: '2024',
    role: 'API & UI Developer',
    durationOrStack: 'JavaScript · Weather API · CSS',
    tagline: 'Precision geolocation forecasts, interactive weather maps, and smart activity planning guide.',
    summary:
      'Developed a real-time weather dashboard delivering instant geolocation forecasts, atmospheric metrics, and activity recommendations from live weather APIs.',
    challenge:
      'Presenting hourly forecast shifts and multi-location comparisons cleanly without visual clutter on small screens.',
    execution:
      'Integrated asynchronous meteorological REST feeds with crisp metric cards and clean error fallback states.',
    techStack: ['JavaScript', 'Weather API', 'CSS3', 'Geolocation'],
    deliverables: ['Live Geolocation', 'Forecast Cards', 'Activity Advisor'],
    metrics: [
      { label: 'Category', value: 'API & Utilities' },
      { label: 'Data', value: 'Weather REST' },
      { label: 'Deployment', value: 'Vercel Live' },
    ],
    imageUrl: '/projects/weather.png',
    previewVariant: 'halftone-lab',
    accentToken: 'cyan',
    links: [
      { label: 'Launch App', href: 'https://weather-app-mu-green-60.vercel.app/', kind: 'live' },
    ],
    isStarterTemplate: false,
  },
  {
    id: 'proj-tictactoe',
    hub: 'projects-ii',
    title: 'Tic Tac Toe',
    subtitle: 'AI Minimax Game Theory System',
    year: '2023',
    role: 'Game Logic & UI Author',
    durationOrStack: 'Python · JavaScript · Game AI',
    tagline: 'Strategic game implementation featuring minimax algorithm with multiple AI difficulty settings and head-to-head mode.',
    summary:
      'Built an interactive strategic Tic Tac Toe application driven by deterministic Minimax search depth scaling alongside clean head-to-head local play.',
    challenge:
      'Tuning Minimax evaluation scoring for unbeatable hard difficulty while preserving natural playability on medium difficulty.',
    execution:
      'Implemented pure game-tree recursion with difficulty heuristics and instantaneous win-line state detection.',
    techStack: ['Python', 'JavaScript', 'Minimax AI', 'Game Logic'],
    deliverables: ['Minimax Solver', 'Difficulty Modes', '2-Player Board'],
    metrics: [
      { label: 'Category', value: 'Game & AI' },
      { label: 'Algorithm', value: 'Minimax' },
      { label: 'Deployment', value: 'Vercel Live' },
    ],
    imageUrl: '/projects/tictactoe.png',
    previewVariant: 'cadence-engine',
    accentToken: 'vermilion',
    links: [
      { label: 'Launch App', href: 'https://tictaktoe-three.vercel.app/', kind: 'live' },
    ],
    isStarterTemplate: false,
  },
];

export const COFFEE_MUG_CAPTIONS: string[] = [
  'Session 01 — Every pixel serves a purpose.',
  'Session 02 — Every interaction tells a story.',
  'Session 03 — Code is like humor. When you have to explain it, it is bad.',
  'Session 04 — 11 live production builds deployed on Vercel.',
  'Session 05 — Open to Work · Madurai, Tamil Nadu.',
  'Session 06 — Designing & engineering intent-first interfaces.',
];

export const AVATAR_POKE_LINES: [string, string, string] = [
  'Optical Core — Click the geodesic glass core to explore all 11 Deployed Builds, Philosophy & Contact.',
  'Windows 11 PC — Click the widescreen monitor or desktop tower to open 3D Project Books & 2 Arcade Games.',
  'Calibrating optical gimbals — Returning cursor lock in 6 seconds.',
];
