// Everything the site says lives here. Edit this file to update the portfolio.

export const profile = {
  name: 'Dilshan Ranabahu',
  role: 'Software Engineer',
  location: 'Colombo, Sri Lanka',
  headline: 'I build computer vision, AI apps and fast desktop tools',
  intro:
    'Software engineer at Thullex, where I work on computer vision that measures garments on factory lines. Before that I interned at Entgra on real-time IoT platforms. On my own time I ship mobile apps, AI agents and GPU-accelerated desktop tools.',
  email: 'praveendilshanr@gmail.com',
  github: 'https://github.com/DilshanRanabahu',
  githubUser: 'DilshanRanabahu',
  linkedin: 'https://linkedin.com/in/praveen-dilshan-1b1b6a217',
  cv: '/Dilshan-Ranabahu-CV.pdf',
}

export type Category = 'Vision' | 'AI' | 'Web' | 'Mobile' | 'Desktop'

export type Metric = { value: string; label: string }

export type Project = {
  slug: string
  /** GitHub repo name. Leave out for private company work. */
  repo?: string
  /** Shown instead of a source link when the code is private. */
  privateNote?: string
  name: string
  tagline: string
  summary: string
  points: string[]
  metrics: Metric[]
  stack: string[]
  categories: Category[]
  images?: { src: string; alt: string }[]
  extraLink?: { label: string; href: string }
  badge?: string
}

const gh = (repo: string) => `https://github.com/${profile.githubUser}/${repo}`
export const repoUrl = (p: Project) => (p.repo ? gh(p.repo) : undefined)

