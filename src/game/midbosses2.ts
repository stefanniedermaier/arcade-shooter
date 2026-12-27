import { FIELD_H, FIELD_W } from './field';
import { aimAt, clamp, fan, leave, part, place, prop, ring, rise, rnd, shot, tap, wound, type Fuse, type InkBlot, type KrakenArm, type MidKind, type MidState, type Step } from './midkit';
import { THIRD_STEP, isThird, thirdHurt, thirdTurn } from './midbosses3';
import type { Enemy, World } from './sim';

/**
 * The second mid-boss of every campaign (owner, 2026-12-26, after the design sheet; plan 12, 0.13.0). Each hands the
 * cloud something to do besides aiming at it:
 *
 * - City, **Abrissbirne**: a crane swings an iron ball in a circle. Hits on the ball brake it; at a standstill it drops
 *   on its own crane. From half health the hammer throw: a marked line through the cloud, the ball flies out and back.
 * - Forest, **Glutfuchs**: a fox of embers in one of three stumps; its eyes tell which. Jumping it takes double damage.
 *   From half health two phantoms without eyes jump along, and after every third jump all three stumps blaze.
 * - Mountains, **Lawinenkugel**: a soot snowball that shrinks and speeds up with every hit. From half health two of them
 *   in the same beat; a snowdrift they roll through gives health back – wash it away first.
 * - Ocean, **Müllkrake**: arms reach in from the edges, announced by bubbles; hit, they pull back and it loses health. From
 *   half health ink blots hide its shots (their outlines still show); raining on a blot washes it away.
 * - Mine, **Sprengmeister**: a spark runs along a fuse to three charges. Once the first has gone off, three hits send it back to the truck. From half
 *   health two fuses at once, and dynamite in arcs.
 * - Night, **Riesenrad**: eight lit gondolas fire outwards; put out, they make a gap that turns with the wheel. From half
 *   health a chase light: only the gondolas of one colour fire, and the wheel turns back and forth.
 * - Prairie, **Vogelscheuche**: mirrors the cloud's way. From half health straw crows dive up marked lanes, and it now and
 *   then stands still.
 *
 * What wants a number of hits counts at most one every few tenths of a second (`tap`): so it takes every cloud, every
 * build and every lap of a run about as long.
 */
type NewKind = 'wreckingBall' | 'emberFox' | 'sootBall' | 'trashKraken' | 'blastMaster' | 'ferrisWheel' | 'scarecrow';

// ---- City: the wrecking ball
export const CRANE = { y: 372, reach: 150, brake: 12, spin: 1.55, down: 2, crash: 0.1, wind: 1.15, throw: 560, pull: 430, swing: 2.4 };
// ---- Forest: the ember fox
// (owner, 2026-12-27: it left no time to aim – it sits longer, was 1.7 and 1.25 s; a stump puffs half as often, was 0.9 s, as
// dodging players hit the empty ones by accident; and the tail loses a third fewer embers, was 0.32 and 0.5 s)
export const FOX = { stumps: [64, 180, 296], y: 500, jump: 0.95, arc: 190, sit: [2.4, 2], puff: 1.8, tail: [0.5, 0.8], warn: 1.4, burn: 0.55 };
// ---- Mountains: the avalanche ball
export const SNOW = { top: 215, floor: 560, regrow: 0.05, drifts: [70, 180, 290], driftY: 548 };
/** The ball's radius and speed by its share of hit points: big and slow, small and fast. */
export const snowR = (share: number, phase: 1 | 2) => (phase === 1 ? 20 + 36 * share : 16 + 34 * share);
const snowV = (share: number, phase: 1 | 2) => (phase === 1 ? 210 - 105 * share : 185 - 60 * share);
// ---- Ocean: the rubbish kraken
export const KRAKEN = { links: 9, gap: 25, taps: 5, cost: 0.05, warn: 1.25, hold: 2.8, ink: 52, fade: 9, wash: 0.5 };
// ---- Mine: the blast master
export const FUSE = { speed: 125, back: 320, lay: 1.1, blast: 50, cost: 0.12, taps: 3 };
// ---- Night: the Ferris wheel
export const WHEEL = { y: 436, r: 112, taps: 3, dark: 8, turn: [0.36, 0.55], colour: 2.2, flip: 5 };
// ---- Prairie: the scarecrow
export const CROW = { y: 470, near: 80, speed: [150, 185], every: 10, still: 1.5, warn: 0.95 };

