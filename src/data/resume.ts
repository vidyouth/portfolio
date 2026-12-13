/**
 * The single source for the resume. The site and every PDF are built from this file,
 * so they can never drift apart. Fill in the TODOs from your current resume.
 * `lenses` on an item decides which PDFs include it; omit it to include it everywhere.
 */
import type { Lens } from '../lib/lens';

export interface Item {
  lenses?: Lens[];
}
export interface Experience extends Item {
  org: string;
  role: string;
  location?: string;
  start: string; // "2025-06"
  end?: string; // omit for "Present"
  bullets: (string | { text: string; lenses: Lens[] })[];
}
export interface Education extends Item {
  school: string;
  degree: string;
  start: string;
  end?: string;
  details?: string[];
}
export interface SkillGroup extends Item {
  name: string;
  skills: string[];
}

export const person = {
  name: 'Vidyuth',
  // TODO: confirm everything below.
  title: 'TODO: e.g. ML researcher and engineer',
  location: 'TODO: City, Country',
  email: 'TODO@example.com', // shown in PDFs only; the site uses the contact form
  links: {
    github: 'https://github.com/vidyouth',
    linkedin: 'TODO',
    scholar: 'TODO',
  },
  summary: {
    'ml-research': 'TODO: 2-line research summary.',
    'ai-engineering': 'TODO: 2-line applied AI summary.',
    fullstack: 'TODO: 2-line software engineering summary.',
  } satisfies Record<Lens, string>,
};

export const education: Education[] = [
  { school: 'TODO: University', degree: 'TODO: Degree, Major', start: 'TODO', details: [] },
];

export const experience: Experience[] = [
  {
    org: 'TODO: Organisation',
    role: 'TODO: Role',
    start: 'TODO',
    bullets: ['TODO: impact-first bullet with a number.'],
  },
];

export const skills: SkillGroup[] = [
  { name: 'ML', skills: ['PyTorch', 'TODO'], lenses: ['ml-research', 'ai-engineering'] },
  { name: 'Languages', skills: ['Python', 'TypeScript', 'TODO'] },
  { name: 'Web', skills: ['React', 'FastAPI', 'TODO'], lenses: ['ai-engineering', 'fullstack'] },
];

export const includes = (item: Item, lens: Lens) => !item.lenses || item.lenses.includes(lens);