export const featured: Project[] = [
  {
    slug: 'thullex-rms',
    name: 'Thullex RMS',
    tagline: 'Computer vision for garment measurement, at work',
    summary:
      'A camera-based product that measures garments automatically on production lines and checks each result against its specification. I work on the computer vision and measurement side.',
    points: [
      'Build and improve garment measurement features with computer vision.',
      'Train deep learning models and bring them into the product.',
      'Work on the operator interface and the annotations drawn on each scan.',
    ],
    metrics: [
      { value: 'Computer vision', label: 'area' },
      { value: 'Software Engineer', label: 'role' },
      { value: 'Aug 2026', label: 'since' },
    ],
    stack: ['Python', 'OpenCV', 'Deep learning'],
    categories: ['Vision', 'AI'],
    privateNote: 'Company product, code is private',
    badge: 'At work',
  },
  {
    slug: 'energy-rems',
    name: 'Renewable Energy Management System',
    tagline: 'Real-time monitoring for solar and wind sites, at Entgra',
    summary:
      'An enterprise IoT platform that collects live readings from renewable energy sites and shows them on real-time dashboards. I built backend microservices and monitoring dashboards during my internship.',
    points: [
      'Built high-performance Spring Boot microservices and real-time dashboards fed over WebSockets.',
      'Stored and queried time-series readings with InfluxDB.',
      'Set up identity and access workflows with Asgardeo and routed APIs through WSO2 API Gateway across tenants.',
      'Containerised deployments with Docker and wrote shared Spring Boot libraries the team reused.',
    ],
    metrics: [
      { value: 'Real-time', label: 'IoT monitoring' },
      { value: 'Multi-tenant', label: 'platform' },
      { value: '7 months', label: 'internship' },
    ],
    stack: ['Spring Boot', 'WebSockets', 'InfluxDB', 'WSO2 API Gateway', 'Asgardeo', 'Docker'],
    categories: ['Web'],
    privateNote: 'Client project, code is private',
    badge: 'Internship',
  },
  {
    slug: 'money',
    repo: 'money-manager',
    name: 'Money',
    tagline: 'A calm, private money tracker for Android',
    summary:
      'Add an entry in under five seconds, see where the money goes, and ask questions about it in plain words. No account and no server: everything stays encrypted on the phone.',
    points: [
      'Ask Money: chat with Claude in English, Sinhala or Singlish. It reads data only through a few on-device tools and changes nothing until you confirm.',
      'Reads a receipt photo into an entry, and can add several entries from one message.',
      'SQLCipher database (AES-256), fingerprint app lock, API key kept in the Android Keystore.',
    ],
    metrics: [
      { value: '< 5 s', label: 'to add an entry' },
      { value: 'AES-256', label: 'on-device encryption' },
      { value: '3', label: 'chat languages' },
    ],
    stack: ['React Native', 'Expo', 'TypeScript', 'SQLite', 'Claude API'],
    categories: ['Mobile', 'AI'],
    images: [
      { src: '/projects/money-home.png', alt: 'Money home screen with balance, income, expense and entries by day' },
      { src: '/projects/money-breakdown.png', alt: 'Spending breakdown donut by category with a month-end estimate' },
      { src: '/projects/money-chat.png', alt: 'Ask Money answering a question in Singlish with matching entries' },
    ],
  },
  {
    slug: 'screen-recorder',
    repo: 'screen-recorder',
    name: 'Screen Recorder',
    tagline: 'Lag-free 60 fps screen recording for Windows',
    summary:
      'Records the screen or a single window with clean audio, using the graphics card instead of the CPU. While recording it shrinks to a small pill that never shows up in the video.',
    points: [
      'Capture, colour conversion and H.264 / HEVC encoding all run on the GPU (QuickSync, NVENC or AMF).',
      'System audio and microphone saved as separate tracks, with live dB meters before you start.',
      'Crash-safe fragmented MP4: a power cut keeps everything recorded so far.',
    ],
    metrics: [
      { value: '60 fps', label: 'native resolution' },
      { value: '~2%', label: 'CPU while recording' },
      { value: '2.4 MB', label: 'installer' },
    ],
    stack: ['Rust', 'Tauri 2', 'Svelte 5', 'TypeScript'],
    categories: ['Desktop'],
    images: [
      { src: '/projects/recorder-studio.png', alt: 'Screen Recorder studio window with live preview, capture options, quality presets and audio mixer' },
    ],
  },
  {
    slug: 'health-report-analyzer',
    repo: 'health-report-analyzer',
    name: 'Health Report Analyzer',
    tagline: 'Medical reports explained in simple Sinhala',
    summary:
      'Upload a lab report as a PDF or photo. Three AI agents read it, check each value against WHO guidelines, and write a clear Sinhala summary that keeps the English medical terms.',
    points: [
      'CrewAI pipeline: a vision agent extracts text and tables, an analyst flags abnormal values, an explainer writes the summary.',
      'Separate FastAPI gateway issues HttpOnly JWT cookies, so each user only sees their own report history.',
      'Summary exports to a formatted PDF.',
    ],
    metrics: [
      { value: '3', label: 'AI agents' },
      { value: 'PDF + image', label: 'report input' },
      { value: 'Sinhala', label: 'patient-friendly output' },
    ],
    stack: ['Python', 'FastAPI', 'CrewAI', 'React', 'SQLite'],
    categories: ['AI', 'Web'],
  },
]

export const projects: Project[] = [
  {
    slug: 'hospital-reports',
    repo: 'hospital-annual-report-generation-system-final-year-project',
    name: 'Hospital Annual Report System',
    tagline: 'Client project for NINDT, replacing manual reporting',
    summary:
      'Manages ward admissions, lab tests, pharmacy, dialysis and clinics, with live dashboards and generated annual reports.',
    points: [],
    metrics: [{ value: '60%+', label: 'less report processing time' }],
    stack: ['Spring Boot', 'React', 'MySQL', 'WebSocket'],
    categories: ['Web'],
    badge: 'Final year · client',
  },
  {
    slug: 'data-analyst-agent',
    repo: 'Data-analyst-ai-agent',
    name: 'Data Analyst AI Agent',
    tagline: 'Ask questions about your data in plain English',
    summary:
      'An orchestrator routes each question to CSV, SQL or report-writer agents, then answers with charts and a downloadable PDF report.',
    points: [],
    metrics: [{ value: '4', label: 'specialised agents' }],
    stack: ['Gemini', 'Spring Boot', 'Python', 'React', 'Firebase'],
    categories: ['AI', 'Web'],
  },
  {
    slug: 'camdesk',
    repo: 'camdesk',
    name: 'CamDesk',
    tagline: 'Use an Android phone as a Windows webcam',
    summary:
      'View, record and control a phone camera over Wi-Fi. GPU video decoding, self-healing connection, and recording straight to crash-safe MKV.',
    points: [],
    metrics: [{ value: '1080p30', label: 'at ~2% CPU, 0 dropped frames' }],
    stack: ['Python', 'PySide6', 'FFmpeg', 'OpenGL'],
    categories: ['Desktop'],
    images: [{ src: '/projects/camdesk-connect.png', alt: 'CamDesk connect screen with IP address, port and recent cameras' }],
    extraLink: { label: 'Download', href: gh('camdesk') + '/releases/latest' },
  },
  {
    slug: 'smart-study-buddy',
    repo: 'Smart-Study-Buddy',
    name: 'Smart Study Buddy',
    tagline: 'Summaries and quizzes from lecture PDFs',
    summary:
      'Upload lecture material and get structured summaries and practice quizzes, generated with a LangChain pipeline.',
    points: [],
    metrics: [{ value: 'PDF → quiz', label: 'in one upload' }],
    stack: ['Spring Boot', 'FastAPI', 'LangChain', 'Gemini', 'React'],
    categories: ['AI', 'Web'],
  },
  {
    slug: 'router-dashboard',
    repo: 'huawei-router-dashboard',
    name: 'Huawei Router Dashboard',
    tagline: 'A better dashboard for Huawei 4G routers',
    summary:
      'Live speed charts, signal gauges with placement advice, speed tests, and a desktop alert when an unknown device joins. One Python file, no dependencies.',
    points: [],
    metrics: [{ value: '2 s', label: 'live refresh' }],
    stack: ['Python', 'JavaScript', 'Chart.js', 'SQLite'],
    categories: ['Web'],
  },
]

