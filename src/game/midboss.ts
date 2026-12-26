import type { CampaignId } from './campaigns';
import { scatter } from './coins';
import { HARD } from './difficulty';
import { ENEMY_DEFS, shotRadius, type EnemyKind, type MidBossKind } from './enemies';
import { FIELD_H, FIELD_W, GROUND_Y } from './field';
import { addEnemy, bloom, makeEnemy } from './spawn';
import type { Enemy, World } from './sim';

/**
 * Mid-bosses (owner, 2026-12-19; plan 12): every campaign has one, in a wave of its own between waves 3 and 4 (after
 * wave 3's shop, with a shop after it), only on "Schwer". The wave ends when it is beaten. Each has its own look,
 * attacks and mechanic and one or two phases:
 *
 * - City, **Stauwurm** (traffic-jam worm): a bus with four cars in tow snakes through the lower field. The cars are
 *   armoured, only the bus takes damage. Honking ripples down the line as soot rings; from half health the last car
 *   breaks loose and shoots straight up its marked lane, and the bus fires aimed exhaust bursts.
 * - Forest, **Borkenkäfer-Königin** (bark-beetle queen): lays egg clutches that hatch into three beetles unless they
 *   are shot, and flings resin that arcs back down. From half health her wings open and she dives up a marked lane.
 * - Mountains, **Pistenwalze** (snow groomer): drives along the ground, fires soot snowballs and pushes walls of black
 *   snow up the field with one gap; from half health two walls in a row with different gaps.
 * - Ocean, **Geisternetz** (ghost net): three buoys hold it and armour it; each casts a fishing line along a marked
 *   line. Once the buoys are gone the net spins and sheds a double spiral of microplastic.
 * - Mine, **Riesenbohrer** (giant drill): digs through the pit and surfaces where a dust ring marks it, flinging coal;
 *   it only takes damage while it is up. From half health it surfaces faster and lays blast charges.
 * - Night, **Lasershow** (laser rig): two opposite beams sweep round it after a warning; from half health it marks a
 *   grid of lines through the cloud – one along, one across – that flash a moment later.
 * - Prairie, **Ballenpresse** (baler): drives along the ground and ejects hay bales that rise as cover and burst into
 *   chaff when shot. From half health the bales come out burning and burst on their own; a grain stream joins in.
 *
 * Every attack that is not a plain shot is announced first (`MidFx` with `tele`). Hit points (×10 scale) are a
 * starting value for playtests; on "Schwer" a mid-boss has `HARD.bossHp` times as many and runs `HARD.bossPace` faster,
 * like the bosses, and the "Schwer" factor for ordinary enemies does not apply (test worlds may run it on other levels).
 */

export type MidKind = MidBossKind;

/** The mid-boss of each campaign. */
export const MID_OF: Record<CampaignId, MidKind> = {
  city: 'jamBus',
  forest: 'beetleQueen',
  mountains: 'groomer',
  ocean: 'ghostNet',
  mine: 'megaDrill',
  night: 'laserRig',
  prairie: 'balePress',
};
export const MID_KINDS = Object.values(MID_OF);
/** The mid-boss wave comes after this wave (and counts as this wave for its tuning). */
export const MID_SECTION = 3;
/** Share of its hit points at which a mid-boss with two phases turns to the second. */
export const MID_PHASE_AT = 0.5;
/** Seconds its name is shown when it arrives. */
export const MID_INTRO = 2.5;
/** Coins of the extra pile it leaves (on top of an elite's). */
export const MID_COINS = 30;

/** A line or band that is announced (`tele` s, drawn faint and dashed) and then hurts (`live` s). */
export interface MidFx {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Half width of the hurting line. */
  w: number;
  tele: number;
  live: number;
  /** How it is drawn: a laser, a fishing line, a lane something will race up, a wall's warning, a dust ring (x0/y0, radius w). */
  look: 'laser' | 'line' | 'lane' | 'wall' | 'ring';
  /** Lanes and rings only announce: they never hurt themselves. */
  harmless?: boolean;
  /** One of the laser rig's turning beams: replaced every step. */
  sweep?: boolean;
}

