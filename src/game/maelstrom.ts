import { FIELD_H, FIELD_W } from './field';
import { shoot } from './shots';
import { addEnemy, makeEnemy } from './spawn';
import type { Boss, BossPart, BossZone, Enemy, World } from './sim';

/**
 * The Garbage Maelstrom (plan 06 §6, three phases of its own after the owner's draft of 2026-12-12): a whirlpool of
 * trash seen from above, in the lower half of the field.
 * - Phase 1, the spiral: three trash knots orbit the centre and throw embers along the spiral arms. Trapped animals
 *   ride on the arms in front of the knots; freed, an animal rams its knot (a tenth of its hit points, 2 s without
 *   throwing). The phase ends when all three knots are down.
 * - Phase 2, counter-current: the spiral reverses; new knots come up where bubbles show 1 s ahead, each with a ring of
 *   embers, and dive and come up again in turn. Oil rings rise from the centre; drops wash pieces of them away.
 * - Phase 3, the eye: the ember eye opens and fires a turning double spiral; every 8 s it pulls the cloud towards it
 *   (and bends the cloud's drops into it), then breathes out a ring. Animals come in from the left and right and are
 *   sucked in: each one that reaches the eye heals it and sets off an extra volley. Freed in time, they swim off.
 * Until 2026-12-26 nothing here was aimed at the cloud, and every ring had its gap right at it: see `PRESSURE`.
 * As with the other bosses the plan's hit points are placeholders, to be settled in playtests.
 */
// a quarter fewer since 0.12.0 (owner, 2026-12-24: the bots took about 1.5 times as long as for the other bosses;
// it was 2000, 2500 and 4000)
export const KNOT_HP = 1500;
export const DEEP_HP = 1900;
export const EYE_HP = 3000;
export const MAELSTROM_HP = 3 * KNOT_HP + 2 * DEEP_HP + EYE_HP;
export const CENTRE = { x: FIELD_W / 2, y: 470 };
/** The knots ride on the spiral at this distance from the centre. */
export const ORBIT = 92;
export const KNOT_R = 24;
export const EYE_R = 18;
/** Turn speed of the spiral per phase in radians per second (the sign is the direction: phase 2 reverses). */
export const SPIN = [0.35, -0.55, 0.45];
/** Seconds between the knots' volleys per phase. */
export const KNOT_GAP = [2.6, 2.2, 2];
/** Health fractions where phase 2 and phase 3 start, for the boss bar's marks. */
export const MAELSTROM_MARKS = [(2 * DEEP_HP + EYE_HP) / MAELSTROM_HP, EYE_HP / MAELSTROM_HP];

/** Phase 1: an animal rides on an arm in front of a knot every RIDER_GAP s (at most RIDERS at once); freed, it rams. */
export const RIDER_GAP = 6;
export const RIDERS = 2;
export const RIDE_DY = -30;
export const RAM = 0.1;
export const RAM_STUN = 2;
/** Phase 2: bubbles show SURFACE_WARN s before a knot comes up; a knot stays under DIVE_TIME s; one dives after both
 * have been up for DIVE_GAP s. */
export const SURFACE_WARN = 1;
export const DIVE_TIME = 2.5;
export const DIVE_GAP = 4;
/** Phase 2: a knot comes up at least this far round the orbit (radians) from the other one, up or with its bubbles
 * showing, so it never surfaces on a place that is taken (owner, 2026-12-14; about 70°, well over two knot widths). */
export const SURFACE_APART = 1.2;
/** Phase 2: an oil ring every OIL_GAP s, rising at OIL_SPEED, OIL_W thick, OIL_PIECES pieces over its upper half that
 * take OIL_PIECE_HP drops each; two gaps of two pieces are open from the start. */
