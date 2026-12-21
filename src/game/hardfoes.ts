import { ENEMY_DEFS, shotRadius, type EnemyKind } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import { makeEnemy } from './spawn';
import type { Enemy, Shot, World } from './sim';

/**
 * Hard-only enemies (owner, 2026-12-20; plan 15): two per campaign, only on "Schwer" and in the world tour's later laps.
 * Each brings an attack the campaign has nowhere else, and every attack is announced at least 0.8 s ahead:
 *
 * - City: **Smog-Ampel** (traffic light) stops every enemy shot on red, they fly on 20 % faster on green;
 *   **Laubbläser-Drohne** (leaf-blower drone) blows the cloud away along a marked cone and turns drops aside in it.
 * - Forest: **Dornenranke** (bramble) grows vines towards the cloud that stand as walls and swallow drops;
 *   **Zunderschwamm** (tinder fungus) sets buds on fire, burning buds shoot flames until doused with 3 hits.
 * - Mountains: **Eisspiegel** (ice mirror) throws drops that hit its mirror face back as shots;
 *   **Raureif-Geist** (rime ghost) leaves a trail of frost on which the cloud slides.
 * - Ocean: **Vollgesogener Schwamm** (sponge) soaks up drops and bursts into a ring of one shot per two drops;
 *   **Treibmine** (sea mine) goes off when the cloud comes close or it is hit: a ring of shots and an oil slick.
 * - Mine: **Rüttelplatte** (thumper) sends quake rings with a gap across the field;
 *   **Grubenlore** (minecart) races along a lit branch of rails from a switch box.
 * - Night: **Feuerwerksbatterie** (fireworks) closes the cloud's height with rockets that burst sideways;
 *   **Bewegungsmelder** (motion lamp) switches on when the cloud flies fast in its cone: everyone sees the cloud.
 * - Prairie: **Heuschreckenschwarm** (locusts) follow where the cloud was 1.2 s ago and dash there;
 *   **Staubteufel** (dust devil) catches enemy shots, spins them round and flings them at the cloud.
 *
 * `stepFoe` runs one of them inside the enemy loop (they move themselves, nothing pushes them), `stepFoes` the effects
 * on the world after it (lights, vines, frost, quakes, rails, oil, the swarm's trail), `foeShot` a drop hitting one of
 * them, `foeMove` the cloud's movement on frost and in the blower's cone, and `foeHits` what of theirs hits the cloud.
 */

/** A vine of the bramble: the path it grows along, announced for `tele` s, then grown `grown` of `len` units, standing, withering. */
export interface Vine { root: Enemy; pts: [number, number][]; tele: number; grown: number; len: number; stand: number; wither: number; thorns: boolean }
/** A quake ring of the thumper: centre, radius, the direction of its gap and half its width (rad), whether it hit already. */
export interface Quake { x: number; y: number; r: number; gap: number; half: number; hit: boolean }
/** The minecart's rails: entry, switch and the ends of the two branches; the lit branch, the time to the next cart and the cart on its way. */
export interface Rails { box: Enemy; pts: [number, number][]; lit: number; tele: number; cd: number; cart: { x: number; y: number; leg: number } | null; gone: number }

export interface FoeWorld {
  /** The smog light's colour, if one stands. */
  light: 'green' | 'amber' | 'red' | null;
  vines: Vine[];
  /** Frost patches of the rime ghost, whether the cloud is on one now, and its gliding speed there. */
  frost: { x: number; y: number; left: number }[];
  ice: boolean;
  slide: { vx: number; vy: number } | null;
  /** How the cloud moved in the last step (units/s): stepping onto frost it glides on from there. */
  last: { vx: number; vy: number };
  /** How fast the blower pushes the cloud now (units/s). */
  push: { x: number; y: number };
  quakes: Quake[];
  rails: Rails | null;
  /** Oil slicks the sea mines left: they swallow drops. */
  oil: { x: number; y: number; left: number }[];
  /** Where the cloud was (for the locusts), and how fast it moved in the last step (for the motion lamp). */
  trail: { x: number; y: number; t: number }[];
  speed: number;
}

/** A hard-only enemy's own clock and memory; which fields it uses depends on its kind. */
export interface FoeState {
  /** Phase and the seconds left in it (or since it started, see each kind). */
  ph: string;
  t: number;
  /** Seconds to the next attack. */
  cd: number;
  /** Seconds an attack is still announced. */
  tele: number;
  /** An angle (cone, mirror face, orbit), a counter (shots, sponge fill) and a point (aim, line height). */
  a: number;
  n: number;
  x: number;
  y: number;
  /** Hit points it started with (sea mine: a hit arms it; locusts: the share left), and the bud a tinder fungus aims at. */
  hp0?: number;
  target?: Enemy;
}

export const newFoeWorld = (): FoeWorld => ({ light: null, vines: [], frost: [], ice: false, slide: null, last: { vx: 0, vy: 0 }, push: { x: 0, y: 0 }, quakes: [], rails: null, oil: [], trail: [], speed: 0 });