/** What a running mid-boss keeps besides its enemy: phase, clock and the state of its attacks. */
export interface MidState {
  kind: MidKind;
  e: Enemy;
  maxHp: number;
  phase: 1 | 2;
  /** Seconds since it arrived (its own clock; faster on "Schwer"). */
  t: number;
  /** Seconds left of its name banner, and of the flash when the second phase starts. */
  intro: number;
  flash: number;
  /** Cooldowns of its attacks. */
  cd: number[];
  /** City: the bus's way, for the cars to follow; the honk running down the line. */
  trail: { t: number; x: number; y: number }[];
  honk: number;
  honkCd: number;
  /** Parts it carries (cars, buoys) in their order. */
  parts: Enemy[];
  /** A move in progress: the queen's dive, the drill's dig, a burst. */
  mode: string;
  modeT: number;
  tx: number;
  ty: number;
  burst: number;
  burstCd: number;
  angle: number;
  spin: number;
  /** Mine: hidden underground (not in the enemy list). */
  under: boolean;
}

const rnd = (w: World) => w.rand();
const aimAt = (w: World, x: number, y: number) => Math.atan2(w.player.y - y, w.player.x - x);

/** One enemy shot of a mid-boss (Heat Storm makes it faster), with extras such as gravity or a wave. */
function shot(w: World, e: Enemy, x: number, y: number, a: number, speed: number, extra: Partial<World['enemyShots'][number]> = {}): void {
  const v = speed * w.stats.enemyShotSpeed;
  w.enemyShots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: shotRadius(w.campaign), from: e.kind, ...extra });
}
function ring(w: World, e: Enemy, x: number, y: number, n: number, speed: number, off = 0, extra: Partial<World['enemyShots'][number]> = {}): void {
  for (let i = 0; i < n; i++) shot(w, e, x, y, off + (i * Math.PI * 2) / n, speed, extra);
}

/** A part or minion of a mid-boss: tuned to the section like a scripted enemy, but never placed by the crowd rules. */
function part(w: World, kind: EnemyKind, x: number, y: number): Enemy {
  const p = makeEnemy(kind, x, y);
  p.hp = Math.max(10, Math.round((p.hp * w.tune.hp) / 10) * 10);
  p.part = true;
  return p;
}
function minion(w: World, kind: EnemyKind, x: number, y: number): Enemy {
  const p = makeEnemy(kind, x, y);
  p.hp = Math.max(10, Math.round((p.hp * w.tune.hp) / 10) * 10);
  w.enemies.push(p);
  return p;
}

/** A run has the mid-boss wave after wave 3 only on "Schwer" (owner, 2026-12-19: its own wave, only on "Schwer"). */
export function midDue(hard: boolean): boolean {
  return hard;
}

/**
 * Brings the mid-boss once its wave has started (a moment of calm first) and the field is clear; call every step. Returns
 * whether it arrived this step.
 */
export function stepMidArrival(w: World): boolean {
  if (w.midState !== 'pending') return false;
  const spawned = w.nextSpawn >= w.script.length && (w.script.length > 0 || w.time >= w.length);
  if (!spawned || w.enemies.length > 0 || w.cables.length > 0 || w.belts.length > 0) return false;
  const kind = MID_OF[w.campaign];
  const def = ENEMY_DEFS[kind];
  const e = makeEnemy(kind, FIELD_W / 2, FIELD_H + def.r + 10);
  e.hp = Math.round(def.hp * (w.hard ? HARD.bossHp : 1) * (w.run?.bossHp ?? 1));
  e.mid = true;
  w.enemies.push(e);
  w.mid = {
    kind, e, maxHp: e.hp, phase: 1, t: 0, intro: MID_INTRO, flash: 0, cd: [1.5, 2.5, 3.5], trail: [], honk: -1, honkCd: 0, parts: [],
    mode: 'enter', modeT: 0, tx: FIELD_W / 2, ty: 0, burst: 0, burstCd: 0, angle: 0, spin: 1, under: false,
  };
  w.midState = 'active';
  if (kind === 'jamBus') for (let i = 0; i < 4; i++) w.mid.parts.push(part(w, 'jamCar', e.x, e.y + 40 * (i + 1)));
  if (kind === 'ghostNet') for (let i = 0; i < 3; i++) w.mid.parts.push(part(w, 'netBuoy', e.x, e.y));
  w.enemies.push(...w.mid.parts);
  return true;
}

/** Whether a hit on this enemy bounces off: the jam's cars, the ghost net while a buoy holds it, the drill underground. */
export function midArmoured(w: World, e: Enemy): boolean {
  const m = w.mid;
  if (!m) return false;
  if (e.kind === 'jamCar' && e.part && !e.loose) return true;
  if (e === m.e && m.kind === 'ghostNet' && m.parts.some((p) => p.hp > 0)) return true;
  if (e === m.e && m.under) return true;
  if (e === m.e && arriving(m)) return true;
  return false;
}

