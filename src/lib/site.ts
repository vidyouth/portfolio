/** The data behind the homepage and project pages: only what they show, built from the same sources as /data. */
import { certifications, education, experience, person, skills } from '../data/resume';
import { skillProjects } from '../data/skill-projects';
import { loadProjects, type ProjectWithArchitecture } from './data';
import { resumePdfPath, type Lens } from './lens';

/** Public by design: it only works on the hostnames allowed in the Turnstile dashboard. */
export const TURNSTILE_SITE_KEY = '0x4AAAAAAGtZPjge0sfm5cv0';

const RESUME_LABEL: Record<Lens, string> = {
  'ai-engineering': 'AI engineering',
  'ml-research': 'ML research',
  fullstack: 'Full-stack',
};

function forSite(p: ProjectWithArchitecture) {
  const { nodes, edges, groups, flows, layout, summary } = p.architecture;
  return {
    slug: p.slug,
    title: p.title,
    tagline: p.tagline,
    category: p.category,
    when: p.when,
    headline: p.headline,
    team: p.meta.team,
    overview: p.overview,
    problem: p.problem,
    challenges: p.challenges,
    links: p.links,
    summary,
    flows,
    groups,
    // Centre of each component; the page turns these into rows.
    nodes: nodes.map((n) => {
      const at = layout.nodes[n.id];
      if (!at) throw new Error(`${p.slug}: component "${n.id}" has no position`);
      return { ...n, x: at.x + at.width / 2, y: at.y + at.height / 2 };
    }),
    edges: edges.map(({ id, from, to, label, style }) => ({ id, from, to, label, style })),
    size: { w: layout.width, h: layout.height },
  };
}
export type SiteProject = ReturnType<typeof forSite>;

const profile = {
  person: { name: person.name, title: person.title, location: person.location, links: person.links },
  experience: experience.map(({ bullets, ...x }) => ({ ...x, bullets: bullets.flatMap((b) => (typeof b === 'string' ? b : b.pdfOnly ? [] : b.text)) })),
  education,
  certifications,
  skills: skills.map((g) => ({ name: g.name, skills: g.skills.map((name) => ({ name, used: skillProjects[name] ?? [] })) })),
  resumes: (Object.keys(RESUME_LABEL) as Lens[]).map((l) => ({ label: RESUME_LABEL[l], href: resumePdfPath(l) })),
  turnstileSiteKey: TURNSTILE_SITE_KEY,
};
export type Profile = typeof profile;

export async function loadSite() {
  return { projects: (await loadProjects()).map(forSite), profile };
}