export const OIL_GAP = 6;
export const OIL_SPEED = 40;
export const OIL_W = 14;
export const OIL_PIECES = 16;
export const OIL_PIECE_HP = 2;
/** Phase 3: the double spiral, the pull and the breath. */
/**
 * What presses the cloud (owner, 2026-12-26: "Schwer" was far too easy – it could stand still for almost the whole fight).
 * - `aimed`: shots each knot throws at the cloud with every volley: the first straight at it, the second beside it;
 * - `eyeEvery`: seconds between the eye's fans of three at the cloud (phase 3);
 * - `pause`: factor on the pauses between the knots' volleys and between the spiral's embers;
 * - `surface`, `breath`: embers in the ring of a knot that comes up, and of the eye's breath.
 */
export const PRESSURE = {
  normal: { aimed: 1, eyeEvery: 3, pause: 0.8, surface: 6, breath: 10 },
  hard: { aimed: 2, eyeEvery: 2, pause: 0.8, surface: 9, breath: 14 },
};
export const pressureOf = (w: World) => (w.hard ? PRESSURE.hard : PRESSURE.normal);
export const AIMED_SPEED = 90;
/** Angle between a knot's two aimed shots, and between the shots of the eye's fan (radians). */
export const AIMED_APART = 0.3;
export const EYE_FAN = 0.25;
/** The gap of every ring, and how far beside the cloud it lies, left or right (radians; about 40° each). */
export const RING_GAP = 0.7;
export const RING_SIDE = 0.7;
export const SPIRAL_GAP = 0.35;
export const SPIRAL_TURN = 1.1;
export const SPIRAL_FLIP = 4;
export const PULL_EVERY = 8;
export const PULL_WARN = 1.2;
export const PULL_TIME = 2.5;
export const PULL_X = 35;
export const PULL_Y = 15;
/** The pull never draws the cloud below this height (out of the bottom third). */
export const PULL_FLOOR = (FIELD_H * 2) / 3 - 40;
export const DROP_BEND = 120;
/** Phase 3: an animal comes in every SUCK_GAP s and spirals in; reaching the eye it heals HEAL of the eye's hit points. */
export const SUCK_GAP = 5;
export const SUCK_START = 175;
export const SUCK_IN = 24;
export const HEAL = 0.1;

export interface KnotPart extends BossPart {
  /** knot: phase 1; deep: the knots that come up in phase 2; eye: the last target. */
  id: 'knot' | 'deep' | 'eye';
  /** Angle of a knot on the spiral relative to the spiral's turn (radians). */
  off: number;
  /** Deep knots: above water and a target. */
  up?: boolean;
  /** Deep knots: seconds left under water (it comes up at 0; bubbles show for the last SURFACE_WARN s). */
  under?: number;
  /** Knots: seconds left without throwing after an animal rammed it. */
  stun?: number;
}

export interface OilRing {
  r: number;
  /** Drops each piece still takes; 0 = open. */
  pieces: number[];
}

export interface MaelstromState {
  parts: KnotPart[];
  /** Turn of the whole spiral. */
  angle: number;
  knotCd: number;
  riderCd: number;
  /** Animals riding the arms (phase 1), each with the knot it sits in front of. */
  riders: { e: Enemy; knot: KnotPart }[];
  diveCd: number;
  oil: OilRing[];
  oilCd: number;
  animalCd: number;
  /** Phase 3: the double spiral's angle, direction and timers; the pull's clock; the animals being sucked in. */
  spiral: number;
  spiralDir: number;
  spiralCd: number;
  /** Phase 3: seconds until the eye's next fan at the cloud. */
  fanCd: number;
  flipCd: number;
  pullT: number;
  suckCd: number;
  suckSide: number;
  suckers: { e: Enemy; a: number; r: number; dir: number }[];
}

