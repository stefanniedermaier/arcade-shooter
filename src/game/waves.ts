import type { CampaignId } from './campaigns';
import { FIELD_W } from './field';
import { ENEMY_DEFS, HARD_FOES, type EnemyKind } from './enemies';
import { CITY_THIN, CITY_THINNED, EXTREME, HARD, HARD_SWAP } from './difficulty';

export interface Spawn {
  /** Seconds since the section started. */
  t: number;
  kind: EnemyKind;
  x: number;
  /** One of Bounty's elites (plan 25): its pile of coins is twice as big. */
  bounty?: boolean;
  /** Frozen in an ice block (plan 05 §3). */
  ice?: boolean;
  /** Gondola: the height of its cable; `x` is the side it comes from (left or right half). */
  y?: number;
  /** Coal lump: sideways speed it is flung with. */
  vx?: number;
  /** A marked enemy with a star glint: when it goes out, it lights a star of the constellation (plan 08 §3). */
  star?: boolean;
  /** One of "Schwer"'s extra enemies (withExtras): a hard-only enemy takes the place of one (plan 15). */
  extra?: boolean;
  /** One of "Extrem"'s crowd (withCrowd): it waits while the field is full. */
  crowd?: boolean;
}

/** Section lengths in seconds (plan 03 §2, shortened to 45–60 s by decision). */
export const SECTION_LENGTHS = [45, 50, 55, 60, 60];
export const SECTION_COUNT = SECTION_LENGTHS.length;

const MARGIN = 30;
const lane = (i: number, n: number) => MARGIN + ((FIELD_W - 2 * MARGIN) * (i + 0.5)) / n;
const wrap = (i: number, n: number) => ((i % n) + n) % n;

/** A V formation of soot flakes (bark beetles in the forest): tip first, wings following. */
function vFormation(t: number, centre: number, n = 5, gap = 0.22, spread = 26, kind: EnemyKind = 'sootFlake'): Spawn[] {
  const out: Spawn[] = [];
  const half = (n - 1) / 2;
  for (let i = 0; i < n; i++) out.push({ t: t + Math.abs(i - half) * gap, kind, x: centre + (i - half) * spread });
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

/**
 * Section 3: bottling plant – plastic bottles that shoot caps and the first smokestacks (raised after playtest 3). Fewer
 * drones since 2026-12-09 (a pair every 3.75 s instead of 3, the third from 24 s instead of 16: 21 instead of 27 after thinning): five of
 * six runs in the playtest statistics died here, all but one to enemy shots, mostly the drones'.
 */
function section3(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('plasticBottle', 3, 52, 1.8, 5, 3));
  s.push(...stream('plasticBag', 2, 52, 2.6, 6, 5));
  s.push(...stream('smogPuff', 1, 52, 2.4, 5, 2, 1));
  for (let i = 0; i < 8; i++) s.push(...vFormation(6 + i * 5.5, 60 + ((i * 113) % 240), 5, 0.2, 24));
  s.push(at(6, 'smokestack', 90), at(8, 'smokestack', 270), at(30, 'smokestack', 180), at(32, 'smokestack', 60));
  s.push(...dronePairs(6, 52, 3.75, 24));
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

function thin(spawns: Spawn[], every: number): Spawn[] {
  const seen = new Map<EnemyKind, number>();
  return spawns.filter((s) => {
    if (!CITY_THINNED.includes(s.kind)) return true;
    const i = (seen.get(s.kind) ?? 0) + 1;
    seen.set(s.kind, i);
    return i % every !== 0;
  });
}

/** No new enemies in the last seconds of a section, so the field empties before the card pick. */
export const SPAWN_STOP = 6;

// ---------------------------------------------------------------------------------------------
// Forest (plan 04 §5): flowers make up about half of all spawns in section 1 and a third later on.
// ---------------------------------------------------------------------------------------------

/** A bellflower vine: three bells side by side, a horizontal fence of three targets. */
const vine = (t: number, centre: number): Spawn[] => [-34, 0, 34].map((dx) => at(t, 'bellflower', centre + dx));

/** `n` flowers in a row across the field, a living wall that eats the drops (section 5). */
function bed(t: number, kind: EnemyKind, n: number, from = MARGIN + 10, to = FIELD_W - MARGIN - 10): Spawn[] {
  return Array.from({ length: n }, (_, i) => at(t, kind, n === 1 ? (from + to) / 2 : from + ((to - from) * i) / (n - 1)));
}

/** Ember sprites on mirrored lanes every `every` seconds, a third in the middle later on. */
function spritePairs(from: number, to: number, every: number, middleFrom = Infinity): Spawn[] {
  const out: Spawn[] = [];
  for (let i = 0, t = from; t < to; i++, t += every) {
    const x = lane(wrap(i * 2, 5), 5);
    out.push(at(t, 'emberSprite', x), at(t, 'emberSprite', FIELD_W - x));
    if (t >= middleFrom) out.push(at(t + 1.2, 'emberSprite', 180));
  }
  return out;
}

/** V formations of bark beetles across the section. */
function beetles(from: number, to: number, every: number, n: number, seedStep = 97, shrinkFirst = 0): Spawn[] {
  const out: Spawn[] = [];
  for (let i = 0, t = from; t < to; i++, t += every) out.push(...vFormation(t, 60 + ((i * seedStep) % 240), i < shrinkFirst ? 3 : n, 0.2, 24, 'barkBeetle'));
  return out;
}

/** Section 1: forest edge in the morning – thirsty buds, bark beetles, ember sprites. */
function forest1(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('bud', 1, 40, 1, 5, 2));
  s.push(...beetles(4, 40, 4.5, 5, 97, 4));
  s.push(...stream('emberSprite', 3, 40, 3.2, 5, 3));
  s.push(...spritePairs(18, 40, 6));
  return sorted(s);
}

