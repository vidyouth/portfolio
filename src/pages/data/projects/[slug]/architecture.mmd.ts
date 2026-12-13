import type { APIRoute, GetStaticPaths } from 'astro';
import { loadProjects } from '../../../../lib/data';
import { toMermaid } from '../../../../lib/mermaid';

export const getStaticPaths = (async () =>
  (await loadProjects()).map((p) => ({ params: { slug: p.slug }, props: { project: p } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => {
  const p = props['project'] as Awaited<ReturnType<typeof loadProjects>>[number];
  return new Response(toMermaid(p.architecture), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