/** Still on its way in to its starting place: it cannot be hurt yet (owner, 2026-12-20). */
export function arriving(m: MidState): boolean {
  return m.kind === 'jamBus' ? m.t < JAM_ENTER : m.mode === 'enter';
}
/** Seconds the jam bus takes to drive in from below. */
const JAM_ENTER = 2.5;

/** A minion of a mid-boss is down: a hay bale bursts into chaff (or fire). */
export function midPop(w: World, e: Enemy): void {
  if (!e.pop) return;
  if (e.pop === 'fire') ring(w, e, e.x, e.y, 8, 75, e.age);
  else ring(w, e, e.x, e.y, 6, 70, e.age, { grain: true });
  e.pop = undefined;
}

/** Hay bales that burn burst on their own, egg clutches hatch: once per step for every minion. */
function stepMinions(w: World, dt: number): void {
  const born: Enemy[] = [];
  for (const e of w.enemies) {
    if (e.hp <= 0) continue;
    if (e.popT !== undefined) {
      e.popT -= dt;
      if (e.popT <= 0) {
        e.popT = undefined;
        midPop(w, e);
        e.hp = 0;
      }
    }
    if (e.hatch !== undefined) {
      e.hatch -= dt;
      if (e.hatch <= 0) {
        e.hatch = undefined;
        e.hp = 0;
        for (let i = -1; i <= 1; i++) {
          const b = makeEnemy('barkBeetle', e.x + i * 16, e.y - 6);
          b.hp = Math.max(10, Math.round((b.hp * w.tune.hp) / 10) * 10);
          born.push(b);
        }
      }
    }
  }
  w.enemies.push(...born);
}

/** Lines and rings: count down their warning and their time, and hurt the cloud while they are live. */
export function midFxHits(w: World, hits: (x: number, y: number, r: number) => boolean): boolean {
  for (const f of w.midFx) {
    if (f.tele > 0 || f.live <= 0 || f.harmless) continue;
    // the nearest point of the line to the cloud
    const dx = f.x1 - f.x0, dy = f.y1 - f.y0;
    const len2 = dx * dx + dy * dy || 1;
    const k = Math.max(0, Math.min(1, ((w.player.x - f.x0) * dx + (w.player.y - f.y0) * dy) / len2));
    if (hits(f.x0 + dx * k, f.y0 + dy * k, f.w)) return true;
  }
  return false;
}

/** A line from (x, y) in direction `a` to the edge of the field (long enough to leave it). */
function toEdge(x: number, y: number, a: number): { x1: number; y1: number } {
  return { x1: x + Math.cos(a) * 900, y1: y + Math.sin(a) * 900 };
}

/** Runs the mid-boss: its moves, attacks and phase; call every step after the enemies moved. */
export function stepMid(w: World, dt: number): void {
  stepMinions(w, dt);
  for (const f of w.midFx) {
    if (f.tele > 0) f.tele -= dt;
    else f.live -= dt;
  }
  w.midFx = w.midFx.filter((f) => f.tele > 0 || f.live > 0);
  stepMidArrival(w);
  const m = w.mid;
  if (!m) return;
  const e = m.e;
  if (e.hp <= 0) {
    finishMid(w);
    return;
  }
  const pace = (w.hard ? HARD.bossPace : 1) * (w.run?.pace ?? 1);
  const d = dt * pace;
  m.t += d;
  m.intro = Math.max(0, m.intro - dt);
  m.flash = Math.max(0, m.flash - dt);
  for (let i = 0; i < m.cd.length; i++) m.cd[i] -= d;
  // a mid-boss with two phases turns at half health (the ghost net turns when its buoys are gone)
  if (m.phase === 1 && m.kind !== 'ghostNet' && e.hp <= m.maxHp * MID_PHASE_AT) turn(w, m);
  if (m.phase === 1 && m.kind === 'ghostNet' && m.parts.every((p) => p.hp <= 0)) turn(w, m);
  // Thunderclap holds it a moment – but not on its way in: it still reaches its place
  if ((e.stun ?? 0) > 0 && !arriving(m)) return;
  STEP[m.kind](w, m, d);
  // parts are gone with their enemy
  m.parts = m.parts.filter((p) => p.hp > 0);
}

function turn(w: World, m: MidState): void {
  // a sweep in progress ends with the phase (its beams would otherwise hang on the spot)
  w.midFx = w.midFx.filter((f) => !f.sweep);
  m.phase = 2;
  m.flash = 0.6;
  m.mode = 'idle';
  m.modeT = 0;
  m.cd = [1.2, 2, 3];
}

/** It is down: its parts go with it, its lines fade, an extra pile of coins drops, and its wave ends. Whatever else is on
 * the field goes too, shots included, as with a boss (owner, 2026-12-26: the wave went on until the last enemy was gone). */
