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

/** Section 1: rooftops at dusk – puffs, flakes and a steady stream of drones (raised after playtest 2). */
function section1(): Spawn[] {
  const s: Spawn[] = [];
  // Puffs every 1.8 s on rotating lanes, a second puff only in the last third.
  for (let i = 0; i < 23; i++) {
    const t = 1 + i * 1.8;
    s.push(at(t, 'smogPuff', lane(wrap(i * 2, 5), 5)));
    if (t > 30 && i % 2 === 0) s.push(at(t, 'smogPuff', lane(wrap(4 - i, 5), 5)));
  }
  // Soot flake V formations every 4.5 s, 3 flakes first, 5 later (gentle ramp, playtest 6).
  for (let i = 0; i < 9; i++) s.push(...vFormation(4 + i * 4.5, 60 + ((i * 97) % 240), i < 4 ? 3 : 5, 0.2, 24));
  // Drones every 3.4 s: singles first, pairs from the middle, a third only at the very end.
  for (let i = 0; i < 12; i++) {
    const t = 3 + i * 3.4;
    const x = lane(wrap(i * 3, 5), 5);
    s.push(at(t, 'exhaustDrone', x));
    if (i >= 4) s.push(at(t, 'exhaustDrone', FIELD_W - x));
    if (i >= 10) s.push(at(t + 1.2, 'exhaustDrone', 180));
  }
  return sorted(s);
}

/** Section 2: main road – plastic bags, many drones and two elite oil drops (raised after playtest 2). */
function section2(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('smogPuff', 1, 48, 2, 5, 3));
  s.push(...stream('plasticBag', 2, 48, 2, 6, 5));
  for (let i = 0; i < 9; i++) s.push(...vFormation(4 + i * 5, 60 + ((i * 131) % 240), 5, 0.2, 24));
  for (let i = 0; i < 15; i++) {
    const t = 3 + i * 3;
    const x = lane(wrap(i * 2, 5), 5);
    s.push(at(t, 'exhaustDrone', x));
    s.push(at(t, 'exhaustDrone', FIELD_W - x));
    if (i >= 6) s.push(at(t + 1.2, 'exhaustDrone', 180));
  }
  s.push(at(16, 'oilDrop', 180), at(38, 'oilDrop', 100));
  return sorted(s);
}

/** Drone pairs: two on mirrored lanes every `every` seconds, a third in the middle later on. */
function dronePairs(from: number, to: number, every: number, middleFrom = Infinity): Spawn[] {
  const out: Spawn[] = [];
  for (let i = 0, t = from; t < to; i++, t += every) {
    const x = lane(wrap(i * 2, 5), 5);
    out.push(at(t, 'exhaustDrone', x), at(t, 'exhaustDrone', FIELD_W - x));
    if (t >= middleFrom) out.push(at(t + 1.2, 'exhaustDrone', 180));
  }
  return out;
}

/** Section 3: bottling plant – plastic bottles that shoot caps and the first smokestacks (raised after playtest 3). */
function section3(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('plasticBottle', 3, 52, 1.8, 5, 3));
  s.push(...stream('plasticBag', 2, 52, 2.6, 6, 5));
  s.push(...stream('smogPuff', 1, 52, 2.4, 5, 2, 1));
  for (let i = 0; i < 8; i++) s.push(...vFormation(6 + i * 5.5, 60 + ((i * 113) % 240), 5, 0.2, 24));
  s.push(at(6, 'smokestack', 90), at(8, 'smokestack', 270), at(30, 'smokestack', 180), at(32, 'smokestack', 60));
  s.push(...dronePairs(6, 52, 3, 16));
  return sorted(s);
}

/** Section 4: industrial district – everything mixed, two oil drops (raised after playtest 3). */
function section4(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('plasticBottle', 2, 57, 1.5, 5, 2));
  s.push(...stream('plasticBag', 2, 57, 2.2, 6, 5));
  s.push(...stream('smogPuff', 1, 57, 2, 5, 3, 2));
  for (let i = 0; i < 9; i++) s.push(...vFormation(4 + i * 5.8, 60 + ((i * 89) % 240), 5, 0.2, 24));
  s.push(at(5, 'smokestack', 270), at(7, 'smokestack', 90), at(26, 'smokestack', 90), at(28, 'smokestack', 270), at(44, 'smokestack', 180));
  s.push(...dronePairs(5, 57, 2.6, 14));
  s.push(at(16, 'oilDrop', 110), at(40, 'oilDrop', 250));
  return sorted(s);
}

/** Section 5: factory yard – denser mixes of everything, no new enemy (raised after playtest 3). */
function section5(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('plasticBottle', 2, 58, 1.3, 5, 2));
  s.push(...stream('plasticBag', 2, 58, 1.9, 6, 5));
  s.push(...stream('smogPuff', 1, 58, 1.8, 5, 3, 1));
  for (let i = 0; i < 11; i++) s.push(...vFormation(3 + i * 5, 60 + ((i * 101) % 240), 5, 0.2, 24));
  s.push(at(4, 'smokestack', 90), at(6, 'smokestack', 270), at(22, 'smokestack', 270), at(24, 'smokestack', 90), at(40, 'smokestack', 180), at(42, 'smokestack', 60));
  s.push(...dronePairs(4, 58, 2.2, 10));
  s.push(at(14, 'oilDrop', 180), at(34, 'oilDrop', 90), at(48, 'oilDrop', 270));
  return sorted(s);
}

const BUILDERS = [section1, section2, section3, section4, section5];

/** Kinds that come in steady streams; every THIN-th of each is left out (playtest 7: a bit fewer enemies). */
const THINNED: EnemyKind[] = ['smogPuff', 'exhaustDrone', 'plasticBag', 'plasticBottle'];
const THIN = 6;
/** From section 2 on every 3rd is left out and soot flake formations are 5 wide at most (playtest 8: later sections were too busy). */
const THIN_LATER = 3;

function thin(spawns: Spawn[], every: number): Spawn[] {
  const seen = new Map<EnemyKind, number>();
  return spawns.filter((s) => {
    if (!THINNED.includes(s.kind)) return true;
    const i = (seen.get(s.kind) ?? 0) + 1;
    seen.set(s.kind, i);
    return i % every !== 0;
  });
}

/** No new enemies in the last seconds of a section, so the field empties before the card pick. */
export const SPAWN_STOP = 6;

/** The wave script of section `n` (1 to 5). */
export function buildSection(n: number): Spawn[] {
  const i = Math.min(Math.max(n, 1), SECTION_COUNT) - 1;
  const spawns = BUILDERS[i]();
  return thin(spawns, i === 0 ? THIN : THIN_LATER).filter((s) => s.t < SECTION_LENGTHS[i] - SPAWN_STOP);
}

export const buildSection1 = () => buildSection(1);
