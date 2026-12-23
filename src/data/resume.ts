/**
 * The single source for the resume. The site, /data/resume.json and every PDF
 * are built from this file, so they can never drift apart.
 * `lenses` on an item decides which PDFs include it; omit it to include it everywhere.
 * Phone number is deliberately not stored here: the PDFs and site are public.
 */
import type { Lens } from '../lib/lens';

export interface Item {
  lenses?: Lens[];
}
export interface Experience extends Item {
  org: string;
  role: string;
  location?: string;
  start: string;
  end?: string;
  /** Project slug for a link to its architecture. */
  project?: string;
  /** `pdfOnly` keeps a bullet in the resume PDFs but off the homepage. */
  bullets: (string | { text: string; lenses: Lens[]; pdfOnly?: true })[];
}
export interface Education extends Item {
  school: string;
  degree: string;
  start?: string;
  end?: string;
  details?: string[];
}
export interface SkillGroup extends Item {
  name: string;
  skills: string[];
}

export const person = {
  name: 'Vidyuth Baraneetharan',
  title: 'AI/ML engineer · B.Tech CSE (AI & ML), VIT Vellore',
  location: 'Coimbatore, Tamil Nadu, India',
  email: 'vidyuthb@gmail.com', // PDFs only; never in the HTML or JSON
  links: {
    github: 'https://github.com/vidyouth',
    linkedin: 'https://linkedin.com/in/vidyuth-b',
  },
  summary: {
    'ml-research':
      'Final-year AI & ML student researching LLM post-training, retrieval and model robustness: verifier-grounded RL rewards, static-analysis-conditioned RAG and controlled vision studies, reported with honest statistics.',
    'ai-engineering':
      'Builds LLM applications that check their own work: agents with critics and evidence gates, hybrid RAG with citations, and ML systems that degrade gracefully, from data model to deployment.',
    fullstack:
      'Builds full-stack products end to end with FastAPI, PostgreSQL and React: transactional money flows, tested concurrency, Docker deployments and explainable ML features.',
  } satisfies Record<Lens, string>,
};

export const education: Education[] = [
  {
    school: 'Vellore Institute of Technology, Vellore',
    degree: 'B.Tech in Computer Science and Engineering, Specialization in AI & ML',
    end: 'Expected May 2027',
    details: ['CGPA: 7.54'],
  },
];

export const experience: Experience[] = [
  {
    org: 'ReferrAI',
    role: 'Software Engineer Intern (AI/ML)',
    location: 'Remote',
    start: 'May 2026',
    end: 'Jul 2026',
    project: 'referrai',
    bullets: [
      'Co-built a full-stack referral and commission platform in a 12-week, 2-engineer build; owned the data architecture and the entire AI/ML track end-to-end.',
      {
        text: 'Designed the async SQLAlchemy 2.0 / PostgreSQL schema (16 tables, UUID primary keys) and managed all Alembic migrations across the project lifecycle.',
        lenses: ['ml-research', 'ai-engineering', 'fullstack'],
        pdfOnly: true,
      },
      'Built and deployed 3 production scikit-learn models (Isolation Forest fraud detection, Gradient Boosting churn prediction, Random Forest quality scoring) served via FastAPI non-blocking background tasks.',
      'Implemented SHAP-based explainability generating feature-level, plain-language justifications for every AI prediction; engineered a semantic partner-discovery engine using Sentence-Transformer embeddings.',
      {
        text: 'Hardened payouts against race conditions with row locks, atomic conditional updates and CHECK constraints; verified with concurrent-request tests (5 parallel withdrawals x 10 runs, zero overdrafts).',
        lenses: ['fullstack', 'ai-engineering'],
      },
      {
        text: 'Diagnosed and patched a spoofable IP-attribution bug (X-Forwarded-For parsing) in the fraud pipeline; isolated AI inference failures from core referral, commission and payout flows.',
        lenses: ['ml-research', 'ai-engineering', 'fullstack'],
        pdfOnly: true,
      },
    ],
  },
];

export const skills: SkillGroup[] = [
  { name: 'Languages', skills: ['Python (proficient)', 'SQL', 'JavaScript', 'TypeScript', 'C (familiar)'] },
  {
    name: 'AI/ML',
    skills: ['PyTorch', 'scikit-learn', 'Hugging Face Transformers', 'QLoRA / PEFT', 'GRPO', 'SHAP', 'Sentence-Transformers', 'XGBoost'],
  },
  { name: 'LLM systems', skills: ['RAG (hybrid search, reranking)', 'LangGraph agents', 'LangChain', 'Structured outputs', 'Evaluation design'] },
  { name: 'Backend & data', skills: ['FastAPI', 'Pydantic', 'PostgreSQL', 'SQLAlchemy 2.0', 'Alembic', 'ChromaDB', 'FAISS', 'pgvector', 'BM25'] },
  { name: 'Frontend', skills: ['React', 'Vite', 'Tailwind CSS', 'TanStack Query'], lenses: ['fullstack', 'ai-engineering'] },
  { name: 'Tools', skills: ['Docker', 'Git', 'GitHub', 'pytest', 'Playwright', 'Claude Code', 'OCI', 'Google Colab', 'Cppcheck', 'Semgrep'] },
];

export const certifications = [
  'Google Generative AI Leadership',
  'Oracle Cloud Infrastructure 2025 Certified Generative AI Professional',
];

/** Projects featured on each resume PDF, in order (slugs). */
export const resumeProjects: Record<Lens, string[]> = {
  'ml-research': ['floorplan-rlvr', 'vuln-triage', 'rectifyclip'],
  'ai-engineering': ['logpulse', 'quill', 'intentbridge'],
  fullstack: ['quill', 'intentbridge', 'hackforge'],
};

export const includes = (item: Item, lens: Lens) => !item.lenses || item.lenses.includes(lens);
