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

/** Section 1 script: very easy on purpose (first playtest feedback), a few of each enemy. */
export function buildSection1(): Spawn[] {
  const spawns: Spawn[] = [];
  // Single puffs on rotating lanes, every 5 s.
  for (let i = 0; i < 5; i++) spawns.push(...puffs(2 + i * 5, [lane((i * 2) % 5, 5)]));
  spawns.push(...vFormation(10, 90, 3), ...vFormation(22, 270, 3), ...vFormation(34, 180, 5));
  // A first taste of shooting enemies: their shots can be shot down.
  spawns.push({ t: 28, kind: 'exhaustDrone', x: 110 }, { t: 38, kind: 'exhaustDrone', x: 250 });
  return spawns.sort((a, b) => a.t - b.t);
}