/** Parts and starting places, as it arrives from below the field. */
export const NEW_START: Partial<Record<MidKind, (w: World, m: MidState) => void>> = {
  wreckingBall(w, m) {
    const b = prop(w, 'ironBall', m.e.x, m.e.y + 60);
    b.taps = CRANE.brake;
    m.angle = Math.PI / 2;
    m.parts.push(b);
  },
  emberFox(w, m) {
    for (const x of FOX.stumps) m.parts.push(prop(w, 'foxStump', x, m.e.y));
  },
  ferrisWheel(w, m) {
    m.angle = -Math.PI / 2 + 0.2;
    for (let i = 0; i < 8; i++) {
      const c = prop(w, 'wheelCar', m.e.x, m.e.y);
      c.taps = WHEEL.taps;
      c.look = i % 4;
      c.fireCd = 0.4 + ((i * 3) % 8) * 0.2;
      m.parts.push(c);
    }
  },
};

/** While it is on its way in, its parts cannot be hurt either. */
export function newArmoured(m: MidState, e: Enemy): boolean {
  return !!e.part && (m.kind in NEW_STEP || m.kind in THIRD_STEP) && m.mode === 'enter';
}

/** What a hit on the mid-boss or one of its parts really takes from that enemy's own hit points. */
export function midHurt(w: World, e: Enemy, dealt: number): number {
  const m = w.mid!;
  if (isThird(m.kind) && (e === m.e || e.part)) return thirdHurt(w, m, e, dealt);
  if (e === m.e) return m.kind === 'emberFox' && m.mode === 'jump' ? dealt * 2 : dealt;
  if (dealt <= 0 || !e.part) return dealt;
  switch (e.kind) {
    case 'ironBall':
      if (m.mode !== 'down') tap(w, e, 0.12);
      return 0;
    case 'foxStump':
      if (m.under && m.parts[m.slot] === e) m.e.hp -= dealt;
      // an empty stump puffs out three sparks
      else if (tap(w, e, FOX.puff)) fan(w, m.e, e.x, e.y - 34, 3, 0.7, 95);
      return 0;
    case 'sootTwin':
      m.e.hp -= dealt;
      return 0;
    case 'krakenArm': {
      const arm = m.arms.find((a) => a.links.includes(e));
      if (arm && arm.state !== 'out' && tap(w, arm.taps, 0.15) && arm.taps.taps! <= 0) {
        arm.state = 'out';
        wound(m, KRAKEN.cost);
      }
      return 0;
    }
    case 'fuseSpark': {
      const f = m.fuses.find((o) => o.spark === e);
      if (f && !f.back && !sparkGuarded(f) && tap(w, e, 0.2) && e.taps! <= 0) f.back = true;
      return 0;
    }
    case 'wheelCar':
      if ((e.off ?? 0) <= 0 && tap(w, e, 0.18) && e.taps! <= 0) {
        e.off = WHEEL.dark;
        m.stars = Math.min(8, m.stars + 1);
      }
      return 0;
    default:
      return dealt;
  }
}

/** The second phase begins: a move in progress ends in good order. */
export function newTurn(w: World, m: MidState): void {
  if (isThird(m.kind)) thirdTurn(m);
  if (m.kind === 'emberFox') hide(w, m);
  if (m.kind === 'wreckingBall') {
    m.modeT = CRANE.swing;
    m.parts[0].taps = CRANE.brake;
  }
  if (m.kind === 'sootBall') {
    m.parts.push(prop(w, 'sootTwin', FIELD_W - m.e.x, m.e.y));
    w.enemies.push(m.parts[m.parts.length - 1]);
    for (const x of SNOW.drifts) drift(w, m, x);
  }
  if (m.kind === 'blastMaster') clearFuses(w, m);
  if (m.kind === 'scarecrow') {
    m.flip = CROW.every;
    for (let i = 0; i < 3; i++) crow(w, m, i);
  }
}

/** The fox slips into its stump: no target of its own, the stump passes the hits on. */
function hide(w: World, m: MidState): void {
  m.mode = 'sit';
  m.modeT = FOX.sit[m.phase - 1];
  m.burst = 1;
  m.under = true;
  m.ghosts = [];
  place(m.e, FOX.stumps[m.slot], FOX.y);
  leave(w, m.e);
}
/** Where a jumper is, `k` of the way from stump to stump. */
export const foxAt = (from: number, to: number, k: number) => ({ x: FOX.stumps[from] + (FOX.stumps[to] - FOX.stumps[from]) * k, y: FOX.y - 20 - Math.sin(k * Math.PI) * FOX.arc });

