import { computeStats, type Levels } from './cards';
import type { CampaignId } from './campaigns';
import { ANIMALS, ENEMY_DEFS } from './enemies';
import { FIELD_H } from './field';
import type { AvatarId } from './save';
import { activateSpecial, createWorld, isMammatus, pourReady, step, type Enemy, type World } from './sim';
import { makeEnemy } from './spawn';
import { buildSection, SECTION_COUNT, SECTION_LENGTHS } from './waves';

/**
 * Balance measurements (plan 02 §8): how much damage each cloud really deals per second, measured in the simulation
 * instead of computed from its numbers, so aim, reach, area and pass-through all count. No special, no extra
 * projectiles; the cloud cannot be hit. Deterministic (a fixed random sequence).
 */

const DT = 1 / 60;
/** Speed of the measuring bot's cloud in units per second (the keyboard speed of the game). */
const BOT_SPEED = 260;

function seeded(seed = 12345): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/**
 * The rain cloud as the bots measure it: one base drop. Its second base drop (RAIN_BASE_DROPS, 2026-12-09) makes up for
 * human aim (62 % of a player's drops missed, while bolts never miss); the bots aim perfectly and need no such help, so
 * every cloud is balanced against this reference. The hail cloud's second base stone (HAIL_BASE_STONES, 2026-12-14) is
 * the same help, and the bots measure it with one stone too.
 */
export function botReference(w: World, run = false): World {
  // every other cloud has one base projectile anyway (baseDrops)
  w.stats = computeStats(w.levels, 1, run);
  return w;
}

function quiet(w: World, run = false): World {
  botReference(w, run);
  w.invulnerable = 1e9;
  w.rand = seeded();
  w.special.charge = 0;
  return w;
}

/** No special – but the Mammatuswolke has nothing else (plan 24): the bots burst every pouch as soon as it is full and something is below. */
function useSpecial(w: World): void {
  if (!isMammatus(w)) w.special.charge = 0;
  else if (pourReady(w, 1)) activateSpecial(w);
}

/** Hit points the enemies lost this step (what was there before, minus what is left; overkill does not count). */
function lost(before: Map<Enemy, number>): number {
  let sum = 0;
  for (const [e, hp] of before) sum += Math.max(0, hp - Math.max(0, e.hp));
  return sum;
}
const snapshot = (w: World) => new Map(w.enemies.map((e) => [e, e.hp] as const));

/**
 * Single target: one tough enemy held still `dist` units straight below the cloud for `secs` seconds (a boss part,
 * a big elite). Returns damage per second.
 */
export function singleTargetDps(avatar: AvatarId, levels: Levels = {}, dist = 250, secs = 20, run = false): number {
  const w = quiet(createWorld([], levels, 0, 1, 0, avatar, 'city'), run);
  w.length = Infinity;
  w.special.charge = 0;
  const target = makeEnemy('oilDrop', w.player.x, w.player.y + dist);
  target.hp = 1e9;
  target.fireCd = 1e9;
  w.enemies.push(target);
  let dealt = 0;
  for (let t = 0; t < secs; t += DT) {
    const hp = target.hp;
    step(w, DT, { dx: 0, dy: 0 });
    dealt += hp - target.hp;
    // held in place: no rise, no sway, never shoots
    target.x = target.baseX = w.player.x;
    target.y = w.player.y + dist;
    target.fireCd = 1e9;
    useSpecial(w);
  }
  return dealt / secs;
}

/** The enemy the bot goes for: the lowest one on screen below the cloud that can be hurt (flowers and animals too). */
function botTarget(w: World): Enemy | undefined {
  let best: Enemy | undefined;
  for (const e of w.enemies) {
    if (e.hp <= 0 || e.y - e.r >= FIELD_H || e.y < w.player.y || ENEMY_DEFS[e.kind].moth) continue;
    if (!best || e.y < best.y) best = e;
  }
  return best;
}

/**
 * Waves: every section of a campaign played by a simple bot that keeps the cloud above the nearest enemy below it, at
 * a fixed height; `hpScale` makes every enemy tougher. Returns the damage dealt per second over all sections, and the share of the enemies' hit points
 * that was taken off before they left the field.
 */
