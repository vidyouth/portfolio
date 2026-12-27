/** The data behind the homepage and project pages: only what they show, built from the same sources as /data. */
import { certifications, education, experience, person, skills } from '../data/profile';
import { skillProjects } from '../data/skill-projects';
import { loadProjects, type ProjectWithArchitecture } from './data';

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
    lenses: p.lenses,
    headline: p.headline,
    team: p.meta.team,
    overview: p.overview,
    problem: p.problem,
    challenges: p.challenges,
    decisions: p.decisions,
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
  person: { name: person.name, title: person.title, location: person.location, mail: person.mail, links: person.links },
  experience,
  education,
  certifications,
  skills: skills.map((g) => ({ name: g.name, skills: g.skills.map((name) => ({ name, used: skillProjects[name] ?? [] })) })),
  turnstileSiteKey: TURNSTILE_SITE_KEY,
};
export type Profile = typeof profile;

export async function loadSite() {
  return { projects: (await loadProjects()).map(forSite), profile };
}