function drift(w: World, m: MidState, x: number): void {
  const p = part(w, 'snowDrift', x, SNOW.driftY);
  m.parts.push(p);
  w.enemies.push(p);
}
/** The ball's way ahead: from where it is to its next two bounces. */
export function snowPath(x: number, y: number, vx: number, vy: number, r: number): { x: number; y: number }[] {
  const pts = [{ x, y }];
  for (let i = 0; i < 2; i++) {
    const tx = vx > 0 ? (FIELD_W - r - 4 - x) / vx : (r + 4 - x) / vx;
    const ty = vy > 0 ? (SNOW.floor - r - y) / vy : (SNOW.top + r - y) / vy;
    const t = Math.max(0, Math.min(tx, ty));
    x += vx * t;
    y += vy * t;
    if (tx <= ty) vx = -vx;
    else vy = -vy;
    pts.push({ x, y });
  }
  return pts;
}

function crow(w: World, m: MidState, i: number): void {
  const c = part(w, 'strawCrow', m.e.x, m.e.y);
  c.phase = i;
  c.popT = undefined;
  m.parts.push(c);
  w.enemies.push(c);
}

// ---- the fuse
/** Until its first charge has gone off nothing sends the spark back (owner, 2026-12-27: bolts always found it, no charge ever went off). */
export const sparkGuarded = (f: Fuse) => f.laid < 1 || !f.charges[0].gone;
function clearFuses(w: World, m: MidState): void {
  for (const f of m.fuses) f.spark.hp = 0;
  const gone = new Set(m.fuses.map((f) => f.spark));
  w.enemies = w.enemies.filter((e) => !gone.has(e));
  m.parts = m.parts.filter((e) => !gone.has(e));
  m.fuses = [];
}
/** Lays a fuse through the given knots (a smooth line); a charge sits at every knot marked with `charge`. */
function lay(w: World, m: MidState, knots: { x: number; y: number; charge?: boolean }[]): void {
  const pts: Fuse['pts'] = [];
  const charges: Fuse['charges'] = [];
  const at = (i: number) => knots[clamp(i, 0, knots.length - 1)];
  let s = 0;
  const add = (x: number, y: number) => {
    const last = pts[pts.length - 1];
    if (last) s += Math.hypot(x - last.x, y - last.y);
    pts.push({ x, y, s });
  };
  add(knots[0].x, knots[0].y);
  for (let i = 0; i < knots.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 1; j <= 12; j++) {
      const t = j / 12;
      const q = (p0: number, p1: number, p2: number, p3: number) => 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3);
      add(clamp(q(a.x, b.x, c.x, d.x), 14, FIELD_W - 14), q(a.y, b.y, c.y, d.y));
    }
    if (knots[i + 1].charge) charges.push({ x: knots[i + 1].x, y: knots[i + 1].y, s, gone: false });
  }
  const spark = prop(w, 'fuseSpark', knots[0].x, knots[0].y);
  spark.taps = FUSE.taps;
  m.parts.push(spark);
  w.enemies.push(spark);
  m.fuses.push({ pts, charges, spark, at: 0, laid: 0, back: false });
}
/** The point `s` units along a fuse. */
export function fuseAt(f: Fuse, s: number): { x: number; y: number } {
  const i = f.pts.findIndex((p) => p.s >= s);
  if (i < 0) return f.pts[f.pts.length - 1];
  if (i === 0) return f.pts[0];
  const a = f.pts[i - 1], b = f.pts[i];
  const k = (s - a.s) / (b.s - a.s || 1);
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}
const boom = (w: World, x: number, y: number, r: number, harmless = false) => w.midFx.push({ x0: x, y0: y, x1: x, y1: y, w: r, tele: 0, live: 0.35, look: 'blast', harmless });

/** The colour of the Ferris wheel's gondolas that fires now (second phase). */
export const wheelColour = (m: MidState) => m.count % 4;