/** Section 2: clearing – bellflower vines, matchsticks, one ember cone (elite). */
function forest2(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('bud', 1, 44, 2.4, 5, 2));
  for (let i = 0; i < 7; i++) s.push(...vine(5 + i * 6, 90 + ((i * 83) % 180)));
  s.push(...beetles(4, 44, 5, 5, 131));
  s.push(...stream('matchstick', 2, 44, 2.6, 6, 5));
  s.push(...spritePairs(3, 44, 3, 14));
  s.push(at(16, 'emberCone', 180));
  return sorted(s);
}

/** Section 3: picnic place – dandelions, disposable grills, glass shards. */
function forest3(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('bud', 1, 49, 3, 5, 2));
  for (let i = 0; i < 6; i++) s.push(...vine(6 + i * 8, 100 + ((i * 71) % 160)));
  s.push(...stream('dandelion', 2, 49, 1.7, 5, 3));
  s.push(...stream('matchstick', 3, 49, 2.4, 6, 5));
  s.push(...stream('glassShard', 4, 49, 3.6, 5, 2, 1));
  s.push(...beetles(6, 49, 5.5, 5, 113));
  s.push(at(6, 'grill', 90), at(8, 'grill', 270), at(30, 'grill', 180), at(32, 'grill', 60));
  s.push(...spritePairs(6, 49, 3.2, 16));
  return sorted(s);
}

/** Section 4: deep forest – sunflowers join, everything mixed, two ember cones. */
function forest4(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('bud', 1, 54, 3, 5, 2));
  s.push(...stream('sunflower', 3, 54, 9, 5, 2, 1));
  for (let i = 0; i < 6; i++) s.push(...vine(8 + i * 9, 100 + ((i * 61) % 160)));
  s.push(...stream('dandelion', 2, 54, 2.2, 5, 3));
  s.push(...stream('matchstick', 2, 54, 1.9, 6, 5));
  s.push(...stream('glassShard', 5, 54, 3.2, 5, 2, 2));
  s.push(...beetles(4, 54, 5.5, 5, 89));
  s.push(at(5, 'grill', 270), at(7, 'grill', 90), at(28, 'grill', 90), at(30, 'grill', 270), at(44, 'grill', 180));
  s.push(...spritePairs(5, 54, 2.8, 14));
  s.push(at(16, 'emberCone', 110), at(40, 'emberCone', 250));
  return sorted(s);
}

/** Section 5: fire break – denser mixes, no new enemy; big flower beds as walls with shooters behind them. */
function forest5(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('bud', 1, 54, 3, 5, 2));
  s.push(...stream('sunflower', 3, 54, 8, 5, 2, 2));
  s.push(...stream('dandelion', 2, 54, 2, 5, 3));
  for (let i = 0; i < 5; i++) {
    // a bed of buds across the field, ember sprites right behind it
    const t = 8 + i * 9;
    s.push(...bed(t, 'bud', 6));
    s.push(at(t + 1.4, 'emberSprite', lane(wrap(i * 2, 5), 5)), at(t + 1.4, 'emberSprite', FIELD_W - lane(wrap(i * 2, 5), 5)));
  }
  for (let i = 0; i < 5; i++) s.push(...vine(5 + i * 10, 90 + ((i * 97) % 180)));
  s.push(...stream('matchstick', 2, 54, 1.6, 6, 5));
  s.push(...stream('glassShard', 4, 54, 2.6, 5, 2, 3));
  s.push(...beetles(3, 54, 5, 5, 101));
  s.push(at(4, 'grill', 90), at(6, 'grill', 270), at(22, 'grill', 270), at(24, 'grill', 90), at(40, 'grill', 180), at(42, 'grill', 60));
  s.push(...spritePairs(4, 54, 2.4, 10));
  return sorted(s);
}

const FOREST_BUILDERS = [forest1, forest2, forest3, forest4, forest5];

// ---- Mountains (plan 05 §6)

/** Black-snow V formations across the section. */
function flurries(from: number, to: number, every: number, n: number, seedStep = 97, shrinkFirst = 0): Spawn[] {
  const out: Spawn[] = [];
  for (let i = 0, t = from; t < to; i++, t += every) out.push(...vFormation(t, 60 + ((i * seedStep) % 240), i < shrinkFirst ? 3 : n, 0.2, 24, 'blackSnow'));
  return out;
}

/** A gondola on a cable at height `y`, coming from the left or the right; the cable shows a second earlier. */
const gondola = (t: number, y: number, fromLeft: boolean, kind: EnemyKind = 'gondola'): Spawn => ({ t, kind, x: fromLeft ? 0 : FIELD_W, y });

/** Gondolas every `every` seconds on rotating cable heights around the middle of the field (changed 2026-12-06 from 190 to 330), alternating sides. */
function gondolas(from: number, to: number, every: number, kind: EnemyKind = 'gondola', phase = 0): Spawn[] {
  const heights = [310, 350, 290, 370, 330];
  const out: Spawn[] = [];
  for (let i = 0, t = from; t < to; i++, t += every) out.push(gondola(t, heights[(i + phase) % heights.length], (i + phase) % 2 === 0, kind));
  return out;
}

/** Freeze every `n`th spawn of one of `kinds` in ice, starting with the `offset`th. */
function freeze(spawns: Spawn[], kinds: EnemyKind[], n: number, offset = 0): Spawn[] {
  let i = 0;
  return spawns.map((s) => (kinds.includes(s.kind) && i++ % n === offset ? { ...s, ice: true } : s));
}

/** Section 1: valley station at dawn – black snow, soot snowballs, disposable cups. */
function mountains1(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('snowball', 1, 40, 3.4, 5, 2));
  s.push(...flurries(4, 40, 4.5, 5, 97, 4));
  s.push(...stream('cup', 3, 40, 3.2, 5, 3));
  for (let i = 0, t = 18; t < 40; i++, t += 6) s.push(at(t, 'cup', lane(wrap(i * 2, 5), 5)), at(t, 'cup', FIELD_W - lane(wrap(i * 2, 5), 5)));
  return sorted(s);
}