export function createMaelstrom(): Boss {
  const parts: KnotPart[] = [0, 1, 2].map((i) => ({ id: 'knot', off: (i * Math.PI * 2) / 3, x: CENTRE.x + ORBIT, y: CENTRE.y, r: KNOT_R, hp: KNOT_HP, maxHp: KNOT_HP }));
  // the deep knots wait under water until phase 2; the first comes up 1 s after it starts, the second 2 s later
  for (const [i, under] of [[0, 1 + SURFACE_WARN], [1, 3 + SURFACE_WARN]] as const) parts.push({ id: 'deep', off: Math.PI / 2 + i * Math.PI, x: CENTRE.x, y: CENTRE.y, r: KNOT_R, hp: DEEP_HP, maxHp: DEEP_HP, up: false, under });
  parts.push({ id: 'eye', off: 0, x: CENTRE.x, y: CENTRE.y, r: EYE_R, hp: EYE_HP, maxHp: EYE_HP });
  const core: BossPart = { x: CENTRE.x, y: CENTRE.y, r: EYE_R, hp: MAELSTROM_HP, maxHp: MAELSTROM_HP };
  return {
    kind: 'maelstrom', x: CENTRE.x, t: 0, phase: 0, core, pipesOut: false, drones: [], fanCd: 0, pipeCd: 0, pipeTurn: 0, wallCd: 0, wallGap: 0, spiralCd: 0, spiralAngle: 0, round: 0, roundT: 0,
    mael: {
      parts, angle: 0, knotCd: 1.8, riderCd: 2, riders: [], diveCd: DIVE_GAP, oil: [], oilCd: 2, animalCd: 3,
      spiral: -Math.PI / 2, spiralDir: 1, spiralCd: 1, fanCd: 2, flipCd: SPIRAL_FLIP, pullT: 0, suckCd: 2, suckSide: 1, suckers: [],
    },
  };
}

export const knots = (b: Boss) => b.mael!.parts.filter((p) => p.id === 'knot');
export const deepKnots = (b: Boss) => b.mael!.parts.filter((p) => p.id === 'deep');
export const eyePart = (b: Boss) => b.mael!.parts.find((p) => p.id === 'eye')!;
export const knotsDown = (b: Boss) => knots(b).filter((p) => p.hp <= 0).length;
/** Phase 0 while a first knot is up, 1 while a deep knot is, 2 for the eye. */
export const maelstromPhase = (b: Boss) => (knotsDown(b) < 3 ? 0 : deepKnots(b).some((p) => p.hp > 0) ? 1 : 2);
/** The eye is open (can be hurt) once every knot is down. */
export const eyeOpen = (b: Boss) => maelstromPhase(b) === 2;
/** Where the spiral carries a knot with this offset. */
const onOrbit = (m: MaelstromState, off: number) => ({ x: CENTRE.x + Math.cos(m.angle + off) * ORBIT, y: CENTRE.y + Math.sin(m.angle + off) * ORBIT * 0.8 });

export function syncMaelstrom(b: Boss): void {
  b.core.hp = b.mael!.parts.reduce((sum, p) => sum + Math.max(0, p.hp), 0);
}

/** Targets: the knots of the phase that are above water, and the eye when it is open. */
export function maelstromZones(b: Boss): BossZone[] {
  const ph = maelstromPhase(b);
  return b.mael!.parts.filter((p) => p.hp > 0 && (p.id === 'knot' ? ph === 0 : p.id === 'deep' ? ph === 1 && p.up : ph === 2)).map((p) => ({ x: p.x, y: p.y, r: p.r, part: p }));
}

/** The cover over the eye while a knot is still up: it stops shots without damage. */
export function maelstromVeil(b: Boss): { x: number; y: number; r: number } | null {
  return b.core.hp > 0 && !eyeOpen(b) ? { x: CENTRE.x, y: CENTRE.y, r: EYE_R + 2 } : null;
}

/** Start at a share of the hit points (test aid): the eye keeps its share last, the first knots lose theirs first. */
export function setMaelstromHealth(b: Boss, share: number): void {
  let left = MAELSTROM_HP * share;
  for (const id of ['eye', 'deep', 'knot'] as const) {
    for (const p of b.mael!.parts.filter((q) => q.id === id)) {
      p.hp = Math.min(p.maxHp, left);
      left -= p.hp;
    }
  }
  syncMaelstrom(b);
}

/** The piece of an oil ring at the angle of (x, y) seen from the centre, or -1 below the centre. */
export function oilPiece(x: number, y: number): number {
  const a = Math.atan2(y - CENTRE.y, x - CENTRE.x);
  if (a >= 0) return -1;
  return Math.min(OIL_PIECES - 1, Math.floor(((a + Math.PI) / Math.PI) * OIL_PIECES));
}

