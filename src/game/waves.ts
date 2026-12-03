import { FIELD_W } from './field';
import type { EnemyKind } from './enemies';

export interface Spawn {
  /** Seconds since the section started. */
  t: number;
  kind: EnemyKind;
  x: number;
}

/** Section lengths in seconds (plan 03 §2, shortened to 45–60 s by decision). */
export const SECTION_LENGTHS = [45, 50, 55, 60, 60];
export const SECTION_COUNT = SECTION_LENGTHS.length;

const MARGIN = 30;
const lane = (i: number, n: number) => MARGIN + ((FIELD_W - 2 * MARGIN) * (i + 0.5)) / n;
const wrap = (i: number, n: number) => ((i % n) + n) % n;

/** A V formation of soot flakes: tip first, wings following. */
function vFormation(t: number, centre: number, n = 5, gap = 0.22, spread = 26): Spawn[] {
  const out: Spawn[] = [];
  const half = (n - 1) / 2;
  for (let i = 0; i < n; i++) out.push({ t: t + Math.abs(i - half) * gap, kind: 'sootFlake', x: centre + (i - half) * spread });
  return out;
}

/** `kind` every `every` seconds from `from` while t < `to`, on rotating lanes (`step` lanes per spawn). */
function stream(kind: EnemyKind, from: number, to: number, every: number, lanes = 5, step = 2, offset = 0): Spawn[] {
  const out: Spawn[] = [];
  for (let i = 0, t = from; t < to; i++, t += every) out.push({ t, kind, x: lane(wrap(offset + i * step, lanes), lanes) });
  return out;
}

const at = (t: number, kind: EnemyKind, x: number): Spawn => ({ t, kind, x });
const sorted = (spawns: Spawn[]) => spawns.sort((a, b) => a.t - b.t);

/** Section 1: rooftops at dusk – puffs, flakes, a first taste of drones. */
function section1(): Spawn[] {
  const s: Spawn[] = [];
  for (let i = 0; i < 17; i++) {
    const t = 1.5 + i * 2.5;
    s.push(...(t < 22 ? [at(t, 'smogPuff', lane(wrap(i * 2, 5), 5))] : [at(t, 'smogPuff', lane(i % 4, 5)), at(t, 'smogPuff', lane(4 - (i % 3), 5))]));
  }
  for (let i = 0; i < 6; i++) s.push(...vFormation(5 + i * 6.5, 70 + ((i * 97) % 220), i < 3 ? 3 : 5));
  for (const [t, x] of [[10, 90], [16, 270], [22, 180], [27, 70], [27, 290], [33, 130], [33, 230], [39, 90], [39, 270]] as const) s.push(at(t, 'exhaustDrone', x));
  return sorted(s);
}

/** Section 2: main road – plastic bags, more drones and the first elite oil drop. */
function section2(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('smogPuff', 1.5, 46, 3.5, 5, 3));
  s.push(...stream('plasticBag', 3, 46, 3.2, 6, 5));
  for (let i = 0; i < 6; i++) s.push(...vFormation(6 + i * 7, 60 + ((i * 131) % 240), 5));
  for (const [t, x] of [[9, 100], [14, 260], [24, 180], [30, 80], [30, 280], [36, 140], [40, 230], [44, 90]] as const) s.push(at(t, 'exhaustDrone', x));
  s.push(at(18, 'oilDrop', 180));
  return sorted(s);
}

/** Section 3: bottling plant – plastic bottles that shoot caps and the first smokestacks. */
function section3(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('plasticBottle', 4, 50, 5, 5, 3));
  s.push(...stream('plasticBag', 2, 50, 4.5, 6, 5));
  s.push(...stream('smogPuff', 1, 50, 4, 5, 2, 1));
  for (let i = 0; i < 5; i++) s.push(...vFormation(7 + i * 9, 70 + ((i * 113) % 220), 5));
  s.push(at(8, 'smokestack', 90), at(30, 'smokestack', 270));
  for (const [t, x] of [[14, 180], [24, 110], [24, 250], [38, 180], [46, 90]] as const) s.push(at(t, 'exhaustDrone', x));
  return sorted(s);
}

/** Section 4: industrial district – everything mixed, two oil drops. */
function section4(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('plasticBottle', 3, 55, 4.2, 5, 2));
  s.push(...stream('plasticBag', 2, 55, 3.6, 6, 5));
  s.push(...stream('smogPuff', 1, 55, 3.2, 5, 3, 2));
  for (let i = 0; i < 6; i++) s.push(...vFormation(5 + i * 8.5, 60 + ((i * 89) % 240), 7, 0.2, 22));
  s.push(at(6, 'smokestack', 270), at(26, 'smokestack', 90), at(44, 'smokestack', 180));
  for (const [t, x] of [[10, 80], [10, 280], [20, 180], [32, 110], [32, 250], [48, 180]] as const) s.push(at(t, 'exhaustDrone', x));
  s.push(at(16, 'oilDrop', 110), at(40, 'oilDrop', 250));
  return sorted(s);
}

/** Section 5: factory yard – denser mixes of everything, no new enemy. */
function section5(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('plasticBottle', 3, 56, 3.6, 5, 2));
  s.push(...stream('plasticBag', 2, 56, 3, 6, 5));
  s.push(...stream('smogPuff', 1, 56, 2.8, 5, 3, 1));
  for (let i = 0; i < 7; i++) s.push(...vFormation(4 + i * 7.5, 60 + ((i * 101) % 240), 7, 0.2, 22));
  s.push(at(5, 'smokestack', 90), at(24, 'smokestack', 270), at(40, 'smokestack', 180));
  for (const [t, x] of [[8, 80], [8, 280], [18, 180], [28, 100], [28, 260], [36, 180], [46, 80], [46, 280], [52, 180]] as const) s.push(at(t, 'exhaustDrone', x));
  s.push(at(14, 'oilDrop', 180), at(34, 'oilDrop', 90), at(48, 'oilDrop', 270));
  return sorted(s);
}

const BUILDERS = [section1, section2, section3, section4, section5];

/** The wave script of section `n` (1 to 5). */
export function buildSection(n: number): Spawn[] {
  return BUILDERS[Math.min(Math.max(n, 1), SECTION_COUNT) - 1]();
}

export const buildSection1 = () => buildSection(1);