/** Section 2: ski slope – gondolas on cables, one soot yeti (elite). */
function mountains2(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('snowball', 1, 44, 3, 5, 2));
  s.push(...flurries(4, 44, 4.5, 5, 131));
  s.push(...stream('cup', 2, 44, 2.8, 6, 5));
  s.push(...gondolas(6, 44, 7));
  s.push(gondola(30, 340, false, 'cabin'));
  for (let i = 0, t = 8; t < 44; i++, t += 5.5) s.push(at(t, 'cup', lane(wrap(i * 2, 5), 5)), at(t, 'cup', FIELD_W - lane(wrap(i * 2, 5), 5)));
  s.push(at(16, 'yeti', 180));
  return sorted(s);
}

/** Section 3: snow-cannon slope – snow cannons and the first ice shells. */
function mountains3(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...freeze(stream('snowball', 1, 49, 2.8, 5, 2), ['snowball'], 3, 1));
  s.push(...freeze(flurries(4, 49, 5, 5, 113), ['blackSnow'], 11, 5));
  s.push(...freeze(stream('cup', 2, 49, 2.6, 6, 5), ['cup'], 3));
  s.push(...gondolas(7, 49, 7, 'gondola', 1));
  s.push(gondola(26, 300, true, 'cabin'));
  s.push(at(6, 'cannon', 90), at(8, 'cannon', 270), at(28, 'cannon', 180), at(30, 'cannon', 60));
  for (let i = 0, t = 10; t < 49; i++, t += 5) s.push(at(t, 'cup', lane(wrap(i * 2, 5), 5)), at(t, 'cup', FIELD_W - lane(wrap(i * 2, 5), 5)));
  return sorted(s);
}

/** Section 4: glacier tongue – big snowballs that split, everything mixed, two yetis. */
function mountains4(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...freeze(stream('snowball', 1, 54, 3, 5, 2), ['snowball'], 4, 2));
  s.push(...freeze(stream('snowballBig', 3, 54, 7, 5, 2, 1), ['snowballBig'], 3, 1));
  s.push(...freeze(flurries(4, 54, 5.5, 5, 89), ['blackSnow'], 9, 4));
  s.push(...freeze(stream('cup', 2, 54, 2.3, 6, 5), ['cup'], 3, 1));
  s.push(...gondolas(5, 54, 6.5, 'gondola', 2));
  s.push(gondola(22, 360, false, 'cabin'), gondola(44, 300, true, 'cabin'));
  s.push(at(5, 'cannon', 270), at(7, 'cannon', 90), at(26, 'cannon', 90), at(28, 'cannon', 270), at(44, 'cannon', 180));
  for (let i = 0, t = 6; t < 54; i++, t += 4.5) s.push(at(t, 'cup', lane(wrap(i * 2, 5), 5)), at(t, 'cup', FIELD_W - lane(wrap(i * 2, 5), 5)));
  s.push(at(14, 'yeti', 110), at(38, 'yeti', 250));
  return sorted(s);
}

/** Section 5: summit ridge – denser mixes, gondola cables crossing, many shells, no new enemy. */
function mountains5(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...freeze(stream('snowball', 1, 54, 2.6, 5, 2), ['snowball'], 2, 0));
  s.push(...freeze(stream('snowballBig', 3, 54, 6, 5, 2, 2), ['snowballBig'], 2, 1));
  s.push(...freeze(flurries(3, 54, 5, 5, 101), ['blackSnow'], 7, 3));
  s.push(...freeze(stream('cup', 2, 54, 2, 6, 5), ['cup'], 2, 1));
  // two cables cross each other: one from each side, at different heights
  for (let i = 0, t = 6; t < 54; i++, t += 8) s.push(gondola(t, 290 + (i % 3) * 25, true), gondola(t + 1.5, 370 + (i % 3) * 15, false, i % 2 ? 'cabin' : 'gondola'));
  s.push(at(4, 'cannon', 90), at(6, 'cannon', 270), at(22, 'cannon', 270), at(24, 'cannon', 90), at(40, 'cannon', 180), at(42, 'cannon', 60));
  for (let i = 0, t = 4; t < 54; i++, t += 4) s.push(at(t, 'cup', lane(wrap(i * 2, 5), 5)), at(t, 'cup', FIELD_W - lane(wrap(i * 2, 5), 5)));
  s.push(at(20, 'yeti', 180));
  return sorted(s);
}

const MOUNTAIN_BUILDERS = [mountains1, mountains2, mountains3, mountains4, mountains5];


// ---- Ocean (plan 06 §5): animals make up about a third of the spawns in section 1 and a quarter later on.

/** Microplastic V formations across the section. */
function shards(from: number, to: number, every: number, n: number, seedStep = 97, shrinkFirst = 0): Spawn[] {
  const out: Spawn[] = [];
  for (let i = 0, t = from; t < to; i++, t += every) out.push(...vFormation(t, 60 + ((i * seedStep) % 240), i < shrinkFirst ? 3 : n, 0.2, 24, 'microplastic'));
  return out;
}

/** Jelly bags on mirrored lanes every `every` seconds, a third in the middle later on. */
function bagPairs(from: number, to: number, every: number, middleFrom = Infinity): Spawn[] {
  const out: Spawn[] = [];
  for (let i = 0, t = from; t < to; i++, t += every) {
    const x = lane(wrap(i * 2, 5), 5);
    out.push(at(t, 'jellyBag', x), at(t, 'jellyBag', FIELD_W - x));
    if (t >= middleFrom) out.push(at(t + 1.2, 'jellyBag', 180));
  }
  return out;
}