export function waveDps(avatar: AvatarId, campaign: CampaignId = 'city', levels: Levels = {}, hpScale = 1, height = 110, run = false): { dps: number; share: number } {
  let dealt = 0;
  let time = 0;
  let total = 0;
  for (let n = 1; n <= SECTION_COUNT; n++) {
    const w = quiet(createWorld(buildSection(n, campaign), levels, 0, n, 0, avatar, campaign), run);
    w.player.y = height;
    const seen = new Set<Enemy>();
    for (let i = 0; i < 90 / DT && w.status === 'playing'; i++) {
      for (const e of w.enemies) if (!seen.has(e)) {
        seen.add(e);
        // tougher enemies (`hpScale`): the waves stop being easy, so the clouds' throughput shows
        e.hp *= hpScale;
        if (e.ice) e.ice *= hpScale;
        total += e.hp + (e.ice ?? 0);
      }
      const target = botTarget(w);
      const dx = target ? Math.max(-BOT_SPEED * DT, Math.min(BOT_SPEED * DT, target.x - w.player.x)) : 0;
      const before = snapshot(w);
      const ice = new Map(w.enemies.map((e) => [e, e.ice ?? 0] as const));
      step(w, DT, { dx: dx / w.stats.move, dy: (height - w.player.y) / w.stats.move });
      dealt += lost(before);
      for (const [e, v] of ice) dealt += Math.max(0, v - Math.max(0, e.ice ?? 0));
      useSpecial(w);
      time += DT;
    }
  }
  return { dps: dealt / time, share: total > 0 ? dealt / total : 0 };
}

/** Average single-target DPS over three distances (near, mid, far) and the average wave DPS over two campaigns at triple hit points. */
export function cloudDps(avatar: AvatarId, levels: Levels = {}): { near: number; mid: number; far: number; single: number; wave: number; share: number } {
  const [near, mid, far] = [150, 250, 400].map((d) => singleTargetDps(avatar, levels, d));
  const city = waveDps(avatar, 'city', levels, 3);
  const mtn = waveDps(avatar, 'mountains', levels, 3);
  return { near, mid, far, single: (near + mid + far) / 3, wave: (city.dps + mtn.dps) / 2, share: (city.share + mtn.share) / 2 };
}

/** A cloud's strength next to the rain cloud: half single target, half waves (1 = as strong as the rain cloud). */
export const balanceIndex = (c: { single: number; wave: number }, rain: { single: number; wave: number }) => 0.5 * c.single / rain.single + 0.5 * c.wave / rain.wave;

/** Flowers, animals and moths: they soak up drops but never hurt the cloud. */
const harmless = (e: Enemy) => !!ENEMY_DEFS[e.kind].flower || ANIMALS.includes(e.kind);

/**
 * How hard a section is (difficulty.ts): the hit points of the hostile enemies it sends (ice shells included, what
 * they spit out too), and the shots its enemies fire, once while nothing is shot down (`threat`) and once while a bot
 * plays it with the reference rain cloud and no cards (`played`). The cloud cannot be hit. Deterministic.
 */
export function sectionPressure(campaign: CampaignId, n: number, hard = false): { enemies: number; hp: number; threat: number; played: number } {
  const run = (shoot: boolean) => {
    const w = quiet(createWorld(buildSection(n, campaign, hard), {}, 0, n, 0, 'rainCloud', campaign, 0, hard));
    w.player.y = 110;
    const seen = new Set<Enemy>();
    const shots = new Set<object>();
    let hp = 0;
    let enemies = 0;
    for (let i = 0; i < (SECTION_LENGTHS[n - 1] + 4) / DT && w.status === 'playing'; i++) {
      for (const e of w.enemies) if (!seen.has(e)) {
        seen.add(e);
        if (harmless(e)) continue;
        enemies++;
        hp += e.hp + (e.ice ?? 0);
      }
      if (!shoot) w.fireCooldown = 1e9;
      let target: Enemy | undefined;
      for (const e of w.enemies) if (e.hp > 0 && e.y >= w.player.y && !harmless(e) && (!target || e.y < target.y)) target = e;
      const dx = target ? Math.max(-BOT_SPEED * DT, Math.min(BOT_SPEED * DT, target.x - w.player.x)) : 0;
      step(w, DT, { dx: dx / w.stats.move, dy: (110 - w.player.y) / w.stats.move });
      for (const s of w.enemyShots) shots.add(s);
      w.special.charge = 0;
    }
    return { enemies, hp, shots: shots.size };
  };
  const still = run(false);
  return { enemies: still.enemies, hp: still.hp, threat: still.shots, played: run(true).shots };
}

/** A section next to the City's section of the same number: hit points and shots (the geometric mean of both runs) as ratios. */
export function pressureRatio(p: { hp: number; threat: number; played: number }, city: { hp: number; threat: number; played: number }): { hp: number; shots: number } {
  return { hp: p.hp / city.hp, shots: Math.sqrt((p.threat / city.threat) * (p.played / city.played)) };
}