export const NEW_STEP: Record<NewKind, Step> = {
  /* City: the crane stands, the ball circles; braked to a standstill it drops on the crane */
  wreckingBall(w, m, d) {
    const e = m.e;
    const b = m.parts[0];
    const cx = FIELD_W / 2;
    const orbit = (r: number) => place(b, e.x + Math.cos(m.angle) * r, e.y + Math.sin(m.angle) * r);
    if (m.mode === 'enter') {
      e.x = e.baseX = cx;
      if (rise(m, CRANE.y, d, 125)) {
        m.mode = 'idle';
        m.modeT = CRANE.swing;
      }
      place(b, e.x, e.y + 60);
      return;
    }
    if (m.mode === 'down') {
      place(b, e.x, e.y - 26);
      m.modeT -= d;
      if (m.modeT <= 0) {
        b.taps = CRANE.brake;
        m.spin = -m.spin;
        m.angle = Math.PI / 2;
        m.mode = 'idle';
        m.modeT = CRANE.swing;
        m.burst = 0;
      }
      return;
    }
    // braked: it swings slower and slower, then crashes
    if ((b.taps ?? 0) <= 0 && m.mode !== 'throw' && m.mode !== 'pull') {
      wound(m, CRANE.crash);
      boom(w, e.x, e.y - 20, 40, true);
      w.midFx = w.midFx.filter((f) => f.look === 'blast');
      m.mode = 'down';
      m.modeT = CRANE.down;
      return;
    }
    const drive = 0.3 + 0.7 * clamp((b.taps ?? 0) / CRANE.brake, 0, 1);
    if (m.mode === 'idle') {
      // it runs up to its full circle first (m.burst: 0 to 1)
      m.burst = Math.min(1, m.burst + d * 1.2);
      m.angle += m.spin * CRANE.spin * drive * d;
      orbit(60 + (CRANE.reach - 60) * m.burst);
      // mortar crumbles off on its way over the top
      if (m.cd[0] <= 0 && Math.sin(m.angle) < -0.1 && m.burst >= 1) {
        fan(w, e, b.x, b.y, 2, 0.34 + 0.2 * rnd(w), 112);
        m.cd[0] = 0.75;
      }
      // phase 1: the crane also drops a slow ring of rubble
      if (m.cd[1] <= 0) {
        ring(w, e, e.x, e.y - 20, 9, 66, m.t);
        m.cd[1] = m.phase === 1 ? 3.6 : 6;
      }
      if (m.phase === 2) {
        m.modeT -= d;
        if (m.modeT <= 0) {
          m.mode = 'wind';
          m.modeT = CRANE.wind;
          const a = aimAt(w, e.x, e.y);
          m.tx = Math.cos(a);
          m.ty = Math.sin(a);
          w.midFx.push({ x0: e.x, y0: e.y, x1: e.x + m.tx * 640, y1: e.y + m.ty * 640, w: b.r, tele: CRANE.wind, live: 0, look: 'fire', harmless: true });
        }
      }
    } else if (m.mode === 'wind') {
      m.angle += m.spin * 7 * d;
      orbit(70);
      m.modeT -= d;
      if (m.modeT <= 0) {
        m.mode = 'throw';
        m.burst = 60;
      }
    } else {
      // out along the line to the edge of the field, back on its rope, crumbling to both sides
      const out = m.mode === 'throw';
      m.burst += (out ? CRANE.throw : -CRANE.pull) * d;
      place(b, e.x + m.tx * m.burst, e.y + m.ty * m.burst);
      if (out && (b.x < 6 || b.x > FIELD_W - 6 || b.y < 10 || b.y > FIELD_H)) {
        m.mode = 'pull';
        m.cd[2] = 0;
        ring(w, e, b.x, b.y, 8, 80, 0.3);
      }
      if (!out && m.cd[2] <= 0) {
        for (const k of [-1, 1]) shot(w, e, b.x, b.y, Math.atan2(m.ty, m.tx) + (k * Math.PI) / 2, 62);
        m.cd[2] = 0.17;
      }
      if (!out && m.burst <= 70) {
        m.mode = 'idle';
        m.modeT = CRANE.swing;
        m.angle = Math.atan2(m.ty, m.tx);
        m.spin = -m.spin;
        m.burst = 0.1;
      }
    }
    // the ball slowly picks its swing up again
    b.taps = Math.min(CRANE.brake, (b.taps ?? 0) + d * 0.35);
  },

  /* Forest: the fox sits, spits, jumps to another stump; phantoms and blazing stumps in the second phase */
  emberFox(w, m, d) {
    const e = m.e;
    if (m.mode === 'enter') {
      e.x = e.baseX = FIELD_W / 2;
      const there = rise(m, FOX.y, d, 90);
      for (const p of m.parts) p.y = e.y;
      if (there) hide(w, m);
      return;
    }
    m.modeT -= d;
    if (m.mode === 'sit') {
      // a spit of embers right after landing
      if (m.burst > 0 && m.modeT < FOX.sit[m.phase - 1] - 0.35) {
        m.burst = 0;
        fan(w, e, e.x, e.y - 30, m.phase === 1 ? 3 : 2, 0.5, 112);
      }
      if (m.modeT > 0) return;
      m.from = m.slot;
      const step = rnd(w) < 0.5 ? 1 : 2;
      m.slot = (m.from + step) % 3;
      // the phantoms swap places with it: every stump sends one off and gets one
      m.ghosts = m.phase === 2 ? [1, 2].map((i) => ({ from: (m.from + i) % 3, to: (m.from + i + step) % 3 })) : [];
      m.mode = 'jump';
      m.modeT = FOX.jump;
      m.burstCd = 0.1;
      m.count++;
      m.under = false;
      w.enemies.push(e);
    } else {
      const k = clamp(1 - m.modeT / FOX.jump, 0, 1);
      const p = foxAt(m.from, m.slot, k);
      place(e, p.x, p.y);
      e.dir = m.slot > m.from ? 1 : -1;
      // the tail scatters embers
      m.burstCd -= d;
      if (m.burstCd <= 0) {
        m.burstCd = FOX.tail[m.phase - 1];
        shot(w, e, p.x, p.y, -Math.PI / 2 + (rnd(w) - 0.5) * 1.7, 78 + rnd(w) * 40);
        for (const g of m.ghosts) if (rnd(w) < 0.2) {
          const q = foxAt(g.from, g.to, k);
          shot(w, e, q.x, q.y, -Math.PI / 2 + (rnd(w) - 0.5) * 1.4, 85);
        }
      }
      if (m.modeT <= 0) {
        hide(w, m);
        if (m.phase === 2 && m.count % 3 === 0) {
          for (const x of FOX.stumps) w.midFx.push({ x0: x, y0: FOX.y - 30, x1: x, y1: -20, w: 24, tele: FOX.warn, live: FOX.burn, look: 'fire' });
          m.modeT = Math.max(m.modeT, FOX.warn + 0.4);
        }
      }
    }
  },

  /* Mountains: the ball bounces between the edges, its way marked; hit points are its size */
  sootBall(w, m, d) {
    const e = m.e;
    const share = Math.max(0, e.hp) / m.maxHp;
    e.r = snowR(share, m.phase);
    if (m.mode === 'enter') {
      e.x = e.baseX = 90;
      if (rise(m, 470, d, 90)) {
        m.mode = 'idle';
        m.vx = 0.83;
        m.vy = -0.56;
      }
      return;
    }
    const v = snowV(share, m.phase);
    let x = e.x + m.vx * v * d;
    let y = e.y + m.vy * v * d;
    const twin = m.parts.find((p) => p.kind === 'sootTwin');
    const both = twin ? [e, twin] : [e];
    let side = false, up = false;
    if (x < e.r + 4 || x > FIELD_W - e.r - 4) {
      x = clamp(x, e.r + 4, FIELD_W - e.r - 4);
      m.vx = x < FIELD_W / 2 ? Math.abs(m.vx) : -Math.abs(m.vx);
      side = true;
    }
    if (y > SNOW.floor - e.r) {
      y = SNOW.floor - e.r;
      m.vy = -Math.abs(m.vy);
      // rolling through a snowdrift gives health back
      for (const b of both) for (const p of m.parts) if (p.kind === 'snowDrift' && p.hp > 0 && Math.abs(p.x - (b === e ? x : FIELD_W - x)) < e.r + 22) {
        p.hp = 0;
        p.end = 'saved';
        e.hp = Math.min(m.maxHp / 2, e.hp + m.maxHp * SNOW.regrow);
      }
    } else if (y < SNOW.top + e.r) {
      y = SNOW.top + e.r;
      m.vy = Math.abs(m.vy);
      up = true;
    }
    place(e, x, y);
    m.angle += (m.vx * v * d) / Math.max(12, e.r);
    if (twin) {
      twin.r = e.r;
      place(twin, FIELD_W - x, y);
    }
    // every bounce bursts snowballs off
    if (side) for (const b of both) fan(w, e, b.x, b.y - b.r * 0.4, m.phase === 1 ? 5 : 3, 1.1, 100);
    if (up) for (const b of both) fan(w, e, b.x, b.y - b.r * 0.6, 3, 0.5, 120);
    // a loose lump at the cloud now and then
    if (m.cd[0] <= 0) {
      for (const b of both) fan(w, e, b.x, b.y - b.r * 0.6, 1, 0, 105);
      m.cd[0] = m.phase === 1 ? 1.5 : 2.1;
    }
    if (m.phase === 2 && m.cd[2] <= 0) {
      const free = SNOW.drifts.filter((dx) => !m.parts.some((p) => p.kind === 'snowDrift' && p.x === dx));
      if (free.length) drift(w, m, free[Math.floor(rnd(w) * free.length) % free.length]);
      m.cd[2] = 5;
    }
  },

  /* Ocean: arms from the edges, bursts, and ink over the field in the second phase */
  trashKraken(w, m, d) {
    const e = m.e;
    if (m.mode === 'enter') {
      e.x = e.baseX = FIELD_W / 2;
      if (rise(m, 535, d, 80)) m.mode = 'idle';
      return;
    }
    e.x = e.baseX = FIELD_W / 2 + 26 * Math.sin(m.t * 0.6);
    e.y = 535 + 6 * Math.sin(m.t * 1.4);
    if (m.cd[1] <= 0) {
      m.count++;
      const side = m.count % 2 ? -1 : 1;
      // every second arm comes in at the cloud's height, the others anywhere above the head
      const y = m.count % 2 ? clamp(w.player.y, 70, 400) : 170 + rnd(w) * 230;
      m.arms.push({ side, y, state: 'warn', t: KRAKEN.warn, k: 0, taps: { taps: KRAKEN.taps }, links: [] });
      w.midFx.push({ x0: side < 0 ? 0 : FIELD_W, y0: y, x1: side < 0 ? 215 : FIELD_W - 215, y1: y, w: 14, tele: KRAKEN.warn, live: 0, look: 'line', harmless: true });
      m.cd[1] = m.phase === 1 ? 3.1 : 4.2;
    }
    for (const a of m.arms) stepArm(w, m, a, d);
    m.arms = m.arms.filter((a) => a.state !== 'out' || a.k > 0);
    // aimed bursts of three
    if (m.cd[0] <= 0) {
      m.burst = 3;
      m.burstCd = 0;
      m.cd[0] = 2.5;
    }
    if (m.burst > 0) {
      m.burstCd -= d;
      if (m.burstCd <= 0) {
        fan(w, e, e.x, e.y - e.r * 0.7, 1, 0, 135);
        m.burst--;
        m.burstCd = 0.16;
      }
    }
    if (m.phase === 2) {
      if (m.cd[2] <= 0) {
        if (m.blots.length < 3) m.blots.push({ x: 60 + rnd(w) * (FIELD_W - 120), y: 150 + rnd(w) * 220, r: KRAKEN.ink, life: 1 });
        ring(w, e, e.x, e.y - 20, 11, 70, m.t);
        m.cd[2] = 3.2;
      }
      for (const b of m.blots) b.life -= d / KRAKEN.fade + (raining(w, b) ? d * KRAKEN.wash : 0);
      m.blots = m.blots.filter((b) => b.life > 0);
    }
  },

  /* Mine: the truck lays a fuse, the spark runs up it from charge to charge */
  blastMaster(w, m, d) {
    const e = m.e;
    if (m.mode === 'enter') {
      e.x = e.baseX = FIELD_W / 2;
      e.dir = 1;
      if (rise(m, 538, d, 70)) {
        m.mode = 'drive';
        m.tx = 90;
      }
      return;
    }
    if (m.mode === 'idle') m.mode = 'drive';
    // it drives to the other side while there is no fuse (in the second phase all the time)
    if (m.mode === 'drive' || m.phase === 2) {
      const dir = m.tx > e.x ? 1 : -1;
      e.dir = dir;
      e.x = e.baseX = e.x + dir * (m.mode === 'drive' ? 130 : 45) * d;
      if ((m.tx - e.x) * dir <= 0) {
        m.tx = e.x > FIELD_W / 2 ? 60 + rnd(w) * 60 : FIELD_W - 60 - rnd(w) * 60;
        if (m.mode === 'drive') light(w, m);
      }
    }
    for (const f of [...m.fuses]) stepFuse(w, m, f, d);
    if (m.mode === 'burn' && m.fuses.length === 0) {
      m.mode = 'drive';
    }
    // the crew throws lumps at the cloud; dynamite in arcs in the second phase
    if (m.cd[0] <= 0) {
      fan(w, e, e.x, e.y - e.r, 2, 0.3, 122);
      m.cd[0] = 1.35;
    }
    if (m.phase === 2 && m.cd[1] <= 0) {
      const a = aimAt(w, e.x, e.y);
      for (let i = -1; i <= 1; i++) shot(w, e, e.x, e.y - e.r, a + i * 0.24, 335, { grav: 130, life: 6.5 });
      m.cd[1] = 2.8;
    }
  },

  /* Night: the wheel turns, lit gondolas fire outwards */
  ferrisWheel(w, m, d) {
    const e = m.e;
    const seat = () => m.parts.forEach((c, i) => place(c, e.x + Math.cos(m.angle + (i * Math.PI) / 4) * WHEEL.r, e.y + Math.sin(m.angle + (i * Math.PI) / 4) * WHEEL.r));
    if (m.mode === 'enter') {
      e.x = e.baseX = FIELD_W / 2;
      if (rise(m, WHEEL.y, d, 110)) m.mode = 'idle';
      seat();
      return;
    }
    m.angle += m.spin * WHEEL.turn[m.phase - 1] * d;
    if (m.phase === 2) {
      m.flip -= d;
      if (m.flip <= 0) {
        m.spin = -m.spin;
        m.flip = WHEEL.flip;
      }
      if (m.cd[1] <= 0) {
        m.count++;
        m.cd[1] = WHEEL.colour;
      }
    }
    seat();
    m.parts.forEach((c, i) => {
      if ((c.off ?? 0) > 0) {
        // dark: no target, no shots, until its lights come back
        if (w.enemies.includes(c)) leave(w, c);
        c.off! -= d;
        if (c.off! <= 0) {
          c.taps = WHEEL.taps;
          c.fireCd = 1;
          w.enemies.push(c);
        }
        return;
      }
      c.fireCd -= d;
      const a = m.angle + (i * Math.PI) / 4;
      if (c.fireCd > 0 || (m.phase === 2 && c.look !== wheelColour(m))) return;
      if (Math.sin(a) < 0.35) shot(w, e, c.x + Math.cos(a) * 18, c.y + Math.sin(a) * 18, a, m.phase === 1 ? 88 : 104);
      c.fireCd = m.phase === 1 ? 0.95 : 0.26;
    });
    // the hub flashes at the cloud
    if (m.cd[0] <= 0) {
      fan(w, e, e.x, e.y - e.r, 3, 0.5, 112);
      m.cd[0] = m.phase === 1 ? 2.2 : 2.6;
    }
  },

  /* Prairie: it goes where the cloud's mirror image goes */
  scarecrow(w, m, d) {
    const e = m.e;
    if (m.mode === 'enter') {
      e.x = e.baseX = FIELD_W / 2;
      if (rise(m, CROW.y, d, 100)) m.mode = 'idle';
      return;
    }
    if (m.phase === 2) {
      m.flip -= d;
      if (m.flip <= -CROW.still) m.flip = CROW.every;
    }
    const still = m.phase === 2 && m.flip <= 0;
    if (!still) {
      const want = clamp(FIELD_W - w.player.x, 40, FIELD_W - 40);
      const go = CROW.speed[m.phase - 1] * d;
      e.x = e.baseX = e.x + clamp(want - e.x, -go, go);
    }
    // straw in fans: densest where it stands right below the cloud
    if (m.cd[0] <= 0) {
      const near = Math.abs(e.x - w.player.x) < CROW.near;
      fan(w, e, e.x, e.y - e.r, near ? 5 : 2, near ? 1.1 : 0.4, 112);
      m.cd[0] = m.phase === 1 ? 1.5 : 2.3;
    }
    if (m.phase === 2) stepCrows(w, m, d);
  },
};