/** A ghost net: the dolphin swims in the middle of a wide fence. */
const net = (t: number, x: number): Spawn[] => [at(t, 'dolphin', x)];

/** Section 1: surf off the coast – microplastics, oil slicks, jelly bags, fish in rings. */
function ocean1(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('fish', 1, 40, 1.4, 5, 2));
  s.push(...stream('oilSlick', 1, 40, 3.6, 5, 2, 1));
  s.push(...shards(4, 40, 4.5, 5, 97, 4));
  s.push(...stream('jellyBag', 3, 40, 3.4, 5, 3));
  s.push(...bagPairs(18, 40, 6));
  return sorted(s);
}

/** Section 2: open sea – toxic drums, gulls with bags, one plastic islet (elite). */
function ocean2(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('fish', 1, 44, 2.6, 5, 2));
  s.push(...stream('gull', 2, 44, 3.2, 6, 5));
  s.push(...stream('oilSlick', 1, 44, 3.2, 5, 3, 2));
  s.push(...shards(4, 44, 5, 5, 131));
  s.push(...stream('toxicDrum', 3, 44, 3.4, 5, 2));
  s.push(...stream('jellyBag', 2, 44, 2.8, 6, 5));
  s.push(...bagPairs(8, 44, 5.5));
  s.push(at(16, 'plasticIslet', 180));
  return sorted(s);
}

/** Section 3: oil field – oil rigs and the first turtles in nets. */
function ocean3(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('fish', 1, 49, 3.2, 5, 2));
  s.push(...stream('gull', 2, 49, 4, 6, 5));
  for (let i = 0; i < 5; i++) s.push(at(6 + i * 9, 'turtle', 80 + ((i * 97) % 200)));
  s.push(...stream('oilSlick', 1, 49, 3, 5, 3, 1));
  s.push(...stream('toxicDrum', 3, 49, 3.6, 5, 2, 1));
  s.push(...shards(6, 49, 5.5, 5, 113));
  s.push(...stream('jellyBag', 2, 49, 2.8, 6, 5));
  s.push(at(6, 'oilRig', 90), at(8, 'oilRig', 270), at(30, 'oilRig', 180), at(32, 'oilRig', 60));
  s.push(...bagPairs(10, 49, 5));
  return sorted(s);
}

/** Section 4: edge of the maelstrom – dolphins in ghost nets, everything mixed, two plastic islets; the current turns. */
function ocean4(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('fish', 1, 54, 3.6, 5, 2));
  s.push(...stream('gull', 2, 54, 4.5, 6, 5));
  for (let i = 0; i < 4; i++) s.push(at(7 + i * 12, 'turtle', 90 + ((i * 89) % 180)));
  for (let i = 0; i < 4; i++) s.push(...net(10 + i * 12, 100 + ((i * 83) % 160)));
  s.push(...stream('oilSlick', 1, 54, 2.8, 5, 3, 2));
  s.push(...stream('toxicDrum', 3, 54, 3.2, 5, 2));
  s.push(...shards(4, 54, 5.5, 5, 89));
  s.push(...stream('jellyBag', 2, 54, 2.4, 6, 5));
  s.push(at(5, 'oilRig', 270), at(7, 'oilRig', 90), at(28, 'oilRig', 90), at(30, 'oilRig', 270), at(44, 'oilRig', 180));
  s.push(...bagPairs(8, 54, 4.6));
  s.push(at(16, 'plasticIslet', 110), at(40, 'plasticIslet', 250));
  return sorted(s);
}

/** Section 5: storm – denser mixes, no new enemy. */
function ocean5(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('fish', 1, 54, 3.4, 5, 2));
  s.push(...stream('gull', 2, 54, 4, 6, 5));
  for (let i = 0; i < 4; i++) s.push(at(8 + i * 12, 'turtle', 80 + ((i * 101) % 200)));
  for (let i = 0; i < 3; i++) s.push(...net(12 + i * 14, 110 + ((i * 97) % 140)));
  s.push(...stream('oilSlick', 1, 54, 2.4, 5, 3, 1));
  s.push(...stream('toxicDrum', 2, 54, 2.8, 5, 2, 2));
  s.push(...shards(3, 54, 5, 5, 101));
  s.push(...stream('jellyBag', 2, 54, 2, 6, 5));
  s.push(at(4, 'oilRig', 90), at(6, 'oilRig', 270), at(22, 'oilRig', 270), at(24, 'oilRig', 90), at(40, 'oilRig', 180), at(42, 'oilRig', 60));
  s.push(...bagPairs(4, 54, 4));
  s.push(at(20, 'plasticIslet', 180));
  return sorted(s);
}

const OCEAN_BUILDERS = [ocean1, ocean2, ocean3, ocean4, ocean5];

// ---- Open-pit mine (plan 07 §6): coal lumps are flung up in volleys of 4 to 6 that fan out.

/** A volley of `n` coal lumps flung up from around `x`, fanning out. */
function volley(t: number, x: number, n: number): Spawn[] {
  return Array.from({ length: n }, (_, i) => ({ t: t + i * 0.08, kind: 'coalLump' as const, x: Math.min(FIELD_W - 20, Math.max(20, x + (i - (n - 1) / 2) * 14)), vx: (i - (n - 1) / 2) * 38 }));
}

/** Volleys across the section. */
function volleys(from: number, to: number, every: number, n: number, seedStep = 97, shrinkFirst = 0): Spawn[] {
  const out: Spawn[] = [];
  for (let i = 0, t = from; t < to; i++, t += every) out.push(...volley(t, 60 + ((i * seedStep) % 240), i < shrinkFirst ? 4 : n));
  return out;
}