// ---- numbers (plan 15)
/** Smog light: seconds of green, amber and red; the shots' speed-up when they fly on. */
export const AMPEL = { green: 3, amber: 0.8, red: 2, boost: 1.2 };
/** Leaf blower: hover height and time, when its two blasts start (seconds into the hover), aiming and blowing time, cone. */
export const BLOWER = { y: 420, hover: 6, at: [0.6, 3.3], aim: 1, blow: 1.5, half: 0.305, len: 420, push: 70, deflect: 420 };
/** Bramble: seconds between vines, path shown, growth speed, highest point, standing and withering time, width, at most. */
export const BRAMBLE = { every: 6, first: 1, tele: 1, grow: 160, top: 180, stand: 5, wither: 0.5, w: 5, max: 2, thorn: 100 };
/** Tinder fungus: seconds between sparks, the arc shown, fire's volleys and spread, hits to douse, reach of the spread. */
export const TINDER = { every: 3, first: 2, tele: 1, fire: 2, spread: 4, douse: 3, reach: 70, flame: 95 };
/** Ice mirror: turning speed (rad/s), half width of the mirror face (rad), reflections per second and their speed. */
export const MIRROR = { turn: 0.7, face: 0.55, rate: 4, speed: 120 };
/** Rime ghost: climb and snake, frost patches (every, life, radius), the needle cross, the cloud's grip on frost (s). */
export const RIME = { climb: 40, amp: 70, freq: 1, every: 0.12, life: 5, r: 16, cross: 3, tele: 0.8, speed: 85, grip: 0.3, thaw: 1 };
/** Sponge: hover height and time, fill to burst, growth, wobble from, damage share of a drop that soaks in, burst speed. */
export const SPONGE = { y: 380, hover: 8, full: 24, grow: 0.6, wobble: 0.8, soak: 0.4, speed: 85 };
/** Sea mine: holding time, trigger radius, blink, ring, oil slick (life, radius), sinking speed. */
export const SEA_MINE = { hold: 12, reach: 110, blink: 1, shots: 10, speed: 85, oil: 3, oilR: 26, sink: 60 };
/**
 * Thumper: seconds between quakes, first, warning, ring speed, ring width; the gap: where it opens at the cloud's height
 * (`aims`, shares of the field's width, taking turns), its width there (px) and its least angle (rad, for a cloud far away). Owner,
 * 2026-12-21: the gap pointed 40° off straight up, so at the cloud's height it opened at the field's edge or beyond;
 * it was 50° wide.
 */
export const THUMPER = { every: 3.5, first: 1.2, tele: 0.9, speed: 140, w: 5, aims: [0.32, 0.68], gapW: 120, gapMin: (10 * Math.PI) / 180 };

/** The thumper's gap: its direction from (x, y) and half its angle, so that it spans `gapW` around its aim at height `toY`. */
export function quakeGap(x: number, y: number, toY: number, n: number): { gap: number; half: number } {
  const tx = FIELD_W * THUMPER.aims[n % THUMPER.aims.length];
  const dy = Math.min(toY, y - 60) - y;
  const a = Math.atan2(dy, tx - THUMPER.gapW / 2 - x);
  const b = Math.atan2(dy, tx + THUMPER.gapW / 2 - x);
  return { gap: (a + b) / 2, half: Math.max(THUMPER.gapMin, Math.abs(a - b)) / 2 };
}
/** Minecart: seconds between carts, warning, speed, contact radius, coal thrown at the end, the box's time on the field. */
export const MINECART = { every: 5, first: 2, tele: 1.2, speed: 320, r: 12, coal: 4, life: 22 };
/** Fireworks: seconds between salvos, first, the line shown, rockets' climb, sparks' speeds and life. */
export const FIREWORKS = { every: 5, first: 1.5, tele: 1, climb: 240, sparks: [100, 160], life: 2, spread: 50 };
/** Motion lamp: cone, trigger speed and time, light on, the line it fires (delay, shots, gap, speed), pause. */
export const MOTION = { half: 0.3, fast: 120, need: 0.3, on: 2, delay: 0.8, shots: 4, gap: 0.07, speed: 190, rest: 2 };
/** Locusts: lag of the ghost, cruise speed, gathering, dash (every, time, speed), bugs in all and when they scatter, life. */
export const LOCUSTS = { lag: 1.2, speed: 70, every: 4, gather: 0.8, dash: 0.45, dashSpeed: 300, bugs: 12, scatter: 4, life: 20 };
/** Dust devil: height, catching reach, shots it holds, seconds held, glow, fling speed, rest, life. */
export const DEVIL = { y: 440, reach: 70, max: 8, hold: 3, glow: 0.8, speed: 130, rest: 1.5, life: 18 };

const foeOf = (e: Enemy): FoeState => (e.foe ??= { ph: 'in', t: 0, cd: 0, tele: 0, a: 0, n: 0, x: 0, y: 0 });
const clampX = (x: number, r: number) => Math.min(FIELD_W - r - 4, Math.max(r + 4, x));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** A drop of the rain (not hail, a flake, a gust or a bolt). */
const isDrop = (sh: Shot) => sh.kind === undefined || sh.kind === 'mist';

function shoot(w: World, e: Enemy, x: number, y: number, a: number, speed: number, extra: Partial<Shot> = {}): void {
  const v = speed * w.stats.enemyShotSpeed;
  w.enemyShots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: shotRadius(w.campaign), from: e.kind, ...extra });
}
const ring = (w: World, e: Enemy, n: number, speed: number, a0 = 0) => {
  for (let i = 0; i < n; i++) shoot(w, e, e.x, e.y, a0 + (i * Math.PI * 2) / n, speed);
};
const aimAt = (w: World, x: number, y: number) => Math.atan2(w.player.y - y, w.player.x - x);

