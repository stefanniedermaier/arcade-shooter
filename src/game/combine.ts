import { addDustFront } from './dust';
import { ENEMY_DEFS, ENEMY_SHOT_SCALE } from './enemies';
import { FIELD_W } from './field';
import { fan, shoot } from './shots';
import { makeEnemy, nearCloud } from './spawn';
import { zoneChain } from './zones';
import type { Boss, BossPart, BossZone, World } from './sim';

/**
 * The Giant Combine (plan 11 §7): a combine harvester as wide as the field, seen from the front, in the crop at the
 * bottom. Three parts with their own hit points, in a fixed order: the reel (two halves of 2000) throws rows of straw
 * bales; the unloading auger (4000), folded until the reel is down, sweeps a stream of grain with gaps across the field; the
 * threshing drum (4000), behind a flap until the auger is down, blows dust fronts in front of itself and rings of chaff.
 */
export const COMB_HP = [2000, 2000, 4000, 4000];
export const COMBINE_HP = COMB_HP.reduce((a, b) => a + b, 0);
export const COMBINE_MARKS = [2 / 3, 1 / 3];
/** The header's line (the reel sits just above it); the machine's centre rolls this far either way. */
export const COMB_Y = 548;
export const COMB_ROLL = 24;

export type CombPartId = 'reelL' | 'reelR' | 'auger' | 'drum';
export interface CombPart extends BossPart {
  id: CombPartId;
  dx: number;
  dy: number;
}
export interface CombineState {
  parts: CombPart[];
  /** Phase 1: seconds to the next row of bales, the gap of the next row (shown for BALE_TELE s before) and the chaff timer. */
  baleCd: number;
  gap: number | null;
  chaffCd: number;
  /** Phase 2: the auger's angle (radians, pointing up), its sweep direction, the pause left at an end, the next grain, the time in its pour-and-gap cycle and the next crop duster. */
  angle: number;
  dir: number;
  pause: number;
  grainCd: number;
  pour: number;
  dusterCd: number;
  /** Phase 3: seconds to the next dust front (the chute puffs for CHUTE_TELE s before it) and to the next ring of chaff. */
  dustCd: number;
  puff: number;
  ringCd: number;
  /** The reel's turn (drawn). */
  spin: number;
}

/** Offsets of the parts from the machine's centre at (x, COMB_Y); the auger's zone moves with its angle. */
const PARTS: { id: CombPartId; dx: number; dy: number; r: number }[] = [
  { id: 'reelL', dx: -80, dy: -22, r: 30 },
  { id: 'reelR', dx: 80, dy: -22, r: 30 },
  { id: 'auger', dx: 86, dy: -130, r: 22 },
  { id: 'drum', dx: 0, dy: -60, r: 28 },
];
/** The auger's foot on the body, its length, and its sweep: from AUGER_FROM to AUGER_TO (radians, both pointing up). */
export const AUGER_FOOT = { dx: 70, dy: -100 };
export const AUGER_LEN = 120;
export const AUGER_FROM = -Math.PI * 0.86;
export const AUGER_TO = -Math.PI * 0.18;
/** Folded, the auger stands up along the body's right side. */
export const AUGER_FOLDED = -Math.PI * 0.46;
export const AUGER_SWEEP = 5;
export const AUGER_PAUSE = 0.6;
export const GRAIN_EVERY = 0.1;
export const GRAIN_SPEED = 120;
/** The stream pours for GRAIN_POUR s, then stops for GRAIN_GAP s (owner, 2026-12-26): the gap, about two clouds wide, drifts
 * across the field. Without it the grains came closer together than a cloud and the sweep closed the whole upper field. */