/** The cloud's rain falls on a blot: it hangs above it. */
export const raining = (w: World, b: InkBlot) => w.player.y < b.y + b.r && Math.abs(w.player.x - b.x) < b.r;

/** An arm: bubbles and a line, then it reaches in, stays, and pulls back (at once when it was hit enough). */
function stepArm(w: World, m: MidState, a: KrakenArm, d: number): void {
  a.t -= d;
  if (a.state === 'warn') {
    if (a.t > 0) return;
    a.state = 'in';
    for (let i = 0; i < KRAKEN.links; i++) {
      const l = prop(w, 'krakenArm', a.side < 0 ? -40 : FIELD_W + 40, a.y);
      l.r = 14 - i * 0.6;
      a.links.push(l);
    }
    w.enemies.push(...a.links);
  }
  if (a.state === 'in') {
    a.k = Math.min(1, a.k + d * 1.9);
    if (a.k >= 1) {
      a.state = 'hold';
      a.t = KRAKEN.hold;
    }
  } else if (a.state === 'hold' && a.t <= 0) a.state = 'out';
  if (a.state === 'out') a.k = Math.max(0, a.k - d * 1.7);
  const len = KRAKEN.links * KRAKEN.gap;
  a.links.forEach((l, i) => {
    const x = -20 + (i + 1) * KRAKEN.gap - len * (1 - a.k);
    // links still outside the field wait at its edge, where nothing culls them
    place(l, a.side < 0 ? Math.max(-45, x) : FIELD_W - Math.max(-45, x), a.y + Math.sin(m.t * 2.6 - i * 0.7) * (3 + i * 1.1));
  });
  if (a.state === 'out' && a.k <= 0) {
    const gone = new Set(a.links);
    w.enemies = w.enemies.filter((e) => !gone.has(e));
    a.links = [];
  }
}