/** Ember briquettes on mirrored lanes every `every` seconds, a third in the middle later on. */
function briquettes(from: number, to: number, every: number, middleFrom = Infinity): Spawn[] {
  const out: Spawn[] = [];
  for (let i = 0, t = from; t < to; i++, t += every) {
    const x = lane(wrap(i * 2, 5), 5);
    out.push(at(t, 'briquette', x), at(t, 'briquette', FIELD_W - x));
    if (t >= middleFrom) out.push(at(t + 1.2, 'briquette', 180));
  }
  return out;
}

/** A conveyor belt that starts on the left or the right terrace at height `y` (`x` is the side). */
const belt = (t: number, y: number, fromLeft: boolean): Spawn => ({ t, kind: 'conveyor', x: fromLeft ? 0 : FIELD_W, y });

/** Blast charges laid on the terraces at the given heights, `every` seconds apart. */
function charges(from: number, to: number, every: number, phase = 0): Spawn[] {
  const heights = [230, 300, 360, 260, 330];
  const out: Spawn[] = [];
  for (let i = 0, t = from; t < to; i++, t += every) out.push({ t, kind: 'blastCharge', x: lane(wrap(i * 2 + phase, 5), 5), y: heights[(i + phase) % heights.length] });
  return out;
}

/** Section 1: the rim at dawn – coal lumps, dust plumes, ember briquettes; no gusts yet. */
function mine1(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('dustPlume', 1, 40, 3.2, 5, 2));
  s.push(...volleys(4, 40, 4.5, 5, 97, 4));
  s.push(...stream('briquette', 3, 40, 3.2, 5, 3));
  s.push(...briquettes(18, 40, 6));
  return sorted(s);
}

/** Section 2: upper terraces – dump trucks, the first gusts, one smouldering seam (elite). */
function mine2(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('dustPlume', 1, 44, 3, 5, 2));
  s.push(...volleys(4, 44, 5, 5, 131));
  s.push(...stream('briquette', 2, 44, 2.8, 6, 5));
  s.push(at(8, 'dumpTruck', 80), at(26, 'dumpTruck', 280));
  s.push(...briquettes(8, 44, 5.5));
  s.push(at(16, 'smoulderingSeam', 180));
  return sorted(s);
}

/** Section 3: conveyor slope – blast charges and conveyor belts. */
function mine3(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('dustPlume', 1, 49, 3.2, 5, 2));
  s.push(...volleys(6, 49, 5.5, 5, 113));
  s.push(...stream('briquette', 2, 49, 2.8, 6, 5));
  s.push(...charges(5, 49, 4.5));
  s.push(belt(6, 200, true), belt(24, 230, false), belt(38, 210, true));
  s.push(at(8, 'dumpTruck', 270), at(30, 'dumpTruck', 90));
  s.push(...briquettes(10, 49, 5));
  return sorted(s);
}

/** Section 4: deep pit – everything mixed, more gusts, two seams. */
function mine4(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('dustPlume', 1, 54, 2.8, 5, 2));
  s.push(...volleys(4, 54, 5, 6, 89));
  s.push(...stream('briquette', 2, 54, 2.4, 6, 5));
  s.push(...charges(5, 54, 4, 1));
  s.push(belt(6, 190, false), belt(26, 220, true), belt(44, 200, false));
  s.push(at(5, 'dumpTruck', 90), at(28, 'dumpTruck', 270), at(44, 'dumpTruck', 180));
  s.push(...briquettes(8, 54, 4.6));
  s.push(at(16, 'smoulderingSeam', 110), at(40, 'smoulderingSeam', 250));
  return sorted(s);
}

/** Section 5: the coal seam – denser mixes, belts crossing each other, no new enemy. */
function mine5(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('dustPlume', 1, 54, 2.4, 5, 2));
  s.push(...volleys(3, 54, 4.6, 6, 101));
  s.push(...stream('briquette', 2, 54, 2, 6, 5));
  s.push(...charges(4, 54, 3.6, 2));
  // two belts cross each other: one from each side, at different heights
  for (let i = 0, t = 6; t < 54; i++, t += 14) s.push(belt(t, 190 + (i % 2) * 40, true), belt(t + 1.5, 230 - (i % 2) * 30, false));
  s.push(at(4, 'dumpTruck', 90), at(24, 'dumpTruck', 270), at(40, 'dumpTruck', 180));
  s.push(...briquettes(4, 54, 4));
  s.push(at(20, 'smoulderingSeam', 180));
  return sorted(s);
}

const MINE_BUILDERS = [mine1, mine2, mine3, mine4, mine5];

// ---- Starry night (plan 08 §6): moths come with the sim (every second lamp of the hosts), stars with the marked lamps.

/** Show drone V formations across the section. */
function drones(from: number, to: number, every: number, n: number, seedStep = 97, shrinkFirst = 0): Spawn[] {
  const out: Spawn[] = [];
  for (let i = 0, t = from; t < to; i++, t += every) out.push(...vFormation(t, 60 + ((i * seedStep) % 240), i < shrinkFirst ? 3 : n, 0.2, 24, 'showDrone'));
  return out;
}

/** Ad drones on mirrored lanes every `every` seconds, a third in the middle later on. */
function adPairs(from: number, to: number, every: number, middleFrom = Infinity): Spawn[] {
  const out: Spawn[] = [];
  for (let i = 0, t = from; t < to; i++, t += every) {
    const x = lane(wrap(i * 2, 5), 5);
    out.push(at(t, 'adDrone', x), at(t, 'adDrone', FIELD_W - x));
    if (t >= middleFrom) out.push(at(t + 1.2, 'adDrone', 180));
  }
  return out;
}

/** Kinds whose lamps can carry a star glint (the swarm of show drones cannot). */
const STAR_KINDS: EnemyKind[] = ['skyLantern', 'adDrone', 'flashCamera', 'skyBeamer', 'mirrorBall'];

