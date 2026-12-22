import type { BrainHubMeta, CoffeeQuoteItem, PortfolioProfile, ProjectItem } from '../types/portfolio';

export const PORTFOLIO_PROFILE: PortfolioProfile = {
  name: 'NAGARJUNA SHIVA A',
  role: 'Web Developer · React, TypeScript & AI-Assisted Workflows',
  location: 'Madurai, Tamil Nadu',
  timezone: 'Asia/Kolkata',
  birthDate: '05.09.2001',
  email: 'nagarjunashiva5901@gmail.com',
  phone: '+91 9080813367',
  portfolioUrl: 'https://personalportfolio-smoky-kappa.vercel.app',
  headline:
    'Computer Science graduate (7.9 CGPA) and Web Developer specializing in modern React/TypeScript web applications, RESTful API integration, and AI-assisted development workflows.',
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
    'Computer Science graduate (7.9 CGPA) and Web Developer specializing in modern React/TypeScript web applications, RESTful API integration, and AI-assisted development workflows.',
    'Proven ability to take products from design to live deployment—shipping 5 flagship deployed web apps spanning asset tracking, brand storefronts, media discovery, e-commerce, and healthcare operations using clean UI design, component state management, and rapid AI-assisted iteration.',
  ],
  skillGroups: [
    {
      category: 'AI & Modern Workflows',
      items: ['Prompt Engineering', 'AI-Assisted Development (Cursor, GitHub Copilot)'],
    },
    {
      category: 'Frontend',
      items: [
        'React.js',
        'TypeScript',
        'JavaScript (ES6+)',
        'Vite',
        'Tailwind CSS',
        'HTML5',
        'CSS3',
        'Responsive UI',
      ],
    },
    {
      category: 'Backend & Data',
      items: ['Python', 'MongoDB', 'RESTful APIs', 'Asynchronous Data Fetching'],
    },
    {
      category: 'Tools & Deployment',
      items: ['Git', 'GitHub', 'Vercel', 'Postman'],
    },
  ],
  experience: [
    {
      role: 'Freelance Web Developer',
      company: 'Remote',
      period: '2023 – Present',
      mode: 'End-to-End Delivery',
      points: [
        'Designed, built, and deployed web applications end-to-end using React, TypeScript, and Tailwind CSS, focusing on clean UI design and responsive layouts.',
        'Used AI-assisted workflows (Cursor, GitHub Copilot, and prompt engineering) to speed up prototyping, refactoring, and debugging.',
        'Handled the full delivery lifecycle—translating requirements into interactive components, integrating REST APIs, testing across screen sizes, and managing deployments on Vercel.',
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
    {
      label: 'Portfolio',
      handle: 'personalportfolio-smoky-kappa.vercel.app',
      href: 'https://personalportfolio-smoky-kappa.vercel.app',
    },
  ],
};

export const BRAIN_HUBS: BrainHubMeta[] = [
  {
    id: 'projects',
    code: '11 BUILDS · SET I',
    title: 'Flagship Products',
    subtitle: 'Keeper, Tala Cacao, Cine, E-Commerce Demo, HMS & Kovil',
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
    title: 'Keeper',
    subtitle: 'Warranty, Subscription & Expense Tracker',
    year: '2026',
    role: 'Web Developer',
    durationOrStack: 'React · TypeScript · Tailwind CSS',
    tagline:
      'Built a centralized personal finance and asset dashboard to track purchases, active warranties, recurring subscriptions, and monthly expenses with structured filtering and renewal timeline tracking.',
    summary:
      'Built a centralized personal finance and asset dashboard to track purchases, active warranties, recurring subscriptions, and monthly expenses with structured filtering and renewal timeline tracking.',
    challenge:
      'Replacing scattered invoice PDFs and forgotten return windows with an instant search/timeline view and structured category telemetry.',
    execution:
      'Engineered sidebar view routing (Purchases, Subscriptions, Wallet & Cards, Receipts, Analytics), structured filtering, and calendar-driven renewal timeline tracking deployed on Vercel.',
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Vercel'],
    deliverables: ['Warranty Timeline', 'Expense & Subscription UI', 'Structured Filtering'],
    metrics: [
      { label: 'Category', value: 'Finance & Assets' },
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
    subtitle: 'Artisanal Brand & Storefront',
    year: '2026',
    role: 'Web Developer',
    durationOrStack: 'React · TypeScript · Tailwind CSS',
    tagline:
      'Engineered a responsive brand storefront combining modern typography, visual product storytelling, and smooth interactive navigation optimized for desktop and mobile browsing.',
    summary:
      'Engineered a responsive brand storefront combining modern typography, visual product storytelling, and smooth interactive navigation optimized for desktop and mobile browsing.',
    challenge:
      'Giving an artisanal single-origin CPG brand visual storytelling warmth and silky motion without heavy page bloat across viewports.',
    execution:
      'Built modern responsive typography tokens, visual product storytelling sections, and smooth desktop/mobile interactive navigation.',
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Vercel'],
    deliverables: ['Brand Storefront UI', 'Product Storytelling', 'Responsive Navigation'],
    metrics: [
      { label: 'Origin', value: '72% Idukki' },
      { label: 'Domain', value: 'Brand Storefront' },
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
    title: 'Cine',
    subtitle: 'Movie Discovery Platform',
    year: '2026',
    role: 'Web Developer',
    durationOrStack: 'React · JavaScript · REST API',
    tagline:
      'Developed a real-time media discovery web app featuring dynamic search, genre filtering, optimized asynchronous API fetching, and detailed metadata views.',
    summary:
      'Developed a real-time media discovery web app featuring dynamic search, genre filtering, optimized asynchronous API fetching, and detailed metadata views.',
    challenge:
      'Keeping rich backdrop imagery, dynamic search queries, and genre filtering responsive under rapid user input.',
    execution:
      'Implemented optimized asynchronous REST API fetching, dynamic search/genre filtering, and detailed metadata views.',
    techStack: ['React', 'JavaScript', 'REST API', 'Vercel'],
    deliverables: ['Dynamic Search', 'Genre Filtering', 'Detailed Metadata Views'],
    metrics: [
      { label: 'API Feed', value: 'REST API Live' },
      { label: 'Domain', value: 'Media Discovery' },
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
    title: 'E-Commerce Demo Platform',
    subtitle: 'End-to-End Shopping & Checkout UI',
    year: '2026',
    role: 'Web Developer',
    durationOrStack: 'React · JavaScript · Tailwind CSS',
    tagline:
      'Implemented an end-to-end shopping workflow with product catalog browsing, category filtering, interactive cart state management, and responsive checkout UI.',
    summary:
      'Implemented an end-to-end shopping workflow with product catalog browsing, category filtering, interactive cart state management, and responsive checkout UI.',
    challenge:
      'Synchronizing category filtering with live cart mutations and multi-step checkout transitions cleanly on mobile and desktop.',
    execution:
      'Built structured product catalog browsing, category filters, interactive cart state management, and a responsive checkout UI deployed on Vercel.',
    techStack: ['React', 'JavaScript', 'Tailwind CSS', 'Vercel'],
    deliverables: ['Product Catalog UI', 'Cart State Management', 'Responsive Checkout'],
    metrics: [
      { label: 'Workflow', value: 'Full Checkout' },
      { label: 'Domain', value: 'E-Commerce' },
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
    title: 'Hospital Management System (HMS)',
    subtitle: 'Healthcare Operations Interface',
    year: '2026',
    role: 'Web Developer',
    durationOrStack: 'React · JavaScript · Web App',
    tagline:
      'Created a structured healthcare operations interface for managing patient records, appointment scheduling, and administrative dashboard workflows.',
    summary:
      'Created a structured healthcare operations interface for managing patient records, appointment scheduling, and administrative dashboard workflows.',
    challenge:
      'Organizing patient records, appointment scheduling, and administrative dashboard workflows into calm, scannable views.',
    execution:
      'Built structured healthcare interface modules covering patient records, appointment scheduling, and admin workflows deployed on Vercel.',
    techStack: ['React', 'JavaScript', 'Web App', 'Vercel'],
    deliverables: ['Patient Records UI', 'Appointment Scheduling', 'Admin Dashboard'],
    metrics: [
      { label: 'Modules', value: 'Records & Schedule' },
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

export const COFFEE_QUOTES: CoffeeQuoteItem[] = [
  {
    quote: 'Simplicity is about subtracting the obvious and adding the meaningful.',
    author: 'John Maeda',
    note: 'Single-origin pour-over · 09:00 AM studio calibration',
  },
  {
    quote: 'Make it work, make it right, make it fast — then polish every single frame.',
    author: 'Kent Beck',
    note: 'Madurai roast · Clean React & TypeScript architecture',
  },
  {
    quote: 'Code is like humor. When you have to explain it, it is probably broken.',
    author: 'Cory House',
    note: 'Double shot · Zero-bloat component discipline',
  },
  {
    quote: 'Good design is as little design as possible. Less, but executed to perfection.',
    author: 'Dieter Rams',
    note: 'Filter brew · Precision geometry & intentional motion',
  },
  {
    quote: 'Details are not the details. They make the design.',
    author: 'Charles Eames',
    note: 'Late-night espresso · 60fps interaction craft',
  },
  {
    quote: 'First solve the problem. Then, write the cleanest code you can imagine.',
    author: 'John Johnson',
    note: 'Studio Reserve · 11 live production builds shipped',
  },
];

export const AVATAR_POKE_LINES: [string, string, string] = [
  'Optical Core — Click the geodesic glass core to explore all 11 Deployed Builds, Philosophy & Contact.',
  'Windows 11 PC — Click the widescreen monitor or desktop tower to open 3D Project Books & 2 Arcade Games.',
  'Calibrating optical gimbals — Returning cursor lock in 6 seconds.',
];