export const GRAIN_POUR = 1;
export const GRAIN_GAP = 0.4;
export const DUSTER_EVERY = 8;
/** Phase 1: a row of 5 bales every 2.5 s, its gap shown 0.5 s ahead; chaff of 3 aimed shots in between. */
export const BALE_EVERY = 2.5;
export const BALE_TELE = 0.5;
export const BALE_SLOTS = 6;
export const BALE_HP = 40;
/** Phase 3: a dust front every 6 s (4 s from a sixth of the health on), announced 0.6 s; it rises slowly in front of the drum. */
export const DUST_EVERY = 6;
export const DUST_EVERY_HOT = 4;
export const CHUTE_TELE = 0.6;
export const DRUM_DUST_SPEED = 28;
export const RING_EVERY = 2.2;
export const RING_EVERY_HOT = 1.6;
/**
 * Phase 3 since 2026-12-28 (owner: harmless, also on "Schwer" – the rings never aim): the drum also throws fans of chaff
 * at the cloud, and once it runs hot the header throws rows of bales with a gap again, right through the dust.
 */
export const DRUM_CHAFF = {
  normal: { every: 2.8, everyHot: 2.2, n: 3, arc: 0.4 },
  hard: { every: 2.2, everyHot: 1.6, n: 5, arc: 0.7 },
};
export const CHAFF_SPEED = 105;
export const BALE_EVERY_HOT = 5;

export function createCombine(): Boss {
  const x = FIELD_W / 2;
  const parts: CombPart[] = PARTS.map((p, i) => ({ id: p.id, dx: p.dx, dy: p.dy, x: x + p.dx, y: COMB_Y + p.dy, r: p.r, hp: COMB_HP[i], maxHp: COMB_HP[i] }));
  const core: BossPart = { x, y: COMB_Y - 60, r: 28, hp: COMBINE_HP, maxHp: COMBINE_HP };
  return {
    kind: 'combine', x, t: 0, phase: 0, core, pipesOut: false, drones: [], fanCd: 0, pipeCd: 0, pipeTurn: 0, wallCd: 0, wallGap: 0, spiralCd: 0, spiralAngle: 0, round: 0, roundT: 0,
    comb: { parts, baleCd: 1.5, gap: null, chaffCd: 2.6, angle: AUGER_FOLDED, dir: 1, pause: 1, grainCd: 0, pour: 0, dusterCd: 3, dustCd: 1.5, puff: 0, ringCd: 2, spin: 0 },
  };
}

export const combPart = (b: Boss, id: CombPartId): CombPart => b.comb!.parts.find((p) => p.id === id)!;
export const reelDown = (b: Boss) => combPart(b, 'reelL').hp <= 0 && combPart(b, 'reelR').hp <= 0;
/** Fixed order: the auger is folded until the reel is down, the flap closed until the auger is down. */
export const augerLocked = (b: Boss) => !reelDown(b);
export const drumLocked = (b: Boss) => combPart(b, 'auger').hp > 0;
/** The phase from the parts: 0 reel, 1 auger, 2 drum. */
export const combPhase = (b: Boss) => (!reelDown(b) ? 0 : drumLocked(b) ? 1 : 2);

/** Where the auger's spout is now. */
export function augerTip(b: Boss): { x: number; y: number } {
  const a = b.comb!.angle;
  return { x: b.x + AUGER_FOOT.dx + Math.cos(a) * AUGER_LEN, y: COMB_Y + AUGER_FOOT.dy + Math.sin(a) * AUGER_LEN };
}

export function syncCombine(b: Boss): void {
  b.core.hp = b.comb!.parts.reduce((sum, p) => sum + Math.max(0, p.hp), 0);
}

/** The reel halves are drawn REEL_HALF wide and REEL_THICK high around their part; the auger's tube from AUGER_ZONE[0] to
 * AUGER_ZONE[1] along its length, AUGER_THICK thick. Both are rows of circles (2026-12-15; were one circle each: r 30 in
 * the middle of a half, r 22 on the auger's outer part). */
export const REEL_HALF = 164;
export const REEL_THICK = 38;
export const AUGER_ZONE = [22, 122];
export const AUGER_THICK = 22;

