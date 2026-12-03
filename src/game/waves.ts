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

/** Section 1 script: a gentle introduction, denser in the second half. */
export function buildSection1(): Spawn[] {
  const spawns: Spawn[] = [];
  // Single puffs on a rotating set of lanes, every 3.5 s.
  for (let i = 0; i < 6; i++) spawns.push(...puffs(1 + i * 3.5, [lane((i * 2) % 5, 5)]));
  spawns.push(...vFormation(8, 90), ...vFormation(16, 270));
  // Second half: puff pairs, then more flakes.
  for (let i = 0; i < 5; i++) spawns.push(...puffs(22 + i * 3.5, [lane(i % 4, 5), lane(4 - (i % 3), 5)]));
  spawns.push(...vFormation(24, 180), ...vFormation(32, 100, 7, 0.2, 22), ...vFormation(38, 260, 7, 0.2, 22));
  return spawns.sort((a, b) => a.t - b.t);
}
