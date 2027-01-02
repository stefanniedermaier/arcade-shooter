import { CHILL_TIME, type CardId } from './cards';
import { bossZones } from './boss';
import { ANIMALS, ENEMY_DEFS } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import {
  RING_SMALL, RUST_KEEP, RUST_SLOW, WASH_R,
  anchored, hitZone, hurt, inRect, lv, markBlock, rollDamage, synergy,
  type Enemy, type Shot, type World,
} from './sim';
import { washRect } from './dust';
import type { DamageSource } from './runStats';

/**
 * The base attacks of the newer clouds as extra projectiles, and the synergies between two extras (owner, 2026-12-30;
 * plan 26 §2 and §3a). `fireNewExtras` runs on the extras' clock (`stepExtras`), `stepNewExtras` once per frame.
 */

/** Wirbelring: seconds between rings and enemies a ring hurts per level; radius at the start and the end, life, sinking speed, tick, damage in drops, pull. */
export const SWIRL_RING = { every: [2.6, 2.1, 2.1], most: [2, 2, 3], r: [9, 24], life: 2.8, sink: 110, tick: 0.25, damage: 1.5, pull: 45 };
/** Windstoß: gusts and reach per level; seconds between fans, angle between two gusts, speed, damage of each in drops. */
export const WIND_GUST = { every: 2, count: [3, 3, 5], reach: [250, 330, 330], angle: 0.26, speed: 420, damage: 2 };
/** Lichtvorhang: width and seconds of light per level, of a cycle of `cycle` s; length as a share of the field, tick, damage per tick in drops, lag. */
export const LIGHT_CURTAIN = { width: [60, 90, 90], on: [2, 2, 3], cycle: 4, len: 0.42, tick: 0.25, damage: 0.8, lag: 6 };
/** Blutflocken: flakes per volley and stacks of Schliff each per level; seconds between volleys, speed, radius, damage in drops, lean at most. */
export const BLOOD_FLAKES = { every: 1.4, count: [2, 3, 3], stacks: [1, 1, 2], speed: 560, r: 4.5, damage: 0.8, lean: 1.1 };
/** Rostschauer: seconds between drops and shots a drop slows per level; speed, radius, reach for shots beyond it, damage in drops. */
export const RUST_SHOWER = { every: [1.5, 1.2, 1.2], slows: [1, 1, 2], speed: 330, r: 9, reach: 5, damage: 2 };
/** Beutelguss: seconds to fill and width of the column per level; seconds it falls, tick, damage per second in drops. */
export const POUCH_POUR = { fill: [5, 4, 4], width: [50, 50, 70], time: 0.7, tick: 0.1, dps: 9 };

/** The pairs' numbers (plan 26 §3a). */
export const PAIR = {
  /** Funkenflug: reach round the bolt's target. Splitterhagel: damage of a splinter in drops. */
  spark: 90, splinter: 0.8,
  /** Hagelböe, Schneetreiben: how near a gust carries a stone or flake, a stone's speed-up. */
  carry: 26, stone: 1.4,
  /** Nebensonne; Blutregen: how much faster Schliff ticks. */
  sunDog: 1.2, bloodRain: 1.5,
  /** Regenbogenguss: droplets and their damage in drops. Strudelguss: reach beside the column, pull per second. */
  droplets: 4, droplet: 1, whirlReach: 60, whirlPull: 90,
  /** Staubteufel: seconds and reach; Staubsturm: stacks of Schliff. */
  devil: 1, devilReach: 34, dust: 2,
};
const COLOURS = [0xe0524a, 0xe8cf48, 0x5fb46a, 0x4a8fd8];

export interface MiniRing { x: number; y: number; age: number; tick: number; had: Set<Enemy>; ate: boolean }
export interface ExtraState {
  rings: MiniRing[];
  /** Lichtvorhang: the place in its cycle, where it hangs, and the next tick. */
  veil: { t: number; x: number; y: number; tick: number };
  /** Beutelguss: how full the pouch is (0 to 1), seconds the column still falls, its place, the next tick. */
  pouch: { fill: number; left: number; x: number; y: number; tick: number; sprayed: boolean };
  /** Staubteufel's whirls. */
  devils: { x: number; y: number; life: number }[];
}
export const newExtraState = (): ExtraState => ({
  rings: [],
  veil: { t: 0, x: FIELD_W / 2, y: 80, tick: 0 },
  pouch: { fill: 0.5, left: 0, x: 0, y: 0, tick: 0, sprayed: false },
  devils: [],
});