export function combineZones(b: Boss): BossZone[] {
  const c = b.comb!;
  return c.parts
    .filter((p) => p.hp > 0 && !(p.id === 'auger' && augerLocked(b)) && !(p.id === 'drum' && drumLocked(b)))
    .flatMap((p) => {
      if (p.id === 'reelL' || p.id === 'reelR') {
        const r = REEL_THICK / 2;
        const half = REEL_HALF / 2 - r;
        return zoneChain(p, p.x - half, p.y, p.x + half, p.y, r, 5);
      }
      if (p.id === 'auger') {
        const fx = b.x + AUGER_FOOT.dx;
        const fy = COMB_Y + AUGER_FOOT.dy;
        const [from, to] = AUGER_ZONE;
        const cos = Math.cos(c.angle);
        const sin = Math.sin(c.angle);
        return zoneChain(p, fx + cos * from, fy + sin * from, fx + cos * to, fy + sin * to, AUGER_THICK / 2, 6);
      }
      return [{ x: p.x, y: p.y, r: p.r, part: p }];
    });
}

/** The closed flap stops shots without damage (a dull grey ring, plan 01 §4) until the auger is down. The folded auger
 * does not (owner, 2026-12-15): shots fly past it in phase 1 and hit nothing there. */
export function combineLid(b: Boss): { x: number; y: number; r: number } | null {
  const drum = combPart(b, 'drum');
  if (drumLocked(b) && drum.hp > 0) return { x: drum.x, y: drum.y, r: drum.r + 2 };
  return null;
}

export function setCombineHealth(b: Boss, share: number): void {
  // the parts fall in their order: take the missing share from the reel first, then the auger
  let missing = COMBINE_HP * (1 - share);
  for (const p of b.comb!.parts) {
    const take = Math.min(p.maxHp, missing);
    p.hp = p.maxHp - take;
    missing -= take;
  }
  syncCombine(b);
}

/** A row of 5 bales from the reel, with one gap. */
function baleRow(w: World, gap: number): void {
  const slot = (FIELD_W - 40) / (BALE_SLOTS - 1);
  for (let i = 0; i < BALE_SLOTS; i++) {
    if (i === gap) continue;
    const e = makeEnemy('bale', 20 + i * slot, COMB_Y - 30);
    e.hp = BALE_HP;
    if (!nearCloud(w, e)) w.enemies.push(e);
  }
}

/** Rows of bales in a steady rhythm; the gap of the next one is set (and shown) BALE_TELE s before it. */
function stepBales(w: World, c: CombineState, dt: number, every: number): void {
  c.baleCd -= dt;
  if (c.gap === null && c.baleCd <= BALE_TELE) c.gap = Math.floor(w.rand() * BALE_SLOTS) % BALE_SLOTS;
  if (c.baleCd <= 0 && c.gap !== null) {
    baleRow(w, c.gap);
    c.gap = null;
    c.baleCd = every;
  }
}

/**
 * Phase 1: the reel turns and throws a row of straw bales with one gap every 2.5 s (the gap is shown first), the cutter
 * bar flings chaff in between. Phase 2: the auger swings out and sweeps a stream of grain across the field, pausing at
 * each end and stopping briefly after every second; a crop duster crosses every 8 s. Phase 3: the flap opens; the drum blows a dust front in front of itself
 * every 6 s, rings of chaff from its chute and fans of chaff at the cloud, faster once it runs hot; then rows of bales come too.
 */
