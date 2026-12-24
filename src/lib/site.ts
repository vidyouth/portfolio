/** The data behind the homepage and project pages: only what they show, built from the same sources as /data. */
import { certifications, education, experience, person, skills } from '../data/resume';
import { skillProjects } from '../data/skill-projects';
import { loadProjects, type ProjectWithArchitecture } from './data';
import { LENS_META, resumePdfPath, type Lens } from './lens';

/** Public by design: it only works on the hostnames allowed in the Turnstile dashboard. */
export const TURNSTILE_SITE_KEY = '0x4AAAAAAGtZPjge0sfm5cv0';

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
    contributions: p.contributions,
    challenges: p.challenges,
    decisions: p.decisions,
    limitations: p.limitations,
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
  lenses: (Object.keys(LENS_META) as Lens[]).map((id) => ({ id, label: LENS_META[id].label, summary: person.summary[id], href: resumePdfPath(id) })),
  turnstileSiteKey: TURNSTILE_SITE_KEY,
};
export type Profile = typeof profile;

export async function loadSite() {
  // Drafts have no room in the building yet, so the dev server leaves them out too.
  return { projects: (await loadProjects()).filter((p) => !p.draft).map(forSite), profile };
}
