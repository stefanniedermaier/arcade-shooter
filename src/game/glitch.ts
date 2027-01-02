import { ANIMALS, ENEMY_DEFS, shotRadius, type EnemyKind } from './enemies';
import { GLITCH, MIX_HP, homeTuning } from './randomizer';
import type { Enemy, World } from './sim';
import { keepInView } from './spawn';
import { isSmall } from './waves';

/**
 * The Randomizer's modifiers in the simulation (plan 28): what they do to the enemies and shots already on the field. Its script
 * (Doppelbild, Kleinvieh) comes from randomizer.ts, its weather is the run modes'.
 */
const friendly = (k: EnemyKind) => !!ENEMY_DEFS[k].flower || ANIMALS.includes(k);
/** One of the mix's own (`mixEnemy` took it in), no friend and nothing a boss sent. */
const mixed = (e: Enemy) => e.homeFire !== undefined;
/** These two set their radius themselves as they grow or shrink. */
const OWN_SIZE: EnemyKind[] = ['sponge', 'locusts'];
/** Stands where it is: on the ground, on a cable or anchored. */
const placed = (k: EnemyKind) => !!(ENEMY_DEFS[k].ground || ENEMY_DEFS[k].cable || ENEMY_DEFS[k].anchor || ENEMY_DEFS[k].fuse);

/** A new enemy takes its own campaign's tuning, the mix's hit points and the modifiers of size and hit points. */
function mixEnemy(w: World, e: Enemy): void {
  const mix = w.run!.mix!;
  e.runTuned = true;
  if (friendly(e.kind) || e.mid || e.part) return;
  // what a boss or mid-boss sends is laid out by its fight; only the small ones that come along are the mix's
  if ((w.boss || w.midWave) && !isSmall(e.kind)) return;
  const has = (m: 'small' | 'big' | 'armour') => mix.glitch.includes(m);
  const home = homeTuning(e.kind, mix.section);
  e.homeFire = home.fire;
  const form = has('small') ? GLITCH.small : has('big') ? GLITCH.big : null;
  e.hp = Math.max(10, Math.round((e.hp * MIX_HP * home.hp * (form?.hp ?? 1) * (has('armour') ? GLITCH.armour : 1)) / 10) * 10);
  if (form && !OWN_SIZE.includes(e.kind)) {
    const r = e.r * form.size;
    // what stands on the ground keeps its feet there
    if (ENEMY_DEFS[e.kind].ground) {
      e.y -= r - e.r;
      if (e.riseTo !== undefined) e.riseTo -= r - e.r;
    }
    e.r = r;
    e.size = form.size;
  }
}

/** Each frame, after the enemies moved and fired. */
export function stepMix(w: World, dt: number): void {
  const { glitch } = w.run!.mix!;
  for (const e of w.enemies) if (!e.runTuned) mixEnemy(w, e);
  if (glitch.includes('fast')) for (const e of w.enemies) {
    const d = ENEMY_DEFS[e.kind];
    if (!mixed(e) || e.held || e.hp <= 0 || (e.stun ?? 0) > 0 || (e.ice ?? 0) > 0 || (e.hoverLeft ?? 0) > 0) continue;
    const more = GLITCH.fast * ((e.chill ?? 0) > 0 ? 0.5 : 1) * dt;
    if (d.cable) e.baseX += (e.dir ?? 1) * d.cable.speed * more;
    else if (!placed(e.kind)) e.y -= d.speed * more;
  }
  if (glitch.includes('lag')) stepLag(w, dt);
  if (glitch.includes('bigShots')) for (const s of w.enemyShots) {
    if (s.size || s.r <= 0) continue;
    // a shot that can be washed away stays one (WASH_R)
    const r = s.r <= WASHABLE ? Math.min(WASHABLE, s.r * GLITCH.bigShots) : s.r * GLITCH.bigShots;
    s.size = r / s.r;
    s.r = r;
  }
}
/** The same as `WASH_R` in sim.ts (not imported: this file is part of its cycle). */
const WASHABLE = 9;

/** Ruckler: every few seconds the enemies jump a little towards the middle; where to is shown a moment before. */
function stepLag(w: World, dt: number): void {
  const lag = (w.lag ??= { cd: GLITCH.lag.every });
  lag.cd -= dt;
  if (lag.cd <= GLITCH.lag.tele) for (const e of w.enemies) {
    if (e.hop === undefined && mixed(e) && !placed(e.kind) && e.hp > 0) e.hop = e.x > 180 ? -GLITCH.lag.jump : GLITCH.lag.jump;
  }
  if (lag.cd > 0) return;
  lag.cd += GLITCH.lag.every;
  for (const e of w.enemies) {
    if (e.hop === undefined) continue;
    e.x += e.hop;
    e.baseX += e.hop;
    e.hop = undefined;
    keepInView(e);
  }
}

/** Letzter Gruß: an enemy that shoots sends one slow shot after the cloud as it falls; a charge put out in time does not. */
export function lastShot(w: World, e: Enemy): void {
  const d = ENEMY_DEFS[e.kind];
  if (!w.run?.mix?.glitch.includes('last') || !d.pattern || d.fuse || e.mid || e.part || e.y > 620) return;
  const a = Math.atan2(w.player.y - e.y, w.player.x - e.x);
  w.enemyShots.push({ x: e.x, y: e.y, vx: Math.cos(a) * GLITCH.last, vy: Math.sin(a) * GLITCH.last, r: shotRadius(w.campaign), from: e.kind });
}