/** Lays the next fuse or, in the second phase, two that fork; the last charge always lies near the cloud. */
function light(w: World, m: MidState): void {
  const start = { x: m.e.x, y: m.e.y - 16 };
  const near = { x: clamp(w.player.x + (rnd(w) - 0.5) * 60, 50, FIELD_W - 50), y: clamp(w.player.y + 10, 90, 260), charge: true };
  const mirror = (x: number) => clamp(FIELD_W - x + (rnd(w) - 0.5) * 60, 60, FIELD_W - 60);
  const midY = (k: number) => start.y + (near.y - start.y) * k;
  if (m.phase === 1) lay(w, m, [start, { x: near.x > FIELD_W / 2 ? 90 : 270, y: midY(0.38), charge: true }, { x: mirror(near.x) * 0.5 + 90, y: midY(0.7), charge: true }, near]);
  else {
    // the other branch keeps clear of the cloud's, on the side with more room
    const side = near.x > FIELD_W / 2 ? -1 : 1;
    const far = clamp(near.x + side * (120 + rnd(w) * 60), 50, FIELD_W - 50);
    const fork = { x: start.x * 0.5 + 90, y: midY(0.25) };
    lay(w, m, [start, fork, { x: near.x, y: midY(0.62), charge: true }, near]);
    lay(w, m, [start, fork, { x: near.x + (far - near.x) * 0.9, y: midY(0.5), charge: true }, { x: far, y: clamp(near.y + 20, 110, 260), charge: true }]);
  }
  m.mode = 'burn';
}