/** Whether a point lies in a closed piece of an oil ring (with `pad` of slack). */
export function inOil(b: Boss, x: number, y: number, pad: number): boolean {
  const i = oilPiece(x, y);
  if (i < 0) return false;
  const d = Math.hypot(x - CENTRE.x, y - CENTRE.y);
  return b.mael!.oil.some((o) => o.pieces[i] > 0 && Math.abs(d - o.r) <= OIL_W / 2 + pad);
}

/** The pull of phase 3: 0 = none, a fraction while warning, 1 while it pulls. */
export function pullState(b: Boss): { warn: number; pull: boolean } {
  const m = b.mael!;
  if (maelstromPhase(b) !== 2 || eyePart(b).hp <= 0) return { warn: 0, pull: false };
  const t = m.pullT % PULL_EVERY;
  const start = PULL_EVERY - PULL_WARN - PULL_TIME;
  if (t >= start && t < start + PULL_WARN) return { warn: (t - start) / PULL_WARN, pull: false };
  return { warn: 0, pull: t >= start + PULL_WARN };
}

/** A ring of `n` embers from (x, y) with its gap a little beside the cloud, left or right; only what rises is thrown. */
function ringWithGap(w: World, x: number, y: number, n: number, speed: number, turn = 0): void {
  const gapAt = Math.atan2(w.player.y - y, w.player.x - x) + (w.rand() < 0.5 ? -1 : 1) * RING_SIDE;
  for (let i = 0; i < n; i++) {
    const a = turn + (i * Math.PI * 2) / n;
    const off = Math.abs(Math.atan2(Math.sin(a - gapAt), Math.cos(a - gapAt)));
    if (off > RING_GAP / 2 && Math.sin(a) < 0.2) shoot(w, x, y, a, speed);
  }
}

function hurtKnot(b: Boss, k: KnotPart, dmg: number): void {
  k.hp = Math.max(0, k.hp - dmg);
  syncMaelstrom(b);
}

