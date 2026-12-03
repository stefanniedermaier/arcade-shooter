import { FIELD_W } from './field';
import type { EnemyKind } from './enemies';

export interface Spawn {
  /** Seconds since the section started. */
  t: number;
  kind: EnemyKind;
  x: number;
}

/** Length of section 1 in seconds (plan 03 §2: 45 s). */
export const SECTION_1_LENGTH = 45;

const MARGIN = 30;
const lane = (i: number, n: number) => MARGIN + ((FIELD_W - 2 * MARGIN) * (i + 0.5)) / n;

/** A V formation of soot flakes: tip first, wings following. */
function vFormation(t: number, centre: number, n = 5, gap = 0.22, spread = 26): Spawn[] {
  const out: Spawn[] = [];
  const half = (n - 1) / 2;
  for (let i = 0; i < n; i++) {
    const off = Math.abs(i - half);
    out.push({ t: t + off * gap, kind: 'sootFlake', x: centre + (i - half) * spread });
  }
  return out;
}

function puffs(t: number, xs: number[]): Spawn[] {
  return xs.map((x) => ({ t, kind: 'smogPuff' as const, x }));
}

/** Section 1 script: still easy, but with a steady stream of enemies and aimed shots. */
export function buildSection1(): Spawn[] {
  const spawns: Spawn[] = [];
  // Single puffs on rotating lanes every 2.5 s, pairs in the second half.
  for (let i = 0; i < 17; i++) {
    const t = 1.5 + i * 2.5;
    spawns.push(...puffs(t, t < 22 ? [lane((i * 2) % 5, 5)] : [lane(i % 4, 5), lane(4 - (i % 3), 5)]));
  }
  // Soot flake V formations every 6 s, getting wider.
  for (let i = 0; i < 6; i++) spawns.push(...vFormation(5 + i * 6.5, 70 + ((i * 97) % 220), i < 3 ? 3 : 5));
  // Exhaust drones: one at a time first, two at once from the middle of the section.
  for (const [t, x] of [[10, 90], [16, 270], [22, 180], [27, 70], [27, 290], [33, 130], [33, 230], [39, 90], [39, 270]] as const) {
    spawns.push({ t, kind: 'exhaustDrone', x });
  }
  return spawns.sort((a, b) => a.t - b.t);
}
