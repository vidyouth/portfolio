import type { APIRoute, GetStaticPaths } from 'astro';
import { loadProjects } from '../../../../lib/data';
import { renderArchitectureSvg } from '../../../../lib/svg';

export const getStaticPaths = (async () =>
  (await loadProjects()).map((p) => ({ params: { slug: p.slug }, props: { project: p } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => {
  const p = props['project'] as Awaited<ReturnType<typeof loadProjects>>[number];
  return new Response(renderArchitectureSvg(p.architecture, p.architecture.layout), {
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' },
  });
};