/** The leaf blower's cone right now: apex, axis and whether it blows (else it aims), or null. */
export function blowerCone(e: Enemy): { x: number; y: number; a: number; blowing: boolean } | null {
  const f = e.foe;
  if (!f || f.ph !== 'hover' || (f.n !== 1 && f.n !== 2)) return null;
  return { x: e.x, y: e.y - e.r, a: f.a, blowing: f.n === 2 };
}
export function inCone(c: { x: number; y: number; a: number }, half: number, len: number, x: number, y: number, r = 0): boolean {
  const d = Math.hypot(x - c.x, y - c.y);
  if (d > len + r) return false;
  return Math.abs(wrap(Math.atan2(y - c.y, x - c.x) - c.a)) <= half + (d > 1 ? Math.atan2(r, d) : Math.PI);
}
/** The motion lamp's sensor cone (straight up). */
export const lampCone = (e: Enemy) => ({ x: e.x, y: e.y - e.r - 6, a: -Math.PI / 2 });
/** The mirror face's normal (radians) of an ice mirror. */
export const mirrorAngle = (e: Enemy) => e.age * MIRROR.turn + e.phase;
/** Bugs left in a locust swarm (they scatter at `LOCUSTS.scatter`). */
export const bugsLeft = (e: Enemy) => LOCUSTS.scatter + Math.ceil(((LOCUSTS.bugs - LOCUSTS.scatter) * Math.max(0, e.hp)) / Math.max(1, e.foe?.hp0 ?? e.hp));
/** Where the locusts head: the cloud's place `LOCUSTS.lag` s ago. */
export function ghost(w: World): { x: number; y: number } {
  const old = w.foes.trail.filter((p) => p.t <= w.time - LOCUSTS.lag);
  return old.length ? old[old.length - 1] : (w.foes.trail[0] ?? w.player);
}

/** A point on a quadratic curve. */
const bez = (a: [number, number], c: [number, number], b: [number, number], t: number): [number, number] => [
  (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
  (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1],
];
/** The grown part of a vine as a polyline. */
export function vineGrown(v: Vine): [number, number][] {
  const out: [number, number][] = [v.pts[0]];
  let left = v.grown;
  for (let i = 1; i < v.pts.length && left > 0; i++) {
    const [x0, y0] = v.pts[i - 1];
    const [x1, y1] = v.pts[i];
    const d = Math.hypot(x1 - x0, y1 - y0);
    if (d <= left) out.push([x1, y1]);
    else out.push([x0 + ((x1 - x0) * left) / d, y0 + ((y1 - y0) * left) / d]);
    left -= d;
  }
  return out;
}
/** Distance from a point to a polyline. */
export function lineDist(pts: [number, number][], x: number, y: number): number {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const dx = x1 - x0, dy = y1 - y0;
    const k = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - x0 - dx * k, y - y0 - dy * k));
  }
  return best;
}
/** The two legs a cart runs: entry to switch, switch to the lit branch's end. */
const railLeg = (r: Rails, leg: number): [[number, number], [number, number]] => (leg === 0 ? [r.pts[0], r.pts[1]] : [r.pts[1], r.pts[2 + r.lit]]);