export function stepMaelstrom(w: World, b: Boss, dt: number): void {
  const m = b.mael!;
  const press = pressureOf(w);
  syncMaelstrom(b);
  const ph = maelstromPhase(b);
  b.phase = ph;
  m.angle += SPIN[ph] * dt;
  const turn = Math.sign(SPIN[ph]);
  for (const p of m.parts) {
    if (p.stun) p.stun = Math.max(0, p.stun - dt);
    if (p.id === 'knot' || (p.id === 'deep' && p.up)) Object.assign(p, onOrbit(m, p.off));
  }

  // ---- knots of phases 1 and 2 throw two embers outward, skewed along the spiral arm, and aimed ones at the cloud
  const throwers = m.parts.filter((p) => p.hp > 0 && !p.stun && ((p.id === 'knot' && ph === 0) || (p.id === 'deep' && ph === 1 && p.up)));
  m.knotCd -= dt;
  if (m.knotCd <= 0 && ph < 2) {
    m.knotCd = KNOT_GAP[ph] * press.pause;
    for (const k of throwers) {
      const a = Math.atan2(k.y - CENTRE.y, k.x - CENTRE.x) + 0.5 * turn;
      // only what rises towards the cloud is worth throwing: the rest would vanish at once
      for (const d of [-0.18, 0.18]) if (Math.sin(a + d) < 0.35) shoot(w, k.x, k.y, a + d, 70);
      const at = Math.atan2(w.player.y - k.y, w.player.x - k.x);
      for (let i = 0; i < press.aimed; i++) shoot(w, k.x, k.y, at + i * AIMED_APART * turn, AIMED_SPEED);
    }
  }

  // ---- phase 1: animals ride on the arms in front of the knots; a freed one rams its knot
  for (const r of m.riders) {
    if (r.e.end === 'saved') {
      const k = r.knot.hp > 0 ? r.knot : knots(b).find((q) => q.hp > 0);
      if (k) {
        hurtKnot(b, k, k.maxHp * RAM * (r.e.kind === 'dolphin' ? 2 : 1));
        k.stun = RAM_STUN;
        w.hitFx.push({ kind: 'zone', x: k.x, y: k.y, r: k.r, life: 0.3 });
      }
    } else if (r.knot.hp <= 0 || ph > 0) r.e.held = false; // its knot is gone: it drifts off like any animal
    else {
      r.e.x = r.knot.x;
      r.e.y = r.knot.y + RIDE_DY;
    }
  }
  m.riders = m.riders.filter((r) => r.e.held && r.e.hp > 0 && r.e.end !== 'saved');
  if (ph === 0) {
    m.riderCd -= dt;
    const free = knots(b).filter((k) => k.hp > 0 && !m.riders.some((r) => r.knot === k));
    if (m.riderCd <= 0 && m.riders.length < RIDERS && free.length) {
      m.riderCd = RIDER_GAP;
      const k = free[Math.floor(w.rand() * free.length)];
      const e = makeEnemy(w.rand() < 0.3 ? 'turtle' : 'fish', k.x, k.y + RIDE_DY);
      e.held = true;
      w.enemies.push(e);
      m.riders.push({ e, knot: k });
    }
  }

  // ---- phase 2: the deep knots come up where bubbles show, with a ring of embers, and dive in turn
  if (ph === 1) {
    for (const k of deepKnots(b)) {
      if (k.hp <= 0 || k.up) continue;
      const before = k.under ?? 0;
      k.under = before - dt;
      // the bubbles mark the place: it is fixed when they appear
      if (before > SURFACE_WARN && k.under <= SURFACE_WARN) {
        // never where the other knot is up or its bubbles show: pick a place in the free part of the orbit
        const other = deepKnots(b).find((o) => o !== k && o.hp > 0 && (o.up || (o.under ?? Infinity) <= SURFACE_WARN));
        k.off = other
          ? other.off + SURFACE_APART + w.rand() * (Math.PI * 2 - 2 * SURFACE_APART)
          : w.rand() * Math.PI * 2 - m.angle;
      }
      Object.assign(k, onOrbit(m, k.off));
      if (k.under <= 0) {
        k.up = true;
        k.under = undefined;
        ringWithGap(w, k.x, k.y, press.surface, 50, w.rand());
      }
    }
    const up = deepKnots(b).filter((k) => k.hp > 0 && k.up);
    // one dives only while the other one is up: there is always a target; the clock runs while both are up
    if (up.length === 2) m.diveCd -= dt;
    if (m.diveCd <= 0 && up.length === 2) {
      m.diveCd = DIVE_GAP;
      const k = up[Math.floor(w.rand() * 2)];
      k.up = false;
      k.under = DIVE_TIME;
    }
    m.oilCd -= dt;
    if (m.oilCd <= 0) {
      m.oilCd = OIL_GAP;
      const pieces = new Array<number>(OIL_PIECES).fill(OIL_PIECE_HP);
      const g1 = 1 + Math.floor(w.rand() * 5);
      const g2 = 9 + Math.floor(w.rand() * 5);
      for (const g of [g1, g2]) pieces[g] = pieces[g + 1] = 0;
      m.oil.push({ r: ORBIT, pieces });
    }
    // animals drift in around the rim as before: freeing them is a reward for risk
    m.animalCd -= dt;
    if (m.animalCd <= 0) {
      m.animalCd = 6;
      addEnemy(w, makeEnemy(w.rand() < 0.5 ? 'fish' : 'gull', w.rand() < 0.5 ? 30 : FIELD_W - 30, FIELD_H + 16));
    }
  }
  // the oil rings rise until they leave the field (also after phase 2); drops wash pieces away
  for (const o of m.oil) {
    o.r += OIL_SPEED * dt;
    for (const s of w.shots) {
      if (s.r <= 0) continue;
      const i = oilPiece(s.x, s.y);
      if (i < 0 || o.pieces[i] <= 0 || Math.abs(Math.hypot(s.x - CENTRE.x, s.y - CENTRE.y) - o.r) > OIL_W / 2 + s.r) continue;
      o.pieces[i]--;
      s.r = 0;
    }
  }
  m.oil = m.oil.filter((o) => o.r < CENTRE.y + 40 && o.pieces.some((p) => p > 0));

  // ---- phase 3: the eye
  const eye = eyePart(b);
  if (ph === 2 && eye.hp > 0) {
    // a turning double spiral of embers; it changes its direction every few seconds
    m.flipCd -= dt;
    if (m.flipCd <= 0) {
      m.flipCd = SPIRAL_FLIP;
      m.spiralDir *= -1;
    }
    m.spiral += SPIRAL_TURN * m.spiralDir * dt;
    m.spiralCd -= dt;
    if (m.spiralCd <= 0) {
      m.spiralCd = SPIRAL_GAP * press.pause;
      for (const a of [m.spiral, m.spiral + Math.PI]) if (Math.sin(a) < 0.2) shoot(w, eye.x, eye.y, a, 60);
    }
    // fans at the cloud between the spiral's arms
    m.fanCd -= dt;
    if (m.fanCd <= 0) {
      m.fanCd = press.eyeEvery;
      const at = Math.atan2(w.player.y - eye.y, w.player.x - eye.x);
      for (const d of [-EYE_FAN, 0, EYE_FAN]) shoot(w, eye.x, eye.y, at + d, AIMED_SPEED);
    }
    // the pull: a warning, then the cloud is drawn towards the eye and the drops bend into it, then a breath
    const before = pullState(b);
    m.pullT += dt;
    const now = pullState(b);
    if (now.pull) {
      const dx = eye.x - w.player.x;
      w.player.x += Math.sign(dx) * Math.min(Math.abs(dx), PULL_X * dt);
      if (w.player.y < PULL_FLOOR) w.player.y = Math.min(PULL_FLOOR, w.player.y + PULL_Y * dt);
      for (const s of w.shots) {
        const d = Math.hypot(eye.x - s.x, eye.y - s.y) || 1;
        s.vx += ((eye.x - s.x) / d) * DROP_BEND * dt;
        s.vy += ((eye.y - s.y) / d) * DROP_BEND * dt;
      }
    }
    if (before.pull && !now.pull) ringWithGap(w, eye.x, eye.y, press.breath, 55);
    // animals come in from the left and right and spiral into the eye
    m.suckCd -= dt;
    if (m.suckCd <= 0) {
      m.suckCd = SUCK_GAP;
      m.suckSide *= -1;
      const a = m.suckSide > 0 ? -0.35 : Math.PI + 0.35;
      const e = makeEnemy(w.rand() < 0.35 ? 'turtle' : 'fish', CENTRE.x + Math.cos(a) * SUCK_START, CENTRE.y + Math.sin(a) * SUCK_START * 0.8);
      e.held = true;
      w.enemies.push(e);
      m.suckers.push({ e, a, r: SUCK_START, dir: m.suckSide > 0 ? 1 : -1 });
    }
  }
  for (const s of m.suckers) {
    if (s.e.end === 'saved' || s.e.hp <= 0) continue;
    if (eye.hp <= 0) {
      s.e.held = false;
      continue;
    }
    s.r -= SUCK_IN * (pullState(b).pull ? 2 : 1) * dt;
    s.a += (s.dir * 0.9 * dt * SUCK_START) / Math.max(40, s.r);
    s.e.x = CENTRE.x + Math.cos(s.a) * s.r;
    s.e.y = CENTRE.y + Math.sin(s.a) * s.r * 0.8;
    if (s.r <= EYE_R + 4) {
      // swallowed: the eye heals and sets off an extra volley
      s.e.hp = 0;
      eye.hp = Math.min(eye.maxHp, eye.hp + eye.maxHp * HEAL);
      syncMaelstrom(b);
      ringWithGap(w, eye.x, eye.y, 12, 70, w.rand());
    }
  }
  m.suckers = m.suckers.filter((s) => s.e.held && s.e.hp > 0 && s.e.end !== 'saved');
}