export const allProjects = [...featured, ...projects]

export const experience = [
  {
    role: 'Software Engineer',
    org: 'Thullex',
    period: 'Aug 2026 – Present',
    points: [
      'Work on a computer vision product that measures garments automatically on production lines.',
      'Build and improve measurement features, and train deep learning models for the product.',
      'Work on the operator interface and the annotations drawn on each scan.',
    ],
  },
  {
    role: 'Software Engineering Intern',
    org: 'Entgra (Pvt) Ltd',
    period: 'Jan 2026 – Jul 2026',
    points: [
      'Built backend microservices and real-time IoT monitoring dashboards for the LECO Renewable Energy Management System, with Spring Boot, WebSockets and InfluxDB.',
      'Implemented identity and access workflows with Asgardeo and secured API routing through WSO2 API Gateway across multi-tenant platforms.',
      'Wrote reusable Spring Boot libraries and containerised deployments with Docker.',
    ],
  },
]

export const education = {
  title: 'National Diploma in Technology, Information Technology',
  org: 'Institute of Technology, University of Moratuwa',
  period: '2023 – 2026',
}

export const certifications = [
  {
    title: 'Fundamentals of Machine Learning and AI',
    org: 'AWS Skill Builder',
    date: 'Jul 2026',
    href: 'https://drive.google.com/file/d/1ucuB4dkGg0Xn3iHO3QiIhhH7Hsnnzbqt/view?usp=sharing',
  },
  {
    title: 'Introduction to Generative AI',
    org: 'Google Cloud Skills Boost',
    date: 'Jul 2026',
    href: 'https://www.skills.google/public_profiles/feff61b8-deca-4792-84b1-4bcc0a6744f3/badges/25398208',
  },
]

export const skills: { group: string; items: string[] }[] = [
  { group: 'Languages', items: ['Java', 'Python', 'TypeScript', 'JavaScript', 'Rust'] },
  { group: 'Backend', items: ['Spring Boot', 'Spring WebFlux', 'FastAPI', 'WebSockets', 'REST'] },
  { group: 'Frontend & apps', items: ['React', 'React Native', 'Expo', 'Tailwind CSS', 'Svelte', 'Tauri', 'PySide6'] },
  { group: 'Computer vision', items: ['OpenCV', 'Object detection', 'Image processing', 'Model training'] },
  { group: 'AI', items: ['LangChain', 'CrewAI', 'RAG pipelines', 'Gemini / Vertex AI', 'Claude API'] },
  { group: 'Data', items: ['MySQL', 'MongoDB', 'InfluxDB', 'SQLite', 'Vector databases'] },
  { group: 'Platform', items: ['Docker', 'AWS', 'Linux', 'Git', 'WSO2 API Gateway', 'Asgardeo'] },
]