/** Mark `n` evenly spaced lamps of a section with a star glint: the section's constellation (5 stars) is a small optional goal. */
function markStars(spawns: Spawn[], n = 5): Spawn[] {
  const cands = spawns.filter((s) => STAR_KINDS.includes(s.kind) && s.kind !== 'mirrorBall');
  for (let i = 0; i < n && cands.length > 0; i++) cands[Math.floor(((i + 0.5) * cands.length) / n)].star = true;
  return spawns;
}

/** Section 1: village square – show drones, sky lanterns, ad drones; moths; the Little Dipper. */
function night1(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('skyLantern', 1, 40, 3.2, 5, 2));
  s.push(...drones(4, 40, 4.5, 5, 97, 4));
  s.push(...stream('adDrone', 3, 40, 3.2, 5, 3));
  s.push(...adPairs(18, 40, 6));
  return sorted(markStars(s));
}

/** Section 2: main road with billboards – flash cameras, searchlights, one mirror ball (elite). */
function night2(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('skyLantern', 1, 44, 3, 5, 2));
  s.push(...drones(4, 44, 5, 5, 131));
  s.push(...stream('adDrone', 2, 44, 2.8, 6, 5));
  s.push(...stream('flashCamera', 3, 44, 3.6, 5, 2, 1));
  s.push(at(6, 'skyBeamer', 90), at(26, 'skyBeamer', 270));
  s.push(...adPairs(8, 44, 5.5));
  s.push(at(16, 'mirrorBall', 180));
  return sorted(markStars(s));
}

/** Section 3: football ground – floodlight masts are scenery; more searchlights, moths around them. */
function night3(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('skyLantern', 1, 49, 3.2, 5, 2));
  s.push(...drones(6, 49, 5.5, 5, 113));
  s.push(...stream('adDrone', 2, 49, 2.8, 6, 5));
  s.push(...stream('flashCamera', 3, 49, 3.2, 5, 2, 2));
  s.push(at(5, 'skyBeamer', 80), at(8, 'skyBeamer', 280), at(30, 'skyBeamer', 180));
  s.push(...adPairs(10, 49, 5));
  return sorted(markStars(s));
}

/** Section 4: hill below the observatory – everything mixed, two mirror balls, two searchlights at once. */
function night4(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('skyLantern', 1, 54, 2.8, 5, 2));
  s.push(...drones(4, 54, 5, 5, 89));
  s.push(...stream('adDrone', 2, 54, 2.4, 6, 5));
  s.push(...stream('flashCamera', 3, 54, 3, 5, 2));
  s.push(at(5, 'skyBeamer', 90), at(5.5, 'skyBeamer', 270), at(28, 'skyBeamer', 270), at(28.5, 'skyBeamer', 90), at(44, 'skyBeamer', 180));
  s.push(...adPairs(8, 54, 4.6));
  s.push(at(16, 'mirrorBall', 110), at(40, 'mirrorBall', 250));
  return sorted(markStars(s));
}

/** Section 5: observatory – denser mixes, no new enemy. */
function night5(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('skyLantern', 1, 54, 2.4, 5, 2));
  s.push(...drones(3, 54, 4.6, 5, 101));
  s.push(...stream('adDrone', 2, 54, 2, 6, 5));
  s.push(...stream('flashCamera', 3, 54, 2.6, 5, 2, 1));
  s.push(at(4, 'skyBeamer', 90), at(6, 'skyBeamer', 270), at(22, 'skyBeamer', 270), at(24, 'skyBeamer', 90), at(40, 'skyBeamer', 180));
  s.push(...adPairs(4, 54, 4));
  s.push(at(20, 'mirrorBall', 180));
  return sorted(markStars(s));
}

const NIGHT_BUILDERS = [night1, night2, night3, night4, night5];

// ---- Prairie (plan 11 §6): the dust fronts come with the sim (none in section 1).

/** A loose group of chaff swirls (5–7) around `centre`, drifting up in a slow wave. */
function swarm(t: number, centre: number, n: number): Spawn[] {
  const out: Spawn[] = [];
  for (let i = 0; i < n; i++) out.push({ t: t + (i % 3) * 0.25 + Math.floor(i / 3) * 0.35, kind: 'chaffSwirl', x: Math.min(FIELD_W - 20, Math.max(20, centre + ((i * 37) % 90) - 45)) });
  return out;
}
/** Chaff swarms every `every` seconds, the first `small` of them only 5 strong. */
function swarms(from: number, to: number, every: number, seedStep = 97, small = 0): Spawn[] {
  const out: Spawn[] = [];
  for (let i = 0, t = from; t < to; i++, t += every) out.push(...swarm(t, 70 + ((i * seedStep) % 220), i < small ? 5 : 6 + (i % 2)));
  return out;
}
/** A crop duster crossing at height `y` from the left (or right). */
const duster = (t: number, y: number, fromLeft: boolean): Spawn => ({ t, kind: 'cropDuster', x: fromLeft ? 0 : FIELD_W, y });
/** Stubble fires on the field rows, `every` seconds apart. */
function fires(from: number, to: number, every: number, phase = 0): Spawn[] {
  const rows = [500, 482, 512, 490, 506];
  const out: Spawn[] = [];
  for (let i = 0, t = from; t < to; i++, t += every) out.push({ t, kind: 'stubbleFire', x: lane(wrap(i * 3 + phase, 6), 6), y: rows[(i + phase) % rows.length] });
  return out;
}

/** Section 1: morning over the fields – chaff swirls, fertiliser sacks, spray cans; no dust fronts yet. */
function prairie1(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('fertiliserSack', 1, 40, 3.2, 5, 2));
  s.push(...swarms(4, 40, 4.5, 97, 4));
  s.push(...stream('sprayCan', 3, 40, 3.2, 5, 3));
  return sorted(s);
}

