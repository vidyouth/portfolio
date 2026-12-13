/**
 * Joins projects with their architecture graphs and computes layouts. Used by
 * the /data JSON API and the resume pages. Fails the build if a project has no
 * architecture, so the site can never ship a project without its diagram.
 */
import { getCollection } from 'astro:content';
import { layoutArchitecture, type Layout } from './layout';
import type { Architecture, Project } from './schemas';

export interface ProjectWithArchitecture extends Project {
  architecture: Architecture & { layout: Layout };
}

let cache: Promise<ProjectWithArchitecture[]> | undefined;

export function loadProjects(): Promise<ProjectWithArchitecture[]> {
  cache ??= (async () => {
    const projects = (await getCollection('projects', (p) => import.meta.env.DEV || !p.data.draft)).map((p) => p.data);
    const archs = new Map((await getCollection('architecture')).map((a) => [a.data.project, a.data]));
    const out: ProjectWithArchitecture[] = [];
    for (const p of projects.sort((a, b) => a.order - b.order)) {
      const arch = archs.get(p.slug);
      if (!arch) throw new Error(`Project "${p.slug}" has no src/content/architecture/${p.slug}.json`);
      out.push({ ...p, architecture: { ...arch, layout: await layoutArchitecture(arch) } });
    }
    for (const slug of archs.keys()) {
      if (!projects.some((p) => p.slug === slug)) console.warn(`architecture/${slug}.json has no matching project`);
    }
    return out;
  })();
  return cache;
}

/** The short form used in lists and cards. */
export function summarize(p: ProjectWithArchitecture) {
  return {
    slug: p.slug,
    order: p.order,
    title: p.title,
    tagline: p.tagline,
    category: p.category,
    when: p.when,
    headline: p.headline,
    lenses: p.lenses,
    featured: p.featured,
    status: p.meta.status,
    role: p.meta.role,
    tech: p.tech,
    links: p.links,
    architecture: {
      summary: p.architecture.summary,
      components: p.architecture.nodes.length,
      connections: p.architecture.edges.length,
    },
    urls: {
      detail: `/data/projects/${p.slug}.json`,
      svg: `/data/projects/${p.slug}/architecture.svg`,
      mermaid: `/data/projects/${p.slug}/architecture.mmd`,
      image: p.architecture.diagram ?? null,
    },
  };
}