/** Runs one hard-only enemy for a step (inside the enemy loop, after its statuses; `dt` is already slowed). */
export function stepFoe(w: World, e: Enemy, dt: number, born: Enemy[]): void {
  const def = ENEMY_DEFS[e.kind];
  const f = foeOf(e);
  f.hp0 ??= e.hp;
  if (def.lifetime && e.age >= def.lifetime) {
    e.hp = 0; // leaves on its own, not a kill
    return;
  }
  const rise = (to: number, speed: number) => {
    if (e.y > to) e.y = Math.max(to, e.y - speed * dt);
    return e.y <= to;
  };
  switch (e.kind as EnemyKind) {
    case 'smogAmpel':
      // its light (stepFoes) runs on its own clock
      break;
    case 'leafBlower': {
      if (f.ph === 'in') {
        e.y -= def.speed * dt;
        if (e.y <= BLOWER.y) { f.ph = 'hover'; f.t = 0; }
      } else if (f.ph === 'hover') {
        f.t += dt;
        // which part of the hover: 0 rest, 1 aim (the cone follows the cloud), 2 blow (the cone stands)
        const k = BLOWER.at.findIndex((s) => f.t >= s && f.t < s + BLOWER.aim + BLOWER.blow);
        const was = f.n;
        f.n = k < 0 ? 0 : f.t < BLOWER.at[k] + BLOWER.aim ? 1 : 2;
        if (f.n === 1 || (f.n === 2 && was !== 2)) f.a = aimAt(w, e.x, e.y - e.r);
        if (f.t >= BLOWER.hover) { f.ph = 'out'; f.n = 0; }
      } else e.y -= def.speed * dt;
      e.x = e.baseX;
      break;
    }
    case 'bramble': {
      f.cd = (f.ph === 'in' ? BRAMBLE.first : f.cd) - dt;
      f.ph = 'grow';
      if (f.cd > 0) break;
      f.cd = BRAMBLE.every;
      if (w.foes.vines.filter((v) => v.root === e).length >= BRAMBLE.max) break;
      // the vine curves from the root towards the cloud's place, but no higher than BRAMBLE.top
      const a: [number, number] = [e.x, e.y - e.r * 0.6];
      const b: [number, number] = [clampX(w.player.x, 12), Math.max(BRAMBLE.top, Math.min(a[1] - 120, w.player.y))];
      const c: [number, number] = [a[0] + (a[0] - b[0]) * 0.4, (a[1] + b[1]) / 2];
      const pts = Array.from({ length: 21 }, (_, i) => bez(a, c, b, i / 20));
      let len = 0;
      for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      w.foes.vines.push({ root: e, pts, tele: BRAMBLE.tele, grown: 0, len, stand: BRAMBLE.stand, wither: BRAMBLE.wither, thorns: false });
      break;
    }
    case 'tinder': {
      e.y -= def.speed * dt;
      e.x = e.baseX + Math.sin(e.age * def.swaySpeed + e.phase) * def.swayAmp;
      if (e.y > FIELD_H - 20) break;
      if (f.ph === 'in') { f.ph = 'look'; f.cd = TINDER.first; }
      if (f.tele > 0) {
        // the arc of sparks is shown, then the bud catches fire
        f.tele -= dt;
        if (f.tele <= 0 && f.target && f.target.hp > 0 && !f.target.burn) f.target.burn = { cd: 1, spread: TINDER.spread, hits: TINDER.douse };
        if (f.tele <= 0) f.target = undefined;
        break;
      }
      f.cd -= dt;
      if (f.cd > 0) break;
      f.cd = TINDER.every;
      let best: Enemy | undefined;
      let d2 = Infinity;
      for (const o of w.enemies) {
        const od = ENEMY_DEFS[o.kind];
        if (!od.flower || od.moth || o.hp <= 0 || o.burn || o.y > FIELD_H - 10 || o.y < 10) continue;
        const d = (o.x - e.x) ** 2 + (o.y - e.y) ** 2;
        if (d < d2) { d2 = d; best = o; }
      }
      if (best) { f.target = best; f.tele = TINDER.tele; }
      break;
    }
    case 'iceMirror':
      if (f.ph === 'in') { f.ph = 'go'; f.n = MIRROR.rate; }
      e.y -= def.speed * dt;
      e.x = e.baseX + Math.sin(e.age * def.swaySpeed + e.phase) * def.swayAmp;
      // the reflections refill: at most MIRROR.rate a second
      f.n = Math.min(MIRROR.rate, f.n + MIRROR.rate * dt);
      break;
    case 'rime': {
      e.y -= RIME.climb * dt;
      e.x = clampX(e.baseX + Math.sin(e.age * RIME.freq + e.phase) * RIME.amp, e.r);
      if (e.y > FIELD_H) break;
      f.t -= dt;
      if (f.t <= 0) {
        f.t = RIME.every;
        w.foes.frost.push({ x: e.x, y: e.y, left: RIME.life });
        if (w.foes.frost.length > 60) w.foes.frost.shift();
      }
      if (f.tele > 0) {
        f.tele -= dt;
        if (f.tele <= 0) {
          // a cross of four needles, + and × by turns
          f.n++;
          for (let i = 0; i < 4; i++) shoot(w, e, e.x, e.y, (i * Math.PI) / 2 + (f.n % 2 ? Math.PI / 4 : 0), RIME.speed);
        }
        break;
      }
      if (f.ph === 'in') { f.ph = 'go'; f.cd = 1; }
      f.cd -= dt;
      if (f.cd <= 0) { f.cd = RIME.cross; f.tele = RIME.tele; }
      break;
    }
    case 'sponge': {
      if (f.ph === 'in' && rise(SPONGE.y, def.speed)) { f.ph = 'hover'; f.t = SPONGE.hover; }
      else if (f.ph === 'hover') {
        f.t -= dt;
        if (f.t <= 0) f.ph = 'out';
      } else if (f.ph === 'out') e.y -= def.speed * dt;
      e.x = e.baseX;
      // it grows with what it soaked up; full, it bursts into a ring of one shot per two drops (not a kill)
      e.r = def.r * (1 + (SPONGE.grow * Math.min(f.n, SPONGE.full)) / SPONGE.full);
      if (f.n >= SPONGE.full) {
        ring(w, e, Math.floor(f.n / 2), SPONGE.speed, e.age);
        e.hp = 0;
      }
      break;
    }
    case 'seaMine': {
      if (f.ph === 'in') { f.ph = 'hold'; f.t = SEA_MINE.hold; }
      if (f.ph === 'sink') {
        e.y += SEA_MINE.sink * dt;
        if (e.y > FIELD_H + e.r + 4) e.hp = 0;
        break;
      }
      if (f.ph === 'blink') {
        f.t -= dt;
        if (f.t <= 0) {
          ring(w, e, SEA_MINE.shots, SEA_MINE.speed, Math.PI / SEA_MINE.shots);
          w.foes.oil.push({ x: e.x, y: e.y, left: SEA_MINE.oil });
          e.hp = 0; // gone off: not a kill
        }
        break;
      }
      f.t -= dt;
      // the cloud inside its trigger ring, or a hit: it blinks, then goes off
      if (Math.hypot(w.player.x - e.x, w.player.y - e.y) <= SEA_MINE.reach || e.hp < (f.hp0 ?? e.hp)) { f.ph = 'blink'; f.t = SEA_MINE.blink; }
      else if (f.t <= 0) f.ph = 'sink';
      break;
    }
    case 'thumper': {
      if (f.ph === 'in') { f.ph = 'go'; f.cd = THUMPER.first; }
      if (f.tele > 0) {
        f.tele -= dt;
        if (f.tele <= 0) w.foes.quakes.push({ x: e.x, y: e.y, r: e.r, gap: f.a, half: quakeGap(e.x, e.y, w.player.y, f.n - 1).half, hit: false });
        break;
      }
      f.cd -= dt;
      if (f.cd <= 0) {
        f.cd = THUMPER.every;
        f.tele = THUMPER.tele;
        f.a = quakeGap(e.x, e.y, w.player.y, f.n++).gap;
      }
      break;
    }
    case 'minecart': {
      if (f.ph === 'sink') {
        e.y += 150 * dt;
        if (e.y > FIELD_H + e.r + 4) e.hp = 0;
        break;
      }
      if (f.ph === 'in') {
        f.ph = 'run';
        f.t = MINECART.life;
        // the rails come in from the side the box stands on, fork at the switch beside it, one branch up, one along
        const dir = e.x < FIELD_W / 2 ? 1 : -1;
        const sx = e.x + dir * 36;
        const far = dir > 0 ? FIELD_W - 24 : 24;
        w.foes.rails = { box: e, pts: [[dir > 0 ? -20 : FIELD_W + 20, e.y + 120], [sx, e.y - 34], [far, 150], [far, e.y + 40]], lit: 0, tele: 0, cd: MINECART.first, cart: null, gone: 0 };
      }
      f.t -= dt;
      if (f.t <= 0) f.ph = 'sink';
      break;
    }
    case 'fireworks': {
      if (f.ph === 'in') { f.ph = 'go'; f.cd = FIREWORKS.first; }
      if (f.tele > 0) {
        f.tele -= dt;
        if (f.tele <= 0) {
          // three rockets climb to the marked height
          for (let i = -1; i <= 1; i++) {
            const r = makeEnemy('rocket', clampX(e.x + i * FIREWORKS.spread, 10), e.y - e.r);
            r.foe = { ph: 'up', t: 0, cd: 0, tele: 0, a: 0, n: 0, x: 0, y: f.y };
            born.push(r);
          }
        }
        break;
      }
      f.cd -= dt;
      if (f.cd <= 0) {
        f.cd = FIREWORKS.every;
        f.tele = FIREWORKS.tele;
        f.y = Math.max(40, Math.min(e.y - 120, w.player.y));
      }
      break;
    }
    case 'rocket': {
      e.y -= FIREWORKS.climb * dt;
      e.x = e.baseX;
      if (e.y <= f.y) {
        // bursts on the line: sparks fly sideways along it (not a kill)
        for (const s of FIREWORKS.sparks) for (const d of [-1, 1]) shoot(w, e, e.x, f.y, d > 0 ? 0 : Math.PI, s, { life: FIREWORKS.life });
        e.hp = 0;
      }
      break;
    }
    case 'motionLamp': {
      if (f.ph === 'in') f.ph = 'idle';
      if (f.ph === 'idle') {
        const fast = w.foes.speed > MOTION.fast && inCone(lampCone(e), MOTION.half, FIELD_H, w.player.x, w.player.y, w.player.r * 0.5);
        f.t = fast ? f.t + dt : Math.max(0, f.t - dt * 2);
        if (f.t >= MOTION.need) { f.ph = 'on'; f.t = MOTION.on; f.cd = MOTION.delay; f.n = MOTION.shots; }
      } else if (f.ph === 'on') {
        f.t -= dt;
        // lit: every shooter sees the cloud, like in a searchlight
        w.seenLeft = Math.max(w.seenLeft, 0.5);
        w.lastSeen = { x: w.player.x, y: w.player.y };
        w.seen = true;
        f.cd -= dt;
        if (f.cd <= 0 && f.n > 0) {
          if (f.n === MOTION.shots) f.a = aimAt(w, e.x, e.y - e.r);
          shoot(w, e, e.x, e.y - e.r, f.a, MOTION.speed);
          f.n--;
          f.cd = MOTION.gap;
        }
        if (f.t <= 0) { f.ph = 'rest'; f.t = MOTION.rest; }
      } else if (f.ph === 'rest') {
        f.t -= dt;
        if (f.t <= 0) { f.ph = 'idle'; f.t = 0; }
      }
      break;
    }
    case 'locusts': {
      e.r = 12 + bugsLeft(e);
      if (f.ph === 'in') { f.ph = 'fly'; f.cd = LOCUSTS.every; }
      const g = ghost(w);
      const toward = (x: number, y: number, speed: number) => {
        const d = Math.hypot(x - e.x, y - e.y);
        if (d < 1) return;
        const k = Math.min(1, (speed * dt) / d);
        e.x += (x - e.x) * k;
        e.y += (y - e.y) * k;
      };
      if (f.ph === 'leave') e.x += (e.x < FIELD_W / 2 ? -1 : 1) * 160 * dt;
      else if (e.age >= LOCUSTS.life) f.ph = 'leave';
      else if (f.ph === 'fly') {
        toward(g.x, g.y, LOCUSTS.speed);
        f.cd -= dt;
        if (f.cd <= 0) { f.ph = 'gather'; f.t = LOCUSTS.gather; }
      } else if (f.ph === 'gather') {
        // they bunch up, then dash to where the cloud was
        f.t -= dt;
        f.a = Math.atan2(g.y - e.y, g.x - e.x);
        if (f.t <= 0) { f.ph = 'dash'; f.t = LOCUSTS.dash; }
      } else if (f.ph === 'dash') {
        f.t -= dt;
        e.x += Math.cos(f.a) * LOCUSTS.dashSpeed * dt;
        e.y += Math.sin(f.a) * LOCUSTS.dashSpeed * dt;
        if (f.t <= 0) { f.ph = 'fly'; f.cd = LOCUSTS.every; }
      }
      if (f.ph !== 'leave') e.x = clampX(e.x, e.r);
      e.y = Math.min(e.y, FIELD_H + e.r + 4);
      e.baseX = e.x;
      break;
    }
    case 'dustDevil': {
      if (f.ph === 'in') {
        if (rise(DEVIL.y, def.speed)) { f.ph = 'catch'; f.t = 0; f.y = e.age; }
        e.x = e.baseX;
        break;
      }
      const age = e.age - f.y;
      if (f.ph === 'leave') e.baseX += (e.baseX < FIELD_W / 2 ? -1 : 1) * 120 * dt;
      else if (age >= DEVIL.life) { f.ph = 'leave'; release(w, e); }
      e.x = f.ph === 'leave' ? e.baseX : clampX(e.baseX + Math.sin(age * 0.5) * 110, e.r);
      if (f.ph !== 'leave') e.y = DEVIL.y + Math.sin(age * 0.8) * 50;
      f.a += 3.5 * dt;
      const held = w.enemyShots.filter((s) => s.hold === e && s.r > 0);
      if (f.ph === 'catch') {
        for (const s of w.enemyShots) {
          if (held.length >= DEVIL.max) break;
          if (s.r <= 0 || s.hold || s.shape || (s.x - e.x) ** 2 + (s.y - e.y) ** 2 > DEVIL.reach ** 2) continue;
          s.hold = e;
          held.push(s);
        }
        if (held.length && f.t <= 0) f.t = DEVIL.hold;
        if (f.t > 0) {
          f.t -= dt;
          if (f.t <= 0) { f.ph = 'glow'; f.t = DEVIL.glow; }
        }
      } else if (f.ph === 'glow') {
        f.t -= dt;
        if (f.t <= 0) {
          // flung out together, towards the cloud
          held.forEach((s, i) => {
            const a = aimAt(w, e.x, e.y) + (i - (held.length - 1) / 2) * 0.12;
            const v = DEVIL.speed * w.stats.enemyShotSpeed;
            s.x = e.x + Math.cos(a) * 14;
            s.y = e.y + Math.sin(a) * 14;
            s.vx = Math.cos(a) * v;
            s.vy = Math.sin(a) * v;
            s.hold = undefined;
          });
          f.ph = 'rest';
          f.t = DEVIL.rest;
        }
      } else if (f.ph === 'rest') {
        f.t -= dt;
        if (f.t <= 0) { f.ph = 'catch'; f.t = 0; }
      }
      // what it holds circles it, ready to fly off along the circle if it falls
      const now = w.enemyShots.filter((s) => s.hold === e);
      now.forEach((s, i) => {
        const a = f.a + (i * Math.PI * 2) / now.length;
        const v = Math.hypot(s.vx, s.vy) || 80;
        s.x = e.x + Math.cos(a) * 30;
        s.y = e.y + Math.sin(a) * 20;
        s.vx = -Math.sin(a) * v;
        s.vy = Math.cos(a) * v;
      });
      break;
    }
  }
}