type Spot = { x: number; y: number };
type Rect = { x0: number; x1: number; y0: number; y1: number };
const at = (list: number[], level: number) => list[Math.min(list.length, level) - 1];
const seen = (e: Enemy) => e.hp > 0 && e.y - e.r < FIELD_H && !ENEMY_DEFS[e.kind].moth;
const harmless = (e: Enemy) => !!ENEMY_DEFS[e.kind].flower || ANIMALS.includes(e.kind);
/** Small enemies a wind or pull may move. */
const light = (e: Enemy) => e.r <= RING_SMALL && !anchored(e) && !ENEMY_DEFS[e.kind].hard && !ENEMY_DEFS[e.kind].ground && !ENEMY_DEFS[e.kind].cable && !((e.ice ?? 0) > 0);
/** Small shots of ordinary enemies: what the control synergies may take, never a boss's or a mid-boss's. */
const loose = (w: World, s: Shot) => s.r > 0 && s.r <= WASH_R && !!s.from && !s.shape && !w.midWave;
const swallow = (w: World, s: Shot) => {
  s.r = -1;
  markBlock(w, s.x, s.y);
};

export const miniRadius = (age: number) => SWIRL_RING.r[0] + (SWIRL_RING.r[1] - SWIRL_RING.r[0]) * Math.min(1, age / SWIRL_RING.life);
/** Seconds of its cycle the curtain is alight. */
const lit = (w: World) => at(LIGHT_CURTAIN.on, lv(w, 'lightCurtain'));
export const veilOn = (w: World) => lv(w, 'lightCurtain') > 0 && w.extra.veil.t < lit(w);
export function veilRect(w: World): Rect {
  const half = at(LIGHT_CURTAIN.width, Math.max(1, lv(w, 'lightCurtain'))) / 2;
  const { x, y } = w.extra.veil;
  return { x0: x - half, x1: x + half, y0: y + 8, y1: Math.min(FIELD_H, y + 8 + FIELD_H * LIGHT_CURTAIN.len) };
}
const pouchWidth = (w: World) => at(POUCH_POUR.width, Math.max(1, lv(w, 'pouchPour')));
export function pouchRect(w: World, from: Spot = w.extra.pouch): Rect {
  return { x0: from.x - pouchWidth(w) / 2, x1: from.x + pouchWidth(w) / 2, y0: from.y + 10, y1: FIELD_H };
}

/** How full an extra is, 0 to 1 (the little clouds of the flock show it); 1 for those that never pause or have not fired yet. */
export function loaded(w: World, id: CardId): number {
  if (id === 'pouchPour') return w.extra.pouch.left > 0 ? w.extra.pouch.left / POUCH_POUR.time : w.extra.pouch.fill;
  if (id === 'lightCurtain') return veilOn(w) ? 1 : (w.extra.veil.t - lit(w)) / (LIGHT_CURTAIN.cycle - lit(w));
  const gap = w.extraGap[id];
  // the drizzle and the sun never pause
  return gap && gap > 0.2 ? 1 - Math.max(0, Math.min(1, (w.extraCd[id] ?? 0) / gap)) : 1;
}

/** A point of the sun beam `t` units from its start. */
const beamAt = (w: World, t: number): Spot => ({ x: w.beam!.x + Math.cos(w.beam!.angle) * t, y: w.beam!.y + Math.sin(w.beam!.angle) * t });
function beamIn(w: World, rect: Rect): Spot | null {
  if (!w.beam) return null;
  for (let t = 12; t < w.beam.len; t += 12) {
    const p = beamAt(w, t);
    if (inRect(rect, p.x, p.y, 4)) return p;
  }
  return null;
}
/** Nebensonne: the factor for the sun beam and the light curtain while they cross. */
export const sunDog = (w: World) => (synergy(w, 'sunDog') && veilOn(w) && beamIn(w, veilRect(w)) ? PAIR.sunDog : 1);

/** Damage to every enemy in the area and to one part of a boss, the one nearest to its middle. */
function area(w: World, rect: Rect, dmg: number, src: DamageSource): void {
  w.src = src;
  washRect(w, rect.x0, rect.x1, rect.y0, rect.y1, w.rand);
  for (const e of w.enemies) if (seen(e) && inRect(rect, e.x, e.y, e.r)) hurt(w, e, dmg, false);
  if (!w.boss) return;
  const mid = (rect.x0 + rect.x1) / 2;
  const zone = bossZones(w.boss).filter((z) => inRect(rect, z.x, z.y, z.r)).sort((a, b) => Math.abs(a.x - mid) - Math.abs(b.x - mid))[0];
  if (zone) hitZone(w, zone, rollDamage(dmg, w.rand));
}