function finishMid(w: World): void {
  const m = w.mid!;
  for (const o of [...m.parts, ...w.enemies]) {
    if (o.hp <= 0) continue;
    o.hp = 0;
    if (ENEMY_DEFS[o.kind].flower) bloom(w, o);
    else o.end = 'kill';
  }
  w.enemyShots = [];
  w.dust = [];
  w.midFx = [];
  w.midWalls = [];
  // the boss rush pays its reward directly (plan 14)
  if (!w.run?.rush) scatter(w, m.e.x, m.e.y, 6, Math.round(MID_COINS * (w.easy ? 1.2 : 1)));
  w.mid = null;
  w.midState = 'done';
}


/** Rises from below the field to `y`; returns whether it has arrived. */
function rise(m: MidState, y: number, d: number, speed = 90): boolean {
  if (m.e.y <= y) return true;
  m.e.y = Math.max(y, m.e.y - speed * d);
  return m.e.y <= y;
}

type Step = (w: World, m: MidState, d: number) => void;

/** Beetle queen's resin: launch speed and the pull back down. */
const RESIN_SPEED = 330;
const RESIN_GRAV = 130;
/** Giant drill: seconds the dust ring marks the spot before it breaks through. */
const DRILL_WARN = 1;
/** Giant drill: volleys each time it is up, the time between them, and how long it stays up – three volleys and 5 s since
 * 2026-12-26 (owner; before two and 3.6 s): it vanished too soon. */
export const DRILL_VOLLEYS = 3;
const DRILL_VOLLEY_GAP = 1.4;
export const DRILL_UP = 5;
/**
 * Laser Show: how long the two beams burn and how fast they turn (rad/s). Owner, 2026-12-20: the first beams (3.2 s at
 * 0.55, about 100°) were far too harmless – now they turn about 210°, so the cloud has to circle with them, best close
 * to the rig where that is a short way. The rush's pace does not count for them (owner, 2026-12-25: in pass 2 they turned
 * far too fast): warning, burning and turning stay as in pass 1, only the pauses get shorter. Owner, 2026-12-26: easier, to
 * fit the other mid-bosses – 1.8 s of warning instead of 1.4, 0.75 rad/s instead of 0.9 (about 170°), and "Schwer" does not
 * speed the beams up either (it did, by a fifth).
 */
const SWEEP_WARN = 1.8;
const SWEEP_LIVE = 4;
const SWEEP_TURN = 0.75;
/** Laser Show, phase 2: seconds the grid's lines are marked before they flash, and between two attacks (1.1 and 3.2 until 2026-12-26). */
const GRID_WARN = 1.4;
const GRID_EVERY = 3.6;

