import type { Architecture } from './schemas';

/** Mermaid source for an architecture graph (handy for docs, READMEs and LLM prompts). */
export function toMermaid(a: Architecture): string {
  const q = (s: string) => s.replace(/"/g, "'");
  const shape = (n: Architecture['nodes'][number]) => {
    const text = q(n.sublabel ? `${n.label}<br/><small>${n.sublabel}</small>` : n.label);
    switch (n.kind) {
      case 'store': return `${n.id}[("${text}")]`;
      case 'decision': return `${n.id}{"${text}"}`;
      case 'input': return `${n.id}(["${text}"])`;
      default: return `${n.id}("${text}")`;
    }
  };
  const lines = [`flowchart ${a.direction === 'LR' ? 'LR' : 'TD'}`];
  for (const g of a.groups) {
    lines.push(`  subgraph ${g.id}["${q(g.label)}"]`);
    for (const n of a.nodes.filter((n) => n.group === g.id)) lines.push(`    ${shape(n)}`);
    lines.push('  end');
  }
  for (const n of a.nodes.filter((n) => !n.group)) lines.push(`  ${shape(n)}`);
  for (const e of a.edges) {
    const arrow = e.style === 'dashed' ? '-.->' : '-->';
    lines.push(`  ${e.from} ${e.label ? `${arrow}|"${q(e.label)}"|` : arrow} ${e.to}`);
  }
  for (const kind of ['input', 'process', 'model', 'store', 'output'] as const) {
    const ids = a.nodes.filter((n) => n.kind === kind).map((n) => n.id);
    if (ids.length) lines.push(`  class ${ids.join(',')} ${kind}`);
  }
  lines.push(
    '  classDef input fill:#f1f3f5,stroke:#7b8794',
    '  classDef process fill:#dce8f5,stroke:#2f5d8a',
    '  classDef model fill:#fdebd7,stroke:#c0691b',
    '  classDef store fill:#e3f1e3,stroke:#3b7a3b',
    '  classDef output fill:#ece6f5,stroke:#5b4a8a',
  );
  return lines.join('\n') + '\n';
}
