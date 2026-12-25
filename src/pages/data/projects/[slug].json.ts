import type { APIRoute, GetStaticPaths } from 'astro';
import { loadProjects } from '../../../lib/data';

export const getStaticPaths = (async () =>
  (await loadProjects()).map((p) => ({ params: { slug: p.slug }, props: { project: p } }))) satisfies GetStaticPaths;

/** Everything about one project, including its architecture graph with a ready layout. */
export const GET: APIRoute = ({ props }) => {
  const { resumeBullets: _notes, ...project } = props['project'];
  return Response.json(project);
};