/** Section 2: the rows – field sprayers, crop dusters, the first dust fronts, one pivot arm (elite). */
function prairie2(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('fertiliserSack', 1, 44, 3, 5, 2));
  s.push(...swarms(4, 44, 5, 131));
  s.push(...stream('sprayCan', 2, 44, 2.8, 6, 5));
  s.push(at(8, 'fieldSprayer', 80), at(28, 'fieldSprayer', 280));
  s.push(duster(12, 230, true), duster(34, 270, false));
  s.push(at(18, 'pivotArm', 180));
  return sorted(s);
}

/** Section 3: midday haze – stubble fires. */
function prairie3(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('fertiliserSack', 1, 49, 3.2, 5, 2));
  s.push(...swarms(6, 49, 5.5, 113));
  s.push(...stream('sprayCan', 2, 49, 2.8, 6, 5));
  s.push(...fires(5, 49, 4.2));
  s.push(at(8, 'fieldSprayer', 270), at(30, 'fieldSprayer', 90));
  s.push(duster(16, 250, false), duster(38, 220, true));
  return sorted(s);
}

/** Section 4: dust storm – everything mixed, fronts more often, two pivot arms. */
function prairie4(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('fertiliserSack', 1, 54, 2.8, 5, 2));
  s.push(...swarms(4, 54, 5, 89));
  s.push(...stream('sprayCan', 2, 54, 2.4, 6, 5));
  s.push(...fires(5, 54, 4, 1));
  s.push(at(5, 'fieldSprayer', 90), at(28, 'fieldSprayer', 270), at(44, 'fieldSprayer', 180));
  s.push(duster(10, 240, true), duster(30, 260, false), duster(46, 230, true));
  s.push(at(16, 'pivotArm', 110), at(40, 'pivotArm', 250));
  return sorted(s);
}

/** Section 5: harvest – denser mixes, two crop dusters crossing each other, no new enemy. */
function prairie5(): Spawn[] {
  const s: Spawn[] = [];
  s.push(...stream('fertiliserSack', 1, 54, 2.4, 5, 2));
  s.push(...swarms(3, 54, 4.6, 101));
  s.push(...stream('sprayCan', 2, 54, 2, 6, 5));
  s.push(...fires(4, 54, 3.6, 2));
  for (let i = 0, t = 8; t < 54; i++, t += 14) s.push(duster(t, 220 + (i % 2) * 40, true), duster(t + 1.5, 270 - (i % 2) * 30, false));
  s.push(at(4, 'fieldSprayer', 90), at(24, 'fieldSprayer', 270), at(40, 'fieldSprayer', 180));
  s.push(at(20, 'pivotArm', 180));
  return sorted(s);
}

const PRAIRIE_BUILDERS = [prairie1, prairie2, prairie3, prairie4, prairie5];

/** The wave script of section `n` (1 to 5) of a campaign. */
/** A small enemy for "Schwer"'s extra ones: a plain flyer of up to 30 hit points – no flower, animal, elite, ground unit, cable car or fuse. */
export function isSmall(kind: EnemyKind): boolean {
  const d = ENEMY_DEFS[kind];
  return d.hp > 0 && d.hp <= 30 && !d.flower && !d.ground && !d.elite && !d.fuse && !d.cable && !d.belt && !d.ballistic && !d.points && !d.splits;
}

/** A normal enemy for "Schwer"'s extra ones: any regular enemy that is not a small one – burst charges, splitting sacks
 * and the sturdier flyers included; no flower, elite, ground unit, cable car, conveyor, flung coal lump or enemy with
 * its own score. */
export function isNormal(kind: EnemyKind): boolean {
  const d = ENEMY_DEFS[kind];
  return d.hp > 0 && !d.hard && !isSmall(kind) && !d.flower && !d.ground && !d.elite && !d.cable && !d.belt && !d.ballistic && !d.points;
}

/** "Schwer": every `HARD.extraEvery`th small enemy and `HARD.normalExtra` of the normal ones (spread evenly, rounded)
 * bring a second one, a moment later and from the other side of the field. */
export function withExtras(spawns: Spawn[]): Spawn[] {
  const out: Spawn[] = [];
  let small = 0, normal = 0, normalAdded = 0;
  for (const s of spawns) {
    out.push(s);
    let extra = false;
    if (isSmall(s.kind)) extra = ++small % HARD.extraEvery === 0;
    else if (isNormal(s.kind)) {
      const due = Math.round(++normal * HARD.normalExtra);
      extra = due > normalAdded;
      if (extra) normalAdded = due;
    }
    if (!extra) continue;
    // mirrored; near the middle the mirror would land on the first one, so it moves aside
    let x = FIELD_W - s.x;
    if (Math.abs(x - s.x) < 60) x = s.x < FIELD_W / 2 ? s.x + 60 : s.x - 60;
    out.push({ t: s.t + HARD.extraDelay, kind: s.kind, x, extra: true, ...(s.ice ? { ice: true } : {}) });
  }
  return out.sort((a, b) => a.t - b.t);
}

/**
 * When the hard-only enemies come (plan 15), as shares of the wave's length: A from wave 2 on (twice in wave 5), B from
 * wave 4 on. Each takes the place of the extra normal enemy (else the extra one) nearest that moment, so a wave on
 * "Schwer" brings no more enemies than before.
 */
export const HARD_FOE_AT: [number[], number[]][] = [[[], []], [[0.35], []], [[0.35], []], [[0.3], [0.58]], [[0.22, 0.72], [0.48]]];
/** The same on "Extrem" (owner, 2027-01-02): both from wave 1 on; waves 4 and 5 as on "Schwer". */
export const EXTREME_FOE_AT: typeof HARD_FOE_AT = [[[0.35], [0.68]], [[0.35], [0.65]], [[0.35], [0.62]], HARD_FOE_AT[3], HARD_FOE_AT[4]];