/** The dust devil lets go of what it holds: the shots fly on along the circle. */
function release(w: World, e: Enemy): void {
  for (const s of w.enemyShots) if (s.hold === e) s.hold = undefined;
}

/** The effects of the hard-only enemies on the world, once per step after the enemy loop. `block` marks a drop that was swallowed. */
export function stepFoes(w: World, dt: number, block: (x: number, y: number) => void): void {
  const fw = w.foes;
  const alive = (k: EnemyKind) => w.enemies.find((e) => e.kind === k && e.hp > 0 && e.riseTo === undefined);
  // the smog light: green, amber, red; a stunned light goes dark (green)
  const amp = alive('smogAmpel');
  const was = fw.light;
  if (amp) {
    const c = amp.age % (AMPEL.green + AMPEL.amber + AMPEL.red);
    fw.light = (amp.stun ?? 0) > 0 || c < AMPEL.green ? 'green' : c < AMPEL.green + AMPEL.amber ? 'amber' : 'red';
  } else fw.light = null;
  // green again (or the light went out): the stopped shots fly on, faster
  if (was === 'red' && fw.light !== 'red') {
    for (const s of w.enemyShots) {
      if (!s.frozen) continue;
      s.frozen = false;
      s.vx *= AMPEL.boost;
      s.vy *= AMPEL.boost;
    }
  }

  // the blower's cone: pushes the cloud along its axis, turns drops aside
  fw.push = { x: 0, y: 0 };
  for (const e of w.enemies) {
    if (e.kind !== 'leafBlower' || e.hp <= 0) continue;
    const c = blowerCone(e);
    if (!c?.blowing) continue;
    if (inCone(c, BLOWER.half, BLOWER.len, w.player.x, w.player.y, w.player.r * 0.5)) {
      fw.push.x += Math.cos(c.a) * BLOWER.push;
      fw.push.y += Math.sin(c.a) * BLOWER.push;
    }
    for (const s of w.shots) {
      if (s.r <= 0 || !inCone(c, BLOWER.half, BLOWER.len, s.x, s.y)) continue;
      const side = wrap(Math.atan2(s.y - c.y, s.x - c.x) - c.a) >= 0 ? 1 : -1;
      s.vx += -Math.sin(c.a) * side * BLOWER.deflect * dt;
      s.vy += Math.cos(c.a) * side * BLOWER.deflect * dt;
    }
  }

  // vines: announced, grow, burst into thorns, stand, wither (all at once when the root is gone)
  for (const v of fw.vines) {
    if (v.root.hp <= 0 && v.stand > 0) { v.stand = 0; v.tele = 0; }
    if (v.tele > 0) {
      v.tele -= dt;
      if (v.root.hp <= 0) v.tele = 0;
      continue;
    }
    if (v.stand > 0 && v.grown < v.len) {
      v.grown = Math.min(v.len, v.grown + BRAMBLE.grow * dt);
      continue;
    }
    if (v.stand > 0 && !v.thorns) {
      v.thorns = true;
      const [x1, y1] = v.pts[v.pts.length - 1];
      const [x0, y0] = v.pts[v.pts.length - 2];
      const a = Math.atan2(y1 - y0, x1 - x0);
      for (const d of [-Math.PI / 2, 0, Math.PI / 2]) shoot(w, v.root, x1, y1, a + d, BRAMBLE.thorn);
    }
    if (v.stand > 0) v.stand -= dt;
    else v.wither -= dt;
  }
  fw.vines = fw.vines.filter((v) => v.wither > 0 && !(v.root.hp <= 0 && v.grown <= 0));
  const standing = fw.vines.filter((v) => v.tele <= 0 && v.grown > 0 && v.wither >= BRAMBLE.wither).map(vineGrown);

  // burning buds: flames every few seconds, the fire jumps to a bud nearby
  for (const e of w.enemies) {
    const b = e.burn;
    if (!b || e.hp <= 0) continue;
    b.cd -= dt;
    if (b.cd <= 0 && e.y < FIELD_H - 20) {
      b.cd = TINDER.fire;
      const a = aimAt(w, e.x, e.y);
      for (let i = -1; i <= 1; i++) shoot(w, e, e.x, e.y, a + i * 0.2, TINDER.flame);
    }
    b.spread -= dt;
    if (b.spread <= 0) {
      b.spread = Infinity;
      const next = w.enemies.find((o) => o !== e && ENEMY_DEFS[o.kind].flower && !ENEMY_DEFS[o.kind].moth && o.hp > 0 && !o.burn && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 <= TINDER.reach ** 2);
      if (next) next.burn = { cd: 1, spread: TINDER.spread, hits: TINDER.douse };
    }
  }

  // frost: wears off, thaws fast once the ghost is gone; the cloud slides on it
  const rime = w.enemies.some((e) => e.kind === 'rime' && e.hp > 0);
  for (const p of fw.frost) p.left = Math.min(rime ? p.left : RIME.thaw, p.left) - dt;
  fw.frost = fw.frost.filter((p) => p.left > 0);
  fw.ice = fw.frost.some((p) => (p.x - w.player.x) ** 2 + (p.y - w.player.y) ** 2 <= (RIME.r + w.player.r * 0.4) ** 2);

  // quake rings spread across the field
  for (const q of fw.quakes) q.r += THUMPER.speed * dt;
  fw.quakes = fw.quakes.filter((q) => q.r < 800);

  // rails: a branch lights up, the cart races along it and throws coal at its end; the box gone, the rails go too
  const rl = fw.rails;
  if (rl) {
    if (rl.box.hp <= 0 || rl.box.y > FIELD_H) rl.gone += dt;
    if (rl.gone > 0) {
      rl.cart = null;
      if (rl.gone >= 0.4) fw.rails = null;
    } else {
      if (rl.cart) {
        let step = MINECART.speed * dt;
        while (rl.cart && step > 0) {
          const [, b] = railLeg(rl, rl.cart.leg);
          const d = Math.hypot(b[0] - rl.cart.x, b[1] - rl.cart.y);
          if (d > step) {
            rl.cart.x += ((b[0] - rl.cart.x) / d) * step;
            rl.cart.y += ((b[1] - rl.cart.y) / d) * step;
            step = 0;
          } else {
            step -= d;
            rl.cart.x = b[0];
            rl.cart.y = b[1];
            if (rl.cart.leg === 0) rl.cart.leg = 1;
            else {
              // it jumps off and throws its coal
              const a0 = Math.atan2(FIELD_H / 2 - b[1], FIELD_W / 2 - b[0]);
              for (let i = 0; i < MINECART.coal; i++) shoot(w, rl.box, b[0], b[1], a0 + (i - (MINECART.coal - 1) / 2) * 0.35, 90);
              rl.cart = null;
            }
          }
        }
      }
      if (rl.tele > 0) {
        rl.tele -= dt;
        if (rl.tele <= 0) rl.cart = { x: rl.pts[0][0], y: rl.pts[0][1], leg: 0 };
      } else if (rl.box.foe?.ph === 'run') {
        rl.cd -= dt;
        if (rl.cd <= 0) {
          rl.cd = MINECART.every;
          rl.tele = MINECART.tele;
          // the switch throws to the branch nearer the cloud
          const dA = lineDist([rl.pts[1], rl.pts[2]], w.player.x, w.player.y);
          const dB = lineDist([rl.pts[1], rl.pts[3]], w.player.x, w.player.y);
          rl.lit = dA <= dB ? 0 : 1;
        }
      }
    }
  }

  // oil slicks fade
  for (const o of fw.oil) o.left -= dt;
  fw.oil = fw.oil.filter((o) => o.left > 0);

  // vines and oil swallow drops
  if (standing.length || fw.oil.length) {
    for (const s of w.shots) {
      if (s.r <= 0) continue;
      if (standing.some((pts) => lineDist(pts, s.x, s.y) <= BRAMBLE.w + s.r) || fw.oil.some((o) => (o.x - s.x) ** 2 + (o.y - s.y) ** 2 <= (SEA_MINE.oilR + s.r) ** 2)) {
        block(s.x, s.y);
        s.r = -1;
      }
    }
  }

  // the locusts' memory of where the cloud was
  if (w.enemies.some((e) => e.kind === 'locusts' && e.hp > 0)) {
    fw.trail.push({ x: w.player.x, y: w.player.y, t: w.time });
    while (fw.trail.length && fw.trail[0].t < w.time - LOCUSTS.lag - 0.3) fw.trail.shift();
  } else fw.trail = [];

  // a dust devil that fell lets go of its shots
  for (const s of w.enemyShots) if (s.hold && s.hold.hp <= 0) s.hold = undefined;
}

