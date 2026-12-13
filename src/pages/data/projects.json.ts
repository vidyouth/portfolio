import type { APIRoute } from 'astro';
import { loadProjects, summarize } from '../../lib/data';

export const GET: APIRoute = async () => {
  const projects = await loadProjects();
  return Response.json({ count: projects.length, projects: projects.map(summarize) });
};