/** The nearest enemy or boss part below a spot; flowers and animals only if there is nothing else. */
function nearest(w: World, from: Spot): Spot | null {
  let best: Spot | null = null;
  let bestD = Infinity;
  const look = (x: number, y: number, last: boolean) => {
    if (y < from.y + 20) return;
    const d = Math.hypot(x - from.x, y - from.y) + (last ? 1e4 : 0);
    if (d < bestD) {
      bestD = d;
      best = { x, y };
    }
  };
  for (const e of w.enemies) if (seen(e)) look(e.x, e.y, harmless(e));
  if (w.boss) for (const z of bossZones(w.boss)) look(z.x, z.y, false);
  return best;
}

/**
 * The new extras on their rhythm. `due` counts one down and says when it fires; `speed` is how much faster than normal it runs;
 * `from` is where it starts (the cloud, or the little cloud that carries it).
 */
export function fireNewExtras(w: World, dt: number, due: (id: CardId, interval: number) => boolean, speed: (id: CardId) => number, from: (id: CardId) => Spot): void {
  const st = w.stats;
  const sr = lv(w, 'swirlRing');
  if (sr > 0 && due('swirlRing', at(SWIRL_RING.every, sr))) {
    const o = from('swirlRing');
    w.extra.rings.push({ x: o.x, y: o.y + 14, age: 0, tick: 0, had: new Set(), ate: false });
  }

  const wg = lv(w, 'windGust');
  if (wg > 0 && due('windGust', WIND_GUST.every)) {
    const o = from('windGust');
    const n = at(WIND_GUST.count, wg);
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * WIND_GUST.angle;
      w.shots.push({ x: o.x, y: o.y + 10, vx: Math.sin(a) * WIND_GUST.speed, vy: Math.cos(a) * WIND_GUST.speed, r: 5, dmg: WIND_GUST.damage * st.damage, pierce: 0, hit: new Set(), kind: 'gust', life: at(WIND_GUST.reach, wg) / WIND_GUST.speed, src: 'windGust' });
    }
  }

  const bf = lv(w, 'bloodFlakes');
  if (bf > 0 && due('bloodFlakes', BLOOD_FLAKES.every)) {
    const o = from('bloodFlakes');
    const to = nearest(w, o);
    const lean = to ? Math.max(-BLOOD_FLAKES.lean, Math.min(BLOOD_FLAKES.lean, Math.atan2(to.x - o.x, to.y - o.y))) : 0;
    const n = at(BLOOD_FLAKES.count, bf);
    for (let i = 0; i < n; i++) {
      const k = i - (n - 1) / 2;
      w.shots.push({ x: o.x + Math.cos(lean) * k * 11, y: o.y + 12 - Math.sin(lean) * k * 11, vx: Math.sin(lean) * BLOOD_FLAKES.speed, vy: Math.cos(lean) * BLOOD_FLAKES.speed, r: BLOOD_FLAKES.r, dmg: BLOOD_FLAKES.damage * st.damage, pierce: 0, hit: new Set(), kind: 'bflake', scours: at(BLOOD_FLAKES.stacks, bf), src: 'bloodFlakes' });
    }
  }

  const rs = lv(w, 'rustShower');
  if (rs > 0 && due('rustShower', at(RUST_SHOWER.every, rs))) {
    const o = from('rustShower');
    w.shots.push({ x: o.x, y: o.y + 14, vx: 0, vy: RUST_SHOWER.speed, r: RUST_SHOWER.r, dmg: RUST_SHOWER.damage * st.damage, pierce: 0, hit: new Set(), kind: 'rust', rust: 1, slows: at(RUST_SHOWER.slows, rs), src: 'rustShower' });
  }

  if (lv(w, 'lightCurtain') > 0) {
    const v = w.extra.veil;
    const run = dt * speed('lightCurtain');
    v.t = (v.t + run) % LIGHT_CURTAIN.cycle;
    if (veilOn(w)) {
      v.tick -= run;
      if (v.tick <= 0) {
        v.tick = Math.max(-run, v.tick) + LIGHT_CURTAIN.tick;
        area(w, veilRect(w), LIGHT_CURTAIN.damage * sunDog(w) * st.damage, 'lightCurtain');
      }
    }
  }

  const pp = lv(w, 'pouchPour');
  if (pp > 0) {
    const p = w.extra.pouch;
    const o = from('pouchPour');
    p.x = o.x;
    p.y = o.y;
    if (p.left > 0) {
      p.left -= dt;
      p.tick -= dt;
      const rect = pouchRect(w);
      const cross = !p.sprayed && synergy(w, 'rainbowPour') ? beamIn(w, rect) : null;
      if (cross) {
        p.sprayed = true;
        for (let i = 0; i < PAIR.droplets; i++) {
          w.shots.push({ x: cross.x, y: cross.y, vx: (i % 2 ? 1 : -1) * (i < 2 ? 90 : 140), vy: i < 2 ? 150 : 90, r: 4, dmg: PAIR.droplet * st.damage, pierce: 0, hit: new Set(), kind: 'mist', life: 1.1, src: 'pouchPour', prism: true, color: COLOURS[i % COLOURS.length] });
        }
      }
      if (p.tick <= 0) {
        p.tick += POUCH_POUR.tick;
        area(w, rect, POUCH_POUR.dps * POUCH_POUR.tick * st.damage, 'pouchPour');
      }
    } else {
      p.fill = Math.min(1, p.fill + (dt * speed('pouchPour')) / at(POUCH_POUR.fill, pp));
      const rect = pouchRect(w);
      if (p.fill >= 1 && (w.enemies.some((e) => seen(e) && !harmless(e) && e.y + e.r < FIELD_H && inRect(rect, e.x, e.y, e.r)) || (w.boss && bossZones(w.boss).some((z) => inRect(rect, z.x, z.y, z.r))))) {
        p.fill = 0;
        p.left = POUCH_POUR.time;
        p.tick = 0;
        p.sprayed = false;
      }
    }
  }
}