function stepFuse(w: World, m: MidState, f: Fuse, d: number): void {
  const end = () => {
    f.spark.hp = 0;
    leave(w, f.spark);
    m.fuses = m.fuses.filter((o) => o !== f);
  };
  if (f.laid < 1) {
    f.laid = Math.min(1, f.laid + d / FUSE.lay);
    return;
  }
  f.at += (f.back ? -FUSE.back : FUSE.speed) * d;
  const p = fuseAt(f, Math.max(0, f.at));
  place(f.spark, p.x, p.y);
  if (f.back) {
    // back at the truck: the charges go off where they came from
    if (f.at > 0) return;
    wound(m, FUSE.cost);
    m.flash = Math.max(m.flash, 0.25);
    boom(w, m.e.x, m.e.y - 10, 46, true);
    end();
    return;
  }
  for (const c of f.charges) {
    if (c.gone || f.at < c.s) continue;
    c.gone = true;
    boom(w, c.x, c.y, FUSE.blast);
    ring(w, m.e, c.x, c.y, 8, 74, c.s);
  }
  if (f.at >= f.pts[f.pts.length - 1].s) end();
}

/** The straw crows circle the scarecrow and dive up a marked lane one after another; a shot one comes back after a while. */
function stepCrows(w: World, m: MidState, d: number): void {
  const e = m.e;
  if (m.cd[1] <= 0) {
    const c = m.parts.filter((p) => p.kind === 'strawCrow' && p.tele === undefined && !p.loose)[0];
    if (c) {
      c.tele = CROW.warn;
      c.bvx = clamp(w.player.x, 20, FIELD_W - 20);
      w.midFx.push({ x0: c.bvx, y0: 560, x1: c.bvx, y1: -20, w: 14, tele: CROW.warn, live: 0, look: 'lane', harmless: true });
    }
    m.cd[1] = 1.7;
  }
  for (const c of m.parts) {
    if (c.kind !== 'strawCrow') continue;
    if (c.loose) {
      // racing up the lane; over the top edge it comes back in from below
      c.y -= 470 * d;
      if (c.y < -c.r) {
        c.loose = undefined;
        place(c, c.x, FIELD_H + 20);
      }
      continue;
    }
    const diving = c.tele !== undefined;
    const a = m.t * 1.7 + (c.phase * Math.PI * 2) / 3;
    const tx = diving ? c.bvx! : e.x + Math.cos(a) * 66;
    const ty = diving ? 560 : e.y - 30 + Math.sin(a) * 34;
    const k = Math.min(1, d * (diving ? 7 : 4));
    place(c, c.x + (tx - c.x) * k, c.y + (ty - c.y) * k);
    if (diving) {
      c.tele! -= d;
      if (c.tele! <= 0) {
        c.tele = undefined;
        c.loose = true;
        place(c, tx, c.y);
      }
    }
  }
  if (m.cd[2] <= 0) {
    const have = m.parts.filter((p) => p.kind === 'strawCrow').map((p) => p.phase);
    const missing = [0, 1, 2].find((i) => !have.includes(i));
    if (missing !== undefined) crow(w, m, missing);
    m.cd[2] = 4;
  }
}