/**
 * A player shot hits a hard-only enemy (or a burning bud): the share of its damage that counts. 0 = swallowed (a mirror
 * throws it back, a burning bud is doused); a drop soaks into the sponge for a smaller share and fills it.
 */
export function foeShot(w: World, sh: Shot, e: Enemy): number {
  if (e.burn) {
    if (--e.burn.hits <= 0) e.burn = undefined;
    return 0;
  }
  if (e.kind === 'sponge') {
    if (!isDrop(sh) && sh.kind !== 'flake') return 1;
    foeOf(e).n++;
    return SPONGE.soak;
  }
  if (e.kind === 'iceMirror' && sh.kind !== 'hail' && (sh.pierce ?? 0) <= 0) {
    const a = mirrorAngle(e);
    if (Math.abs(wrap(Math.atan2(sh.y - e.y, sh.x - e.x) - a)) > MIRROR.face) return 1;
    const nx = Math.cos(a), ny = Math.sin(a);
    const sp = Math.hypot(sh.vx, sh.vy) || 1;
    const vx = sh.vx / sp, vy = sh.vy / sp;
    const dot = vx * nx + vy * ny;
    if (dot >= 0) return 1;
    const f = foeOf(e);
    // thrown back in the mirror's angle, at most MIRROR.rate a second; the rest only glance off
    if (f.n >= 1) {
      f.n -= 1;
      shoot(w, e, e.x + nx * (e.r + 4), e.y + ny * (e.r + 4), Math.atan2(vy - 2 * dot * ny, vx - 2 * dot * nx), MIRROR.speed);
    }
    return 0;
  }
  return 1;
}