function stepRings(w: World, dt: number): void {
  const x = w.extra;
  const most = at(SWIRL_RING.most, Math.max(1, lv(w, 'swirlRing')));
  const twin = synergy(w, 'twinWhirl');
  for (const r of x.rings) {
    r.age += dt;
    r.y += SWIRL_RING.sink * dt;
    const rad = miniRadius(r.age);
    const touches = (o: { x: number; y: number; r: number }) => (o.x - r.x) ** 2 + (o.y - r.y) ** 2 <= (rad + o.r) ** 2;
    for (const e of w.enemies) {
      if (!seen(e) || !light(e) || !touches(e)) continue;
      const d = Math.hypot(r.x - e.x, r.y - e.y);
      if (d < 1) continue;
      e.baseX += ((r.x - e.x) / d) * SWIRL_RING.pull * dt;
      e.y += ((r.y - e.y) / d) * SWIRL_RING.pull * dt;
    }
    if (twin && !r.ate) {
      const s = w.enemyShots.find((o) => loose(w, o) && touches(o));
      if (s) {
        r.ate = true;
        swallow(w, s);
      }
    }
    if ((r.tick -= dt) > 0) continue;
    r.tick = Math.max(-dt, r.tick) + SWIRL_RING.tick;
    w.src = 'swirlRing';
    washRect(w, r.x - rad, r.x + rad, r.y - rad * 0.4, r.y + rad * 0.4, w.rand);
    // the nearest first, until the ring has its number; those it has it keeps hurting. What is harmless does not count
    const far = (e: Enemy) => (e.x - r.x) ** 2 + (e.y - r.y) ** 2;
    for (const e of w.enemies.filter((o) => seen(o) && touches(o)).sort((a, b) => far(a) - far(b))) {
      if (!r.had.has(e) && !harmless(e)) {
        if (r.had.size >= most) continue;
        r.had.add(e);
      }
      hurt(w, e, SWIRL_RING.damage * w.stats.damage, false);
    }
    const zone = w.boss && bossZones(w.boss).find(touches);
    if (zone) hitZone(w, zone, rollDamage(SWIRL_RING.damage * w.stats.damage, w.rand));
  }
  x.rings = x.rings.filter((r) => r.age < SWIRL_RING.life && r.y < FIELD_H + 30);
}