export function withHardFoes(spawns: Spawn[], n: number, campaign: CampaignId, extreme = false): Spawn[] {
  const i = Math.min(Math.max(n, 1), SECTION_COUNT) - 1;
  const len = SECTION_LENGTHS[i];
  const out = [...spawns];
  (extreme ? EXTREME_FOE_AT : HARD_FOE_AT)[i].forEach((shares, ab) => {
    const kind = HARD_FOES[campaign][ab];
    for (const [j, share] of shares.entries()) {
      const t = share * len;
      // the extra enemy nearest that moment gives way: a normal one if there is one, else a small one
      const pick = (normal: boolean) => out.reduce<number>((best, s, k) => (s.extra && isNormal(s.kind) === normal && (best < 0 || Math.abs(s.t - t) < Math.abs(out[best].t - t)) ? k : best), -1);
      const k = pick(true) >= 0 ? pick(true) : pick(false);
      if (k >= 0) out.splice(k, 1);
      // ground objects alternate sides, the rest come in a little off the middle
      const x = ENEMY_DEFS[kind].ground ? (j + ab) % 2 === 0 ? 96 : FIELD_W - 96 : (j + ab) % 2 === 0 ? 130 : FIELD_W - 130;
      // an anchored one (sea mine, the minecart's switch box) gets the height it rises to
      const y = kind === 'seaMine' ? 300 + ((j * 67 + i * 31) % 100) : kind === 'minecart' ? 440 : undefined;
      out.push({ t, kind, x, ...(y !== undefined ? { y } : {}) });
    }
  });
  return out.sort((a, b) => a.t - b.t);
}

/** "Schwer": some of a campaign's enemies come as other ones (`HARD_SWAP`), at the same moment and place. */
export function swapShooters(spawns: Spawn[], n: number, campaign: CampaignId): Spawn[] {
  const swap = HARD_SWAP[campaign];
  if (!swap) return spawns;
  const i = Math.min(Math.max(n, 1), SECTION_COUNT) - 1;
  let own = 0, swapped = 0;
  return spawns.map((s) => {
    if (s.kind !== swap.from) return s;
    if (s.extra) return { ...s, kind: swap.extraTo };
    return ++own % swap.every === 0 ? { ...s, kind: swap.to[i][swapped++ % swap.to[i].length] } : s;
  });
}

/** A small enemy that never fires: what "Extrem"'s crowd is made of. */
export const isHarmlessSmall = (kind: EnemyKind): boolean => isSmall(kind) && !ENEMY_DEFS[kind].pattern;
/** The crowd's kinds per campaign, for the groups at its boss and mid-bosses. */
export const CROWD: Record<CampaignId, EnemyKind[]> = {
  city: ['sootFlake', 'plasticBag', 'smogPuff'],
  forest: ['barkBeetle'],
  mountains: ['blackSnow', 'snowball'],
  ocean: ['microplastic', 'oilSlick'],
  mine: ['dustPlume'],
  night: ['showDrone', 'skyLantern'],
  prairie: ['chaffSwirl'],
};

/** "Extrem": `EXTREME.crowd` (in waves 1 and 2 `early`) more of every small enemy that never fires, a little later and spread over the whole width. */
export function withCrowd(spawns: Spawn[], n = 3): Spawn[] {
  const out = [...spawns];
  let due = 0, k = 0;
  for (const s of spawns) {
    if (!isHarmlessSmall(s.kind)) continue;
    for (due += n <= 2 ? EXTREME.early : EXTREME.crowd; due >= 1; due--) {
      k++;
      out.push({ t: s.t + 0.3 + (k % 5) * 0.25, kind: s.kind, x: 24 + ((s.x + 97 * k) % (FIELD_W - 48)), crowd: true });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

/** The enemies of wave `n`; `tour`: the world tour's worlds with the extra enemies of "Schwer"; `extreme` ("Schwer" too): with the crowd of "Extrem". */
export function buildSection(n: number, campaign: CampaignId = 'city', hard = false, tour = false, extreme = false): Spawn[] {
  const spawns = scriptOf(n, campaign);
  if (!hard) return spawns;
  const i = Math.min(Math.max(n, 1), SECTION_COUNT) - 1;
  const all = withHardFoes(withExtras(spawns), n, campaign, extreme);
  const own = tour && HARD_SWAP[campaign]?.hardOnly ? all : swapShooters(all, n, campaign);
  return (extreme ? withCrowd(own, n) : own).filter((s) => s.t < SECTION_LENGTHS[i] - SPAWN_STOP);
}

function scriptOf(n: number, campaign: CampaignId): Spawn[] {
  const i = Math.min(Math.max(n, 1), SECTION_COUNT) - 1;
  if (campaign === 'prairie') return PRAIRIE_BUILDERS[i]().filter((s) => s.t < SECTION_LENGTHS[i] - SPAWN_STOP);
  if (campaign === 'night') return NIGHT_BUILDERS[i]().filter((s) => s.t < SECTION_LENGTHS[i] - SPAWN_STOP);
  if (campaign === 'mine') return MINE_BUILDERS[i]().filter((s) => s.t < SECTION_LENGTHS[i] - SPAWN_STOP);
  if (campaign === 'ocean') return OCEAN_BUILDERS[i]().filter((s) => s.t < SECTION_LENGTHS[i] - SPAWN_STOP);
  if (campaign === 'mountains') return MOUNTAIN_BUILDERS[i]().filter((s) => s.t < SECTION_LENGTHS[i] - SPAWN_STOP);
  if (campaign === 'forest') return FOREST_BUILDERS[i]().filter((s) => s.t < SECTION_LENGTHS[i] - SPAWN_STOP);
  const spawns = BUILDERS[i]();
  return thin(spawns, CITY_THIN[i]).filter((s) => s.t < SECTION_LENGTHS[i] - SPAWN_STOP);
}


