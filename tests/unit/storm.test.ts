import { describe, expect, it } from 'vitest';
import { TIPS, grow } from '../../src/storm/scenes/tree';
import { EXIT, SIZE, solve } from '../../src/storm/scenes/maze';
import { AGENTS } from '../../src/storm/scenes/globe';

describe('poster facts', () => {
  it('grows one tip for each ReferrAI test at any size', () => {
    for (const [w, h] of [[1000, 500], [360, 420], [1900, 700]] as const) {
      const nodes = grow(w, h, [w / 2, 0]);
      const parents = new Set(nodes.map((n) => n.parent));
      expect(nodes.filter((_, i) => !parents.has(i))).toHaveLength(TIPS);
    }
  });
  it('finds a way out of every part of the floor plan', () => {
    for (let x = 0.5; x < SIZE[0]; x += 1.3) for (let y = 0.5; y < SIZE[1]; y += 1.1) {
      const { path, metres } = solve([x, y]);
      expect(path.at(-1)).toEqual(EXIT);
      expect(metres).toBeGreaterThanOrEqual(Math.hypot(x - EXIT[0], y - EXIT[1]) - 0.6);
      expect(metres).toBeLessThan(40);
    }
  });
  it('has eight agents', () => expect(AGENTS).toHaveLength(8));
});