/** How the cloud moves this step: on frost it glides (it follows the finger only slowly), in the blower's cone it is pushed. */
export function foeMove(w: World, dx: number, dy: number, dt: number): [number, number] {
  const fw = w.foes;
  if (fw.ice && dt > 0) {
    fw.slide ??= { ...fw.last };
    const k = 1 - Math.exp(-dt / RIME.grip);
    fw.slide.vx += (dx / dt - fw.slide.vx) * k;
    fw.slide.vy += (dy / dt - fw.slide.vy) * k;
    dx = fw.slide.vx * dt;
    dy = fw.slide.vy * dt;
  } else fw.slide = null;
  if (dt > 0) fw.last = { vx: dx / dt, vy: dy / dt };
  return [dx + fw.push.x * dt, dy + fw.push.y * dt];
}

/** What of the hard-only enemies hits the cloud now (vines, quake rings, the cart), as the cause, or null. */
export function foeHits(w: World, hits: (x: number, y: number, r: number) => boolean): string | null {
  const fw = w.foes;
  for (const v of fw.vines) {
    if (v.tele > 0 || v.grown <= 0 || v.wither < BRAMBLE.wither) continue;
    const pts = vineGrown(v);
    // the nearest point of the vine to the cloud
    let best: [number, number] = pts[0];
    let bd = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const ddx = x1 - x0, ddy = y1 - y0;
      const k = Math.max(0, Math.min(1, ((w.player.x - x0) * ddx + (w.player.y - y0) * ddy) / (ddx * ddx + ddy * ddy || 1)));
      const p: [number, number] = [x0 + ddx * k, y0 + ddy * k];
      const d = Math.hypot(p[0] - w.player.x, p[1] - w.player.y);
      if (d < bd) { bd = d; best = p; }
    }
    if (hits(best[0], best[1], BRAMBLE.w)) return 'vine:bramble';
  }
  for (const q of fw.quakes) {
    if (q.hit) continue;
    const a = Math.atan2(w.player.y - q.y, w.player.x - q.x);
    if (Math.abs(wrap(a - q.gap)) <= q.half) continue;
    if (hits(q.x + Math.cos(a) * q.r, q.y + Math.sin(a) * q.r, THUMPER.w)) {
      q.hit = true;
      return 'quake:thumper';
    }
  }
  const c = fw.rails?.cart;
  if (c && hits(c.x, c.y, MINECART.r)) return 'cart:minecart';
  return null;
}
