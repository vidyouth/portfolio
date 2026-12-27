/**
 * Who the site is about: everything it says about Vidyuth outside the projects.
 * It is public, so no phone number or grades belong here.
 */
import type { Lens } from '../lib/lens';

export interface Experience {
  org: string;
  role: string;
  location?: string;
  start: string;
  end?: string;
  /** Project slug for a link to its architecture. */
  project?: string;
  bullets: string[];
}
export interface Education {
  school: string;
  degree: string;
  start?: string;
  end?: string;
}
export interface SkillGroup {
  name: string;
  skills: string[];
}

export const person = {
  name: 'Vidyuth Baraneetharan',
  title: 'AI/ML engineer · B.Tech CSE (AI & ML), VIT Vellore',
  location: 'Coimbatore, Tamil Nadu, India',
  /** In two parts, so that the address never stands whole in the files that spam robots read. */
  mail: ['vidyuthb', 'gmail.com'],
  links: {
    github: 'https://github.com/vidyouth',
    linkedin: 'https://www.linkedin.com/in/vidyuth-baraneetharan/',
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
      'Built and deployed 3 production scikit-learn models (Isolation Forest fraud detection, Gradient Boosting churn prediction, Random Forest quality scoring) served via FastAPI non-blocking background tasks.',
      'Implemented SHAP-based explainability generating feature-level, plain-language justifications for every AI prediction; engineered a semantic partner-discovery engine using Sentence-Transformer embeddings.',
      'Hardened payouts against race conditions with row locks, atomic conditional updates and CHECK constraints; verified with concurrent-request tests (5 parallel withdrawals x 10 runs, zero overdrafts).',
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
  { name: 'Frontend', skills: ['React', 'Vite', 'Tailwind CSS', 'TanStack Query'] },
  { name: 'Tools', skills: ['Docker', 'Git', 'GitHub', 'pytest', 'Playwright', 'Claude Code', 'OCI', 'Google Colab', 'Cppcheck', 'Semgrep'] },
];

export const certifications = [
  'Google Generative AI Leadership',
  'Oracle Cloud Infrastructure 2025 Certified Generative AI Professional',
];
