// Scene four's geometry & project lineup — strictly the 6 projects from Nidhi's resume.
// Coordinates are reference-frame pixels (1600x900). fitCover() maps the frame
// onto the viewport the same way the plate shader does, so canvas and DOM agree.

export const FRAME = [1600, 900];

export const CARDS = [
  {
    id: '01',
    shortTitle: 'Empyrict-AI',
    subtitle: 'Cloud-Native Employee Attrition Prediction Platform',
    title: 'Empyrict-AI — Cloud-Native Employee Attrition Prediction Platform',
    tag: 'React 18 · Vite · Node.js · Express.js · Python · Scikit-learn · SMOTE · Groq API · MongoDB Atlas · Microsoft Azure · GitHub Actions',
    desc: 'Cloud-native employee attrition prediction platform with Random Forest and Logistic Regression models, SMOTE balancing, Groq AI retention recommendations, and automated Azure CI/CD.',
    bullets: [
      'Developed attrition prediction models using Random Forest and Logistic Regression, with SMOTE for class imbalance and Groq API for AI-powered retention recommendations.',
      'Deployed a full-stack application using Azure Static Web Apps for the React frontend and Azure App Service (Linux) for the Express backend.',
      'Automated deployments using GitHub Actions CI/CD and implemented JWT authentication and environment configuration for production deployment.',
    ],
    metrics: 'React 18 · Vite · Node.js · Express.js · Python · Scikit-learn · SMOTE · Groq API · MongoDB Atlas · Microsoft Azure · GitHub Actions',
    pills: ['Python / ML', 'Microsoft Azure', 'GitHub Actions', 'Groq API'],
    link: 'https://github.com/nidhi963292-dotcom',
    box: [250, 78, 350, 200],
    depth: 0.52,
    tint: [0.87, 0.11, 0.11],
  },
  {
    id: '02',
    shortTitle: 'SmartSplit',
    subtitle: 'AI-Powered Smart Expense Splitting Platform (Vercel & Convex)',
    title: 'SmartSplit — AI-Powered Smart Expense Splitting Platform',
    tag: 'Next.js 15 · React 19 · Tailwind CSS · Convex · Clerk · Google Gemini 2.5 Flash · Recharts · Vercel',
    desc: 'Full-stack expense management platform deployed on Vercel with a reactive Convex serverless backend, Gemini 2.5 Flash receipt scanning, Clerk auth, and Recharts analytics.',
    bullets: [
      'Built and deployed a full-stack expense management platform on Vercel, leveraging its managed hosting and GitHub-integrated deployment workflow for production delivery.',
      'Engineered a reactive serverless backend using Convex for real-time multi-user synchronization, expense tracking, and automated balance settlement.',
      'Integrated Gemini 2.5 Flash with structured JSON output for receipt scanning and data extraction, and implemented Clerk authentication with interactive spending analytics using Recharts.',
    ],
    metrics: 'Next.js 15 · React 19 · Tailwind CSS · Convex · Clerk · Google Gemini 2.5 Flash · Recharts · Vercel',
    pills: ['Next.js 15', 'Convex', 'Gemini 2.5', 'Vercel'],
    link: 'https://github.com/nidhi963292-dotcom',
    box: [1000, 78, 350, 200],
    depth: 0.52,
    tint: [0.87, 0.11, 0.11],
  },
  {
    id: '03',
    shortTitle: 'ReachInbox',
    subtitle: 'Distributed Email Campaign Scheduler',
    title: 'ReachInbox — Distributed Email Campaign Scheduler',
    tag: 'Node.js · Express.js · TypeScript · BullMQ · Redis · Prisma ORM · React',
    desc: 'Distributed email scheduling system built with BullMQ and Redis ZSETs across five concurrent workers with sliding-window rate limiting, idempotency, and CSV lead parsing.',
    bullets: [
      'Developed a distributed email scheduling system using BullMQ and Redis ZSETs, with five concurrent workers for asynchronous task processing.',
      'Implemented Redis-based sliding-window rate limiting and automatic task rescheduling to handle API throttling and improve scheduling reliability.',
      'Integrated Prisma ORM, idempotency handling and CSV lead parsing, supporting reliable data processing and duplicate-task prevention.',
    ],
    metrics: 'Node.js · Express.js · TypeScript · BullMQ · Redis · Prisma ORM · React',
    pills: ['BullMQ', 'Redis ZSETs', 'TypeScript', 'Prisma ORM'],
    link: 'https://github.com/nidhi963292-dotcom',
    box: [165, 318, 350, 200],
    depth: 0.30,
    tint: [0.87, 0.11, 0.11],
  },
  {
    id: '04',
    shortTitle: 'SmartSplit',
    subtitle: 'Real-Time Receipts, Balances & Spending Analytics',
    title: 'SmartSplit — AI-Powered Smart Expense Splitting Platform',
    tag: 'Next.js 15 · React 19 · Tailwind CSS · Convex · Clerk · Google Gemini 2.5 Flash · Recharts',
    desc: 'Real-time expense management platform featuring automated expense calculations, debt settlements, structured receipt extraction, and interactive Recharts dashboards.',
    bullets: [
      'Built a real-time expense management platform with automated expense calculations, balance tracking, and debt settlements.',
      'Integrated Google Gemini 2.5 Flash with structured JSON output to extract merchant details, totals, and line items from receipts.',
      'Implemented real-time multi-user synchronization using Convex and secure Clerk authentication, with interactive spending analytics dashboards using Recharts.',
    ],
    metrics: 'Next.js 15 · React 19 · Tailwind CSS · Convex · Clerk · Google Gemini 2.5 Flash · Recharts',
    pills: ['React 19', 'Gemini 2.5', 'Clerk', 'Recharts'],
    link: 'https://github.com/nidhi963292-dotcom',
    box: [1085, 318, 350, 200],
    depth: 0.30,
    tint: [0.87, 0.11, 0.11],
  },
  {
    id: '05',
    shortTitle: 'HirePilot AI',
    subtitle: 'Agentic Job Discovery & Intelligent Matching Platform',
    title: 'HirePilot AI — Agentic Job Discovery & Intelligent Matching Platform',
    tag: 'Python · FastAPI · Next.js · TypeScript · Google Gemini API · Sentence Transformers · PostgreSQL · pgvector · Redis · Celery · Docker',
    desc: 'AI-powered job discovery platform combining structured LLM resume parsing, semantic embedding matching with pgvector, and a Gemini function-calling career agent.',
    bullets: [
      'Developed an AI-powered job discovery platform using LLMs and Pydantic validation to extract structured candidate profiles from resumes with automated retry and failure handling.',
      'Implemented semantic job search using text embeddings and vector similarity to match candidates with relevant job opportunities.',
      'Built a Gemini-powered AI agent with function calling for job search, personalized recommendations, and skill gap analysis.',
    ],
    metrics: 'Python · FastAPI · Next.js · TypeScript · Google Gemini API · Sentence Transformers · PostgreSQL · pgvector · Redis · Celery · Docker',
    pills: ['FastAPI', 'pgvector', 'Celery', 'Docker'],
    link: 'https://github.com/nidhi963292-dotcom',
    box: [250, 558, 350, 200],
    depth: 0.14,
    tint: [0.87, 0.11, 0.11],
  },
  {
    id: '06',
    shortTitle: 'Whisperpoll AI',
    subtitle: 'AI-Powered Privacy-Preserving Whistleblowing Platform',
    title: 'Whisperpoll AI — AI-Powered Privacy-Preserving Whistleblowing Platform',
    tag: 'Python · FastAPI · REST APIs · SQLite · SQLAlchemy · JavaScript · Google Gemini API · Cryptography',
    desc: 'Secure grievance reporting platform with anonymous submission, RBAC, Gemini PII risk detection, Fernet/Argon2id/HMAC-SHA256 protection, and SHA-256 hash-chained audit logs.',
    bullets: [
      'Developed a secure grievance reporting platform with anonymous incident submission, confidential case tracking, role-based access control (RBAC), and compliance auditing.',
      'Integrated Google Gemini API and rule-based pattern matching to detect personally identifiable information (PII) and contextual privacy risks, generating risk assessments and suggested redactions.',
      'Implemented data security mechanisms including Fernet symmetric encryption, Argon2id password hashing, HMAC-SHA256 pseudonymization, JWT authentication, and SHA-256 hash-chained audit logs.',
    ],
    metrics: 'Python · FastAPI · REST APIs · SQLite · SQLAlchemy · JavaScript · Google Gemini API · Cryptography',
    pills: ['FastAPI', 'SQLAlchemy', 'Gemini API', 'Cryptography'],
    link: 'https://github.com/nidhi963292-dotcom',
    box: [1000, 558, 350, 200],
    depth: 0.14,
    tint: [0.87, 0.11, 0.11],
  },
];