export function stepCombine(w: World, b: Boss, dt: number): void {
  const c = b.comb!;
  syncCombine(b);
  b.phase = combPhase(b);
  c.spin += dt * (b.phase === 0 ? 2.4 : 0.6);
  b.x = FIELD_W / 2 + Math.sin(b.t * 0.35) * COMB_ROLL;
  b.core.x = b.x;
  for (const p of c.parts) {
    p.x = b.x + p.dx;
    p.y = COMB_Y + p.dy;
  }
  // the auger's zone sits on its outer half, wherever it points
  const auger = combPart(b, 'auger');
  const mid = { x: b.x + AUGER_FOOT.dx + Math.cos(c.angle) * AUGER_LEN * 0.7, y: COMB_Y + AUGER_FOOT.dy + Math.sin(c.angle) * AUGER_LEN * 0.7 };
  auger.x = mid.x;
  auger.y = mid.y;
  const v = w.stats.enemyShotSpeed;

  if (b.phase === 0) {
    stepBales(w, c, dt, BALE_EVERY);
    c.chaffCd -= dt;
    if (c.chaffCd <= 0) {
      c.chaffCd = BALE_EVERY;
      const side = w.player.x < b.x ? -1 : 1;
      const x = b.x + side * 120;
      fan(w, x, COMB_Y - 20, Math.atan2(w.player.y - COMB_Y, w.player.x - x), 3, 0.3, 95);
    }
    return;
  }

  if (b.phase === 1) {
    // the auger swings out of its folded place first, then sweeps to and fro, pausing at each end (its tip flashes)
    if (c.pause > 0) {
      c.pause -= dt;
      const target = c.dir > 0 ? AUGER_FROM : AUGER_TO;
      c.angle += Math.sign(target - c.angle) * Math.min(Math.abs(target - c.angle), dt * 1.2);
    } else {
      c.angle += c.dir * ((AUGER_TO - AUGER_FROM) / AUGER_SWEEP) * dt;
      if ((c.dir > 0 && c.angle >= AUGER_TO) || (c.dir < 0 && c.angle <= AUGER_FROM)) {
        c.angle = c.dir > 0 ? AUGER_TO : AUGER_FROM;
        c.dir = -c.dir;
        c.pause = AUGER_PAUSE;
      }
      c.pour = (c.pour + dt) % (GRAIN_POUR + GRAIN_GAP);
      c.grainCd -= dt;
      if (c.grainCd <= 0 && c.pour < GRAIN_POUR) {
        c.grainCd = GRAIN_EVERY;
        const tip = augerTip(b);
        w.enemyShots.push({ x: tip.x, y: tip.y, vx: Math.cos(c.angle) * GRAIN_SPEED * v, vy: Math.sin(c.angle) * GRAIN_SPEED * v, r: 5 * ENEMY_SHOT_SCALE, grain: true });
      }
    }
    c.dusterCd -= dt;
    if (c.dusterCd <= 0) {
      c.dusterCd = DUSTER_EVERY;
      const fromLeft = w.rand() < 0.5;
      const e = makeEnemy('cropDuster', fromLeft ? -30 : FIELD_W + 30, 300 + w.rand() * 60);
      e.dir = fromLeft ? 1 : -1;
      e.hp = ENEMY_DEFS.cropDuster.hp;
      w.enemies.push(e);
    }
    return;
  }

  // phase 3: the drum behind its own dust
  c.angle = AUGER_FOLDED;
  const hot = b.core.hp <= b.core.maxHp / 6;
  const drum = combPart(b, 'drum');
  if (c.puff > 0) {
    c.puff -= dt;
    if (c.puff <= 0) addDustFront(w, drum.y - drum.r - 74, DRUM_DUST_SPEED, 0);
  } else {
    c.dustCd -= dt;
    if (c.dustCd <= 0) {
      c.dustCd = hot ? DUST_EVERY_HOT : DUST_EVERY;
      c.puff = CHUTE_TELE;
    }
  }
  c.chaffCd -= dt;
  if (c.chaffCd <= 0) {
    const chaff = w.hard ? DRUM_CHAFF.hard : DRUM_CHAFF.normal;
    c.chaffCd = hot ? chaff.everyHot : chaff.every;
    fan(w, drum.x, drum.y - drum.r, Math.atan2(w.player.y - drum.y, w.player.x - drum.x), chaff.n, chaff.arc, CHAFF_SPEED);
  }
  if (hot) stepBales(w, c, dt, BALE_EVERY_HOT);
  else {
    // a gap still shown when the reel fell is void
    c.gap = null;
    c.baleCd = 1.5;
  }
  c.ringCd -= dt;
  if (c.ringCd <= 0) {
    c.ringCd = hot ? RING_EVERY_HOT : RING_EVERY;
    const turn = b.t * 0.7;
    for (let i = 0; i < 8; i++) {
      const a = turn + (i * Math.PI * 2) / 8;
      // the lower half would fly into the ground at once
      if (Math.sin(a) < 0.2) shoot(w, drum.x, drum.y - drum.r, a, 70);
    }
  }
}