const STEP: Record<MidKind, Step> = {
  /* City: the bus snakes along a figure of eight, the cars follow its way at fixed delays */
  jamBus(w, m, d) {
    const e = m.e;
    const s = m.t;
    const px = FIELD_W / 2 + 120 * Math.sin(0.45 * s);
    const py = 450 + 45 * Math.sin(0.9 * s);
    // it drives in from below over the first 2.5 s
    const k = Math.min(1, s / JAM_ENTER);
    e.x = e.baseX = px;
    e.y = py * k + (FIELD_H + 60) * (1 - k);
    m.trail.push({ t: s, x: e.x, y: e.y });
    while (m.trail.length > 2 && m.trail[0].t < s - 6) m.trail.shift();
    // the cars follow the bus's way at fixed gaps along it (below the field while the way is still short)
    const GAP = 34;
    let want = GAP, walked = 0, j = m.trail.length - 1;
    for (const c of m.parts) {
      if (c.loose) continue;
      while (j > 0) {
        const a = m.trail[j], b = m.trail[j - 1];
        const seg = Math.hypot(a.x - b.x, a.y - b.y);
        if (walked + seg >= want) {
          const k = seg > 0 ? (want - walked) / seg : 0;
          c.x = c.baseX = a.x + (b.x - a.x) * k;
          c.y = a.y + (b.y - a.y) * k;
          break;
        }
        walked += seg;
        j--;
      }
      if (j === 0) {
        const last = m.trail[0];
        c.x = c.baseX = last.x;
        c.y = last.y + (want - walked);
      }
      want += GAP;
    }
    if (s < JAM_ENTER) return;
    // Hupkonzert: a honk runs down the line, each car a ring of soot
    if (m.cd[0] <= 0 && m.honk < 0) {
      m.honk = 0;
      m.honkCd = 0;
      m.cd[0] = m.phase === 1 ? 3.4 : 4.2;
    }
    if (m.honk >= 0) {
      m.honkCd -= d;
      if (m.honkCd <= 0) {
        const line = [e, ...m.parts.filter((c) => !c.loose)];
        const who = line[m.honk];
        if (who) ring(w, e, who.x, who.y, 6, 62, m.honk * 0.5);
        m.honk++;
        m.honkCd = 0.22;
        if (m.honk >= line.length) m.honk = -1;
      }
    }
    if (m.phase === 2) {
      // Auffahrunfall: the last car comes loose and races straight up its marked lane
      if (m.cd[1] <= 0) {
        const last = [...m.parts].reverse().find((c) => !c.loose && c.hp > 0);
        if (last) {
          last.loose = true;
          last.bvy = 0;
          last.tele = 0.9;
          w.midFx.push({ x0: last.x, y0: last.y, x1: last.x, y1: -20, w: last.r, tele: 0.9, live: 0, look: 'lane', harmless: true });
        }
        m.cd[1] = 4;
      }
      // the bus fires aimed exhaust bursts of three
      if (m.cd[2] <= 0) {
        m.burst = 3;
        m.burstCd = 0;
        m.cd[2] = 2.2;
      }
      if (m.burst > 0) {
        m.burstCd -= d;
        if (m.burstCd <= 0) {
          shot(w, e, e.x, e.y - e.r, aimAt(w, e.x, e.y), 100);
          m.burst--;
          m.burstCd = 0.15;
        }
      }
    }
    // loose cars: a moment on the spot, then straight up; they can be shot now
    for (const c of m.parts) {
      if (!c.loose) continue;
      if ((c.tele ?? 0) > 0) {
        c.tele! -= d;
        continue;
      }
      c.bvy = Math.max(-280, (c.bvy ?? 0) - 600 * d);
      c.y += c.bvy * d;
      if (c.y < -c.r - 10) c.hp = 0;
    }
  },

  /* Forest: the queen sways in the lower field, lays eggs and flings resin; in phase 2 she dives up a marked lane */
  beetleQueen(w, m, d) {
    const e = m.e;
    const homeY = 440;
    if (m.mode === 'enter') {
      e.x = e.baseX = FIELD_W / 2;
      if (rise(m, homeY, d)) m.mode = 'idle';
      return;
    }
    if (m.mode === 'idle' || m.mode === 'back') {
      e.x = e.baseX = e.x + (FIELD_W / 2 + 95 * Math.sin(0.5 * m.t) - e.x) * Math.min(1, d * 3);
      if (m.mode === 'back') {
        e.y = Math.min(homeY, e.y + 220 * d);
        if (e.y >= homeY) m.mode = 'idle';
      }
    }
    // Gelege: clutches of eggs that hatch into three beetles unless shot
    if (m.cd[0] <= 0 && m.mode === 'idle') {
      const n = m.phase === 1 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const side = n === 1 ? (rnd(w) < 0.5 ? -1 : 1) : i === 0 ? -1 : 1;
        const egg = minion(w, 'beetleEgg', Math.max(30, Math.min(FIELD_W - 30, e.x + side * (55 + rnd(w) * 35))), e.y + 30);
        egg.hatch = 4;
      }
      m.cd[0] = m.phase === 1 ? 5 : 6;
    }
    // resin: a fan of five drops flung at the cloud that arc back down – high enough to reach almost to the top edge
    // (owner, 2026-12-20; straight up it climbs about 420 units from the queen at y 440)
    if (m.cd[1] <= 0 && m.mode === 'idle') {
      const a = aimAt(w, e.x, e.y);
      for (let i = 0; i < 5; i++) shot(w, e, e.x, e.y - e.r * 0.6, a + (i / 4 - 0.5) * 0.9, RESIN_SPEED, { grav: RESIN_GRAV, life: 6.5 });
      m.cd[1] = 2.6;
    }
    if (m.phase === 2) {
      // Sturzflug: she marks a lane at the cloud and dives up it, then flies back
      if (m.cd[2] <= 0 && m.mode === 'idle') {
        m.mode = 'aim';
        m.modeT = 1;
        m.tx = Math.max(40, Math.min(FIELD_W - 40, w.player.x));
        w.midFx.push({ x0: m.tx, y0: e.y, x1: m.tx, y1: -20, w: e.r, tele: 1, live: 0, look: 'lane', harmless: true });
        m.cd[2] = 4.5;
      }
      if (m.mode === 'aim') {
        e.x = e.baseX = e.x + (m.tx - e.x) * Math.min(1, d * 6);
        m.modeT -= d;
        if (m.modeT <= 0) m.mode = 'dive';
      } else if (m.mode === 'dive') {
        e.x = e.baseX = m.tx;
        e.y -= 430 * d;
        if (e.y <= 60) m.mode = 'back';
      }
    }
  },

  /* Mountains: the groomer drives along the ground, fires snowballs and pushes walls of black snow with a gap */
  groomer(w, m, d) {
    const e = m.e;
    const y = GROUND_Y - e.r + 4;
    if (m.mode === 'enter') {
      e.x = e.baseX = FIELD_W / 2;
      if (rise(m, y, d, 70)) {
        m.mode = 'idle';
        e.dir = 1;
      }
      return;
    }
    e.baseX += (e.dir ?? 1) * 45 * d;
    if (e.baseX < 50) e.dir = 1;
    else if (e.baseX > FIELD_W - 50) e.dir = -1;
    e.x = e.baseX;
    e.y = y;
    // Kunstschnee: a soot snowball from the cannon (in phase 2 every second one is a big one)
    if (m.cd[0] <= 0) {
      m.burst++;
      const big = m.phase === 2 && m.burst % 2 === 0;
      minion(w, big ? 'snowballBig' : 'snowball', e.x + (e.dir ?? 1) * 16, e.y - e.r - 10);
      m.cd[0] = 2.6;
    }
    // Schneewand: a wall of black snow with one gap rises up the field, announced along the ground
    if (m.cd[1] <= 0) {
      const walls = m.phase === 1 ? 1 : 2;
      for (let i = 0; i < walls; i++) {
        const gap = 60 + rnd(w) * (FIELD_W - 120);
        const wy = e.y - e.r - 8;
        // phase 2's second wall follows 20 % further behind (owner, 2026-12-20)
        const delay = 1.1 + i * 1.32;
        w.midFx.push({ x0: 4, y0: wy, x1: gap - 42, y1: wy, w: 4, tele: delay, live: 0, look: 'wall', harmless: true });
        w.midFx.push({ x0: gap + 42, y0: wy, x1: FIELD_W - 4, y1: wy, w: 4, tele: delay, live: 0, look: 'wall', harmless: true });
        (w.midWalls ??= []).push({ t: delay, y: wy, gap });
      }
      // phase 1: a wall every 4 s (owner, 2026-12-20: twice as often as the first 8 s)
      m.cd[1] = m.phase === 1 ? 4 : 6.5;
    }
    for (const wall of w.midWalls ?? []) {
      wall.t -= d;
      if (wall.t > 0) continue;
      for (let x = 10; x <= FIELD_W - 10; x += 19) {
        if (Math.abs(x - wall.gap) < 42) continue;
        shot(w, e, x, wall.y, -Math.PI / 2, 62);
      }
    }
    w.midWalls = (w.midWalls ?? []).filter((wall) => wall.t > 0);
  },

  /* Ocean: three buoys circle the net and armour it, each casting fishing lines; then the net spins out a spiral */
  ghostNet(w, m, d) {
    const e = m.e;
    if (m.mode === 'enter') {
      e.x = e.baseX = FIELD_W / 2;
      rise(m, 430, d);
      if (e.y <= 430) m.mode = 'idle';
    } else {
      e.x = e.baseX = FIELD_W / 2 + 70 * Math.sin(0.35 * m.t);
      e.y = 430 + 14 * Math.sin(0.8 * m.t);
    }
    m.angle += 0.5 * d;
    m.parts.forEach((b, i) => {
      const a = m.angle + (i * Math.PI * 2) / 3;
      b.x = b.baseX = e.x + Math.cos(a) * 64;
      b.y = e.y + Math.sin(a) * 40;
    });
    if (m.mode === 'enter') return;
    if (m.phase === 1) {
      // Geisterleine: a buoy casts a line at the cloud; it is marked, then snaps tight for a moment
      if (m.cd[0] <= 0 && m.parts.length > 0) {
        const b = m.parts[Math.floor(rnd(w) * m.parts.length)];
        const a = aimAt(w, b.x, b.y);
        w.midFx.push({ x0: b.x, y0: b.y, ...toEdge(b.x, b.y, a), w: 4, tele: 1, live: 0.45, look: 'line' });
        m.cd[0] = 2.4;
      }
      // a slow ring of microplastic from the net
      if (m.cd[1] <= 0) {
        ring(w, e, e.x, e.y, 10, 50, m.t);
        m.cd[1] = 4;
      }
    } else {
      // Strudelnetz: the net spins and sheds a double spiral; now and then a line from the net itself
      m.spin += d;
      if (m.cd[1] <= 0) {
        for (const off of [0, Math.PI]) shot(w, e, e.x, e.y, m.spin * 2.1 + off, 70);
        m.cd[1] = 0.25;
      }
      if (m.cd[0] <= 0) {
        const a = aimAt(w, e.x, e.y);
        w.midFx.push({ x0: e.x, y0: e.y, ...toEdge(e.x, e.y, a), w: 4, tele: 1, live: 0.45, look: 'line' });
        m.cd[0] = 3.2;
      }
    }
  },

  /* Mine: the drill digs through the pit, surfaces where a dust ring marks it, flings coal and fires drill bits */
  megaDrill(w, m, d) {
    const e = m.e;
    const pick = () => {
      m.tx = 60 + rnd(w) * (FIELD_W - 120);
      m.ty = 420 + rnd(w) * 80;
    };
    if (m.mode === 'enter') {
      pick();
      dig(w, m, true);
      return;
    }
    // turning to phase 2 (it is always up when it is hurt) goes straight on with sinking – it used to wait here
    if (m.mode === 'idle') {
      if (m.under) dig(w, m, false);
      else {
        m.mode = 'sink';
        m.modeT = 0.6;
      }
    }
    m.modeT -= d;
    if (m.mode === 'under' && m.modeT <= 0) {
      // the spot is marked by a ring of dust before it breaks through
      m.mode = 'warn';
      m.modeT = DRILL_WARN;
      w.midFx.push({ x0: m.tx, y0: m.ty, x1: m.tx, y1: m.ty, w: e.r + 8, tele: DRILL_WARN, live: 0, look: 'ring', harmless: true });
    } else if (m.mode === 'warn' && m.modeT <= 0) {
      m.mode = 'up';
      m.modeT = DRILL_UP;
      e.x = e.baseX = m.tx;
      e.y = m.ty;
      m.under = false;
      if (!w.enemies.includes(e)) w.enemies.push(e);
      // it breaks through: a fan of coal lumps
      for (let i = 0; i < 6; i++) {
        const lump = makeEnemy('coalLump', e.x + (i - 2.5) * 10, e.y - e.r);
        lump.bvx = (i - 2.5) * 45;
        lump.bvy = -300 - (i % 2) * 40;
        w.enemies.push(lump);
      }
      // phase 2: it lays two blast charges on the terraces at its sides
      if (m.phase === 2) {
        for (const side of [-1, 1]) {
          const x = Math.max(30, Math.min(FIELD_W - 30, e.x + side * 95));
          const c = makeEnemy('blastCharge', x, e.y - 70);
          c.hp = Math.max(10, Math.round((c.hp * w.tune.hp) / 10) * 10);
          addEnemy(w, c, true, true);
        }
      }
      m.burst = 0;
      m.burstCd = 0.9;
    } else if (m.mode === 'up') {
      // drill bits at the cloud
      m.burstCd -= d;
      if (m.burstCd <= 0 && m.burst < DRILL_VOLLEYS) {
        const a = aimAt(w, e.x, e.y);
        // two bits beside the cloud and a third straight at it (owner, 2026-12-20)
        for (const da of [-0.12, 0, 0.12]) shot(w, e, e.x, e.y - e.r, a + da, 150, { shape: 'spike' });
        m.burst++;
        m.burstCd = DRILL_VOLLEY_GAP;
      }
      if (m.modeT <= 0) {
        m.mode = 'sink';
        m.modeT = 0.6;
      }
    } else if (m.mode === 'sink') {
      e.y += 120 * d;
      if (m.modeT <= 0) {
        pick();
        dig(w, m, false);
      }
    }
  },

  /* Night: two opposite beams sweep round the rig after a warning; in phase 2 a grid of lines through the cloud */
  laserRig(w, m, d) {
    const e = m.e;
    if (m.mode === 'enter') {
      e.x = e.baseX = FIELD_W / 2;
      if (rise(m, 450, d)) {
        m.mode = 'idle';
        m.cd[0] = 0.5;
      }
      return;
    }
    e.x = e.baseX = FIELD_W / 2 + 40 * Math.sin(0.4 * m.t);
    e.y = 450;
    const sweepDue = m.phase === 1 || m.burst % 3 === 2;
    if (m.mode === 'idle' && m.cd[0] <= 0) {
      if (sweepDue) {
        // Lichtfächer: two opposite beams, first faint, then they burn and turn
        m.mode = 'sweep';
        m.modeT = SWEEP_WARN + SWEEP_LIVE;
        m.angle = aimAt(w, e.x, e.y) + Math.PI / 2;
        m.spin = -m.spin;
      } else {
        // Raster: one line along the cloud, one across it, one slanted, all marked, then they flash
        const a = rnd(w) * Math.PI;
        const lines = [
          { x0: w.player.x, y0: -10, x1: w.player.x, y1: FIELD_H + 10 },
          { x0: -10, y0: w.player.y, x1: FIELD_W + 10, y1: w.player.y },
          { x0: w.player.x - Math.cos(a) * 800, y0: w.player.y + 60 - Math.sin(a) * 800, x1: w.player.x + Math.cos(a) * 800, y1: w.player.y + 60 + Math.sin(a) * 800 },
        ];
        for (const l of lines) w.midFx.push({ ...l, w: 5, tele: GRID_WARN, live: 0.5, look: 'laser' });
        m.cd[0] = GRID_EVERY;
      }
      m.burst++;
    }
    if (m.mode === 'sweep') {
      const beat = d / ((w.hard ? HARD.bossPace : 1) * (w.run?.pace ?? 1));
      m.modeT -= beat;
      const warm = Math.max(0, m.modeT - SWEEP_LIVE);
      if (warm <= 0) m.angle += m.spin * SWEEP_TURN * beat;
      w.midFx = w.midFx.filter((f) => !f.sweep);
      if (m.modeT > 0) {
        for (const off of [0, Math.PI]) {
          const a = m.angle + off;
          w.midFx.push({ x0: e.x, y0: e.y, ...toEdge(e.x, e.y, a), w: 5, tele: warm, live: warm > 0 ? 0 : 1, look: 'laser', sweep: true });
        }
      }
      if (m.modeT <= 0) {
        m.mode = 'idle';
        m.cd[0] = 1.6;
        // the beat between two sweeps: a ring of light
        ring(w, e, e.x, e.y, 12, 60, m.t);
      }
    }
    // phase 2: aimed light shots between the grids
    if (m.phase === 2 && m.mode === 'idle' && m.cd[1] <= 0) {
      const a = aimAt(w, e.x, e.y);
      for (const da of [-0.2, 0, 0.2]) shot(w, e, e.x, e.y - e.r, a + da, 110);
      m.cd[1] = 1.8;
    }
  },

  /* Prairie: the baler drives along the ground and ejects bales; in phase 2 they burn, and a grain stream joins */
  balePress(w, m, d) {
    const e = m.e;
    const y = FIELD_H - 140;
    if (m.mode === 'enter') {
      e.x = e.baseX = FIELD_W / 2;
      if (rise(m, y, d, 70)) {
        m.mode = 'idle';
        e.dir = -1;
      }
      return;
    }
    e.baseX += (e.dir ?? 1) * 50 * d;
    if (e.baseX < 60) e.dir = 1;
    else if (e.baseX > FIELD_W - 60) e.dir = -1;
    e.x = e.baseX;
    e.y = y;
    // Ballen: a bale rises as cover; shot, it bursts into chaff; in phase 2 it burns and bursts on its own
    if (m.cd[0] <= 0) {
      const b = minion(w, 'bale', e.x - (e.dir ?? 1) * 30, e.y - e.r);
      b.hp = Math.max(40, b.hp);
      b.pop = m.phase === 1 ? 'chaff' : 'fire';
      if (m.phase === 2) b.popT = 2.4;
      m.cd[0] = m.phase === 1 ? 2 : 1.7;
    }
    if (m.phase === 2) {
      // a stream of grain at the cloud
      if (m.cd[1] <= 0) {
        m.burst = 6;
        m.burstCd = 0;
        m.cd[1] = 3;
      }
      if (m.burst > 0) {
        m.burstCd -= d;
        if (m.burstCd <= 0) {
          shot(w, e, e.x, e.y - e.r, aimAt(w, e.x, e.y), 140, { grain: true });
          m.burst--;
          m.burstCd = 0.1;
        }
      }
    }
  },
};

/** The drill goes underground: out of the enemy list (no target, no contact) until it surfaces at the marked spot. */
function dig(w: World, m: MidState, first: boolean): void {
  m.mode = 'under';
  // it comes back up much sooner than it first did (owner, 2026-12-20: 2 s / 1.1 s underground before)
  m.modeT = first ? 0.3 : m.phase === 1 ? 0.5 : 0.3;
  m.under = true;
  w.enemies = w.enemies.filter((o) => o !== m.e);
}

/** A mid-boss's share of hit points left (0 to 1), for the HUD bar; null when none is running. */
export function midHealth(w: World): number | null {
  return w.mid ? Math.max(0, w.mid.e.hp) / w.mid.maxHp : null;
}