// the central figure: crop box in frame px (her lighting is baked in)
export const PERSON = { x: 718, y: 483, w: 160, h: 335 };

// the floor's lit ellipses (centre x, centre y, rx, ry) and the overhead ring,
// used by the live glints the canvas draws over the baked plate
export const FLOOR_OUT = [798, 735, 372, 80];
export const FLOOR_IN = [798, 741, 240, 57];
export const RING = [802, 34, 392, 148];

/** Cover-fit the reference frame onto a viewport. */
export function fitCover(w, h) {
  const s = Math.max(w / FRAME[0], h / FRAME[1]);
  return { s, ox: (w - FRAME[0] * s) / 2, oy: (h - FRAME[1] * s) / 2 };
}

// Portrait recomposition: clean 2-column grid of all 6 projects above Nidhi
export const PORTRAIT = new Map([
  [0, { cx: 0.27, cy: 0.20, w: 0.43 }],
  [1, { cx: 0.73, cy: 0.20, w: 0.43 }],
  [2, { cx: 0.27, cy: 0.37, w: 0.43 }],
  [3, { cx: 0.73, cy: 0.37, w: 0.43 }],
  [4, { cx: 0.27, cy: 0.54, w: 0.43 }],
  [5, { cx: 0.73, cy: 0.54, w: 0.43 }],
]);
