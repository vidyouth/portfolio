import type { APIRoute } from 'astro';
import { person, education, experience, skills, certifications } from '../../data/resume';

/** Public resume data. Phone and email are deliberately left out; use the contact form. */
export const GET: APIRoute = () => {
  const { email: _email, ...publicPerson } = person;
  return Response.json({ person: publicPerson, education, experience, skills, certifications });
};