/** What the new extras and their pairs do every frame, whatever their rhythm. */
export function stepNewExtras(w: World, dt: number, from: (id: CardId) => Spot): void {
  const x = w.extra;
  if (x.rings.length) stepRings(w, dt);
  if (lv(w, 'lightCurtain') > 0) {
    const o = from('lightCurtain');
    const k = 1 - Math.exp(-dt * LIGHT_CURTAIN.lag);
    x.veil.x += (o.x - x.veil.x) * k;
    x.veil.y += (o.y - x.veil.y) * k;
  }
  // Rostschauer: the first small shots a drop meets fly slower for a while
  if (lv(w, 'rustShower') > 0) for (const sh of w.shots) {
    if (sh.kind !== 'rust' || sh.r <= 0) continue;
    for (const s of w.enemyShots) {
      if (!sh.slows) break;
      if (s.r <= 0 || s.r > WASH_R || s.shape || (s.slow ?? 1) < 1 || (s.x - sh.x) ** 2 + (s.y - sh.y) ** 2 > (sh.r + RUST_SHOWER.reach + s.r) ** 2) continue;
      s.slow = RUST_SLOW;
      s.rustT = RUST_KEEP;
      sh.slows--;
    }
  }
  // Hagelböe, Schneetreiben: gusts take stones and flakes along
  const stones = synergy(w, 'hailGust');
  const snow = synergy(w, 'drivingSnow');
  if (stones || snow) for (const g of w.shots) {
    if (g.src !== 'windGust' || g.r <= 0) continue;
    for (const s of w.shots) {
      if (s.fast || s.r <= 0 || !((stones && s.ext) || (snow && s.kind === 'flake')) || (s.x - g.x) ** 2 + (s.y - g.y) ** 2 > PAIR.carry ** 2) continue;
      s.fast = true;
      s.pierce = (s.pierce ?? 0) + 1;
      if (s.ext) {
        s.vx *= PAIR.stone;
        s.vy *= PAIR.stone;
      } else {
        s.vx += g.vx * 0.35;
        s.vy += g.vy * 0.35;
        s.life = (s.life ?? 0) + 1;
      }
    }
  }
  // Polarschnee: flakes that cross the light curtain chill
  if (synergy(w, 'polarSnow') && veilOn(w)) {
    const rect = veilRect(w);
    for (const s of w.shots) if (s.kind === 'flake' && s.r > 0 && inRect(rect, s.x, s.y, s.r)) s.cold = true;
  }
  // Strudelguss: the pour draws small enemies beside it into its column
  if (x.pouch.left > 0 && synergy(w, 'whirlPour')) {
    const rect = pouchRect(w);
    for (const e of w.enemies) {
      if (!seen(e) || !light(e) || e.y < rect.y0 || inRect(rect, e.x, e.y, 0)) continue;
      const beside = Math.max(rect.x0 - e.x, e.x - rect.x1);
      if (beside <= PAIR.whirlReach) e.baseX += Math.sign(x.pouch.x - e.x) * PAIR.whirlPull * dt;
    }
  }
  // Staubteufel: the whirl a dry burst left behind blows small shots away
  for (const d of x.devils) {
    d.life -= dt;
    for (const s of w.enemyShots) if (loose(w, s) && (s.x - d.x) ** 2 + (s.y - d.y) ** 2 <= (PAIR.devilReach + s.r) ** 2) swallow(w, s);
  }
  if (x.devils.length) x.devils = x.devils.filter((d) => d.life > 0);
}

/** Funkenflug: the bolt also puts out the slowed shot nearest to its first target. */
export function flyingSpark(w: World, to: Spot): void {
  let best: Shot | undefined;
  let bestD = PAIR.spark ** 2;
  for (const s of w.enemyShots) {
    const d = (s.x - to.x) ** 2 + (s.y - to.y) ** 2;
    if ((s.slow ?? 1) < 1 && loose(w, s) && d < bestD) {
      bestD = d;
      best = s;
    }
  }
  if (!best) return;
  w.arcs.push({ pts: [[to.x, to.y], [best.x, best.y]], life: 0.12, seed: Math.floor(w.time * 1000) + 7 });
  swallow(w, best);
}

/** What a hit by one of the extras does besides its damage: Korrosion is laid in `sim.ts`, Splitterhagel and Polarschnee here. */
export function extraHit(w: World, sh: Shot, e: Enemy): void {
  if (sh.cold) e.chill = Math.max(e.chill ?? 0, CHILL_TIME);
  if (!sh.ext || !(e.rot ?? 0) || !synergy(w, 'splinterHail')) return;
  sh.ext = false; // each stone breaks once
  for (const side of [-1, 1]) {
    w.shots.push({ x: sh.x, y: sh.y, vx: side * 150, vy: 230, r: 3, dmg: PAIR.splinter * w.stats.damage, pierce: 0, hit: new Set([e]), kind: 'hail', pellet: true, life: 0.8, src: sh.src ?? 'hail' });
  }
}
