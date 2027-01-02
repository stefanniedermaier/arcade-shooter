import type { AvatarId } from './save';
import { PAIR_DEFS, isPair, CLOSE_CALL, LOW_PASS, OVERVOLTAGE, BASE_DAMAGE, COVER_GRACE, COVER_TIME, MOMENTUM_DECAY, MOMENTUM_EVERY, MOMENTUM_STEP, BASE_DROP_SPEED, BASE_FIRE_INTERVAL, CHILL_SLOW, CHILL_TIME, GUST_TIME, NASS_BOLT_BONUS, NASS_TIME, BOLT_DAMAGE, BOLT_INTERVAL_FACTOR, baseDrops, SPECIAL_CHARGE_TIME, chargeSlowdown, SPECIAL_EXTRA_DROPS, SPECIAL_FIRE_FACTOR, DROP_SPACING, HIT_ASPECT, SHELF_OFFSET, SYNERGIES, CLOUD_WIDTH, cloudScale, computeStats, takeCard, type CardId, type Levels, type Stats, type SynergyId } from './cards';
import { bossBeams, bossHazards, bossHealth, bossLid, bossMarks, bossZones, createBoss, damageBoss, stepBoss } from './boss';
import type { CampaignId } from './campaigns';
import { SWEEP_PAD, inFlame, type CutterState } from './cutter';
import type { DragonState } from './dragon';
import { inOil, type MaelstromState } from './maelstrom';
import type { ExcavatorState } from './excavator';
import type { LightEaterState } from './lighteater';
import type { CombineState } from './combine';
import { CONSTELLATIONS, CONSTELLATION_CHARGE, CONSTELLATION_POINTS } from './night';
import { DUST_FIRST, catchShots, dustTakes, stepDust, washRect, type DustFront } from './dust';
import { EASY, EXTREME, HARD, hardBossHp, sectionTuning, type SectionTuning } from './difficulty';
import { ANIMALS, ENEMY_DEFS, ENEMY_FIRE_SLOW, fireGap, ICE_CHILL, ICE_GROW, ICE_HALF, lookOf, shotRadius, type EnemyKind, type ShotPattern } from './enemies';
import { FIELD_H, FIELD_W, GROUND_Y, pitStep } from './field';
import { onePerPart } from './zones';
import { lastShot, stepMix } from './glitch';
import { addEnemy, bloom, keepInView, makeEnemy, nearCloud, RISE_SPEED, sprout } from './spawn';
import { SECTION_COINS, coinRate, dropCoins, stepCoins, withBounty, type Coin } from './coins';
import { CROWD, SECTION_LENGTHS, buildSection, type Spawn } from './waves';
import { foeHits, foeMove, foeShot, newFoeWorld, stepFoe, stepFoes, type FoeState, type FoeWorld } from './hardfoes';
import { extraHit, fireNewExtras, flyingSpark, newExtraState, PAIR, stepNewExtras, sunDog, type ExtraState } from './extras';
import { stepMark, type Mark } from './mark';
import { FLOCK, flockPace, inviteGuests, isFlock, stepFlock, tuftOf, type Tuft } from './flock';
import { MID_SECTION, midArmoured, midFxHits, midPop, stepMid, type MidFx, type MidKind, type MidState } from './midboss';
import { midHurt } from './midbosses2';
import { COLD_PACE, SMOG_DAMAGE, SMOG_EVERY, SMOG_H, SMOG_SPEED, THUNDER_DAMAGE, THUNDER_EVERY, THUNDER_LIVE, THUNDER_TELE, THUNDER_W, HEAT_CHARGE, HEAT_SHOTS, RUN_COINS, type ModId, type RunFactors } from './modes';
import { logBoss, logDeath, logEnemies, logGone, logSectionEnd, logHit, logIce, logMisses, type DamageSource, type RunLog } from './runStats';

export { makeEnemy };

export interface Shot {
  /** Randomizer: how much larger Große Geschosse made it. */
  size?: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** Player drops only: damage, remaining pass-throughs and the enemies already hit. */
  dmg?: number;
  pierce?: number;
  hit?: Set<object>;
  /** Enemy shots: a bottle cap instead of a soot ball. */
  cap?: boolean;
  /** Player shots of the extra types: which sprite, seconds to live (also Light Eater sparks), and whether a hit makes the enemy wet. */
  kind?: 'hail' | 'flake' | 'mist' | 'gust' | 'bflake' | 'acid' | 'dry' | 'rust';
  life?: number;
  /** Smogdecke (world tour): the drop went through the smog band and does less damage. */
  smog?: boolean;
  wet?: boolean;
  /** Drops already flung sideways by a whirlwind (Rain Swirl), or flakes carried by one (Snowstorm). */
  flung?: boolean;
  /** Base drop of every 5th volley: splits into 3 droplets on hit (Aftershower). */
  split?: boolean;
  /** Drop that already crossed the rainbow beam (Sunshower), and the tint of coloured droplets. */
  prism?: boolean;
  color?: number;
  /** Boss shots of the Smoke Dragon: smoke ball, gust or spike (plan 05 §7), and the sideways wave of a gust. */
  shape?: 'smoke' | 'gust' | 'spike' | 'spark';
  /** Light Eater sparks: pulled back down by this much (units/s²); they burn out when `life` runs out. */
  grav?: number;
  wave?: { t: number; amp: number; freq: number };
  /** Enemy shots: a drop of a crop duster's poison mist (it rises slowly and fades), a grain of the combine's stream. */
  mist?: boolean;
  /** Weedkiller from above (the seed drill): looks like poison mist, but falls and does not fade. */
  poison?: boolean;
  grain?: boolean;
  /** Hail cloud (Eisregen): a small ice pellet that chills; drawn smaller than a hailstone. */
  pellet?: boolean;
  /** Hail cloud (Graupel): this hailstone shatters into splinters on its first hit. */
  shatter?: boolean;
  /** Playtest statistics: the card a derived player shot comes from (droplets, splinters, spray), and the enemy kind an enemy shot comes from. */
  src?: DamageSource;
  from?: EnemyKind;
  /** Hard-only enemies (plan 15): stopped by the smog light's red, held in a dust devil's whirl. */
  frozen?: boolean;
  hold?: Enemy;
  /** Säurewolke (plan 20): an Ätzperle (dissolves the enemy shot it meets, lays Zersetzt). */
  bead?: boolean;
  /** Rostwolke (plan 21): a Rosttropfen's stage. On an enemy shot: its speed factor, how
   * often a drop hit it and the seconds until its rust flakes off. */
  rust?: number;
  slow?: number;
  etched?: number;
  rustT?: number;
  /** When a rust drop's hit last counted towards dissolving it (world time). */
  rustAt?: number;
  /** Mammatuswolke (plan 24): this enemy shot already filled the pouches by a near miss. */
  grazed?: boolean;
  /** Counted by Close Call already. */
  close?: boolean;
  /** Extra projectiles (extras.ts): a stone of the hail cards, carried by a gust, chilled in the light curtain; enemy shots a rust drop
   * can still slow; stacks of Schliff a flake lays. */
  ext?: boolean;
  fast?: boolean;
  cold?: boolean;
  slows?: number;
  scours?: number;
  /** Steinschlag: the stone has its extra pass-through already. */
  near?: boolean;
  /** Virga (plan 19): the height at which this drop evaporates into a cold layer; a big drop of a salvo: where it started
   * and its full damage. */
  virga?: number;
  salvo?: { from: number; dmg: number; hits?: number };
}

export interface Enemy {
  kind: EnemyKind;
  /** The rush's minion factor was applied (stepRun). */
  runTuned?: boolean;
  /** Randomizer (plan 28): how often it fires in its own campaign, its size when a modifier changed it, where Ruckler takes it next. */
  homeFire?: number;
  size?: number;
  hop?: number;
  x: number;
  y: number;
  baseX: number;
  hp: number;
  r: number;
  age: number;
  phase: number;
  fireCd: number;
  /** Rest of a burst (plastic bottle): shots still to fire, seconds to the next one, and their direction. */
  burstLeft?: number;
  burstCd?: number;
  burstAngle?: number;
  /** Countdown to the next spawned puff (smokestack). */
  spawnCd?: number;
  /** Rising from the bottom edge to this height (objects on the ground, blast charges): no shots, spawns or fuse yet. */
  riseTo?: number;
  /** Seconds left of Thunderclap's stun: no movement, no shots. */
  stun?: number;
  /** World time of the last hit that was marked (it flashes for HIT_FLASH s). */
  hitAt?: number;
  /** Rückenwind: momentum steps this target carries, and the world time of its last hit and its last step. */
  mom?: number;
  momHit?: number;
  momStep?: number;
  /** Seconds left of the statuses Nass, Unterkühlt (chilled) and Verweht (gusted), plan 02 §3. */
  nass?: number;
  chill?: number;
  gust?: number;
  /** Swirl cloud: world time of the last ring hit (overlapping rings hurt once per tick). */
  ringAt?: number;
  /** Seconds of hovering left (drone); undefined until it reached its hover height. */
  hoverLeft?: number;
  /** The height it hovers at; pushed below it (Orkan, gusts) it flies back up. */
  hoverY?: number;
  /** Glass shard: a cone of sunlight towards a fixed focus; `left` s until it burns (or, once `burning`, until it goes out). */
  glint?: { left: number; x: number; y: number; burning: boolean };
  /** Afterimage (rainbow cloud): seconds the beam's colour trail keeps hurting, and the time since its last tick. */
  trail?: number;
  trailAcc?: number;
  /** Ice shell (plan 05 §3): hit points left of the block the enemy is frozen in; it neither shoots nor hovers until it breaks. */
  ice?: number;
  /** Gondola: +1 runs to the right, −1 to the left. */
  dir?: number;
  /** Volleys fired so far (the yeti throws a snowball every second one). */
  volleys?: number;
  /** Seconds until an announced volley flies (the toxic drum's lid is up), or until a blast charge bursts. */
  tele?: number;
  /** Ballistic flight (coal lumps): velocity, gravity override (0 on a belt) and the x where a belt lump drops off. */
  bvx?: number;
  bvy?: number;
  g?: number;
  endX?: number;
  /** A marked enemy with a star glint (plan 08 §3), the lamp a moth circles, and whether it is inside the aurora cloud's curtain this frame. */
  star?: boolean;
  /** One of Bounty's elites (plan 25). */
  bounty?: boolean;
  host?: Enemy;
  inCurtain?: boolean;
  /** Aurora cloud: seconds the curtain has been gathering on it (`SHINE_TIME` at most). */
  shine?: number;
  /** Pushed and not yet crashed into another enemy (Gale Warning, Hail Gale). */
  gale?: boolean;
  /** Tornado cloud: seconds it has been inside the funnel without a break (0 = outside). */
  inFunnel?: number;
  /** Light Veil: seconds the curtain keeps glowing on this enemy after it left the curtain. */
  veil?: number;
  /** Which of its three looks (lookOf), fixed when it appears: rings and the waterspout move `baseX`, and the bag must not change its skin. */
  look?: number;
  /** Playtest statistics (runStats): counted as spawned, world time it first became visible, and how it ended. */
  logged?: boolean;
  seenAt?: number;
  end?: 'kill' | 'saved';
  /** Moved by its boss (an animal on the Garbage Maelstrom's arms or being sucked into its eye): it skips its own movement. */
  held?: boolean;
  /** A mid-boss (plan 12), or one of its parts (the jam's cars, the net's buoys): moved by midboss.ts, not by the enemy loop. */
  mid?: boolean;
  part?: boolean;
  /** A jam car that broke loose (it can be hit then); a hay bale that bursts into chaff or fire, and when on its own; an egg clutch's hatching. */
  loose?: boolean;
  /** The second mid-bosses' parts (midbosses2.ts): hits left, time of the last one that counted, seconds a gondola stays dark. */
  taps?: number;
  tapAt?: number;
  off?: number;
  /** Its fall was counted already. */
  felled?: boolean;
  pop?: 'chaff' | 'fire';
  popT?: number;
  hatch?: number;
  /** A hard-only enemy's own state (hardfoes.ts), and the fire a tinder fungus lit on a bud: next volley, spread, hits to douse. */
  foe?: FoeState;
  burn?: { cd: number; spread: number; hits: number };
  /** Blutschnee (plan 18): stacks of Schliff, seconds until they are lost, damage gathered for the next tick. */
  scour?: number;
  /** Grundböe: aims badly until this time; Wolkenbank: shoots slower until this time; Thermit: the hit was a coloured rust drop. */
  wildTill?: number;
  bankTill?: number;
  tinted?: boolean;
  scourT?: number;
  scourAcc?: number;
  /** Säurewolke: stacks of Zersetzt and the seconds they last. */
  rot?: number;
  rotT?: number;
  /** Virga's Kaltfront: the chill of the cold layer slows by 35 % instead of 20 %. */
  deepChill?: boolean;
}

/** A piece of Virga's cold layer (plan 19): centre, width, seconds left and its whole life. */
export interface ColdLayer { x: number; y: number; w: number; life: number; max: number }

/** A place on a boss that can be hit; a part of the Clear-Cutter has hit points of its own. */
export interface BossZone {
  x: number;
  y: number;
  r: number;
  part?: BossPart;
}

/** Something of the boss that has hit points. */
export interface BossPart {
  x: number;
  y: number;
  r: number;
  hp: number;
  maxHp: number;
  /** World time of the last hit that was marked (see Enemy.hitAt). */
  hitAt?: number;
  /** Rückenwind: momentum steps this target carries, and the world time of its last hit and its last step. */
  mom?: number;
  momHit?: number;
  momStep?: number;
}

/** The Factory Stack: one stack with a glowing opening as the weak point and two side pipes (see boss.ts). */
export interface Boss {
  /** The Factory Stack (City) or the Clear-Cutter (Forest); the stack's fields below are unused by the cutter. */
  kind: 'stack' | 'cutter' | 'dragon' | 'maelstrom' | 'excavator' | 'lighteater' | 'combine';
  /** Clear-Cutter: its parts and timers (see cutter.ts). */
  cut?: CutterState;
  /** Smoke Dragon: its zones and timers (see dragon.ts). */
  drg?: DragonState;
  /** Garbage Maelstrom: its knots, eye and timers (see maelstrom.ts). */
  mael?: MaelstromState;
  /** Bucket-Wheel Excavator: its zones and timers (see excavator.ts). */
  exc?: ExcavatorState;
  /** Light Eater: its zones, previews and timers (see lighteater.ts). */
  lite?: LightEaterState;
  /** Giant Combine: its parts and timers (see combine.ts). */
  comb?: CombineState;
  /** Centre of the stack (it sways a little). */
  x: number;
  t: number;
  /** 0 Qualm, 1 Überdruck, 2 Kernschmelze; set from the stack's health. */
  phase: number;
  /** The stack's hit points (one health bar). */
  core: BossPart;
  /** The side pipes broke off and fly as drones (phase 2 on). */
  pipesOut: boolean;
  /** Phase 2: the pipe drones and their hit points last seen (their damage comes off the stack's health). */
  drones: { e: Enemy; last: number }[];
  fanCd: number;
  pipeCd: number;
  pipeTurn: number;
  wallCd: number;
  /** Centre of the last smog wall's gap. */
  wallGap: number;
  spiralCd: number;
  spiralAngle: number;
  /** Phase 3: spiral rounds done so far and seconds into the current one. */
  round: number;
  roundT: number;
  /** Phase 3: the burst of the current breather between rounds has been fired. */
  burst?: boolean;
  /** Seconds since the stack fell; it collapses before the run is won. */
  down?: number;
}

export type Status = 'playing' | 'dead' | 'cleared' | 'won';

/** A mark of hit feedback; `r` is the boss zone's radius. */
export interface HitFx {
  kind: 'hit' | 'ice' | 'block' | 'zone' | 'graze' | 'close';
  x: number;
  y: number;
  r: number;
  life: number;
}

/** Hit feedback: an enemy or boss part flashes this long, a mark lives HIT_FX_LIFE s, at most MAX_HIT_FX at once. */
export const HIT_FLASH = 0.1;
export const HIT_FX_LIFE = 0.22;
export const MAX_HIT_FX = 60;

/** True while the cloud's shots are being checked: they met the dust fronts on their way already. */
let viaShot = false;

/** Damage to a boss zone, with its hit mark. */
export function hitZone(w: World, zone: BossZone, dmg: number): void {
  if (!w.boss) return;
  // behind a dust front only what comes through a hole hits (shots were caught at the band already)
  if (!viaShot && dustTakes(w, zone.x, zone.y)) {
    markBlock(w, zone.x, zone.y - zone.r * 0.5);
    return;
  }
  dmg = momentum(w, zone.part ?? w.boss.core, dmg) * riskFactor(w, zone.x, zone.y, zone.r);
  // Säurewolke: Zersetzt on the boss
  if (w.bossRot > 0) dmg *= rotBonus(w, w.bossRot, false);
  // "Schwer": the boss holds out longer – the same as more hit points for every part, without touching its phases
  if (w.hard) dmg /= hardBossHp(w.campaign, !!w.extreme);
  // "Einfach": it falls a little sooner
  else if (w.easy) dmg /= EASY.bossHp;
  // the world tour and the boss rush: bosses grow along the run (plans 13, 14)
  if (w.run) dmg /= w.run.bossHp;
  if (w.log) logBoss(w, dmg);
  const alive = !!zone.part && zone.part.hp > 0;
  damageBoss(w.boss, zone, dmg);
  // Blutschnee: a destroyed boss part gives rage
  if (alive && zone.part!.hp <= 0) gainRage(w, RAGE_PART);
  if (dmg > 0) markHit(w, zone.part ?? w.boss.core, 'zone', zone.x, zone.y, zone.r);
  else markBlock(w, zone.x, zone.y - zone.r * 0.5);
}

/**
 * Close Call and Low Pass (plan 25): what they add to a hit at (x, y). Their damage goes into one pool with Storm Front's (in the
 * run modes with every damage card's) instead of multiplying with it.
 */
export function riskFactor(w: World, x: number, y: number, r: number): number {
  let add = CLOSE_CALL.step * w.close.n;
  if (lv(w, 'lowPass') > 0) add += Math.hypot(x - w.player.x, y - w.player.y) - r <= LOW_PASS.reach ? LOW_PASS.near : LOW_PASS.far;
  return add === 0 ? 1 : (w.stats.damagePool + add) / w.stats.damagePool;
}

/** Close Call: every enemy shot that comes near the cloud counts once; they are all gone some seconds after the last one. */
function stepClose(w: World, dt: number): void {
  if (lv(w, 'closeCall') <= 0) return;
  w.close.left = Math.max(0, w.close.left - dt);
  if (w.close.left <= 0) w.close.n = 0;
  const reach = w.player.r + CLOSE_CALL.reach;
  for (const es of w.enemyShots) {
    if (es.close || es.r <= 0 || (es.x - w.player.x) ** 2 + (es.y - w.player.y) ** 2 > (reach + es.r) ** 2) continue;
    es.close = true;
    w.close.n = Math.min(CLOSE_CALL.max, w.close.n + 1);
    w.close.left = CLOSE_CALL.time;
    mark(w, 'close', es.x, es.y, es.r);
    if (synergy(w, 'colourPlay')) colouredLight(w);
    if (isMammatus(w) && w.special.active > 0 && synergy(w, 'lowPressure')) {
      const more = Math.min(LOW_PRESSURE.each, LOW_PRESSURE.most - w.pour.more);
      w.pour.more += more;
      w.special.active += more;
    }
  }
}

/** Synergies with a risk card (plan 25 §5). Landregen: a cloudburst this long, this often. */
export const STEADY_RAIN = { every: 12, time: 1 };
/** Farbenspiel: speed and damage (drops) of the light a near miss sends out. */
export const COLOUR_PLAY = { speed: 460, damage: 2 };
/** Grundböe: seconds; Protuberanz: seconds after full, and how much longer; Feuersturm: seconds. */
export const GROUND_GUST = 1;
export const PROMINENCE = { within: 2, longer: 1.3 };
export const FIRE_STORM = 1;
/** Wolkenbank: share of its pace an enemy in the cold air fires at. Thermit: how much larger the explosion. */
export const CLOUD_BANK = 0.8;
export const THERMITE = 1.5;
/** Unterdruck: seconds per near miss, and at most per pour. */
export const LOW_PRESSURE = { each: 0.1, most: 0.5 };
/** Landregen: whether it pours right now. */
export const steadyBurst = (w: World) => synergy(w, 'steadyRain') && w.time % STEADY_RAIN.every >= STEADY_RAIN.every - STEADY_RAIN.time;

/** Farbenspiel: a coloured light flies from the cloud at the nearest enemy or boss part. */
function colouredLight(w: World): void {
  const { x, y } = w.player;
  const targets = [...w.enemies.filter((e) => e.hp > 0 && e.y - e.r < FIELD_H && !ENEMY_DEFS[e.kind].flower && !ENEMY_DEFS[e.kind].moth), ...(w.boss ? bossZones(w.boss) : [])];
  const far = (t: { x: number; y: number }) => (t.x - x) ** 2 + (t.y - y) ** 2;
  const to = targets.reduce<{ x: number; y: number } | null>((p, t) => (!p || far(t) < far(p) ? t : p), null);
  if (!to) return;
  const d = Math.max(1, Math.sqrt(far(to)));
  w.shots.push({ x, y, vx: ((to.x - x) / d) * COLOUR_PLAY.speed, vy: ((to.y - y) / d) * COLOUR_PLAY.speed, r: 5, dmg: COLOUR_PLAY.damage * w.stats.damage, pierce: 0, hit: new Set(), kind: 'mist', life: 1.5, src: 'colourPlay', prism: true, color: PLAY_COLOURS[w.close.n % PLAY_COLOURS.length] });
}
const PLAY_COLOURS = [0xe0524a, 0xe8cf48, 0x5fb46a, 0x4a8fd8];

/** Overvoltage: a special that stays full and unused blows. The clock stands while there is nothing to use it on. */
function stepOver(w: World, dt: number): void {
  const o = w.over;
  o.short = Math.max(0, o.short - dt);
  if (lv(w, 'overvoltage') <= 0 || w.stats.specialCharges <= 0 || w.special.active > 0 || w.special.charge < maxCharge(w)) {
    o.full = 0;
    return;
  }
  if (!w.boss && w.enemies.length === 0) return;
  o.full += dt;
  if (o.full < OVERVOLTAGE.hold) return;
  o.full = 0;
  o.short = OVERVOLTAGE.short;
  w.special.charge = 0;
}

function mark(w: World, kind: HitFx['kind'], x: number, y: number, r = 0): void {
  if (w.hitFx.length < MAX_HIT_FX) w.hitFx.push({ kind, x, y, r, life: HIT_FX_LIFE });
}

/** Marks a hit on an enemy or boss part, at most once per HIT_FLASH (beams and rings hit every frame). */
function markHit(w: World, t: { hitAt?: number }, kind: HitFx['kind'], x: number, y: number, r = 0): void {
  if (t.hitAt !== undefined && w.time - t.hitAt < HIT_FLASH) return;
  t.hitAt = w.time;
  mark(w, kind, x, y, r);
}

/** A shot stopped without damage (a lid, a shield, a veil). */
export function markBlock(w: World, x: number, y: number): void {
  if (w.time - w.blockAt < 0.05) return;
  w.blockAt = w.time;
  mark(w, 'block', x, y);
}

export interface World {
  /** Close Call: near misses that count right now, and the seconds until they are gone. */
  close: { n: number; left: number };
  /** Overvoltage: how long the special has been full, and the seconds the cloud cannot attack after it blew. */
  over: { full: number; short: number };
  time: number;
  status: Status;
  player: { x: number; y: number; r: number };
  shots: Shot[];
  enemyShots: Shot[];
  enemies: Enemy[];
  fireCooldown: number;
  script: Spawn[];
  nextSpawn: number;
  kills: number;
  levels: Levels;
  stats: Stats;
  section: number;
  /** Length of this section in seconds. */
  length: number;
  boss: Boss | null;
  /** The mid-boss between waves 3 and 4 (plan 12): due, running, beaten, or none in this world; its state, lines and snow walls. */
  midState: 'none' | 'pending' | 'active' | 'done';
  /** The mid-boss that fell in this world (for *Zwischen den Fronten*, plan 17). */
  midBeaten?: MidKind;
  /** This world is the mid-boss wave after wave `section`. */
  midWave: boolean;
  /** Which of the campaign's two mid-bosses comes (0.13.0); none given: the first. */
  midKind?: MidKind;
  mid: MidState | null;
  midFx: MidFx[];
  midWalls?: { t: number; y: number; gap: number }[];
  /**
   * Wolkenbruch: stored charge (0 to the number of charges, 1 or 2 with Second Cell), the seconds it
   * still runs (0 = not active) and the seconds of Afterglow left after it.
   */
  special: { charge: number; active: number; afterglow: number };
  /** Mammatuswolke (plan 24): the attack under way or the last one – pouches emptied, time to the next tick, what kills filled, who was hit. */
  pour: { n: number; tick: number; kills: number; hit: Set<Enemy>; /** Unterdruck: seconds near misses added. */ more: number };
  /** Base volleys fired so far (every 5th splits with Aftershower). */
  volleys: number;
  /** Heat Storm explosions, drawn briefly: centre, radius and seconds left. */
  blasts: { x: number; y: number; r: number; life: number }[];
  avatar: AvatarId;
  /** Seconds until the next volley of each extra projectile type, by card id. */
  extraCd: Record<string, number>;
  /** How long the pause of each extra was when it last fired, so the herd can show how far it is loaded. */
  extraGap: Record<string, number>;
  /** Cloud Cover: seconds until the shell stands again (0 = it stands), and the burst after it took a hit. */
  coverCd: number;
  coverFx: number;
  /** Lightning Rod: seconds until a bolt may destroy an enemy shot again. */
  rodCd: number;
  /** Quench: soot balls left in the tank (fractions refill); undefined = full. */
  tank?: number;
  /** Säurewolke: enemy shots its acid can still dissolve (fractions refill); undefined = full. */
  acidStore?: number;
  /** Catch Ring: enemy shots its tank can still catch (fractions refill); undefined = full. */
  catchTank?: number;
  /** Rainbow beam of Sun Behind: sweep angle (radians, pi/2 = straight down) and length; null without the card. */
  beam: { angle: number; len: number; x: number; y: number } | null;
  /** The extras of plan 26: rings, light curtain, pouch, dust devils. */
  extra: ExtraState;
  /** Schäfchenwolke: the small clouds, each with its extra (flock.ts). */
  tufts: Tuft[];
  /** Herdentrieb: the extras that fly along while it runs. Not cards of the player's, so not in `levels`. */
  guests: CardId[];
  /** Gewitterzelle: the target its bolts strike first (mark.ts). */
  mark: Mark | null;
  beamTick: number;
  whirlTick: number;
  /** Spray Bow: seconds the beam is still fanned into 3, and seconds until it fans again. */
  fan: number;
  fanCd: number;
  /** Lightning drawn this frame and a little after: polyline of points and the seconds left. */
  arcs: { pts: [number, number][]; life: number; seed: number }[];
  /** Random source for damage rolls; tests replace it to get fixed results. */
  rand: () => number;
  /** Seconds the cloud still cannot be hit (grace after a card pick). */
  invulnerable: number;
  campaign: CampaignId;
  /** The section's difficulty knobs (difficulty.ts): hit points of its script's enemies, time between volleys. */
  tune: SectionTuning;
  /** Difficulty "Schwer" (difficulty.ts `HARD`): more enemy fire, a tougher and faster boss. */
  hard: boolean;
  /** Difficulty "Extrem" (difficulty.ts `EXTREME`; `hard` is set too): the crowd held back while the field is full, seconds until a boss's next group. */
  extreme: { waiting: Spawn[]; cd: number } | null;
  /** Difficulty "Einfach" (difficulty.ts `EASY`): less enemy fire, a boss that falls sooner, more coins. */
  easy: boolean;
  /** Points (plan 04 §3): enemies by their hit points, flowers by their bloom. */
  score: number;
  /** Flowers bloomed so far (drives the sky of the forest), the blooms being drawn, and the colour looks of the meadow spots at the field's edge. */
  blooms: number;
  bloomFx: { x: number; y: number; kind: EnemyKind; look: number; life: number }[];
  meadow: number[];
  /** Rainbow cloud: the beams of this frame as polylines from the cloud to what they hit. */
  rbeams: [number, number][][];
  /** The weaker beams behind the first enemy each of them hit. */
  rtails: [number, number][][];
  /** Gondola cables being telegraphed: height, direction, seconds until the gondola appears and which kind. */
  cables: { y: number; dir: number; left: number; kind: EnemyKind; ice?: boolean }[];
  /** Ice shells that just broke, drawn briefly as flying splinters. */
  shatters: { x: number; y: number; r: number; life: number }[];
  /** Hit feedback, drawn briefly: damage done, an ice shell chipped, a shot stopped without damage, a boss zone hit. */
  hitFx: HitFx[];
  /** World time of the last 'block' mark (they are thinned out, a lid can stop many drops at once). */
  blockAt: number;
  /** Hailstones fired so far (every 4th shatters with Graupel). */
  hailCount: number;
  /** Swirl cloud (plan 06 §8): the rings in the water (age in seconds, seconds to their next damage tick; a new ring hits at once),
   * the time to Wasserhose's next tick, and when each boss zone was last hit by a ring. */
  /** `had`: the enemies a ring has hit (`ringTargets`). */
  rings: { x: number; y: number; age: number; tick?: number; py?: number; had?: Set<Enemy> }[];
  ringTick: number;
  bossRingAt: number[];
  /** Open-pit mine (plan 07 §3): the gust that is announced (`tele` > 0) or blowing now, and the seconds to the next one. */
  gust: { dir: number; tele: number; left: number } | null;
  gustCd: number;
  /** Conveyor belts running now: from (x0, y0) to (x1, y1), seconds left, and the time to the next lump. */
  belts: { x0: number; y0: number; x1: number; y1: number; left: number; cd: number }[];
  /** Starry night (plan 08 §3): spotting meter 0 to 1 (the cloud turns red), seconds the cloud stays seen after leaving the beam, where it was last seen, and whether it is seen now. */
  spot: number;
  seenLeft: number;
  lastSeen: { x: number; y: number } | null;
  seen: boolean;
  /** The constellation of this section, the stars lit in the whole run (drives the sky), constellations finished, and moths placed so far. */
  stars: { x: number; y: number; lit: boolean }[];
  lit: number;
  constellations: number;
  mothCount: number;
  /** Aurora cloud (plan 08 §8): where the curtain hangs (it trails the cloud) and the time to its next damage tick. */
  curtain: { x: number; y: number };
  curtainTick: number;
  /** Tornado cloud (plan 10): the funnel's stage, seconds stood still and moved, the next damage tick, Fire Whirl's
   * seconds left and Wall Cloud's time to its next swallowed shot. */
  twister: { stage: number; still: number; move: number; tick: number; fire: number; swallow: number; speed: number; /** Feuersturm: seconds the stage holds on the move. */ hold: number };
  /** *Fels in der Brandung* (plan 17): seconds the funnel has held stage 3 without losing a stage; set once a wave ends so. */
  rockTime: number;
  rock: boolean;
  /** Blutschnee (plan 18): rage 0–100, seconds since it last grew, the rage before Rote Lawine, the boss's health and
   * the mid-boss's phase last step (their marks give rage). */
  rage: number;
  rageIdle: number;
  rageBefore: number;
  rageBoss: number;
  rageMid: number;
  /** Virga (plan 19): the pieces of the cold layer. */
  colds: ColdLayer[];
  /** Virga: drops of the running salvo still to fall, seconds until the next one and between two. */
  salvo: { left: number; cd: number; gap: number };
  /** Säurewolke's Säurespritzer bursts, for the play field. */
  splashes: { x: number; y: number; life: number; r: number }[];
  /** Virga: bursts of evaporating drops (visual; the damage is done). */
  bursts: { x: number; y: number; r: number; life: number }[];
  /** Säurewolke: the boss's stacks of Zersetzt (all its parts share them) and the seconds they last. */
  bossRot: number;
  bossRotT: number;
  /** Where a pearl last hit the boss: its ring of stacks is drawn round that spot. */
  bossRotAt: { x: number; y: number } | null;
  /** Aurora cloud: how long the curtain has been gathering on the boss, in seconds. */
  bossShine: number;
  /** Rostbad: a stage more for the next volley. */
  rustBonus: number;
  /** The coin magnet's reach relative to its normal one (Updraft). */
  magnet: number;
  /** A world of the world tour or the boss rush (plans 13, 14): its factors and weather modifiers. */
  run?: RunFactors;
  /** Randomizer, Ruckler: seconds to the next jump. */
  lag?: { cd: number };
  /** Coins' fractions (Überladung, Goldregen) until they make a whole coin. */
  coinCarry?: number;
  /** Smogdecke: the band drifting down (its top) and the seconds to the next one. */
  smog?: { y: number | null; cd: number };
  /** Gewitterfront: the marked strike (x, warning left, strike left) and the seconds to the next one. */
  strike?: { x: number; tele: number; live: number; hit: boolean } | null;
  strikeCd?: number;
  /** Prairie (plan 11 §3): the dust fronts on the field and the seconds to the next one. */
  dust: DustFront[];
  dustCd: number;
  /** Achievements *Kein Taler verloren* and *Reine Luft* (plan 17): coins that faded uncaught, and enemies of the waves
   * that left the field without being defeated (the play field adds them up and resets them). */
  lostCoins: number;
  missed: number;
  /** Coins of the run (plan 02 §9), the ones still flying on the field, and the share of a coin not dropped yet. */
  coins: number;
  coinDrops: Coin[];
  coinFrac: number;
  /** Coins per enemy point in this section. */
  coinRate: number;
  /** Playtest only: the run's balancing statistics (runStats), and where the damage being dealt now comes from. */
  log?: RunLog;
  src: DamageSource;
  /** The hard-only enemies' effects on the field (plan 15): lights, vines, frost, quakes, rails, oil. */
  foes: FoeWorld;
}

/** After a card pick the cloud cannot be hit for this long, to find its bearings again. */
export const PICK_GRACE = 2.5;

export interface Input {
  /** Movement this frame in field units (touchpad delta, or keys times speed times dt). */
  dx: number;
  dy: number;
}

/** Lamps that moths circle. */
const MOTH_HOSTS: EnemyKind[] = ['adDrone', 'skyLantern', 'skyBeamer'];

/** Sideways speed of the ocean current at its strongest (section 4 on). */
export const OCEAN_DRIFT = 9;

/** The cloud starts in the upper part of the field and fires downwards; it may fly over the whole field (plan 01 §4). */
/**
 * Rain drops and hailstones start up to this far off their place (sideways, and along their path): about ±3 % of the cloud's width and
 * ±5 % of the gap between two volleys, so the rain does not fall in exactly straight lines (visual, by decision).
 */
export const DROP_JITTER_X = 2.5;
export const DROP_JITTER_Y = 4;
export const PLAYER_ZONE = { minX: 14, maxX: FIELD_W - 14, minY: 28, maxY: FIELD_H - 28 };
export { BASE_FIRE_INTERVAL as FIRE_INTERVAL } from './cards';

/** Conveyor belts (2026-12-10): a little lower than the script's height, starting at the rim in a box the lumps come
 * out of. The box is scenery: it cannot be hit. */
export const BELT_LOWER = 60;
/** Distance from the rim to the box's gate, where the lumps appear. */
export const BELT_BOX = 34;
/** The box stands on a terrace step: its floor is this far below the belt's start (2026-12-12). */
export const BELT_BOX_FOOT = 12;
/** The steps a box can stand on (wide enough for it). */
const BELT_STEPS = [1, 2, 3];
/** The belt height nearest to `y` whose box stands on a terrace step. */
export function beltOnStep(y: number): number {
  let best = y;
  let d = Infinity;
  for (const i of BELT_STEPS) {
    const y0 = pitStep(i).y - BELT_BOX_FOOT;
    if (Math.abs(y0 - y) < d) {
      d = Math.abs(y0 - y);
      best = y0;
    }
  }
  return best;
}
export interface BeltLane { x0: number; y0: number; x1: number; y1: number }
export function beltLane(s: Pick<Spawn, 'x' | 'y'>): BeltLane {
  const dir = s.x < FIELD_W / 2 ? 1 : -1;
  const y0 = beltOnStep((s.y ?? 200) + BELT_LOWER);
  return { x0: dir > 0 ? 0 : FIELD_W, y0, x1: dir > 0 ? FIELD_W - 90 : 90, y1: y0 + ENEMY_DEFS.conveyor.belt!.drop };
}
/** Belts on one side closer than this share one lane (and one box). */
const BELT_MERGE = 44;
/** Every belt lane of a section, so the belts can be shown from its start, standing until they run. */
export function beltLanes(script: Spawn[]): BeltLane[] {
  const lanes: BeltLane[] = [];
  for (const s of script) {
    if (s.kind !== 'conveyor') continue;
    const l = beltLane(s);
    if (!lanes.some((o) => o.x0 === l.x0 && Math.abs(o.y0 - l.y0) < BELT_MERGE)) lanes.push(l);
  }
  return lanes;
}
/** The lane a belt of the script runs on. */
function laneOf(w: World, s: Spawn): BeltLane {
  const l = beltLane(s);
  return beltLanes(w.script).find((o) => o.x0 === l.x0 && Math.abs(o.y0 - l.y0) < BELT_MERGE) ?? l;
}
/** The lamp on a belt's box turns green this many seconds before its gate opens (2026-12-12). */
export const BELT_LAMP_LEAD = 1;
/** Whether the lamp on the box of `lane` is green: a belt runs there, or one starts within BELT_LAMP_LEAD s; else red. */
export function beltLampGreen(w: World, lane: BeltLane): boolean {
  const same = (l: BeltLane) => l.x0 === lane.x0 && l.y0 === lane.y0;
  if (w.belts.some(same)) return true;
  for (let i = w.nextSpawn; i < w.script.length; i++) {
    const s = w.script[i];
    if (s.t - w.time > BELT_LAMP_LEAD) break;
    if (ENEMY_DEFS[s.kind].belt && same(laneOf(w, s))) return true;
  }
  return false;
}

export function createWorld(script: Spawn[] = buildSection(1), levels: Levels = {}, kills = 0, section = 1, charge = 0, avatar: AvatarId = 'rainCloud', campaign: CampaignId = 'city', score = 0, hard = false, easy = false): World {
  const stats = computeStats(levels, baseDrops(avatar));
  return {
    time: 0,
    status: 'playing',
    player: { x: FIELD_W / 2, y: 80, r: stats.hitbox },
    shots: [],
    enemyShots: [],
    enemies: [],
    fireCooldown: 0,
    script: (levels.bounty ?? 0) > 0 ? withBounty(script, campaign, SECTION_LENGTHS[Math.min(section, SECTION_LENGTHS.length) - 1]) : script,
    nextSpawn: 0,
    kills,
    levels,
    stats,
    section,
    length: SECTION_LENGTHS[Math.min(section, SECTION_LENGTHS.length) - 1],
    boss: null,
    midState: 'none',
    midWave: false,
    mid: null,
    midFx: [],
    special: { charge, active: 0, afterglow: 0 },
    pour: { n: 1, tick: 0, kills: 0, hit: new Set(), more: 0 },
    close: { n: 0, left: 0 },
    over: { full: 0, short: 0 },
    volleys: 0,
    blasts: [],
    avatar,
    extraCd: {},
    extraGap: {},
    coverCd: 0,
    rodCd: 0,
    coverFx: 0,
    beam: null,
    extra: newExtraState(),
    tufts: [],
    guests: [],
    mark: null,
    beamTick: 0,
    whirlTick: 0,
    fan: 0,
    fanCd: SPRAY_BOW_EVERY,
    arcs: [],
    rand: Math.random,
    invulnerable: 0,
    campaign,
    tune: sectionTuning(campaign, section, hard, easy && !hard),
    hard,
    extreme: null,
    easy: easy && !hard,
    score,
    blooms: 0,
    lostCoins: 0,
    missed: 0,
    coins: 0,
    coinDrops: [],
    coinFrac: 0,
    coinRate: coinRate(script, section) * (easy && !hard ? EASY.coins : 1),
    bloomFx: [],
    meadow: [],
    rbeams: [],
    rtails: [],
    cables: [],
    shatters: [],
    hitFx: [],
    blockAt: -1,
    src: 'drop',
    hailCount: 0,
    rings: [],
    ringTick: 0,
    bossRingAt: [],
    gust: null,
    gustCd: 6,
    belts: [],
    spot: 0,
    seenLeft: 0,
    lastSeen: null,
    seen: false,
    stars: campaign === 'night' ? (CONSTELLATIONS[section - 1] ?? []).map(([x, y]) => ({ x, y, lit: false })) : [],
    lit: 0,
    constellations: 0,
    mothCount: 0,
    curtain: { x: FIELD_W / 2, y: 80 },
    curtainTick: 0,
    dust: [],
    dustCd: DUST_FIRST,
    twister: { stage: 0, still: 0, move: 0, tick: 0, fire: 0, swallow: 0, speed: 0, hold: 0 },
    rockTime: 0,
    rock: false,
    rage: 0,
    rageIdle: 0,
    rageBefore: 0,
    rageBoss: 1,
    rageMid: 1,
    colds: [],
    salvo: { left: 0, cd: 0, gap: VIRGA_GAP },
    splashes: [],
    bursts: [],
    bossRot: 0,
    bossRotT: 0,
    bossRotAt: null,
    bossShine: 0,
    rustBonus: 0,
    magnet: 1,
    foes: newFoeWorld(),
  };
}

/**
 * Damage actually dealt, in whole `unit`s: the fraction of a unit becomes the chance of one more unit,
 * so the average is unchanged.
 * - Drops and hail roll in whole hits (unit BASE_DAMAGE): 11 damage = one hit plus a 10 % chance of a
 *   second; 8.5 = an 85 % chance of a hit. Without this, +10 % damage changed nothing against enemies
 *   that die after 1 to 3 hits, and Spray (×0.85) cost a whole extra hit on every soot flake.
 * - Everything else rolls in single points (unit 1): mist 2.5 = 2, or 3 half the time. Bolt jumps
 *   (16, 12.8 …) rolled in whole hits would kill 20-hp enemies far too often.
 */
export function rollDamage(dmg: number, rand: () => number, unit = 1): number {
  const n = dmg / unit;
  // the epsilon keeps float noise (1.9999…) from costing a whole unit
  const whole = Math.floor(n + 1e-9);
  return unit * (whole + (rand() < n - whole ? 1 : 0));
}

// ---- Starry night (plan 08 §3): searchlights, being seen, stars.
export interface Searchlight { x: number; y: number; angle: number; half: number }
export const BEAM_LEN = 640;
/** Seconds to be spotted in a beam (and to fade back), and the grace after leaving it. */
export const SPOT_TIME = 0.8;
export const SEEN_GRACE = 0.5;
/** Sweep amplitude of a searchlight in radians. */
export const BEAM_SWEEP = 0.9;

/** Every beam in the field: the searchlights' (sweeping from straight up) and the Light Eater's. */
export function beams(w: World): Searchlight[] {
  if (w.campaign !== 'night') return [];
  const out: Searchlight[] = [];
  for (const e of w.enemies) {
    const b = ENEMY_DEFS[e.kind].beam;
    if (b && e.hp > 0 && e.y < FIELD_H) out.push({ x: e.x, y: e.y - e.r, angle: -Math.PI / 2 + Math.sin(e.age * b.sweep + e.phase) * BEAM_SWEEP, half: b.half });
  }
  if (w.boss) out.push(...bossBeams(w.boss));
  return out;
}

/** Is the point inside the beam's cone? */
export function inBeam(b: Searchlight, x: number, y: number, r = 0): boolean {
  const dx = x - b.x;
  const dy = y - b.y;
  const d = Math.hypot(dx, dy);
  if (d > BEAM_LEN) return false;
  let da = Math.atan2(dy, dx) - b.angle;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  return Math.abs(da) <= b.half + (d > 1 ? Math.atan2(r, d) : Math.PI);
}

/** The spotting meter: the cloud turns red inside a beam and is seen at 1; leaving, it stays seen for a moment, then fades back. */
function stepSpot(w: World, dt: number): void {
  if (w.campaign !== 'night') return;
  const inside = beams(w).some((b) => inBeam(b, w.player.x, w.player.y, w.player.r * 0.6));
  w.spot = inside ? Math.min(1, w.spot + dt / SPOT_TIME) : Math.max(0, w.spot - dt / SPOT_TIME);
  if (inside && w.spot >= 1) {
    w.seenLeft = SEEN_GRACE;
    w.lastSeen = { x: w.player.x, y: w.player.y };
  } else if (w.seenLeft > 0) w.seenLeft = Math.max(0, w.seenLeft - dt);
  w.seen = (inside && w.spot >= 1) || w.seenLeft > 0;
}

/** Where a shooter aims: at the cloud when it is seen (and in every other campaign), else at the last seen place, else straight up. */
export function aimPoint(w: World, e: { x: number; y: number }): { x: number; y: number } {
  if (w.campaign !== 'night' || w.seen) return w.player;
  return w.lastSeen ?? { x: e.x, y: e.y - 200 };
}

/** Light `n` stars of the section's constellation; a finished one gives special charge and points. */
export function lightStars(w: World, n: number): void {
  for (let i = 0; i < n; i++) {
    const s = w.stars.find((x) => !x.lit);
    if (!s) return;
    s.lit = true;
    w.lit++;
    if (w.stars.every((x) => x.lit)) {
      w.constellations++;
      w.score += points(w, CONSTELLATION_POINTS);
      if (w.special.active <= 0) w.special.charge = Math.min(maxCharge(w), w.special.charge + CONSTELLATION_CHARGE);
    }
  }
}

/**
 * Fire-rate cards (High Pressure, Endless Low, Afterglow) speed up every weapon alike (plan 02 §8): the weapons that fire
 * volleys through the fire interval, the curtain and the rings through their tick. This is the tick's share of its base.
 */
export const rateFactor = (w: World) => w.stats.fireInterval / BASE_FIRE_INTERVAL / (w.special.afterglow > 0 ? 1.5 : 1);

// ---- Aurora cloud (plan 08 §8): a curtain of light hangs below the cloud; Sonnensturm as its special.
export const isAurora = (w: World) => w.avatar === 'auroraCloud';
export const CURTAIN_TICK = 0.25;
/** The curtain's width in cloud widths (1.5; 2.5 in the special), its length in shares of the field, and the lag with which it follows. */
export const CURTAIN_WIDTH = [1.8, 3];
/** Since 2026-12-11 the curtain is 20 % wider (1.8, was 1.5; in the special 3, was 2.5) and 10 % longer (0.44, was 0.4). */
export const CURTAIN_LEN = 0.44;
export const CURTAIN_LAG = 5;
export const MAGNET_SLOW = 0.85;
/** Damage of a curtain tick, in drops (balanced against the rain cloud, plan 02 §8). */
export const CURTAIN_DAMAGE = 1.16;
/** The curtain grows brighter on a target the longer it stays inside: up to this much more damage after this many seconds; outside it
 * fades as slowly as it grew. The boss counts as one target (owner, 2026-12-28: a little stronger; its bosses took longest). */
export const SHINE_BONUS = 0.3;
export const SHINE_TIME = 2;
const shineStep = (shine: number, inside: boolean, dt: number) => Math.min(SHINE_TIME, Math.max(0, shine + (inside ? dt : -dt)));
const shineFactor = (shine: number) => 1 + (SHINE_BONUS * shine) / SHINE_TIME;
/** Corona: per level the curtain is this much wider and hurts this much more. */
export const CORONA_WIDTH = 0.2;
export const CORONA_DAMAGE = 0.2;
/** Light Veil: seconds the curtain keeps glowing on an enemy; Solar Wind: the curtain's damage with the sun beam; Polar Frost: extra slow in the curtain; Diamond Dust: flakes in the curtain. */
export const LIGHT_VEIL_TIME = 1;
export const SOLAR_WIND_BONUS = 1.25;
export const POLAR_FROST_SLOW = 0.8;
export const DIAMOND_DUST_BONUS = 2;

/** The area of the curtain: x range and y range. */
export function curtainRect(w: World): { x0: number; x1: number; y0: number; y1: number } {
  const storm = w.special.active > 0;
  const cw = CLOUD_WIDTH * cloudScale(w.player.r);
  const half = (cw * CURTAIN_WIDTH[storm ? 1 : 0] * (1 + CORONA_WIDTH * lv(w, 'corona'))) / 2;
  const y0 = w.curtain.y + 8;
  const len = storm ? FIELD_H - y0 : FIELD_H * CURTAIN_LEN * (1 + 0.3 * lv(w, 'magnetStorm'));
  return { x0: w.curtain.x - half, x1: w.curtain.x + half, y0, y1: Math.min(FIELD_H, y0 + len) };
}
export const inRect = (r: { x0: number; x1: number; y0: number; y1: number }, x: number, y: number, rad: number) => {
  const cx = Math.min(r.x1, Math.max(r.x0, x));
  const cy = Math.min(r.y1, Math.max(r.y0, y));
  return (cx - x) ** 2 + (cy - y) ** 2 <= rad * rad;
};

/** The boss parts inside the curtain, each once. */
export function curtainZones(w: World): BossZone[] {
  const rect = curtainRect(w);
  return w.boss ? bossZones(w.boss).filter((z) => inRect(rect, z.x, z.y, z.r)).filter(onePerPart()) : [];
}

function stepCurtain(w: World, dt: number): void {
  w.src = 'curtain';
  const k = 1 - Math.exp(-dt * CURTAIN_LAG);
  w.curtain.x += (w.player.x - w.curtain.x) * k;
  w.curtain.y += (w.player.y - w.curtain.y) * k;
  const rect = curtainRect(w);
  const storm = w.special.active > 0;
  const veil = lv(w, 'lightVeil') > 0;
  for (const e of w.enemies) {
    e.inCurtain = e.hp > 0 && !ENEMY_DEFS[e.kind].moth && e.y - e.r < FIELD_H && inRect(rect, e.x, e.y, e.r);
    if (e.inCurtain || e.shine) e.shine = shineStep(e.shine ?? 0, !!e.inCurtain, dt);
    // Light Veil: the curtain keeps glowing on an enemy for a second after it left
    if (veil) e.veil = e.inCurtain ? LIGHT_VEIL_TIME : Math.max(0, (e.veil ?? 0) - dt);
  }
  if (w.over.short > 0) return;
  const zones = curtainZones(w);
  w.bossShine = shineStep(w.bossShine, zones.length > 0, dt);
  w.curtainTick -= dt;
  if (w.curtainTick > 0) return;
  w.curtainTick = Math.max(-dt, w.curtainTick) + CURTAIN_TICK * rateFactor(w);
  // the curtain washes holes into a dust front it touches
  washRect(w, rect.x0, rect.x1, rect.y0, rect.y1, w.rand);
  // Solar Wind: with the sun beam the curtain shines brighter
  const dmg = CURTAIN_DAMAGE * (1 + CORONA_DAMAGE * lv(w, 'corona')) * (synergy(w, 'solarWind') ? SOLAR_WIND_BONUS : 1) * w.stats.damage;
  for (const e of w.enemies) {
    if (!e.inCurtain && !(veil && (e.veil ?? 0) > 0 && e.hp > 0)) continue;
    // Solar Storm: dazzled, the aim is thrown off (Verweht without the push)
    if (storm && e.inCurtain) e.gust = GUST_TIME;
    hurt(w, e, dmg * shineFactor(e.shine ?? 0), false);
  }
  for (const z of zones) hitZone(w, z, rollDamage(dmg * shineFactor(w.bossShine), w.rand));
}

// ---- Tornado cloud (plan 10): a funnel below the cloud that grows in stages while the cloud stands still.
export const isTornado = (w: World) => w.avatar === 'tornadoCloud';
/** Seconds of standing still until stages 1, 2 and 3 (stage 0 is there at once).
 * 2026-12-15 about 30 % sooner (owner: it took a little too long; was 0.8 / 2 / 3.5 s). */
export const TWISTER_STAGE_AT = [0, 0.55, 1.4, 2.4];
/** Per stage: reach below the cloud as a share of the field, width in cloud widths, damage per second in drops.
 * 2026-12-13 wider and shorter (was 0.15/0.35/0.6/to the ground and 0.5/0.6/0.8/1 widths); since 2026-12-14 much longer,
 * wider and stronger again (was 0.1/0.2/0.32/0.45, 0.75/0.95/1.2/1.45 widths and 2/4/6/9 drops): only Supercell reaches the ground.
 * Owner, 2026-12-19: stage 0 as strong as stage 1 was (0.36, 1.3 widths, 5 drops); the damage of the others scaled by the
 * same 5/3 (was 3/5/8/11), their size spread evenly up to the old stage 3 (was 0.2/0.36/0.52 and 1/1.3/1.6 widths).
 * Owner, 2026-12-24: growing and shrinking fit, the damage was a little too high – 10 % less (was 5/8/13/18). */
export const TWISTER_LEN = [0.36, 0.47, 0.58, 0.7];
export const TWISTER_WIDTH = [1.3, 1.5, 1.75, 1.95];
export const TWISTER_DPS = [4.5, 7.2, 11.7, 16.2];
export const TWISTER_TICK = 0.25;
/** The cloud stands still below this speed (20 % of the top speed of keys and joystick). */
export const TWISTER_TOP_SPEED = 260;
export const TWISTER_STILL = 0.2;
/** The speed is smoothed over about this many seconds: a finger on the touchpad moves the cloud only in the frames
 * that bring a pointer event, and the frames between them must not count as standing still. */
export const TWISTER_SMOOTH = 0.15;
/** Moving costs one stage per this many seconds (Momentum: 1.25 s and never below stage 1).
 * Owner, 2026-12-19: a stage lasts a little longer (was 0.5 s, Momentum 0.9 s). */
export const TWISTER_LOSE = 0.7;
export const INERTIA_LOSE = 1.25;
/** Supercell: the funnel's width during the special, in cloud widths; it reaches the ground. */
export const SUPERCELL_WIDTH = 2.4;
/** Touchdown: the stages come this much sooner per level. */
export const TOUCHDOWN_SOONER = [0, 0.25, 0.4];
/** Wall Cloud: enemy shots inside the funnel fly this much slower; at stage 3 it swallows one every this many seconds. */
export const WALL_CLOUD_SLOW = 0.7;
export const WALL_CLOUD_EVERY = 2;
/** Updraft: the coin magnet reaches this much further per stage of the funnel. */
export const THERMAL_REACH = [0, 0.3, 0.5];
/** Small enemies (radius up to this) are lifted at stage 3; they are pushed this far down per tick. */
export const TWISTER_LIFT = 12;
/** Fire Whirl: the funnel burns this much harder for this long after a bolt struck inside it. */
export const FIRE_WHIRL_BONUS = 1.3;
export const FIRE_WHIRL_TIME = 2;
/** Ice Funnel: seconds in the funnel at stage 3 until an enemy freezes, and how long it stays frozen. */
export const ICE_FUNNEL_AFTER = 1;
export const ICE_FUNNEL_FREEZE = 1;
/** Snow Devil: a flake that crosses the funnel is spun out sideways as 3 flakes at this speed. */
export const SNOW_DEVIL_SPEED = 170;

/** The stage the funnel shows now (Supercell: always 3). */
export const twisterStage = (w: World) => (w.special.active > 0 && isTornado(w) ? 3 : w.twister.stage);

/** The funnel's hit area: a column below the cloud. */
export function twisterRect(w: World): { x0: number; x1: number; y0: number; y1: number } {
  const st = twisterStage(w);
  const cw = CLOUD_WIDTH * cloudScale(w.player.r);
  const half = (cw * (w.special.active > 0 ? SUPERCELL_WIDTH : TWISTER_WIDTH[st])) / 2;
  const y0 = w.player.y + 6;
  const y1 = w.special.active > 0 ? FIELD_H : Math.min(FIELD_H, y0 + FIELD_H * TWISTER_LEN[st]);
  return { x0: w.player.x - half, x1: w.player.x + half, y0, y1 };
}

/**
 * The funnel's hold, for the bar at the top of the field (owner, 2026-12-16): 1 while the cloud stands still, emptying
 * as it moves and reaching 0 just as the funnel loses a stage; then full again if it can shrink further, else it stays
 * at 0 (stage 0, or stage 1 with Momentum). Supercell holds it full. `null` for every other cloud.
 */
export function twisterHold(w: World): number | null {
  if (!isTornado(w)) return null;
  if (w.special.active > 0) return 1;
  const inertia = lv(w, 'inertia') > 0;
  if (w.twister.stage <= (inertia ? 1 : 0)) return 0;
  return Math.max(0, 1 - w.twister.move / (inertia ? INERTIA_LOSE : TWISTER_LOSE));
}

/**
 * The funnel's size for the HUD gauge (owner, 2026-12-17: the bar should say what it stands for): 0 to 3, one unit per
 * stage. While the cloud stands still it climbs towards the next stage; while it moves the top stage drains with
 * `twisterHold` and is gone just as the funnel shrinks. A stage that cannot be lost (stage 1 with Momentum) stays full.
 */
export function twisterLevel(w: World): number {
  const t = w.twister, s = twisterStage(w);
  if (w.special.active > 0) return 3;
  const hold = twisterHold(w) ?? 0;
  const floor = lv(w, 'inertia') > 0 ? 1 : 0;
  const base = s > floor ? s - 1 + hold : s;
  if (s >= 3 || t.move > 0) return base;
  const from = twisterStageTime(w, s), to = twisterStageTime(w, s + 1);
  return base + Math.min(1, Math.max(0, (t.still - from) / (to - from)));
}

/** Seconds of standing still that stage `n` needs, with Touchdown and the fire-rate cards. */
export function twisterStageTime(w: World, n: number): number {
  return TWISTER_STAGE_AT[n] * (1 - TOUCHDOWN_SOONER[lv(w, 'touchdown')]) * rateFactor(w);
}

function stepTwister(w: World, dt: number, speed: number): void {
  w.src = 'funnel';
  const t = w.twister;
  t.speed += (speed - t.speed) * Math.min(1, dt / TWISTER_SMOOTH);
  // Overvoltage blew: the funnel is gone and has to grow again
  if (w.over.short > 0) {
    Object.assign(t, { stage: 0, still: 0, move: 0, fire: 0 });
    return;
  }
  const still = t.speed < TWISTER_TOP_SPEED * TWISTER_STILL;
  const inertia = lv(w, 'inertia') > 0;
  if (w.special.active > 0) {
    // Supercell: stage 3 whatever the cloud does, and the funnel stays at stage 3 afterwards until the cloud moves
    // (owner, 2026-12-15; it used to fall back to the stage it had before)
    t.stage = 3;
    t.move = 0;
    t.still = twisterStageTime(w, 3);
  } else if (still) {
    t.move = 0;
    t.still += dt;
    while (t.stage < 3 && t.still >= twisterStageTime(w, t.stage + 1)) t.stage++;
  } else if (t.hold <= 0) {
    t.move += dt;
    const lose = inertia ? INERTIA_LOSE : TWISTER_LOSE;
    if (t.move >= lose) {
      t.move -= lose;
      t.stage = Math.max(inertia ? 1 : 0, t.stage - 1);
    }
    // standing still again starts from the time this stage needs
    t.still = twisterStageTime(w, t.stage);
  }
  t.fire = Math.max(0, t.fire - dt);
  t.hold = Math.max(0, t.hold - dt);
  const stage = twisterStage(w);
  const rect = twisterRect(w);
  // Updraft: a stronger coin magnet per stage, and coins that touch the funnel fly to the cloud
  const thermal = lv(w, 'thermal');
  w.magnet = 1 + THERMAL_REACH[thermal] * stage;
  if (thermal > 0) for (const c of w.coinDrops) if (!c.caught && inRect(rect, c.x, c.y, 4)) c.caught = true;
  // Wall Cloud: shots inside the funnel are slowed (in the enemy-shot loop); at stage 3 one is swallowed every 2 s
  if (lv(w, 'wallCloud') > 0 && stage >= 3) {
    t.swallow -= dt;
    if (t.swallow <= 0) {
      const es = w.enemyShots.find((o) => o.r > 0 && !o.shape && inRect(rect, o.x, o.y, o.r));
      if (es) {
        es.r = -1;
        markBlock(w, es.x, es.y);
        t.swallow = WALL_CLOUD_EVERY;
      }
    }
  }
  const ice = synergy(w, 'iceFunnel');
  for (const e of w.enemies) {
    const inside = e.hp > 0 && !ENEMY_DEFS[e.kind].moth && e.y - e.r < FIELD_H && inRect(rect, e.x, e.y, e.r);
    e.inFunnel = inside ? (e.inFunnel ?? 0) + dt : 0;
    // Ice Funnel: an enemy that stays a second in the funnel at stage 3 freezes for a second (not a mid-boss or its
    // parts: they would freeze again the moment they thaw and never act; owner, 2026-12-20)
    if (ice && !anchored(e) && inside && stage >= 3 && (e.chill ?? 0) > 0 && e.inFunnel >= ICE_FUNNEL_AFTER && !(e.stun && e.stun > 0)) {
      e.stun = ICE_FUNNEL_FREEZE;
      e.inFunnel = 0;
    }
  }
  t.tick -= dt;
  if (t.tick > 0) return;
  t.tick = Math.max(-dt, t.tick) + TWISTER_TICK;
  washRect(w, rect.x0, rect.x1, rect.y0, rect.y1, w.rand);
  const dmg = TWISTER_DPS[stage] * TWISTER_TICK * (t.fire > 0 ? FIRE_WHIRL_BONUS : 1) * w.stats.damage;
  const water = synergy(w, 'waterFunnel');
  for (const e of w.enemies) {
    if (!(e.inFunnel ?? 0) || e.hp <= 0) continue;
    // stage 3 lifts small enemies (Verweht); Water Funnel: wet ones of any size
    if (stage >= 3 && (e.r <= RING_SMALL || (water && (e.nass ?? 0) > 0)) && !ENEMY_DEFS[e.kind].ground && !ENEMY_DEFS[e.kind].fuse && !ENEMY_DEFS[e.kind].hard) {
      e.gust = GUST_TIME;
      if (!anchored(e)) e.y += TWISTER_LIFT;
    }
    hurt(w, e, dmg, false);
  }
  if (w.boss) for (const z of bossZones(w.boss).filter((z) => inRect(rect, z.x, z.y, z.r)).filter(onePerPart())) hitZone(w, z, rollDamage(dmg, w.rand));
}

// ---- Open-pit mine (plan 07 §3): gusts out of the pit blow enemy shots and light enemies sideways.
export const WIND_TELE = 1;
/** A gust blows this long: it swells over the first WIND_RAMP seconds and dies down over the last (since 2026-12-13;
 * it was 2.5 s at full strength from the first to the last moment). 3.3 s with 0.8 s ramps carries a shot as far. */
export const WIND_LEN = 3.3;
export const WIND_RAMP = 0.8;
export const WIND_SPEED = 60;
/** A lump that hits the side of the field bounces back with this share of its sideways speed. */
export const PIT_WALL_BOUNCE = 0.5;
/** Seconds between gusts: by section (none in section 1), and by boss phase. */
export const WIND_EVERY = [0, 12, 12, 8, 8];
export const WIND_EVERY_BOSS = [10, 7, 7];
const windEvery = (w: World) => (w.boss ? WIND_EVERY_BOSS[Math.min(2, w.boss.phase)] : (WIND_EVERY[w.section - 1] ?? 8));
/** The sideways speed of the wind right now (0 while a gust is only announced). */
export const windNow = (w: World) => (w.gust && w.gust.tele <= 0 ? w.gust.dir * WIND_SPEED * windStrength(w.gust.left) : 0);
/** The share of full strength a gust has with `left` seconds to go: a smooth rise, a plateau, a smooth fall. */
export function windStrength(left: number): number {
  const k = clamp(Math.min(WIND_LEN - left, left) / WIND_RAMP, 0, 1);
  return k * k * (3 - 2 * k);
}

function stepWind(w: World, dt: number): void {
  // Föhnsturm (world tour): the mine's wind in every world
  if (w.campaign !== 'mine' && !hasMod(w, 'foehn')) return;
  const every = windEvery(w);
  if (w.gust) {
    if (w.gust.tele > 0) w.gust.tele -= dt;
    else if ((w.gust.left -= dt) <= 0) {
      w.gust = null;
      w.gustCd = every;
    }
    return;
  }
  if (every <= 0) return;
  if ((w.gustCd -= dt) <= 0) w.gust = { dir: w.rand() < 0.5 ? -1 : 1, tele: WIND_TELE, left: WIND_LEN };
}

// ---- Gust cloud (plan 07 §8): a fan of 3 short gusts every 0.35 s, Orkan as its special.
export const FAN_INTERVAL_FACTOR = 0.35 / 0.15;
export const FAN_SPEED = 420;
/** Range of a gust in units (half the field; the whole field during Orkan), the fan's spread in radians and the push of the special in units per second. */
export const FAN_RANGE = FIELD_H / 2;
export const FAN_ARC = [0.5, 1.2];
export const HURRICANE_PUSH = 90;
/** Orkan pushes a hovering drone no closer than this to the bottom edge. */
export const HOVER_FLOOR = 30;
/** Gale Warning: damage to both enemies of a collision. */
export const GALE_DAMAGE = 5 * BASE_DAMAGE;
/** Damage of one gust, in drops (balanced against the rain cloud, plan 02 §8). */
export const FAN_DAMAGE = 1.5;
/** Downburst: per level the gusts hit this much harder (besides flying further). */
export const DOWNBURST_DAMAGE = 0.05;
/** Slipstream: enemy shots right below the cloud fly this much of their speed. */
export const SLIPSTREAM = 0.75;
export const isGust = (w: World) => w.avatar === 'gustCloud';

function fireFan(w: World, storm: boolean): void {
  const st = w.stats;
  const n = storm ? 7 : 3;
  const range = storm ? FIELD_H : FAN_RANGE * (1 + 0.25 * lv(w, 'downburst'));
  const arc = FAN_ARC[storm ? 1 : 0];
  const roller = synergy(w, 'gustRoller');
  const snow = synergy(w, 'snowstorm');
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * arc;
    // Gust Roller: the gusts drag the whirlwind along and pass one enemy more; Snowstorm: they carry snow and wet
    w.shots.push({ x: w.player.x, y: w.player.y + 10, vx: Math.sin(a) * FAN_SPEED, vy: Math.cos(a) * FAN_SPEED, r: 5, dmg: FAN_DAMAGE * (1 + DOWNBURST_DAMAGE * lv(w, 'downburst')) * st.damage, pierce: roller ? 1 : 0, hit: new Set(), kind: 'gust', life: range / FAN_SPEED, wet: snow });
  }
}

/** A mid-boss and its parts keep their place, like a boss: most of them would never come back from below the field. */
export const anchored = (e: Enemy) => !!(e.mid || e.part);

/** Orkan pushes every non-boss enemy on screen down towards the pit; Gale Warning: a pushed enemy that hits another hurts both. */
function stepGusts(w: World, dt: number): void {
  w.src = 'gale';
  if (w.special.active > 0) {
    for (const e of w.enemies) {
      if (e.hp <= 0 || anchored(e) || ENEMY_DEFS[e.kind].ground || ENEMY_DEFS[e.kind].cable || ENEMY_DEFS[e.kind].hard || e.y - e.r >= FIELD_H) continue;
      // a hovering drone (the Factory Stack's pipe drones too) is pushed down but stays in the field, where it can be hit
      const floor = (e.hoverLeft ?? 0) > 0 ? Math.max(e.y, FIELD_H - e.r - HOVER_FLOOR) : Infinity;
      e.y = Math.min(floor, e.y + HURRICANE_PUSH * dt);
    }
  }
}

/** Hail Gale: damage to both enemies when a hailstone pushed one into another, in drops. */
export const HAIL_GALE_DAMAGE = 2;

/**
 * A pushed enemy that crashes into another (Gale Warning, Hail Gale): both take damage. A push ends
 * with Verweht.
 */
function stepGale(w: World): void {
  for (const e of w.enemies) {
    if (!e.gale) continue;
    if (e.hp <= 0 || (e.gust ?? 0) <= 0) {
      e.gale = false;
      continue;
    }
    const o = w.enemies.find((x) => x !== e && x.hp > 0 && x.y - x.r < FIELD_H && (x.x - e.x) ** 2 + (x.y - e.y) ** 2 <= (x.r + e.r) ** 2);
    if (!o) continue;
    e.gale = false;
    w.src = 'gale';
    const dmg = lv(w, 'galeWarning') > 0 && isGust(w) ? GALE_DAMAGE : synergy(w, 'hailGale') ? HAIL_GALE_DAMAGE * w.stats.damage : 0;
    if (dmg > 0) {
      hurt(w, e, dmg, false, false, 1, true);
      hurt(w, o, dmg, false, false, 1, true);
    }
  }
}

// ---- Swirl cloud (plan 06 §8): a spinning ring every 0.54 s, Wasserhose as its special.
/**
 * Seconds between rings relative to the drop rhythm, and the faster rhythm during Wasserhose. 3.6 since 2026-12-09 (was 4,
 * 10 % shorter): in the playtest fast soot flakes slipped between the rings (7 to 14 of about 100 per run).
 * 1.8 since 2026-12-11: twice as many rings; testers found the swirl cloud far too weak.
 */
export const RING_INTERVAL_FACTOR = 1.8;
export const RING_STORM_FIRE = 2;
/**
 * A ring grows from RING_R0 to RING_R1 over RING_LIFE seconds, sinks at this share of a drop's speed, and hurts every RING_TICK s.
 * RING_LIFE 2.52 since 2026-12-09 (was 2.4): 5 % more reach.
 */
export const RING_R0 = 10;
export const RING_R1 = 30;
export const RING_LIFE = 2.52;
export const RING_SINK = 0.35;
export const RING_TICK = 0.25;
/** Sea Spray: a ring that ends bursts into this many droplets with this share of a drop's damage each. */
export const SEA_SPRAY_DROPS = 6;
export const SEA_SPRAY_DAMAGE = 1.6;
/**
 * Damage of a ring per tick, in drops (balanced against the rain cloud, plan 02 §8). Raised from 1.31 on 2026-12-08 (bots: 0.99 → 1.05 of the rain cloud): in the
 * playtest statistics the swirl cloud killed slowest in sections 1 and 2 (smog puffs 2.8–3.3 s against 1.3–2.2 s) and
 * died there in 2 of 3 runs.
 */
export const RING_DAMAGE = 1.45;
/** Pull towards a ring's centre in units per second (small enemies only: radius up to RING_SMALL). */
export const RING_PULL = 60;
export const RING_SMALL = 14;
/** Storm Surge: wet enemies are pulled this much harder. Catch Ring: enemy shots up to this radius are caught. */
export const STORM_SURGE_PULL = 1.5;
export const CATCH_SHOT_R = 6;
/** Wasserhose: half width of the funnel, damage per second in hits, and the sideways throw of small enemies per tick. */
export const FUNNEL_HALF = 30;
export const FUNNEL_DPS = 3;
export const FUNNEL_THROW = 30;
/** Eye of the Storm: the hitbox during Wasserhose. */
export const EYE_SHRINK = 0.7;

/**
 * A ring hurts at most this many different enemies in its whole life, one more per level of Whirlpool (owner, 2026-12-29: far
 * too easy on "Extrem"). It lives for 2.5 s and used to hurt everything on its way; more than three at once it hardly ever touched.
 */
export const RING_TARGETS = 2;
export const ringTargets = (w: World) => RING_TARGETS + lv(w, 'whirlpool');
/** What the limits of the area weapons count: not the harmless ones (flowers, animals, moths) nor a mid-boss and its parts, they are always hit. */
const counts = (e: Enemy) => !anchored(e) && !ENEMY_DEFS[e.kind].flower && !ENEMY_DEFS[e.kind].moth && !ANIMALS.includes(e.kind);
export const isSwirl = (w: World) => w.avatar === 'swirlCloud';
export const swirlStorm = (w: World) => isSwirl(w) && w.special.active > 0;
/** Radius of a ring of `age` seconds (Whirlpool makes it larger). */
export function ringRadius(w: World, age: number): number {
  return (RING_R0 + (RING_R1 - RING_R0) * Math.min(1, age / RING_LIFE)) * (1 + 0.25 * lv(w, 'whirlpool'));
}
const fireRing = (w: World) => w.rings.push({ x: w.player.x, y: w.player.y + 12, age: 0 });

function stepRings(w: World, dt: number): void {
  w.src = 'ring';
  const st = w.stats;
  // rings sink at a fixed speed: Downdraft speeds up projectiles, and a ring that sank faster would touch less
  const sink = BASE_DROP_SPEED * RING_SINK;
  const pull = RING_PULL * (1 + 0.5 * lv(w, 'whirlpool'));
  const left: typeof w.rings = [];
  for (const r of w.rings) {
    r.age += dt;
    r.y += sink * dt;
    if (r.age < RING_LIFE && r.y < FIELD_H + 40) left.push(r);
    // Sea Spray: a ring that ends bursts into 6 droplets
    else if (lv(w, 'seaSpray') > 0 && r.age >= RING_LIFE) {
      for (let i = 0; i < SEA_SPRAY_DROPS; i++) {
        const a = (i / SEA_SPRAY_DROPS) * Math.PI * 2;
        w.shots.push({ x: r.x, y: r.y, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, r: 3, dmg: SEA_SPRAY_DAMAGE * st.damage, pierce: 0, hit: new Set(), kind: 'mist', life: 0.6, src: 'seaSpray' });
      }
    }
  }
  w.rings = left;
  const funnel = swirlStorm(w);
  // small enemies are herded to the centre of the ring they are in (moves enemies only, never shots);
  // Ice Swirl: a chilled enemy of any size is held too; Storm Surge: wet enemies are pulled harder
  const iceSwirl = synergy(w, 'iceSwirl');
  const surge = synergy(w, 'stormSurge');
  for (const e of w.enemies) {
    if (e.hp <= 0 || anchored(e) || e.y - e.r >= FIELD_H || (e.ice ?? 0) > 0 || ENEMY_DEFS[e.kind].hard) continue;
    if (e.r > RING_SMALL && !(iceSwirl && (e.chill ?? 0) > 0)) continue;
    const p = pull * (surge && (e.nass ?? 0) > 0 ? STORM_SURGE_PULL : 1);
    for (const r of w.rings) {
      const d = Math.hypot(r.x - e.x, r.y - e.y);
      if (d > ringRadius(w, r.age) + e.r || d < 1) continue;
      e.baseX += ((r.x - e.x) / d) * p * dt;
      e.y += ((r.y - e.y) / d) * p * dt;
      break;
    }
  }
  // Catch Ring: small enemy shots (no boss shapes) that touch a ring are caught, one per charge of the tank
  // (like Quench); the tank refills over time
  if (st.catchTank > 0) {
    w.catchTank = Math.min(st.catchTank, (w.catchTank ?? st.catchTank) + dt / st.catchRefill);
    for (const es of w.enemyShots) {
      if (w.catchTank < 1) break;
      if (es.r <= 0 || es.shape || es.r > CATCH_SHOT_R) continue;
      if (!w.rings.some((r) => (r.x - es.x) ** 2 + (r.y - es.y) ** 2 <= (ringRadius(w, r.age) + es.r) ** 2)) continue;
      es.r = -1;
      w.catchTank -= 1;
      markBlock(w, es.x, es.y);
    }
  }
  // every ring keeps its own clock and hurts the moment it appears: with one clock for all of them a new ring had often sunk
  // 45 units before its first tick, so enemies right below the cloud were hardly hit (owner, 2026-12-14)
  const every = RING_TICK * rateFactor(w) ** 0.4;
  // a tick hurts along the whole way the ring sank since its last one (it sinks farther than it is wide, and would skip enemies)
  const due: { x: number; y0: number; y1: number; rad: number; had: Set<Enemy> }[] = [];
  for (const r of w.rings) {
    r.tick = (r.tick ?? 0) - dt;
    if (r.tick > 0) continue;
    r.tick = Math.max(-dt, r.tick) + every;
    due.push({ x: r.x, y0: r.py ?? r.y, y1: r.y, rad: ringRadius(w, r.age), had: (r.had ??= new Set()) });
    r.py = r.y;
  }
  w.ringTick -= dt;
  const funnelDue = funnel && w.ringTick <= 0;
  if (w.ringTick <= 0) w.ringTick = Math.max(-dt, w.ringTick) + every;
  if (!due.length && !funnelDue) return;
  // the rings wash holes into a dust front they touch
  for (const r of due) washRect(w, r.x - r.rad, r.x + r.rad, r.y1 - r.rad * 0.4, r.y1 + r.rad * 0.4, w.rand);
  // rings that overlap (a high fire rate, Whirlpool) still hurt an enemy at most once per tick
  type Due = (typeof due)[number];
  const touches = (r: Due, x: number, y: number, rad: number) => (r.x - x) ** 2 + (Math.max(r.y0, Math.min(r.y1, y)) - y) ** 2 <= (r.rad + rad) ** 2;
  const inRing = (x: number, y: number, rad: number) => due.some((r) => touches(r, x, y, rad));
  const inFunnel = (x: number, y: number, rad: number) => funnelDue && y >= w.player.y && Math.abs(x - w.player.x) <= FUNNEL_HALF + rad;
  const fresh = (at: number | undefined) => at === undefined || w.time - at >= every * 0.5;
  // each ring takes the enemies nearest to its middle until it has its number; those it has it keeps hurting
  const most = ringTargets(w);
  const struck = new Set<Enemy>();
  for (const r of due) {
    const far = (e: Enemy) => (e.x - r.x) ** 2 + (e.y - r.y1) ** 2;
    for (const e of w.enemies.filter((o) => o.hp > 0 && o.y - o.r < FIELD_H && fresh(o.ringAt) && touches(r, o.x, o.y, o.r)).sort((a, b) => far(a) - far(b))) {
      if (counts(e) && !r.had.has(e)) {
        if (r.had.size >= most) continue;
        r.had.add(e);
      }
      struck.add(e);
    }
  }
  for (const e of w.enemies) {
    if (e.hp <= 0 || e.y - e.r >= FIELD_H) continue;
    const ring = struck.has(e);
    const fun = inFunnel(e.x, e.y, e.r);
    if (!ring && !fun) continue;
    if (ring) e.ringAt = w.time;
    // the funnel hits with the whole of its damage per second; the rings with one hit per tick
    const dmg = (ring ? RING_DAMAGE * st.damage : 0) + (fun ? (FUNNEL_DPS * RING_TICK * st.damage) : 0);
    if (fun && e.r <= RING_SMALL && !ENEMY_DEFS[e.kind].hard) {
      e.gust = GUST_TIME;
      e.baseX += (e.x >= w.player.x ? 1 : -1) * FUNNEL_THROW;
    }
    hurt(w, e, dmg, false);
  }
  if (w.boss) {
    // a part of several circles (the combine's reel, the excavator's boom) is hit once, and its ring guard is the part's
    const once = onePerPart();
    const groups = new Map<unknown, number>();
    for (const z of bossZones(w.boss)) {
      const key = z.part ?? z;
      if (!groups.has(key)) groups.set(key, groups.size);
      const i = groups.get(key)!;
      const ring = fresh(w.bossRingAt[i]) && inRing(z.x, z.y, z.r);
      const funnel = inFunnel(z.x, z.y, z.r);
      if ((!ring && !funnel) || !once(z)) continue;
      if (ring) w.bossRingAt[i] = w.time;
      const dmg = (ring ? RING_DAMAGE * st.damage : 0) + (funnel ? FUNNEL_DPS * RING_TICK * st.damage : 0);
      hitZone(w, z, rollDamage(dmg, w.rand));
    }
  }
}

// ---- Hail cloud (plan 05 §8): one heavy piercing hailstone every 0.45 s, Blizzard as its special.
/** Seconds between hailstones relative to the drop rhythm, damage in drops, pass-throughs, speed relative to a drop, and scatter (radians). */
/** 3 until 0.11.1; the owner (2026-12-23) asked for 10 % faster fire. */
export const HAIL_INTERVAL_FACTOR = 3 / 1.1;
export const HAIL_DAMAGE = 2.2;
export const HAIL_PIERCE = 1;
export const HAIL_SPEED = 420 / 520;
export const HAIL_SCATTER = 0.052;
/** Blizzard: speed of all non-boss enemies and every enemy shot, the fire-rate factor, and the share of damage Ice Core adds per enemy passed. */
export const BLIZZARD_SLOW = 0.6;
export const BLIZZARD_FIRE = 2;
export const ICE_CORE_BONUS = 1.2;
/** Soaked Through: a drop keeps this share of its damage for every enemy it passes. */
export const PIERCE_KEEP = 0.5;
/** Graupel: the splinters, the damage of each in drops, and how often a hailstone shatters (every 2nd, level 2: every one). */
export const SPLINTERS = 4;
export const SPLINTER_DAMAGE = 3.5;
export const GRAUPEL_EVERY = [2, 1];
/** Gap between the centres of two hailstones of a volley: the drawn stone is about 14 units wide, so 4 units of sky stay
 * between them (the rain's 14 let them touch). */
export const HAIL_SPACING = 18;
/** Eisregen (hail cloud, replaces Hail Shower there): pellets per burst by level, damage of each in drops, the fan's
 * half angle, speed, radius and seconds between bursts (level 3 faster). */
export const PELLETS = [5, 7, 7];
export const PELLET_DAMAGE = 0.8;
export const PELLET_FAN = 0.5;
export const PELLET_SPEED = 360;
export const PELLET_R = 3.5;
export const PELLET_EVERY = [2, 2, 1.5];

const blizzard = (w: World) => w.avatar === 'hailCloud' && w.special.active > 0;

/** One volley of hailstones: `st.drops` side by side (Broad Front), a little scatter, Ice Core pierces one more. */
function fireHail(w: World): void {
  const st = w.stats;
  const n = st.drops;
  const r = st.dropRadius * 1.1;
  // the stones of a volley keep their gap all the way down (owner, 2026-12-23: each had its own jitter and scatter, so
  // they crossed and lay inside each other): one offset, one lag and one angle for the whole volley
  const spacing = n > 1 ? HAIL_SPACING : 0;
  const jitter = (w.rand() * 2 - 1) * DROP_JITTER_X;
  const lag = (w.rand() * 2 - 1) * DROP_JITTER_Y;
  const a = (w.rand() - 0.5) * 2 * HAIL_SCATTER;
  const v = st.dropSpeed * HAIL_SPEED;
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * spacing + jitter;
    w.hailCount++;
    const every = GRAUPEL_EVERY[Math.min(2, lv(w, 'graupel')) - 1] ?? 1;
    w.shots.push({
      x: w.player.x + off, y: w.player.y + SHELF_OFFSET * cloudScale(w.player.r) + lag, vx: Math.sin(a) * v, vy: Math.cos(a) * v, r,
      dmg: HAIL_DAMAGE * st.damage, pierce: HAIL_PIERCE + st.pierce + lv(w, 'iceCore'), hit: new Set(), kind: 'hail', shatter: lv(w, 'graupel') > 0 && w.hailCount % every === 0,
    });
  }
}

/** Drops and hail are what the damage cards scale; they roll in whole hits (see rollDamage). */
const shotUnit = (sh: Shot) => (!sh.kind || sh.kind === 'hail' ? BASE_DAMAGE : 1);

// ---- Blutschnee (plan 18): Blutflocken in a narrow fan, rage that speeds them up and lets them pierce, Schliff.
export const isBlood = (w: World) => w.avatar === 'bloodSnowCloud';
/** Rage: the top, what a kill, an elite, a boss part (or mid-boss phase) and a boss phase give, the wait and the decay. */
export const RAGE_MAX = 100;
export const RAGE_KILL = 6;
export const RAGE_ELITE = 15;
export const RAGE_PART = 25;
export const RAGE_PHASE = 40;
export const RAGE_WAIT = 2;
export const RAGE_DECAY = 8;
/** Siedepunkt: the decay's factor per level and the longer wait. */
export const BOILING_DECAY = [1, 0.6, 0.3];
export const BOILING_WAIT = 3;
/** The stages Gereizt, Wütend, Raserei: where they start, fire rate, pierce and damage penalty. */
export const RAGE_STAGES = [25, 50, 75];
export const RAGE_RATE = [0, 0.15, 0.3, 0.45];
export const RAGE_PIERCE = [0, 0, 1, 1];
export const RAGE_PENALTY = [0, 0.15, 0.3, 0.4];
/** In the run modes the rate bonuses are two thirds (plan 16's lower caps). */
export const RUN_RAGE_RATE = 2 / 3;
/** Blutflocken: flakes per volley, damage of each in drops, speed, the fan's angle between flakes, radius. */
export const FLAKE_COUNT = 3;
/** Seconds between volleys relative to the drop rhythm (owner, 2026-12-27: 5 % fewer volleys; each flake carries that much
 * more, so the damage per second stays). */
export const FLAKE_INTERVAL_FACTOR = 1 / 0.95;
export const FLAKE_SHARE = 0.3;
export const FLAKE_SPEED = 640;
export const FLAKE_FAN = 0.07;
export const FLAKE_R = 4;
/** Schliff: the most stacks (Tiefer Schliff 9, 12), damage per second per stack in drops, seconds a stack lasts. */
export const SCOUR_MAX = [6, 9, 12];
export const SCOUR_DPS = 0.1;
export const SCOUR_KEEP = 3;
/** Rote Lawine: damage per stack, in drops, when the Schliff bursts at its end. */
export const AVALANCHE_BURST = 2;
/** Splitterbruch: flakes a kill in frenzy bursts into. */
export const SHATTER_FLAKES = 4;

/** The stage of the rage: 0 Ruhig … 3 Raserei (always during Rote Lawine). */
export const rageStage = (w: World) => (isBlood(w) && w.special.active > 0 ? 3 : RAGE_STAGES.filter((s) => w.rage >= s).length);
/** The rage's fire-rate factor. */
const rageRate = (w: World) => 1 + RAGE_RATE[rageStage(w)] * (w.stats.run ? RUN_RAGE_RATE : 1);
/** A flake's damage with the rage's penalty (Kaltes Blut halves it). */
const flakeDamage = (w: World) => FLAKE_SHARE * w.stats.damage * (1 - RAGE_PENALTY[rageStage(w)] * (lv(w, 'coldBlood') > 0 ? 0.5 : 1));
function gainRage(w: World, n: number): void {
  if (!isBlood(w)) return;
  w.rage = Math.min(RAGE_MAX, w.rage + n);
  w.rageIdle = 0;
}
function addScour(w: World, e: Enemy, n: number): void {
  if ((!isBlood(w) && !lv(w, 'bloodFlakes')) || e.hp <= 0) return;
  e.scour = Math.min(SCOUR_MAX[Math.min(2, lv(w, 'deepScour'))], (e.scour ?? 0) + n);
  e.scourT = SCOUR_KEEP;
}
function fireFlakes(w: World): void {
  const st = w.stats;
  const pierce = st.pierce + RAGE_PIERCE[rageStage(w)];
  const dmg = flakeDamage(w) * FLAKE_INTERVAL_FACTOR;
  for (let i = 0; i < FLAKE_COUNT; i++) {
    const k = i - (FLAKE_COUNT - 1) / 2;
    const a = k * FLAKE_FAN + (w.rand() - 0.5) * 0.02;
    w.shots.push({ x: w.player.x + k * 7, y: w.player.y + SHELF_OFFSET * cloudScale(w.player.r), vx: Math.sin(a) * FLAKE_SPEED, vy: Math.cos(a) * FLAKE_SPEED, r: FLAKE_R, dmg, pierce, hit: new Set(), kind: 'bflake' });
  }
}
/** Rage decays after a pause, boss and mid-boss phases add to it. */
function stepBlood(w: World, dt: number): void {
  const bp = Math.min(2, lv(w, 'boilingPoint'));
  w.rageIdle += dt;
  if (w.special.active <= 0 && w.rageIdle > (bp > 0 ? BOILING_WAIT : RAGE_WAIT) && !(w.close.n > 0 && synergy(w, 'bloodRush'))) w.rage = Math.max(0, w.rage - RAGE_DECAY * BOILING_DECAY[bp] * dt);
  if (w.boss) {
    const h = bossHealth(w.boss);
    for (const m of bossMarks(w.boss)) if (w.rageBoss > m && h <= m) gainRage(w, RAGE_PHASE);
    w.rageBoss = h;
  }
  if (w.mid) {
    if (w.mid.phase === 2 && w.rageMid === 1) gainRage(w, RAGE_PART);
    w.rageMid = w.mid.phase;
  }
}
/** Schliff wears enemies down (Blutschnee, and any cloud with Blutflocken). */
function stepScour(w: World, dt: number): void {
  const rain = synergy(w, 'bloodRain');
  const frost = synergy(w, 'frostburn');
  for (const e of w.enemies) {
    if (!e.scour || e.hp <= 0) continue;
    e.scourT = (e.scourT ?? 0) - dt;
    if (e.scourT <= 0) {
      e.scour = 0;
      e.scourAcc = 0;
      continue;
    }
    e.scourAcc = (e.scourAcc ?? 0) + SCOUR_DPS * w.stats.damage * e.scour * (frost && (e.chill ?? 0) > 0 ? 2 : 1) * (rain && (e.nass ?? 0) > 0 ? PAIR.bloodRain : 1) * dt;
    if (e.scourAcc >= BASE_DAMAGE / 2) {
      const d = e.scourAcc;
      e.scourAcc = 0;
      w.src = 'scour';
      hurt(w, e, d, false, false);
    }
  }
}
/** Rote Lawine ends: the Schliff on every enemy bursts, and the rage returns to where it was. */
function avalancheEnd(w: World): void {
  w.src = 'avalanche';
  for (const e of w.enemies) {
    if (!e.scour || e.hp <= 0 || e.y - e.r >= FIELD_H) continue;
    const n = e.scour;
    e.scour = 0;
    hurt(w, e, n * AVALANCHE_BURST * w.stats.damage, false, false);
  }
  w.rage = w.rageBefore;
  w.rageIdle = 0;
}

// ---- Virga (plan 19, Fassung 2, owner and a tester 2026-12-25): every 1.1 s a salvo of big drops, one after another, that pierce everything,
// shrink on their way and evaporate at their limit in a small round burst that leaves a cold cloud.
export const isVirga = (w: World) => w.avatar === 'virgaCloud';
/**
 * Drops per salvo (Dichter Schleier: +1 per level), more during the downburst; seconds between two drops of a salvo, which
 * fall one after another from where the cloud is then (owner, 2026-12-25; side by side until 0.12.1); damage of each in
 * drops (4.4 until 2026-12-27, the burst 1.5: owner, 5 % less). A higher fire rate shortens the pause between two salvos first
 * (owner, 2026-12-26), but it always stays `VIRGA_PAUSE` gaps long: from there on the drops move closer together too, so a salvo
 * is always seen as one (owner, 2026-12-27; before, the pause vanished and it looked like a steady stream).
 */
export const VIRGA_DROPS = 3;
export const VIRGA_STORM_DROPS = 2;
export const VIRGA_GAP = 0.13;
export const VIRGA_PAUSE = 3;
export const VIRGA_SHARE = 4.18;
/** Seconds between salvos without cards, as a factor on the drop rhythm. */
export const VIRGA_INTERVAL_FACTOR = 1.1 / BASE_FIRE_INTERVAL;
/** A drop's radius under the cloud; what is left of its size and of its damage at the limit. */
export const VIRGA_R = 9;
export const VIRGA_END_SIZE = 0.35;
export const VIRGA_END_DAMAGE = 0.6;
/** The burst: reach (the downburst: larger), damage in drops, how long it shows. */
export const VIRGA_BURST_R = 45;
export const VIRGA_STORM_BURST = 1.6;
export const VIRGA_BURST_SHARE = 1.425;
export const VIRGA_BURST_LIFE = 0.4;
/** Reach below the cloud as a share of the field: normally, in boss and mid-boss fights, during the downburst; Feuchte
 * Luft unten per level (the burst grows with it). All 10 % shorter since 2026-12-26 (owner; 0.7 and 0.8 before). The limit never lies below the field. */
export const VIRGA_RANGE = 0.63;
export const VIRGA_BOSS_RANGE = 0.72;
export const VIRGA_STORM_RANGE = 0.72;
export const VIRGA_MOIST = 0.15;
export const VIRGA_FLOOR = 20;
/** Each enemy a big drop hits leaves it this share of its way to the limit (owner, 2026-12-29); what `counts` leaves out costs nothing. */
export const VIRGA_HIT_KEEP = 0.5;
/** And its burst this share of its damage: bursting in the middle of the swarm made up for the lost way. */
export const VIRGA_HIT_BURST = 0.5;
/** Rückenwind: a salvo hits seldom but hard, so each step counts for this many and the momentum lasts longer (s). */
export const VIRGA_MOMENTUM = 4;
export const VIRGA_MOMENTUM_DECAY = 2.5;
/** The cold layer: life (Kaltluftsee: longer, wider), height, the most pieces, Kaltfront's slow, Fallwind's push. */
export const COLD_LIFE = 2;
export const COLD_POOL_LIFE = 3.5;
export const COLD_POOL_WIDE = 1.3;
export const COLD_H = 30;
export const COLD_MAX = 48;
export const COLD_FRONT_SLOW = 0.65;
export const KATABATIC_PUSH = 26;
/** Drizzle Streaks: the layer is this much wider. */
export const DRIZZLE_WIDE = 1.5;
/** Verdunstungskälte: charge per evaporated drop of a salvo, and of the drizzle (Nieselstreifen). */
export const EVAP_CHARGE = 0.015;
export const EVAP_DRIZZLE = 0.002;
/** Trockene Fallböe: seconds the lower half stands still. */
export const DOWNBURST_STUN = 1;

const moist = (w: World) => 1 + VIRGA_MOIST * lv(w, 'moistBelow');
/** How far below the cloud the drops reach now (field units). */
export function virgaReach(w: World): number {
  const share = w.special.active > 0 ? VIRGA_STORM_RANGE : w.boss || w.midWave ? VIRGA_BOSS_RANGE : VIRGA_RANGE;
  return FIELD_H * share * moist(w);
}
/** Where the drops evaporate now: at their reach, but always inside the field. */
export const virgaLimit = (w: World) => Math.min(FIELD_H - VIRGA_FLOOR, w.player.y + virgaReach(w));
/**
 * A salvo begins: its first drop falls at once, the others wait their turn. When the next salvo (`until`: seconds to it) would
 * follow without a clear pause, the drops move closer together, so that none is lost and the salvo stays one.
 */
function startSalvo(w: World, storm: boolean, until: number): void {
  const n = VIRGA_DROPS + lv(w, 'denseVeil') + (storm ? VIRGA_STORM_DROPS : 0);
  w.salvo = { left: n, cd: 0, gap: Math.min(VIRGA_GAP, until / (n - 1 + VIRGA_PAUSE)) };
}
function stepSalvo(w: World, dt: number): void {
  const s = w.salvo;
  if (s.left <= 0) return;
  s.cd -= dt;
  while (s.left > 0 && s.cd <= 0) {
    dropBig(w, w.special.active > 0);
    s.left--;
    s.cd += s.gap;
  }
}
function dropBig(w: World, storm: boolean): void {
  const st = w.stats;
  const y = w.player.y + SHELF_OFFSET * cloudScale(w.player.r);
  const dmg = VIRGA_SHARE * st.damage;
  w.shots.push({ x: w.player.x, y, vx: 0, vy: st.dropSpeed, r: VIRGA_R, dmg, pierce: Infinity, hit: new Set(), wet: (storm && st.puddles) || false, virga: virgaLimit(w), salvo: { from: y, dmg } });
}
/** A salvo's drop loses size and force on its way down. */
function shrink(sh: Shot): void {
  const k = Math.max(0, Math.min(1, (sh.y - sh.salvo!.from) / Math.max(1, sh.virga! - sh.salvo!.from)));
  sh.r = VIRGA_R * (1 - (1 - VIRGA_END_SIZE) * k);
  sh.dmg = sh.salvo!.dmg * (1 - (1 - VIRGA_END_DAMAGE) * k);
}
/** The width of a piece of the cold layer: as wide as the cloud's rain layer. */
const coldWidth = (w: World) => Math.max(w.stats.shelfWidth, 44) * (lv(w, 'coldPool') > 0 ? COLD_POOL_WIDE : 1) * (synergy(w, 'drizzleStreaks') ? DRIZZLE_WIDE : 1);
function addCold(w: World, x: number, y: number, width: number, life: number): void {
  const near = w.colds.find((c) => Math.abs(c.x - x) < c.w / 3 && Math.abs(c.y - y) < 10 && c.w >= width);
  if (near) {
    near.life = Math.max(near.life, life);
    near.max = Math.max(near.max, life);
    return;
  }
  if (w.colds.length >= COLD_MAX) w.colds.shift();
  w.colds.push({ x, y, w: width, life, max: life });
}
/** A drop at its limit evaporates into the cold layer, a salvo's drop with a burst; over a wet enemy it falls on after
 * that (Feuchte Schicht). */
function evaporate(w: World, sh: Shot): void {
  const y = sh.virga!;
  addCold(w, sh.x, y, coldWidth(w), lv(w, 'coldPool') > 0 ? COLD_POOL_LIFE : COLD_LIFE);
  if (sh.salvo) virgaBurst(w, sh.x, y, VIRGA_HIT_BURST ** (sh.salvo.hits ?? 0));
  if (lv(w, 'evapCooling') > 0 && w.special.active <= 0) w.special.charge = Math.min(maxCharge(w), w.special.charge + (sh.salvo ? EVAP_CHARGE : EVAP_DRIZZLE));
  if (synergy(w, 'dampLayer') && w.enemies.some((e) => e.hp > 0 && (e.nass ?? 0) > 0 && e.y > y && Math.abs(e.x - sh.x) < e.r + sh.r)) sh.virga = undefined;
  else sh.r = -1;
}
/** The burst hurts every enemy within its reach and one boss part. */
function virgaBurst(w: World, x: number, y: number, share: number): void {
  const r = VIRGA_BURST_R * moist(w) * (w.special.active > 0 ? VIRGA_STORM_BURST : 1);
  const dmg = share * VIRGA_BURST_SHARE * w.stats.damage;
  w.bursts.push({ x, y, r, life: VIRGA_BURST_LIFE });
  const was = w.src;
  w.src = 'virga';
  for (const e of w.enemies) if (e.hp > 0 && e.y - e.r < FIELD_H && !ENEMY_DEFS[e.kind].moth && (e.x - x) ** 2 + (e.y - y) ** 2 <= (r + e.r) ** 2) hurt(w, e, dmg, false, false, BASE_DAMAGE);
  const zone = w.boss && bossZones(w.boss).find((z) => (z.x - x) ** 2 + (z.y - y) ** 2 <= (r + z.r) ** 2);
  if (zone) hitZone(w, zone, rollDamage(dmg, w.rand, BASE_DAMAGE));
  w.src = was;
}
/** The cold layer chills what crosses it (Kaltfront: longer and stronger; Fallwind: pushed down) and fades. */
function stepVirga(w: World, dt: number): void {
  for (const c of w.colds) c.life -= dt;
  w.colds = w.colds.filter((c) => c.life > 0);
  if (w.colds.length === 0) return;
  const front = synergy(w, 'coldFront');
  const kata = synergy(w, 'katabatic');
  const bank = synergy(w, 'cloudBank');
  for (const e of w.enemies) {
    if (e.hp <= 0 || anchored(e) || e.y - e.r >= FIELD_H) continue;
    const inside = w.colds.some((c) => Math.abs(e.x - c.x) <= c.w / 2 + e.r && Math.abs(e.y - c.y) <= COLD_H / 2 + e.r);
    if (!inside) continue;
    e.chill = Math.max(e.chill ?? 0, CHILL_TIME * (front ? 2 : 1));
    if (front) e.deepChill = true;
    if (bank) e.bankTill = w.time + 0.2;
    if (kata && !ENEMY_DEFS[e.kind].hard && !ENEMY_DEFS[e.kind].ground) e.y += KATABATIC_PUSH * dt;
  }
}
/** Trockene Fallböe: the lower half stands still, a cold layer across the whole width. */
function downburst(w: World): void {
  for (const e of w.enemies) if (e.hp > 0 && e.y > FIELD_H / 2 && e.y - e.r < FIELD_H && !e.mid) e.stun = Math.max(e.stun ?? 0, DOWNBURST_STUN);
  addCold(w, FIELD_W / 2, virgaLimit(w), FIELD_W, w.stats.specialDuration);
}

// ---- Säurewolke (plan 20, Fassung 2, owner 2026-12-23): Ätzperlen in a narrow stream lay Zersetzt, which makes
// enemies take more from everything and fire less; a pearl that meets an enemy shot dissolves it and is used up.
export const isAcid = (w: World) => w.avatar === 'acidCloud';
/** Ätzperlen: seconds between volleys relative to the drop rhythm, damage of each in drops, radius, speed relative to a
 * drop, gap between pearls of a volley; Große Perlen: radius factor. */
export const BEAD_INTERVAL_FACTOR = 0.5;
export const BEAD_SHARE = 0.42;
export const BEAD_R = 3;
export const BEAD_SPEED = 1.15;
export const BEAD_SPACING = 8;
export const BIG_BEADS = 1.4;
/** Zersetzt: the most stacks (Konzentrat +2 per level), extra damage taken per stack (Säurebad: more on wet enemies),
 * how much slower an enemy fires per stack, and the seconds a stack lasts without a new hit. */
export const ROT_MAX = 5;
export const ROT_BONUS = 0.08;
export const ROT_BATH_BONUS = 0.12;
export const ROT_FIRE = 0.06;
export const ROT_KEEP = 4;
/** A dying enemy passes this share of its stacks (rounded up) to this many neighbours within this reach. */
export const ROT_PASS = 0.5;
export const ROT_PASS_COUNT = 2;
export const ROT_REACH = 90;
/** A kill splashes the enemies within reach `r` with damage (in drops) and stacks: weakly from the start (owner, 2026-12-27), more
 * with the card Säurespritzer; `most`: at most so many neighbours, the nearest (owner, 2026-12-29: with a crowd one kill set off the next);
 * half a drop since then too (was 1), the card 0.875 (was 1.75). */
export const SPLASH_BASE = { r: 60, damage: 0.5, stacks: 1, most: 2 };
export const SPLASH_CARD = { r: 75, damage: 0.875, stacks: 2, most: 3 };

/** Säurevorrat (owner, 2026-12-25: with a high fire rate the pearls wiped nearly every shot): how many enemy shots the
 * acid can dissolve at once, how many refill a second, and how much faster Zerfressen refills it. */
export const ACID_STORE = 2;
export const ACID_REFILL = 1;
export const EAT_REFILL = 1.5;

/** How much acid is left, 0 to `ACID_STORE`. */
export const acidStore = (w: World) => w.acidStore ?? ACID_STORE;
export const rotMax = (w: World) => ROT_MAX + 2 * lv(w, 'concentrate');
/** The extra damage factor of Zersetzt on an enemy (or the boss, with its own stacks). */
const rotBonus = (w: World, stacks: number, wet: boolean) => 1 + stacks * (wet && synergy(w, 'acidBath') ? ROT_BATH_BONUS : ROT_BONUS);
export const rotFactor = (w: World, e: Enemy) => (e.rot ? rotBonus(w, e.rot, (e.nass ?? 0) > 0) : 1);
/** How fast an enemy's fire clock runs under Zersetzt and in a Wolkenbank. */
const rotFire = (w: World, e: Enemy) => (e.rot ? Math.max(0.5, 1 - ROT_FIRE * e.rot) : 1) * ((e.bankTill ?? 0) > w.time ? CLOUD_BANK : 1) / (e.homeFire ?? 1);
export function addRot(w: World, e: Enemy, n: number): void {
  if (e.hp <= 0 || n <= 0) return;
  e.rot = Math.min(rotMax(w), (e.rot ?? 0) + n);
  e.rotT = ROT_KEEP;
}
function addBossRot(w: World, n: number): void {
  w.bossRot = Math.min(rotMax(w), w.bossRot + n);
  w.bossRotT = ROT_KEEP;
}
/** Stacks one hit lays: Saure Kälte lays two on a chilled enemy. */
const rotHit = (w: World, e: Enemy) => ((e.chill ?? 0) > 0 && synergy(w, 'acidChill') ? 2 : 1);
/** One volley of Ätzperlen: `st.drops` side by side (Broad Front, Spray), straight down. */
function fireBeads(w: World): void {
  const st = w.stats;
  const n = st.drops;
  const r = BEAD_R * (lv(w, 'wideDrops') > 0 ? BIG_BEADS : 1);
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * BEAD_SPACING;
    w.shots.push({ x: w.player.x + off, y: w.player.y + SHELF_OFFSET * cloudScale(w.player.r), vx: 0, vy: st.dropSpeed * BEAD_SPEED, r, dmg: BEAD_SHARE * st.damage, pierce: st.pierce, hit: new Set(), bead: true, src: 'bead' });
  }
}
/** The stacks of Zersetzt wear off, except during Säurenebel. */
function fadeRot(w: World, dt: number): void {
  if (!(isAcid(w) && w.special.active > 0)) {
    for (const e of w.enemies) {
      if (!e.rot) continue;
      e.rotT = (e.rotT ?? 0) - dt;
      if (e.rotT <= 0) e.rot = 0;
    }
    if (w.bossRot > 0) {
      w.bossRotT -= dt;
      if (w.bossRotT <= 0) w.bossRot = 0;
    }
  }
}
/** Pearls meet enemy shots and dissolve them (Zerfressen: the pearl flies on). Without acid in store the pearls fly through the shots to the enemies. */
function stepAcid(w: World, dt: number): void {
  const eat = lv(w, 'corrode') > 0;
  w.acidStore = Math.min(ACID_STORE, acidStore(w) + dt * ACID_REFILL * (eat ? EAT_REFILL : 1));
  if (w.enemyShots.length === 0) return;
  for (const sh of w.shots) {
    if (acidStore(w) < 1) break;
    if (sh.r <= 0 || !sh.bead) continue;
    for (const es of w.enemyShots) {
      if (es.r <= 0) continue;
      const rr = sh.r + es.r;
      if ((sh.x - es.x) ** 2 + (sh.y - es.y) ** 2 > rr * rr) continue;
      es.r = -1;
      w.acidStore -= 1;
      markBlock(w, es.x, es.y);
      if (!eat) sh.r = -1;
      if (!eat || w.acidStore < 1) break;
    }
  }
}
/** Säurenebel: every enemy on screen and the boss at once at the most stacks; they do not wear off while it lasts. */
function acidFog(w: World): void {
  for (const e of w.enemies) if (e.y - e.r < FIELD_H) addRot(w, e, rotMax(w));
  if (w.boss) addBossRot(w, rotMax(w));
}
/** A dying enemy under Zersetzt passes half its stacks on; every kill splashes its neighbours. */
function acidKill(w: World, e: Enemy): void {
  const near = (reach: number) => w.enemies.filter((o) => o !== e && o.hp > 0 && o.y - o.r < FIELD_H && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 <= reach * reach).sort((a, b) => (a.x - e.x) ** 2 + (a.y - e.y) ** 2 - ((b.x - e.x) ** 2 + (b.y - e.y) ** 2));
  if (e.rot) {
    const pass = Math.ceil(e.rot * ROT_PASS);
    const list = near(ROT_REACH).slice(0, ROT_PASS_COUNT);
    for (const o of list) addRot(w, o, pass);
  }
  const splash = lv(w, 'acidSplash') > 0 ? SPLASH_CARD : SPLASH_BASE;
  w.splashes.push({ x: e.x, y: e.y, life: SPLASH_LIFE, r: splash.r });
  const was = w.src;
  w.src = 'splash';
  let n = 0;
  for (const o of near(splash.r)) {
    if (counts(o) && ++n > splash.most) continue;
    hurt(w, o, splash.damage * w.stats.damage, false, false);
    addRot(w, o, splash.stacks);
  }
  w.src = was;
}
// ---- Rostwolke (plan 21, the Säurewolke's first version): drops slow the enemy shots they pass through and gain stages.
export const isRust = (w: World) => w.avatar === 'rustCloud';
/** One drop a volley, larger and faster than the rain cloud's; its damage share, per stage, the most stages (Tiefer Rost adds). */
export const RUST_R = 1.35;
export const RUST_SPEED = 1.25;
export const RUST_DAMAGE = 0.85;
export const RUST_STAGE = 0.4;
export const RUST_STAGES = 4;
/** A hit slows a shot to this share, to no less than the floor (Festgerostet: harder); Weite Tropfen's radius. */
export const RUST_SLOW = 0.65;
export const RUST_MIN = 0.5;
export const RUST_CHILL_SLOW = 0.5;
export const RUST_CHILL_MIN = 0.35;
export const RUST_WIDE = 1.4;
/** So that slowed shots never clog the field (owner, 2026-12-24) the third hit dissolves a shot (Durchgerostet: the
 * second). Fire rate must not wipe the field (owner, 2026-12-25: far too strong): a shot counts a hit at most every
 * `RUST_GAP` s, and after `RUST_KEEP` s the rust flakes off: the shot flies on at full speed (it used to vanish). */
export const RUST_HITS = 3;
export const RUST_GAP = 0.4;
export const RUST_KEEP = 2.5;
/** Rostnebel: every shot's speed at most, the stages every drop starts with. */
export const RUST_FOG_SLOW = 0.5;
export const RUST_FOG_START = 2;
/** Rostspritzer: from this stage on a drop splashes this many neighbours within this reach with this share. */
export const RUST_SPLASH_FROM = 3;
export const RUST_SPLASH_COUNT = 2;
export const RUST_SPLASH_SHARE = 0.3;
export const RUST_SPLASH_REACH = 90;

export const rustMax = (w: World) => RUST_STAGES + lv(w, 'deepRust');
function fireRust(w: World, storm: boolean): void {
  const st = w.stats;
  const drops = storm ? st.drops + SPECIAL_EXTRA_DROPS : st.drops;
  w.volleys++;
  const split = st.aftershower && w.volleys % AFTERSHOWER_EVERY === 0;
  const wet = (storm && st.puddles) || synergy(w, 'freezingRain') || synergy(w, 'thundershower');
  // Rostnebel lets the drops start with two stages, Rostbad with one more
  const stage = Math.min(rustMax(w), (storm ? RUST_FOG_START : 0) + w.rustBonus);
  w.rustBonus = 0;
  for (let i = 0; i < drops; i++) {
    const off = (i - (drops - 1) / 2) * DROP_SPACING * RUST_R + (w.rand() * 2 - 1) * DROP_JITTER_X;
    const lag = (w.rand() * 2 - 1) * DROP_JITTER_Y;
    w.shots.push({ x: w.player.x + off, y: w.player.y + SHELF_OFFSET * cloudScale(w.player.r) + lag, vx: 0, vy: st.dropSpeed * RUST_SPEED, r: st.dropRadius * RUST_R, dmg: st.damage * RUST_DAMAGE * (1 + RUST_STAGE * stage), pierce: 0, hit: new Set(), wet, split, rust: stage });
  }
}
/** The rust flakes off in time; drops meet enemy shots: the shot slows or dissolves, the drop flies on a stage stronger. */
function stepRust(w: World, dt: number): void {
  if (w.enemyShots.length === 0) return;
  for (const es of w.enemyShots) {
    if (es.rustT === undefined || es.r <= 0) continue;
    es.rustT -= dt;
    if (es.rustT <= 0) es.slow = es.rustT = undefined;
  }
  // the extra Rostschauer has a rule of its own (extras.ts)
  if (!isRust(w)) return;
  const wide = lv(w, 'wideRust') > 0 ? RUST_WIDE : 1;
  const chill = synergy(w, 'rustChill');
  const hits = lv(w, 'rustThrough') > 0 ? RUST_HITS - 1 : RUST_HITS;
  const max = rustMax(w);
  for (const sh of w.shots) {
    if (sh.r <= 0 || sh.rust === undefined) continue;
    for (const es of w.enemyShots) {
      if (es.r <= 0 || sh.hit?.has(es)) continue;
      const rr = sh.r * wide + es.r;
      if ((sh.x - es.x) ** 2 + (sh.y - es.y) ** 2 > rr * rr) continue;
      sh.hit?.add(es);
      es.slow = Math.max(chill ? RUST_CHILL_MIN : RUST_MIN, (es.slow ?? 1) * (chill ? RUST_CHILL_SLOW : RUST_SLOW));
      es.rustT ??= RUST_KEEP;
      if (w.time - (es.rustAt ?? -Infinity) >= RUST_GAP) {
        es.rustAt = w.time;
        es.etched = (es.etched ?? 0) + 1;
        if (es.etched >= hits) {
          es.r = -1;
          markBlock(w, es.x, es.y);
        }
      }
      if (sh.rust < max) {
        sh.dmg = ((sh.dmg ?? 0) / (1 + RUST_STAGE * sh.rust)) * (1 + RUST_STAGE * (sh.rust + 1));
        sh.rust++;
      }
    }
  }
}
/** A coloured drop hit an enemy: Rostspritzer, Rostbad, Galvanik. */
function rustHit(w: World, sh: Shot, e: Enemy, dmg: number): void {
  if ((sh.rust ?? 0) >= RUST_SPLASH_FROM && lv(w, 'rustSplash') > 0) {
    const near = w.enemies
      .filter((o) => o !== e && o.hp > 0 && o.y - o.r < FIELD_H && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 <= RUST_SPLASH_REACH ** 2)
      .sort((a, b) => (a.x - e.x) ** 2 + (a.y - e.y) ** 2 - ((b.x - e.x) ** 2 + (b.y - e.y) ** 2))
      .slice(0, RUST_SPLASH_COUNT);
    const was = w.src;
    w.src = 'rustSplash';
    for (const o of near) hurt(w, o, dmg * RUST_SPLASH_SHARE, false, false);
    w.src = was;
  }
  if ((e.nass ?? 0) > 0 && synergy(w, 'rustBath')) w.rustBonus = 1;
  if (synergy(w, 'galvanic') && e.hp > 0) spark(w, e, dmg, e);
}

// ---- Mammatuswolke (plan 24): no attack of its own; pouches fill below the cloud and burst together (*Sackregen*).
export const isMammatus = (w: World) => w.avatar === 'mammatusCloud';
/** Pouches the cloud carries (Zweite Zelle: one more) and seconds to fill one; a run starts with one (`startCharge`). */
export const POUCHES = 3;
export const POUCH_FILL = 3;
/** What `special.charge` holds at most: pouches, or the special's charges. */
export const maxCharge = (w: World) => (isMammatus(w) && w.stats.specialCharges > 0 ? POUCHES - 1 + w.stats.specialCharges : w.stats.specialCharges);
/** Sackregen by the number of pouches emptied (1 to 4): the column's width, how long it falls (s), its damage per second in drops. */
export const POUR_WIDTH = [60, 110, 180, 240];
export const POUR_TIME = [0.8, 1.1, 1.5, 1.9];
export const POUR_DPS = [25, 33, 41, 46];
export const POUR_TICK = 0.1;
/** Schwere Säcke: the column is this much wider per level; Prall gefüllt: three pouches or more hurt this much more. */
export const POUR_WIDER = 0.2;
export const POUR_FULL = 3;
export const POUR_FULL_BONUS = 1.2;
/** A near miss: an enemy shot this close to the cloud's edge fills this share of a pouch, once per shot (Sog: 50 % more per level). */
export const GRAZE_REACH = 26;
export const GRAZE_FILL = 0.06;
export const GRAZE_MORE = 0.5;
/** Aufladung: a kill fills this share of a pouch per level, at most this much per attack. */
export const KILL_FILL = 0.1;
export const KILL_FILL_MAX = 0.5;
/** Rückenwind: the attacks come seldom, so the momentum lasts longer (s), as with Virga. */
export const POUR_MOMENTUM_DECAY = 5;
/** Auswaschen: enemy shots up to this radius are washed away, never a boss's. */
export const WASH_R = 9;
/** Sturzflut: a wet small enemy is washed down this far per tick; Fallwinde: enemies this close beside the column are blown away by this much per tick. */
export const FLOOD_PUSH = 7;
export const FALL_WIND_REACH = 60;
export const FALL_WIND_PUSH = 9;
/** Eissäcke: seconds small enemies stand frozen after three pouches. */
export const ICE_POUCH_FREEZE = 1;

/** Schwüle works on top of Hochdruck here, like more fire rate: 15 % per level instead of 25 % (the runs' value anyway). */
export const POUCH_HUMID = 0.6;
/** How much of a pouch fills in `dt`: Hochdruck, Nachhall (rateFactor) and Schwüle all speed it up. */
const pouchFill = (w: World, dt: number) => (dt / POUCH_FILL / rateFactor(w)) * (w.run ? w.stats.chargeRate : 1 + (w.stats.chargeRate - 1) * POUCH_HUMID);
/** Aufladung: kills fill the pouches, also while they empty, up to half a pouch per attack. */
function killFill(w: World): void {
  const add = Math.min(KILL_FILL * lv(w, 'staticBuildup'), KILL_FILL_MAX - w.pour.kills);
  if (add <= 0) return;
  w.pour.kills += add;
  w.special.charge = Math.min(maxCharge(w), w.special.charge + add);
}
/** Empty every full pouch at once; what the next one holds already stays. */
function startPour(w: World): void {
  const n = Math.min(POUR_TIME.length, Math.floor(w.special.charge + 1e-6));
  w.special.charge = Math.max(0, w.special.charge - n);
  w.special.active = POUR_TIME[n - 1];
  w.pour = { n, tick: 0, kills: 0, hit: new Set(), more: 0 };
}
/** The column that `n` pouches pour: it follows the cloud, from below it to the ground. */
export function pourRect(w: World, n = w.pour.n): { x0: number; x1: number; y0: number; y1: number } {
  const half = ((POUR_WIDTH[Math.max(1, Math.min(POUR_WIDTH.length, n)) - 1] ?? 0) * (1 + POUR_WIDER * lv(w, 'heavyPouches'))) / 2;
  return { x0: w.player.x - half, x1: w.player.x + half, y0: w.player.y + 10, y1: FIELD_H };
}
/** Whether `n` pouches are full and would hit something that fights back (the option to empty them on their own). */
export function pourReady(w: World, n: number): boolean {
  if (n < 1 || w.special.active > 0 || w.special.charge < Math.min(n, maxCharge(w))) return false;
  const rect = pourRect(w, Math.floor(w.special.charge));
  return w.enemies.some((e) => e.hp > 0 && !ENEMY_DEFS[e.kind].moth && !ENEMY_DEFS[e.kind].flower && e.y + e.r < FIELD_H && inRect(rect, e.x, e.y, e.r))
    || (!!w.boss && bossZones(w.boss).some((z) => inRect(rect, z.x, z.y, z.r)));
}

/** Near misses fill the pouches; while they empty the column hurts, and the extra projectiles fire what 3 s per pouch would have brought. */
function stepMammatus(w: World, dt: number): void {
  if (w.special.active <= 0) {
    w.beam = null;
    stepWhirl(w, dt, false);
    const reach = w.player.r + GRAZE_REACH;
    for (const es of w.enemyShots) {
      if (es.grazed || es.r <= 0 || (es.x - w.player.x) ** 2 + (es.y - w.player.y) ** 2 > (reach + es.r) ** 2) continue;
      es.grazed = true;
      w.special.charge = Math.min(maxCharge(w), w.special.charge + GRAZE_FILL * (1 + GRAZE_MORE * lv(w, 'suction')));
      if (w.hitFx.length < MAX_HIT_FX) w.hitFx.push({ kind: 'graze', x: es.x, y: es.y, r: es.r, life: HIT_FX_LIFE });
    }
    return;
  }
  const n = w.pour.n;
  const pace = (n * POUCH_FILL) / POUR_TIME[n - 1];
  for (let i = 0, k = Math.ceil(pace); i < k; i++) stepExtras(w, (dt * pace) / k);
  const rect = pourRect(w);
  if (n >= POUR_FULL && lv(w, 'washout') > 0 && !w.midWave) for (const es of w.enemyShots) {
    if (es.r <= 0 || es.r > WASH_R || !es.from || es.shape || !inRect(rect, es.x, es.y, es.r)) continue;
    es.r = -1;
    markBlock(w, es.x, es.y);
  }
  w.pour.tick -= dt;
  if (w.pour.tick > 0) return;
  w.pour.tick += POUR_TICK;
  w.src = 'pour';
  washRect(w, rect.x0, rect.x1, rect.y0, rect.y1, w.rand);
  const dmg = POUR_DPS[n - 1] * POUR_TICK * (n >= POUR_FULL && lv(w, 'bulging') > 0 ? POUR_FULL_BONUS : 1) * w.stats.damage;
  const flood = synergy(w, 'flashFlood');
  const ice = n >= POUR_FULL && synergy(w, 'icePouches');
  const zap = synergy(w, 'discharge');
  const wind = synergy(w, 'fallWinds');
  for (const e of w.enemies) {
    if (e.hp <= 0 || e.y - e.r >= FIELD_H || ENEMY_DEFS[e.kind].moth) continue;
    const small = e.r <= RING_SMALL && !anchored(e) && !ENEMY_DEFS[e.kind].hard && !ENEMY_DEFS[e.kind].ground;
    if (!inRect(rect, e.x, e.y, e.r)) {
      // Fallwinde: what stands beside the column is blown away from it
      const beside = Math.max(rect.x0 - e.x, e.x - rect.x1);
      if (wind && small && e.y > rect.y0 && beside < FALL_WIND_REACH + e.r) {
        e.baseX = clamp(e.baseX + Math.sign(e.x - w.player.x) * FALL_WIND_PUSH, e.r, FIELD_W - e.r);
        e.gust = GUST_TIME;
      }
      continue;
    }
    const first = !w.pour.hit.has(e);
    w.pour.hit.add(e);
    hurt(w, e, dmg, false);
    if (e.hp <= 0) continue;
    if (first && zap) sparkFrom(w, e, dmg);
    if (first && ice && small) e.stun = Math.max(e.stun ?? 0, ICE_POUCH_FREEZE);
    if (flood && small && (e.nass ?? 0) > 0) e.y += FLOOD_PUSH;
  }
  // a boss counts as one target: the part nearest to the column's middle takes the rain
  if (w.boss) {
    const zone = bossZones(w.boss).filter((z) => inRect(rect, z.x, z.y, z.r)).sort((a, b) => Math.abs(a.x - w.player.x) - Math.abs(b.x - w.player.x))[0];
    if (zone) hitZone(w, zone, rollDamage(dmg, w.rand));
  }
}

/** Seconds a Säurespritzer stays on screen. */
export const SPLASH_LIFE = 0.35;

/** The boss fight comes after section 5; it has no wave script, the boss does all the work. */
export function createBossWorld(levels: Levels, kills: number, charge = 0, avatar: AvatarId = 'rainCloud', campaign: CampaignId = 'city', score = 0, hard = false, easy = false): World {
  const w = createWorld([], levels, kills, SECTION_LENGTHS.length + 1, charge, avatar, campaign, score, hard, easy);
  w.length = Infinity;
  w.boss = createBoss(campaign);
  return w;
}

/** The mid-boss wave after wave `section` (3, on "Extrem" 2 and 4; plans 12, 23): no script, the mid-boss comes after a moment of calm. */
export const MID_CALM = 1;
export function createMidWorld(levels: Levels, kills: number, charge = 0, avatar: AvatarId = 'rainCloud', campaign: CampaignId = 'city', score = 0, hard = false, easy = false, kind?: MidKind, section = MID_SECTION): World {
  const w = createWorld([], levels, kills, section, charge, avatar, campaign, score, hard, easy);
  w.length = MID_CALM;
  w.midWave = true;
  w.midState = 'pending';
  w.midKind = kind;
  // the mid-boss wave shows no constellation of its own (owner, 2026-12-20: the Laser Show draws none)
  w.stars = [];
  return w;
}

/** Cloud Cover's burst after it took a hit, in seconds. */
export const COVER_FX = 0.5;
/**
 * The cloud is hit: Cloud Cover's shell takes the hit if it stands (the shot is used up, a moment of grace follows),
 * otherwise the run ends. A second hit in the same frame meets the grace and passes.
 */
function struck(w: World, cause: string, shot?: { r: number }): void {
  if (w.invulnerable > 0 || w.status === 'dead') return;
  if (w.stats.cover && w.coverCd <= 0) {
    w.coverCd = COVER_TIME;
    w.coverFx = COVER_FX;
    w.invulnerable = COVER_GRACE;
    if (shot) shot.r = -1;
    return;
  }
  w.status = 'dead';
  logDeath(w, cause);
}

/** A world's numbers from its active cards (sleeping ones left out), with the run's factors and weather. */
export function refreshStats(w: World): void {
  w.stats = computeStats(w.levels, baseDrops(w.avatar), !!w.run);
  // Hitzeglocke: the special charges faster (its faster enemy shots: see runShotSpeed)
  if (hasMod(w, 'heat')) w.stats.chargeRate *= HEAT_CHARGE;
  w.player.r = w.stats.hitbox;
}

export const hasMod = (w: World, m: ModId) => !!w.run?.mods.includes(m);
/** How much faster every enemy shot flies in a run (the rush's later passes, Hitzeglocke). */
export const runShotSpeed = (w: World) => (w.run ? w.run.shotSpeed * (hasMod(w, 'heat') ? HEAT_SHOTS : 1) : 1);
/** Points the run counts (laps and passes count more, plans 13 and 14). */
export const points = (w: World, n: number) => (w.run ? Math.round(n * w.run.points) : n);

/**
 * Put a world into a run of the world tour or the boss rush (plans 13, 14): the run's hit points and fire on top of the
 * section's tuning, the stats with the weather; Sauerregen sends every elite twice.
 */
export function applyRun(w: World, run: RunFactors): World {
  w.run = run;
  w.tune = { hp: w.tune.hp * run.hp, fire: w.tune.fire * run.fire };
  // the run modes pay less per wave (plan 16); the rush scatters none
  w.coinRate *= RUN_COINS.wave / SECTION_COINS;
  refreshStats(w);
  if (run.mods.includes('acid')) {
    const twins = w.script.filter((s) => ENEMY_DEFS[s.kind].elite && !s.bounty).map((s) => ({ ...s, t: s.t + 1.2, x: FIELD_W - s.x }));
    w.script = [...w.script, ...twins].sort((a, b) => a.t - b.t);
  }
  // a mixed wave: Kopfgeld's elites are the one it drew
  const elite = run.mix?.elite;
  if (elite) w.script = w.script.map((s) => (s.bounty ? { ...s, kind: elite } : s));
  if (run.mods.includes('smog')) w.smog = { y: null, cd: SMOG_EVERY / 2 };
  if (run.mods.includes('thunder')) {
    w.strike = null;
    w.strikeCd = THUNDER_EVERY / 2;
  }
  return w;
}

/**
 * A run's own work each frame: what bosses and mid-bosses send gets the rush's minion factor, the smog band drifts down,
 * the thunder front strikes (it hurts enemies and the cloud alike).
 */
function stepRun(w: World, dt: number): void {
  const run = w.run!;
  if (run.mix) stepMix(w, dt);
  if (run.minionHp !== 1 && (w.boss || w.midState === 'active')) {
    for (const e of w.enemies) {
      if (e.runTuned || e.mid || e.part) continue;
      e.runTuned = true;
      e.hp = Math.round(e.hp * run.minionHp);
    }
  }
  if (w.smog) {
    if (w.smog.y !== null) {
      w.smog.y += SMOG_SPEED * dt;
      if (w.smog.y > FIELD_H) w.smog.y = null;
    } else if ((w.smog.cd -= dt) <= 0) {
      w.smog.cd = SMOG_EVERY;
      w.smog.y = -SMOG_H;
    }
  }
  if (w.strikeCd !== undefined) {
    const s = w.strike;
    if (s) {
      if (s.tele > 0) s.tele -= dt;
      else {
        if (!s.hit) {
          s.hit = true;
          for (const e of w.enemies) if (e.hp > 0 && !e.mid && Math.abs(e.x - s.x) <= THUNDER_W + e.r) hurt(w, e, THUNDER_DAMAGE, true, false);
          if (Math.abs(w.player.x - s.x) <= THUNDER_W + w.player.r * 0.6) struck(w, 'thunder');
        }
        if ((s.live -= dt) <= 0) w.strike = null;
      }
    } else if ((w.strikeCd -= dt) <= 0) {
      w.strikeCd = THUNDER_EVERY;
      // it aims near the cloud, so it has to be dodged, and enemies can be lured under it
      w.strike = { x: clamp(w.player.x + (w.rand() - 0.5) * 120, 20, FIELD_W - 20), tele: THUNDER_TELE, live: THUNDER_LIVE, hit: false };
    }
  }
}

/** Makes a world one of "Extrem" (its script comes from `buildSection` with `extreme`). */
export function makeExtreme(w: World): World {
  w.extreme = { waiting: [], cd: EXTREME.first };
  w.tune = sectionTuning(w.campaign, w.section, true, false, true);
  return w;
}

/** "Extrem": at a boss or mid-boss small harmless enemies come up in groups and soak up the cloud's shots. */
function stepCompanions(w: World, dt: number): void {
  const x = w.extreme;
  const foe = w.boss ? w.boss.core : w.mid?.e;
  if (!x || !foe || foe.hp <= 0 || (x.cd -= dt) > 0) return;
  x.cd = EXTREME.every;
  if (w.enemies.length >= EXTREME.cap) return;
  const own = w.run?.mix?.companions ?? [];
  const kinds = own.length ? own : CROWD[w.campaign];
  const kind = kinds[Math.floor(w.rand() * kinds.length) % kinds.length];
  const { r } = ENEMY_DEFS[kind];
  const gap = 2 * r + 24;
  const left = r + 8 + w.rand() * (FIELD_W - 2 * r - 16 - gap * (EXTREME.group - 1));
  for (let i = 0; i < EXTREME.group; i++) {
    const e = makeEnemy(kind, left + i * gap, FIELD_H + r + 4 + (i % 2) * 18);
    tuneEnemy(w, e);
    addEnemy(w, e);
  }
}

/** The most enemies on the field before a run's later laps hold back the next spawns. */
export const RUN_ENEMY_CAP = 36;

/** Take a card into a running world: update stats and hitbox, a moment of grace. */
export function applyCard(w: World, id: CardId): void {
  w.levels = takeCard(w.levels, id);
  refreshStats(w);
  w.invulnerable = PICK_GRACE;
}

/** *Fels in der Brandung* (plan 17): seconds the funnel must hold stage 3 without losing a stage before a wave ends. */
export const ROCK_TIME = 20;

/** Whiteout: seconds the enemies on screen stand frozen when Blizzard starts. */
export const WHITEOUT_STUN = 1;

/** Trigger Wolkenbruch if it is fully charged; returns whether it started. */
export function activateSpecial(w: World): boolean {
  if (w.status !== 'playing' || w.stats.specialCharges === 0 || w.special.active > 0 || w.special.charge < 1) return false;
  if (isMammatus(w)) startPour(w);
  else {
    w.special.charge -= 1;
    // Protuberanz: fired right after it filled up, it lasts longer
    w.special.active = w.stats.specialDuration * (synergy(w, 'prominence') && w.over.full <= PROMINENCE.within ? PROMINENCE.longer : 1);
  }
  // Rote Lawine: instant frenzy; the rage comes back to where it was afterwards
  if (isBlood(w)) {
    w.rageBefore = w.rage;
    w.rage = RAGE_MAX;
  }
  if (isVirga(w)) downburst(w);
  if (isFlock(w)) inviteGuests(w);
  if (isAcid(w)) acidFog(w);
  if (w.log) w.log.specials++;
  if (w.stats.stun > 0) for (const e of w.enemies) if (e.y - e.r < FIELD_H) e.stun = w.stats.stun;
  // Whiteout: Blizzard freezes every enemy on screen for a second (the boss is no enemy in this list)
  if (w.avatar === 'hailCloud' && lv(w, 'whiteout') > 0) for (const e of w.enemies) if (e.y - e.r < FIELD_H) e.stun = Math.max(e.stun ?? 0, WHITEOUT_STUN);
  return true;
}

interface Target { x: number; y: number; r: number; hp: number; e?: Enemy; zone?: BossZone }
/** Lightning Rod: how far from the bolt's first target an enemy shot is drawn in. */
export const LIGHTNING_ROD_RANGE = 90;
/** Lightning Rod: at most one enemy shot every this many seconds (since 2026-12-13: at a high fire rate it cleared the field). */
export const LIGHTNING_ROD_COOLDOWN = 0.8;

/** Chain lightning (thundercell): hits the nearest visible target, then jumps on to the nearest unhit one, enemy or boss part. */
export function fireBolt(w: World, jumps: number, baseDmg: number, o: { x: number; y: number } = w.player, extra = false): void {
  w.src = 'bolt';
  const st = w.stats;
  const wetOnly = synergy(w, 'thundershower');
  if (wetOnly) jumps = Math.min(jumps, 3);
  // Battery Acid: the bolt jumps to corroded enemies first and keeps its whole damage on them (the boss corrodes as a whole)
  const battery = synergy(w, 'batteryAcid');
  const corroded = (t: Target) => (t.e ? (t.e.rot ?? 0) > 0 : w.bossRot > 0);
  const pool: Target[] = w.enemies.filter((e) => e.hp > 0 && e.y - e.r < FIELD_H).map((e) => ({ x: e.x, y: e.y, r: e.r, hp: e.hp, e }));
  // each boss part with hit points of its own is a target, at its hit zone nearest to the cloud (owner, 2026-12-26; the whole
  // boss counted once before); zones that share hit points count once, else the many zones of one part would be hit again and again
  if (w.boss) {
    const from2 = (z: BossZone) => (z.x - o.x) ** 2 + (z.y - o.y) ** 2;
    const parts = new Set<unknown>();
    for (const zone of bossZones(w.boss).sort((a, b) => from2(a) - from2(b))) {
      const key = zone.part ?? w.boss.core;
      if (parts.has(key)) continue;
      parts.add(key);
      pool.push({ ...zone, hp: zone.part?.hp ?? w.boss.core.hp, zone });
    }
  }
  const pts: [number, number][] = [[o.x, o.y + 10]];
  let from = { x: o.x, y: o.y };
  // Schauerblitz: Heat Lightning jumps once more, to a wet enemy
  const more = extra && synergy(w, 'showerBolt') ? 1 : 0;
  let dmg = baseDmg;
  // the marked target comes first, wherever it is (only the cloud's own bolt)
  const mark = extra ? null : w.mark;
  const marked = mark ? pool.findIndex((t) => (mark.e ? t.e === mark.e : !!t.zone && (t.zone.part ?? w.boss!.core) === mark.part)) : -1;
  const hits: [Target, number][] = [];
  for (let jump = 0; jump <= jumps + more && pool.length > 0; jump++) {
    let best = jump === 0 ? marked : -1;
    let bestD = best >= 0 ? -1 : Infinity;
    const wet = (t: Target) => (t.e?.nass ?? 0) > 0;
    const preferRot = battery && jump > 0 && pool.some((t) => corroded(t) && (!wetOnly || wet(t)));
    pool.forEach((t, i) => {
      // Thundershower: after the first target the bolt only jumps between wet enemies
      if (jump > 0 && (((wetOnly || jump > jumps) && !wet(t)) || (preferRot && !corroded(t)))) return;
      const d = (t.x - from.x) ** 2 + (t.y - from.y) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    });
    if (best < 0) break;
    const t = pool.splice(best, 1)[0];
    // every jump deals the same share of the first hit (it does not halve again and again)
    hits.push([t, jump > 0 && battery && corroded(t) ? baseDmg : dmg]);
    pts.push([t.x, t.y]);
    from = t;
    dmg = baseDmg * st.jumpKeep;
  }
  if (hits.length === 0) return;
  w.arcs.push({ pts, life: 0.12, seed: Math.floor(w.time * 1000) });
  if (extra && synergy(w, 'flyingSparks')) flyingSpark(w, hits[0][0]);
  // Lightning Rod: the bolt draws in the enemy shot nearest to its first target
  if (lv(w, 'lightningRod') > 0 && w.rodCd <= 0) {
    const [first] = hits[0];
    let near: Shot | undefined;
    let nd = LIGHTNING_ROD_RANGE ** 2;
    for (const es of w.enemyShots) {
      if (es.r <= 0) continue;
      const d2 = (es.x - first.x) ** 2 + (es.y - first.y) ** 2;
      if (d2 < nd) { nd = d2; near = es; }
    }
    if (near) {
      near.r = -1;
      markBlock(w, near.x, near.y);
      w.rodCd = LIGHTNING_ROD_COOLDOWN;
    }
  }
  // Fire Whirl: a bolt that strikes inside the tornado's funnel sets it alight
  if (synergy(w, 'fireWhirl')) {
    const rect = twisterRect(w);
    if (hits.some(([t]) => inRect(rect, t.x, t.y, t.r))) w.twister.fire = FIRE_WHIRL_TIME;
  }
  for (const [i, [t, d]] of hits.entries()) {
    if (t.e) {
      // the run modes (plan 16): only the bolt's first hit can set off a spark
      hurt(w, t.e, d, true, i === 0 || !w.stats.run);
    } else {
      hitZone(w, t.zone!, rollDamage(d, w.rand));
    }
  }
}

/** The level of a card in this run; a guest of the Schäfchenwolke's special counts as level 1. */
export const lv = (w: World, id: CardId) => w.levels[id] || (w.guests.length > 0 && w.guests.includes(id) ? 1 : 0);

// ---- Rainbow cloud (plan 01 §5): a continuous beam straight down that hits the first thing it touches and, weaker, what stands behind an enemy.
/** The beam hits twice as often as the rain cloud's drops fall, each time for half a drop, so a single target takes the same damage per second. */
export const BEAM_INTERVAL_FACTOR = 0.5;
export const BEAM_DAMAGE = 0.5;
/** The beam's width (hit and drawing) relative to its first version; 1.5 since 2026-12-11: it missed too easily. */
export const BEAM_WIDTH = 1.5;
/**
 * Two beams since 2026-12-14 (owner): the rainbow arcs over the cloud and casts a beam straight down from each of its
 * feet (they do not swing onto enemies: owner, the same day). In
 * cloud-sprite units (scaled with the cloud, a third at the start): the feet sit this far left and right of the
 * cloud's middle (the middle of the arc's bands, radius 96 to 54) and this far below it; each beam deals this share (0.55 until 2026-12-27; owner: the cloud was too weak).
 */
export const BEAM_TWIN_OFFSET = 75;
export const BEAM_TWIN_DROP = 12;
export const BEAM_TWIN_SHARE = 0.65;
/** Behind the first enemy each beam goes on to the next target in its way, for this share of its damage (owner, 2026-12-27). */
export const BEAM_THROUGH = 0.5;
/** Where the rainbow's feet are: left (0) and right (1) of the cloud. */
export function twinFoot(w: World, i: number): { x: number; y: number } {
  const scale = cloudScale(w.player.r);
  return { x: w.player.x + (i ? 1 : -1) * BEAM_TWIN_OFFSET * scale, y: w.player.y + BEAM_TWIN_DROP * scale };
}

/**
 * Prisma: each foot of the rainbow fans out into this many beams (Spectrum: 5), from straight down outwards over half
 * the spread, each beam with this share of the damage. Since 2026-12-14 (two beams): it was 7 (9) beams from the
 * middle of the cloud at 40 % each; 8 at 35 % deal the same.
 */
export const PRISM_BEAMS = 4;
export const PRISM_BEAMS_SPECTRUM = 5;
export const PRISM_SPREAD = 1.3;
export const PRISM_SHARE = 0.35;
/** Refraction: the beam bends on to the next enemy within this distance of its first target, for this share of the damage. */
export const REFRACT_RANGE = 110;
export const REFRACT_SHARE = 0.6;
/** Afterimage: seconds the colour trail keeps hurting. */
export const TRAIL_TIME = 0.5;
/** Spray Bow: every this many seconds each foot's beam fans into this many for SPRAY_BOW_TIME s, outwards over half of
 * this spread, each beam with this share (since 2026-12-14; it was 3 beams from the middle at 70 %, 4 at 52.5 % match). */
export const SPRAY_BOW_EVERY = 1;
export const SPRAY_BOW_TIME = 0.25;
export const SPRAY_BOW_BEAMS = 2;
export const SPRAY_BOW_SPREAD = 0.5;
export const SPRAY_BOW_SHARE = 0.525;
/** Halo, Black Ice: chilled enemies take this much more from the beam or the hail. */
export const CHILL_BONUS = 1.25;

interface BeamHit {
  e?: Enemy;
  zone?: BossZone;
  share: number;
}

interface Beam {
  /** From the cloud to what the beam touches; Refraction adds the next targets. */
  pts: [number, number][];
  hits: BeamHit[];
  /** The weaker beam behind the first enemy, to the next target or the field's edge. */
  tail?: [number, number][];
  /** A lid or shield stopped it. */
  blocked?: boolean;
}

/** Where the beams of this frame go: two straight down from the rainbow's feet, or a fan during Prisma and Spray Bow,
 * each at full strength up to the nearest target; an enemy lets it through weaker, a boss part or a lid stops it. */
export function aimBeams(w: World, prism: boolean): Beam[] {
  const fan = !prism && w.fan > 0;
  // beams per foot: one, or a fan from straight down outwards (Prisma, Spray Bow)
  const m = prism ? (lv(w, 'spectrum') > 0 ? PRISM_BEAMS_SPECTRUM : PRISM_BEAMS) : fan ? SPRAY_BOW_BEAMS : 1;
  const spread = fan ? SPRAY_BOW_SPREAD : PRISM_SPREAD;
  const half = Math.max(2.5, w.stats.dropRadius * 0.6) * BEAM_WIDTH;
  const zones = w.boss ? bossZones(w.boss) : [];
  const shield = w.boss ? bossLid(w.boss) : null;
  const out: Beam[] = [];
  for (let i = 0; i < 2 * m; i++) {
    const side = i < m ? 0 : 1;
    const j = i % m;
    // the left foot fans to the left (angles above pi/2), the right foot to the right
    const a = Math.PI / 2 + (m > 1 ? (side ? -1 : 1) * (j / (m - 1)) * (spread / 2) : 0);
    const foot = twinFoot(w, side);
    const sx = foot.x;
    const sy = foot.y;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    // distance along the beam to the first thing it touches
    const touch = (x: number, y: number, r: number): number => {
      const along = (x - sx) * dx + (y - sy) * dy;
      if (along < -r) return Infinity;
      const perp2 = (x - sx - dx * along) ** 2 + (y - sy - dy * along) ** 2;
      const rr = (r + half) ** 2;
      return perp2 > rr ? Infinity : Math.max(0, along - Math.sqrt(rr - perp2));
    };
    /** The nearest thing in the beam's way, `past` one enemy already hit. */
    const first = (share: number, past?: Enemy): { t: number; hit?: BeamHit; blocked: boolean } => {
      let t = Infinity;
      let hit: BeamHit | undefined;
      for (const e of w.enemies) {
        if (e === past || e.hp <= 0 || e.y - e.r >= FIELD_H) continue;
        const d = touch(e.x, e.y, e.r);
        if (d < t) { t = d; hit = { e, share }; }
      }
      for (const z of zones) {
        const d = touch(z.x, z.y, z.r);
        if (d < t) { t = d; hit = { zone: z, share }; }
      }
      // a lid or cab in front stops the beam without damage
      const lid = shield ? touch(shield.x, shield.y, shield.r) : Infinity;
      return lid < t ? { t: lid, blocked: true } : { t, hit, blocked: false };
    };
    const { t: best, hit, blocked } = first(1);
    const edge = Math.min(dy > 0 ? (FIELD_H - sy) / dy : Infinity, dx > 0 ? (FIELD_W - sx) / dx : dx < 0 ? -sx / dx : Infinity);
    const len = Math.min(best, edge);
    const pts: [number, number][] = [[sx, sy], [sx + dx * len, sy + dy * len]];
    const hits: BeamHit[] = hit ? [hit] : [];
    // through the first enemy, on its far side, to the next target
    let tail: [number, number][] | undefined;
    if (hit?.e) {
      const next = first(BEAM_THROUGH, hit.e);
      if (next.hit) hits.push(next.hit);
      const from = (hit.e.x - sx) * dx + (hit.e.y - sy) * dy + hit.e.r * 0.8;
      const to = Math.min(next.t, edge);
      if (to > from) tail = [[sx + dx * from, sy + dy * from], [sx + dx * to, sy + dy * to]];
    }
    // Refraction: the beam bends on to the next enemy near its first target (a second, from level 2 a third)
    const bends = hit?.e ? lv(w, 'refraction') : 0;
    if (hit?.e && bends > 0) {
      const done = new Set<Enemy>(hits.flatMap((h) => h.e ?? []));
      let from: { x: number; y: number } = hit.e;
      for (let k = 0; k < bends; k++) {
        let next: Enemy | undefined;
        let nd = REFRACT_RANGE * REFRACT_RANGE;
        for (const o of w.enemies) {
          if (done.has(o) || o.hp <= 0 || o.y - o.r >= FIELD_H) continue;
          const d2 = (o.x - from.x) ** 2 + (o.y - from.y) ** 2;
          if (d2 < nd) { nd = d2; next = o; }
        }
        if (!next) break;
        done.add(next);
        hits.push({ e: next, share: REFRACT_SHARE ** (k + 1) });
        pts.push([next.x, next.y]);
        from = next;
      }
    }
    out.push({ pts, hits, tail, blocked });
  }
  return out;
}

/** One tick of the beams: damage to what they touch, the colour trail of Afterimage. */
function hitBeams(w: World, prism: boolean): void {
  w.src = 'beam';
  const st = w.stats;
  const trail = lv(w, 'afterimage') > 0;
  const halo = synergy(w, 'halo');
  const glare = lv(w, 'glare') > 0;
  const fan = !prism && w.fan > 0;
  for (const beam of aimBeams(w, prism)) {
    if (beam.blocked) markBlock(w, beam.pts[1][0], beam.pts[1][1]);
    for (const h of beam.hits) {
      const dmg = BEAM_DAMAGE * st.damage * h.share * (prism ? PRISM_SHARE : fan ? SPRAY_BOW_SHARE : BEAM_TWIN_SHARE);
      if (h.e) {
        if (h.e.hp <= 0) continue;
        hurt(w, h.e, halo && (h.e.chill ?? 0) > 0 ? dmg * CHILL_BONUS : dmg, false);
        if (trail) h.e.trail = TRAIL_TIME;
        // Glare: dazzled, the enemy aims badly for a moment (Verweht without the push)
        if (glare && h.e.hp > 0) h.e.gust = GUST_TIME;
      } else if (h.zone && w.boss) hitZone(w, h.zone, rollDamage(dmg, w.rand));
    }
  }
}

/**
 * A section is done as soon as its script has spawned everything and the last enemy is gone (shot down, freed or off the
 * field), with no gondola or belt still announced – it does not wait for the section's time to run out (2026-12-12).
 */
export function sectionDone(w: World): boolean {
  // a section without a script (test worlds) still runs its full length
  const spawned = w.nextSpawn >= w.script.length && (w.script.length > 0 || w.time >= w.length);
  return !w.boss && spawned && w.enemies.length === 0 && w.cables.length === 0 && w.belts.length === 0 && (w.midState === 'none' || w.midState === 'done');
}

/** Synergies of plan 02 §5: active as soon as the cloud with that base weapon owns the card. */
export function synergy(w: World, id: SynergyId): boolean {
  if (w.guests.length > 0 && isPair(id)) return PAIR_DEFS[id].every((c) => lv(w, c) > 0);
  return SYNERGIES[id](w.levels, w.avatar);
}

/** Sunshower: the drop itself stays blue, its two droplets are red and yellow – the rainbow's ends. */
const PRISM = [0xe0524a, 0xe8cf48];
/** Haze: enemy shots this close to the cloud slow down (plan 02 #20). */
export const HAZE_RANGE = 60;

/** Aftershower: every this many volleys split into 3 droplets, each with this share of a drop's damage. */
export const AFTERSHOWER_EVERY = 2;
export const AFTERSHOWER_DAMAGE = 0.8;

/** Effects of a shot hitting an enemy, after the damage: Aftershower droplets, Hailstorm sparks. */
function onHit(w: World, sh: Shot, e: Enemy): void {
  if (sh.split) {
    sh.split = false;
    for (const vx of [-110, 0, 110]) {
      w.shots.push({ x: sh.x, y: sh.y + 4, vx, vy: 260, r: 3, dmg: AFTERSHOWER_DAMAGE * w.stats.damage, pierce: 0, hit: new Set([e]), kind: 'mist', life: 0.4, src: 'aftershower' });
    }
  }
  // Graupel: the marked hailstone shatters into ice splinters on its first hit and flies on (owner, 2026-12-23: on its
  // last hit, after every pass-through, it almost never happened)
  if (sh.shatter) {
    sh.shatter = false;
    for (let i = 0; i < SPLINTERS; i++) {
      const a = Math.PI * (0.15 + (0.7 * i) / (SPLINTERS - 1));
      w.shots.push({ x: sh.x, y: sh.y, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, r: 3, dmg: SPLINTER_DAMAGE * w.stats.damage, pierce: 0, hit: new Set([e]), kind: 'mist', life: 0.45, src: 'graupel' });
    }
  }
  // Eisregen: a pellet chills what it hits
  if (sh.pellet) e.chill = Math.max(e.chill ?? 0, CHILL_TIME);
  // Hailstorm: charged hailstones discharge a spark on hit
  if (sh.kind === 'hail' && !sh.pellet && synergy(w, 'hailstorm')) spark(w, e, 0.5 * (sh.dmg ?? BASE_DAMAGE), e);
}

/** Hail Swirl: a hailstone is caught when it leaves the whirlwinds' path (up to this share beyond it). */
export const HAIL_SWIRL_BAND = 1.3;

/** Squall: droplets per push, their speed and their share of the drop's damage. */
export const SQUALL_DROPS = 2;
export const SQUALL_SHARE = 0.5;
/** Driving Rain: a wet enemy is pushed this much further by a gust. */
export const DRIVING_RAIN_PUSH = 2;

function squall(w: World, sh: Shot, e: Enemy): void {
  const others = w.enemies
    .filter((o) => o !== e && o.hp > 0 && o.y - o.r < FIELD_H && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 <= 100 * 100)
    .sort((a, b) => (a.x - e.x) ** 2 + (a.y - e.y) ** 2 - ((b.x - e.x) ** 2 + (b.y - e.y) ** 2))
    .slice(0, SQUALL_DROPS);
  for (const o of others) {
    const d = Math.hypot(o.x - e.x, o.y - e.y) || 1;
    w.shots.push({ x: e.x, y: e.y, vx: ((o.x - e.x) / d) * 320, vy: ((o.y - e.y) / d) * 320, r: 3, dmg: SQUALL_SHARE * (sh.dmg ?? w.stats.damage), pierce: 0, hit: new Set([e]), kind: 'mist', life: 0.4, src: 'squall' });
  }
}

/** A drop of the rain: base drops, Aftershower / Sunshower droplets and Drizzle Veil (not hail or flakes). */
const isDrop = (sh: Shot) => sh.kind === undefined || sh.kind === 'mist';

/** A spark (Charged, Hailstorm) from `e` to the nearest enemy within 80 units; with High Voltage it jumps on like chain lightning. */
function spark(w: World, e: { x: number; y: number }, dmg: number, skip?: Enemy): void {
  const was = w.src;
  // Arc, Aurora Sparks: a spark from the beam or the curtain jumps once more
  const more = ((was === 'beam' && synergy(w, 'arc')) || (was === 'curtain' && synergy(w, 'auroraSparks')) ? 1 : 0) + (synergy(w, 'dustThunder') && rageStage(w) >= 3 ? 1 : 0);
  w.src = 'spark';
  sparkChain(w, e, dmg, skip, more);
  w.src = was;
}

/**
 * High Voltage: a spark jumps this many times (a plain spark once). It jumped as often as the chain lightning until
 * 2026-12-20 (owner, after a video of the tour): every jump of a bolt could set off a spark, and every spark jumped four
 * times again – with Flashover at full damage – so a full thundercell melted the tour's waves and bosses.
 */
export const HIGH_VOLTAGE_JUMPS = 2;

function sparkChain(w: World, e: { x: number; y: number }, dmg: number, skip?: Enemy, more = 0): void {
  const jumps = (synergy(w, 'highVoltage') ? HIGH_VOLTAGE_JUMPS : 1) + more;
  const done = new Set<Enemy>(skip ? [skip] : []);
  let from = e;
  for (let j = 0; j < jumps; j++) {
    let near: Enemy | undefined;
    let best = 80 * 80;
    for (const o of w.enemies) {
      if (done.has(o) || o.hp <= 0 || o.y - o.r >= FIELD_H) continue;
      const d2 = (o.x - from.x) ** 2 + (o.y - from.y) ** 2;
      if (d2 < best) { best = d2; near = o; }
    }
    if (!near) return;
    done.add(near);
    w.arcs.push({ pts: [[from.x, from.y], [near.x, near.y]], life: 0.1, seed: Math.floor(w.time * 1000) + 7 + j });
    hurt(w, near, dmg, j > 0, false, 1, true);
    // Elektrolyse: sparks lay Zersetzt
    if (isAcid(w) && synergy(w, 'electrolysis')) addRot(w, near, 1);
    from = near;
    dmg *= w.stats.jumpKeep;
  }
}

/** Reach of a whirlwind around its centre, for enemies and enemy shots alike. */
const WHIRL_REACH = 14;
/**
 * Sun Behind (owner, 2026-12-27; it only swept to and fro, reached 110 to 170 units and never a boss, and level 3 was
 * weaker than level 2): the beam turns to the enemy next to it, and sweeps only while there is none. Damage of a tick in
 * drops (0.8 while it swept blindly), seconds between ticks, reach per level, turning speed per level (radians a
 * second), how far it leans to the side. Double Rainbow reaches the whole field and hits harder, more so per level.
 */
export const SUN_BEAM_DAMAGE = 0.4;
export const SUN_TICK = 0.15;
export const SUN_REACH = [240, 330, 440];
export const SUN_TURN = [1.4, 1.4, 2];
export const SUN_LEAN = 1.2;
export const DOUBLE_RAINBOW_BONUS = 1.25;
export const DOUBLE_RAINBOW_LEVEL = 0.15;

/**
 * A section's enemies get its knobs (difficulty.ts): the hit points (the ice shell too, both rounded to tens), and the section's share of the
 * fire knob also delays their first volley (the global share does not: the City keeps its rhythm).
 */
function tuneEnemy(w: World, e: Enemy): void {
  // rounded to whole hits of the base drop (10), as every enemy is laid out
  const scale = (hp: number) => Math.max(10, Math.round((hp * w.tune.hp) / 10) * 10);
  e.hp = scale(e.hp);
  if (e.ice) e.ice = scale(e.ice);
  e.fireCd *= w.tune.fire / ENEMY_FIRE_SLOW;
}

/** Where an extra projectile starts: at the cloud, on the Schäfchenwolke at the small cloud that carries it. */
export function extraFrom(w: World, id: CardId): { x: number; y: number } {
  const t = tuftOf(w, id);
  return t ? { x: t.x, y: t.y + FLOCK.mouth } : w.player;
}
/** How much faster than its card says an extra fires: Weather Front, High Pressure, and what the Schäfchenwolke adds. */
export const extraSpeed = (w: World, id: CardId) => (w.stats.extraRate * BASE_FIRE_INTERVAL) / w.stats.fireInterval * (isFlock(w) ? flockPace(w, id) : 1);

/** Half axes of the whirlwinds' path round the cloud. */
export const WHIRL_ORBIT = [44, 30] as const;
/** Closer round a small cloud of the Schäfchenwolke. */
export const FLOCK_ORBIT = [30, 22] as const;

/** Whirlwinds circle the cloud: one, a second from level 3, faster from level 2. */
export function whirlPositions(w: World): [number, number][] {
  const n = lv(w, 'whirlwind');
  if (n === 0) return [];
  const speed = n >= 2 ? 4 : 2.5;
  const count = n >= 3 ? 2 : 1;
  const o = extraFrom(w, 'whirlwind');
  const [rx, ry] = isFlock(w) ? FLOCK_ORBIT : WHIRL_ORBIT;
  return Array.from({ length: count }, (_, i): [number, number] => {
    const a = w.time * speed + (i * Math.PI);
    return [o.x + Math.cos(a) * rx, o.y + Math.sin(a) * ry];
  });
}

/**
 * Säureschauer / Acid Shower (owner, 2026-12-27; plan 02 §4): a thick drop of acid that bursts on the first enemy, hurts all
 * around and lays Zersetzt. Per level: seconds between drops, reach of the burst; damage in drops, stacks, speed, radius.
 */
export const ACID_SHOWER = { every: [1.6, 1.3, 1.3], reach: [45, 45, 60], damage: 1.2, stacks: 2, speed: 300, r: 6 };
/**
 * Trockenschauer / Dry Shower (owner, 2026-12-27): a big drop that passes every enemy, chills it and evaporates with a burst.
 * Per level: seconds between drops, share of the field it falls (in boss fights always the furthest); damage in drops.
 */
export const DRY_SHOWER = { every: [1.8, 1.8, 1.4], fall: [0.6, 0.72, 0.72], damage: 2.2, burst: 1.5, reach: 45, speed: 420, r: 9 };
/** Haboob: the burst reaches this far, blows enemy shots away and pushes small enemies down. */
export const HABOOB_REACH = 70;
export const HABOOB_PUSH = 30;
/** Ätzhagel: reach and damage (in drops) of a stone's burst on a corroded enemy; it lays one stack. */
export const CAUSTIC_REACH = 45;
export const CAUSTIC_DAMAGE = 0.5;

/** Damage and what comes with it to every enemy within `r` but `not`. */
function burstAt(w: World, x: number, y: number, r: number, dmg: number, src: DamageSource, not: Enemy | undefined, effect: (e: Enemy) => void): void {
  const was = w.src;
  w.src = src;
  for (const e of w.enemies) {
    if (e === not || e.hp <= 0 || e.y - e.r >= FIELD_H || ENEMY_DEFS[e.kind].moth || (e.x - x) ** 2 + (e.y - y) ** 2 > (r + e.r) ** 2) continue;
    hurt(w, e, dmg * w.stats.damage, false);
    effect(e);
  }
  w.src = was;
}
function acidBurst(w: World, sh: Shot, hit: Enemy): void {
  const r = ACID_SHOWER.reach[Math.min(3, lv(w, 'acidShower')) - 1] ?? ACID_SHOWER.reach[0];
  addRot(w, hit, ACID_SHOWER.stacks);
  w.splashes.push({ x: sh.x, y: sh.y, life: SPLASH_LIFE, r });
  burstAt(w, sh.x, sh.y, r, ACID_SHOWER.damage, 'acid', hit, (e) => addRot(w, e, ACID_SHOWER.stacks));
}
function causticBurst(w: World, hit: Enemy): void {
  w.splashes.push({ x: hit.x, y: hit.y, life: SPLASH_LIFE, r: CAUSTIC_REACH });
  burstAt(w, hit.x, hit.y, CAUSTIC_REACH, CAUSTIC_DAMAGE, 'hail', hit, (e) => addRot(w, e, 1));
}
function dryBurst(w: World, sh: Shot): void {
  const haboob = synergy(w, 'haboob');
  const dust = synergy(w, 'dustStorm');
  const r = haboob ? HABOOB_REACH : DRY_SHOWER.reach;
  const y = sh.virga!;
  sh.r = -1;
  w.bursts.push({ x: sh.x, y, r, life: VIRGA_BURST_LIFE });
  if (synergy(w, 'dustDevil')) w.extra.devils.push({ x: sh.x, y, life: PAIR.devil });
  burstAt(w, sh.x, y, r, DRY_SHOWER.burst, 'dry', undefined, (e) => {
    e.chill = Math.max(e.chill ?? 0, CHILL_TIME);
    if (dust) addScour(w, e, PAIR.dust);
    if (!haboob || e.hp <= 0 || e.r > RING_SMALL || anchored(e) || ENEMY_DEFS[e.kind].hard || ENEMY_DEFS[e.kind].ground) return;
    e.y += HABOOB_PUSH;
    e.gust = GUST_TIME;
  });
  const zone = w.boss && bossZones(w.boss).find((z) => (z.x - sh.x) ** 2 + (z.y - y) ** 2 <= (r + z.r) ** 2);
  if (zone) hitZone(w, zone, rollDamage(DRY_SHOWER.burst * w.stats.damage, w.rand));
  if (haboob) for (const es of w.enemyShots) {
    if (es.r <= 0 || (es.x - sh.x) ** 2 + (es.y - y) ** 2 > (r + es.r) ** 2) continue;
    es.r = -1;
    markBlock(w, es.x, es.y);
  }
}
/** The direction the sun beam turns to: the enemy or boss part next to it within its reach, flowers and animals only if there is no other. */
function sunAim(w: World, { x: px, y: py }: { x: number; y: number }, from: number, len: number): number | undefined {
  let best: number | undefined;
  let bestD = Infinity;
  const look = (x: number, y: number, r: number, last: boolean) => {
    if (y <= py + 10 || Math.hypot(x - px, y - py) - r >= len) return;
    const a = Math.atan2(y - py, x - px);
    if (Math.abs(a - Math.PI / 2) > SUN_LEAN) return;
    const d = Math.abs(a - from) + (last ? 10 : 0);
    if (d < bestD) {
      bestD = d;
      best = a;
    }
  };
  for (const e of w.enemies) if (e.hp > 0 && e.y - e.r < FIELD_H && !ENEMY_DEFS[e.kind].moth) look(e.x, e.y, e.r, !!ENEMY_DEFS[e.kind].flower || ANIMALS.includes(e.kind));
  if (w.boss) for (const z of bossZones(w.boss)) look(z.x, z.y, z.r, false);
  return best;
}

/** Extra projectile types from cards, each on its own rhythm; High Pressure speeds them up too (plan 02 §2). */
function stepExtras(w: World, dt: number): void {
  const st = w.stats;
  const speed = (id: CardId) => extraSpeed(w, id);
  const from = (id: CardId) => extraFrom(w, id);
  const due = (id: CardId, interval: number): boolean => {
    w.extraCd[id] = (w.extraCd[id] ?? 0.4) - dt;
    if (w.extraCd[id] > 0) return false;
    w.extraCd[id] = w.extraGap[id] = interval / speed(id);
    return true;
  };

  // Spray Bow: where the beams meet the drizzle each fans out for a moment
  if (synergy(w, 'sprayBow')) {
    w.fan = Math.max(0, w.fan - dt);
    w.fanCd -= dt;
    if (w.fanCd <= 0) {
      w.fanCd += SPRAY_BOW_EVERY;
      w.fan = SPRAY_BOW_TIME;
    }
  }

  const hl = lv(w, 'heatLightning');
  if (hl > 0 && due('heatLightning', hl >= 2 ? 0.9 : 1.2)) fireBolt(w, hl >= 3 ? 2 : 1, st.damage, from('heatLightning'), true);

  const sf = lv(w, 'snowFlurry');
  if (sf > 0 && due('snowFlurry', 1.6)) {
    const { x: px, y: py } = from('snowFlurry');
    for (let i = 0; i < 4 + 2 * (sf - 1); i++) {
      const a = (Math.random() - 0.5) * 1.4;
      const v = 130 + Math.random() * 50;
      w.shots.push({ x: px, y: py + 10, vx: Math.sin(a) * v, vy: Math.cos(a) * v, r: 4, dmg: 0.5 * st.damage, pierce: 0, hit: new Set(), kind: 'flake', life: sf >= 3 ? 3.4 : 2.6, wet: true });
    }
  }

  const hs = lv(w, 'hailShower');
  if (hs > 0 && due('hailShower', hs >= 3 ? 1.5 : 2)) {
    const { x: px, y: py } = from('hailShower');
    const n = hs >= 2 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * 9;
      w.shots.push({ x: px + off, y: py + 14, vx: off * 2, vy: 380, r: 5, dmg: 2 * st.damage, pierce: 2 + st.pierce, hit: new Set(), kind: 'hail', ext: true });
    }
  }

  // Eisregen: a wide fan of small ice pellets that chill (the hail cloud's own projectile card)
  const ip = lv(w, 'icePellets');
  if (ip > 0 && due('icePellets', PELLET_EVERY[Math.min(3, ip) - 1])) {
    const { x: px, y: py } = from('icePellets');
    const n = PELLETS[Math.min(3, ip) - 1];
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1) - 0.5) * 2 * PELLET_FAN;
      w.shots.push({ x: px, y: py + 14, vx: Math.sin(a) * PELLET_SPEED, vy: Math.cos(a) * PELLET_SPEED, r: PELLET_R, dmg: PELLET_DAMAGE * st.damage, pierce: st.pierce, hit: new Set(), kind: 'hail', pellet: true, src: 'pellets', ext: true });
    }
  }

  const dv = lv(w, 'drizzleVeil');
  if (dv > 0 && due('drizzleVeil', 0.05)) {
    const { x: px, y: py } = from('drizzleVeil');
    // the rainbow cloud's drizzle falls below the feet of its rainbow, where its beams start, by turns
    const foot = w.avatar === 'rainbowCloud' ? twinFoot(w, Math.random() < 0.5 ? 0 : 1) : null;
    // Nieselstreifen: the drizzle evaporates at Virga's limit
    const streak = synergy(w, 'drizzleStreaks');
    w.shots.push({ x: foot ? foot.x + (Math.random() - 0.5) * 24 : px + (Math.random() - 0.5) * 40, y: foot ? foot.y + 4 : py + 14, vx: (Math.random() - 0.5) * 30, vy: 420, r: 2, dmg: 0.25 * st.damage, pierce: 0, hit: new Set(), kind: 'mist', life: streak ? undefined : dv >= 2 ? 0.8 : 0.45, wet: dv >= 3 || synergy(w, 'thundershower') || synergy(w, 'showerBolt'), virga: streak ? virgaLimit(w) : undefined });
  }

  const as = lv(w, 'acidShower');
  if (as > 0 && due('acidShower', ACID_SHOWER.every[as - 1])) {
    const { x: px, y: py } = from('acidShower');
    w.shots.push({ x: px, y: py + 14, vx: 0, vy: ACID_SHOWER.speed, r: ACID_SHOWER.r, dmg: ACID_SHOWER.damage * st.damage, pierce: 0, hit: new Set(), kind: 'acid' });
  }

  const ds = lv(w, 'dryShower');
  if (ds > 0 && due('dryShower', DRY_SHOWER.every[ds - 1])) {
    const { x: px, y: py } = from('dryShower');
    const fall = w.boss || w.midWave ? DRY_SHOWER.fall[2] : DRY_SHOWER.fall[ds - 1];
    w.shots.push({ x: px, y: py + 14, vx: 0, vy: DRY_SHOWER.speed, r: DRY_SHOWER.r, dmg: DRY_SHOWER.damage * st.damage, pierce: Infinity, hit: new Set(), kind: 'dry', virga: Math.min(FIELD_H - VIRGA_FLOOR, py + FIELD_H * fall) });
  }

  fireNewExtras(w, dt, due, speed, from);

  // Sun Behind: a rainbow beam below the cloud turns to the enemies and hurts whatever it crosses
  const sb = lv(w, 'sunBehind');
  if (sb > 0) {
    const o = from('sunBehind');
    const { x: px, y: py } = o;
    // Double Rainbow: the sun beam becomes a second full rainbow beam
    const double = synergy(w, 'doubleRainbow');
    const len = double ? FIELD_H : SUN_REACH[sb - 1];
    const sunDmg = SUN_BEAM_DAMAGE * (double ? DOUBLE_RAINBOW_BONUS + DOUBLE_RAINBOW_LEVEL * (sb - 1) : 1) * sunDog(w) * st.damage;
    const angle = w.beam?.angle ?? Math.PI / 2;
    const to = sunAim(w, o, angle, len) ?? Math.PI / 2 + Math.sin(w.time * 1.3) * 0.5;
    const turn = SUN_TURN[sb - 1] * dt;
    w.beam = { angle: angle + Math.max(-turn, Math.min(turn, to - angle)), len, x: px, y: py };
    w.beamTick -= dt;
    const bx = Math.cos(w.beam.angle);
    const by = Math.sin(w.beam.angle);
    const near = (x: number, y: number, r: number) => {
      const t = Math.min(len, Math.max(0, (x - px) * bx + (y - py) * by));
      return (px + bx * t - x) ** 2 + (py + by * t - y) ** 2 <= (r + 4) ** 2;
    };
    // Abendrot: enemy shots in the beam rust
    if (synergy(w, 'eveningGlow')) for (const es of w.enemyShots) if (es.r > 0 && near(es.x, es.y, es.r)) {
      es.slow = Math.min(es.slow ?? 1, RUST_SLOW);
      es.rustT = RUST_KEEP;
    }
    if (w.beamTick <= 0) {
      w.beamTick = SUN_TICK / speed('sunBehind');
      w.src = 'sunBeam';
      for (const e of w.enemies) if (e.hp > 0 && e.y - e.r < FIELD_H && near(e.x, e.y, e.r)) hurt(w, e, sunDmg, false);
      if (w.boss) {
        const zone = bossZones(w.boss).find((z) => near(z.x, z.y, z.r));
        if (zone) hitZone(w, zone, rollDamage(sunDmg, w.rand));
      }
    }
    // Sunshower: a base drop crossing the beam splits into 3 coloured droplets
    if (synergy(w, 'sunshower')) {
      const born: Shot[] = [];
      for (const sh of w.shots) {
        if (sh.kind !== undefined || sh.prism || sh.r <= 0) continue;
        const t = Math.min(len, Math.max(0, (sh.x - px) * bx + (sh.y - py) * by));
        if ((px + bx * t - sh.x) ** 2 + (py + by * t - sh.y) ** 2 > 36) continue;
        sh.prism = true;
        for (const side of [-1, 1]) {
          born.push({ x: sh.x, y: sh.y, vx: side * 90, vy: sh.vy * 0.9, r: 3, dmg: 0.5 * (sh.dmg ?? st.damage), pierce: 0, hit: new Set(), kind: 'mist', life: 0.7, src: 'sunshower', prism: true, color: PRISM[side < 0 ? 0 : 1] });
        }
      }
      w.shots.push(...born);
    }
  } else {
    w.beam = null;
  }

  stepWhirl(w, dt);
}

/**
 * Whirlwind: contact damage and Verweht, but it does not stop own shots; enemy shots that touch it are blown away
 * (2026-12-09: enemies rarely came close enough for the contact damage, so it is a shield against shots as well). The Mammatuswolke's
 * is that shield all the time, but hurts only while the pouches empty (`hurts`).
 */
function stepWhirl(w: World, dt: number, hurts = true): void {
  const wp = whirlPositions(w);
  if (wp.length > 0) {
    for (const es of w.enemyShots) {
      if (es.r <= 0) continue;
      if (!wp.some(([x, y]) => (x - es.x) ** 2 + (y - es.y) ** 2 <= (WHIRL_REACH + es.r) ** 2)) continue;
      es.r = -1;
      markBlock(w, es.x, es.y);
    }
    if (!hurts) return;
    w.whirlTick -= dt;
    if (w.whirlTick <= 0) {
      w.whirlTick = 0.25 / extraSpeed(w, 'whirlwind');
      w.src = 'whirlwind';
      for (const e of w.enemies) {
        if (e.hp <= 0 || e.y - e.r >= FIELD_H) continue;
        if (wp.some(([x, y]) => (x - e.x) ** 2 + (y - e.y) ** 2 <= (WHIRL_REACH + e.r) ** 2)) {
          e.gust = GUST_TIME;
          hurt(w, e, 0.5 * w.stats.damage, false);
        }
      }
    }
  }
}

/** One hit on an enemy: damage (bolts do more to wet enemies), statuses from Element cards, a Charged spark, the kill. */
/**
 * Rückenwind: the damage of a hit on `t` grows with the target's momentum, and the hit builds momentum (one step per
 * MOMENTUM_EVERY s, up to the card's cap); a target left alone for MOMENTUM_DECAY s loses it all. Virga's salvos have
 * steps of their own.
 */
function momentum(w: World, t: { mom?: number; momHit?: number; momStep?: number }, dmg: number): number {
  const cap = w.stats.momentum;
  if (cap <= 0 || dmg <= 0) return dmg;
  if (w.time - (t.momHit ?? -Infinity) > (isVirga(w) ? VIRGA_MOMENTUM_DECAY : isMammatus(w) ? POUR_MOMENTUM_DECAY : MOMENTUM_DECAY)) t.mom = 0;
  const out = dmg * (1 + MOMENTUM_STEP * (t.mom ?? 0));
  t.momHit = w.time;
  if (w.time - (t.momStep ?? -Infinity) >= MOMENTUM_EVERY) {
    t.mom = Math.min(cap, (t.mom ?? 0) + (isVirga(w) ? VIRGA_MOMENTUM : 1));
    t.momStep = w.time;
  }
  return out;
}

export function hurt(w: World, e: Enemy, dmg: number, bolt: boolean, spark = true, unit = 1, full = bolt): void {
  const st = w.stats;
  // an enemy inside a dust front: a bolt, a beam or the curtain only washes a hole there (plan 11 §3)
  if (!viaShot && dustTakes(w, e.x, e.y)) {
    markBlock(w, e.x, e.y - e.r * 0.5);
    return;
  }
  // a mid-boss's armour (the jam's cars, the net while a buoy holds it) only marks the block
  if (midArmoured(w, e)) {
    markBlock(w, e.x, e.y - e.r * 0.5);
    return;
  }
  dmg = momentum(w, e, dmg) * rotFactor(w, e) * riskFactor(w, e.x, e.y, e.r);
  // an ice shell takes the hit first: half damage from drops, flakes and beams, full from piercing shots and lightning (plan 05 §3)
  if ((e.ice ?? 0) > 0) {
    const chip = rollDamage(full ? dmg : dmg * ICE_HALF, w.rand, unit);
    if (w.log) logIce(w, chip);
    if (chip > 0) markHit(w, e, 'ice', e.x, e.y - e.r * 0.5);
    else markBlock(w, e.x, e.y - e.r * 0.5);
    e.ice! -= chip;
    if (e.ice! <= 0) {
      e.ice = 0;
      e.r = ENEMY_DEFS[e.kind].r * (e.size ?? 1);
      e.chill = ICE_CHILL;
      w.shatters.push({ x: e.x, y: e.y, r: e.r * ICE_GROW, life: 0.5 });
    }
    return;
  }
  const wasChilled = (e.chill ?? 0) > 0;
  // Thundershower: bolts do 50 % instead of 25 % more to wet enemies
  const dealt = rollDamage(bolt && (e.nass ?? 0) > 0 ? dmg * (synergy(w, 'thundershower') ? 1.5 : NASS_BOLT_BONUS) : dmg, w.rand, unit);
  // the hit shows whether it did damage: a burst and a flash, or a grey ping when the roll came up empty
  if (dealt > 0) markHit(w, e, 'hit', e.x, e.y - e.r * 0.5);
  else markBlock(w, e.x, e.y - e.r * 0.5);
  if (w.log) logHit(w, e, dealt, e.hp);
  // some mid-bosses' parts count hits or pass the damage on (midbosses2.ts)
  // (read first: such a hit may end the part itself, and `e.hp -=` would bring its old hit points back)
  const took = w.mid ? midHurt(w, e, dealt) : dealt;
  e.hp -= took;
  midFell(w);
  if (st.wet) e.nass = NASS_TIME;
  if (st.chill) e.chill = CHILL_TIME;
  // Freezing Rain: a wet enemy that gets chilled freezes for 1 s
  if (st.chill && !wasChilled && (e.nass ?? 0) > 0 && synergy(w, 'freezingRain')) e.stun = 1;
  if (st.gust && e.r <= 14 && !ENEMY_DEFS[e.kind].hard) {
    if (!e.gust) {
      if (!anchored(e)) e.y += 14; // pushed back, away from the cloud
      // Sandsturm: a pushed-back enemy gets two stacks of Schliff
      if (synergy(w, 'sandstorm')) addScour(w, e, 2);
    }
    e.gust = GUST_TIME;
  }
  // Staubgewitter: sparks lay Schliff
  if (w.src === 'spark' && synergy(w, 'dustThunder')) addScour(w, e, 1);
  if (e.hp <= 0) {
    if (!e.felled) addKill(w, e);
    return;
  }
  // Charged: the spark carries the hit's whole damage (before 2026-12-08: half, and it did 1–2 % of a run's damage)
  if (spark && st.sparkChance > 0 && Math.random() < st.sparkChance) sparkFrom(w, e, dmg);
}

/** A mid-boss that fell by a hit on one of its parts, or by its own trap, counts like any other. */
function midFell(w: World): void {
  const e = w.mid?.e;
  if (e && e.hp <= 0 && !e.end && !e.felled) {
    e.felled = true;
    addKill(w, e);
  }
}

function sparkFrom(w: World, e: Enemy, dmg: number): void {
  spark(w, e, dmg * w.stats.sparkShare, e);
}

/** Heat Storm: radius and damage of the explosion when an enemy dies; the damage cards make it stronger (plan 25). */
const BLAST_R = 38;
const BLAST_DAMAGE = BASE_DAMAGE;

function addKill(w: World, e: Enemy): void {
  const def = ENEMY_DEFS[e.kind];
  // a flower opens instead of bursting: points and a little charge, no kill, no explosion (plan 04 §3)
  if (def.flower) {
    bloom(w, e);
    return;
  }
  e.end = 'kill';
  w.kills++;
  if (isAcid(w)) acidKill(w, e);
  if (isBlood(w)) {
    gainRage(w, def.elite ? RAGE_ELITE : RAGE_KILL);
    // Splitterbruch: in frenzy a kill bursts into flakes
    if (lv(w, 'shatter') > 0 && rageStage(w) >= 3) {
      for (let i = 0; i < SHATTER_FLAKES; i++) {
        const a = (i / SHATTER_FLAKES) * Math.PI * 2 + 0.4;
        w.shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, r: FLAKE_R, dmg: flakeDamage(w), pierce: 0, hit: new Set([e]), kind: 'bflake', life: 0.5 });
      }
    }
  }
  midPop(w, e);
  lastShot(w, e);
  w.score += points(w, def.points ?? def.hp);
  // a marked lamp lights a star, the mirror ball three at once (plan 08 §3)
  if (def.lamp) lightStars(w, (e.star ? 1 : 0) + (def.stars ?? 0));
  // Stardust: a kill inside the curtain adds a little special charge
  if (e.inCurtain && lv(w, 'stardust') > 0 && w.special.active <= 0) w.special.charge = Math.min(maxCharge(w), w.special.charge + 0.02);
  if (def.sprouts) sprout(w, e, def.sprouts, def.sproutKind);
  // a big soot snowball splits into two small ones (plan 05 §5); a piece that would land in the cloud is left out
  if (def.splits) for (let i = 0; i < def.splits.n; i++) addEnemy(w, makeEnemy(def.splits.kind, e.x + (i - (def.splits.n - 1) / 2) * 28, e.y));
  if (isMammatus(w)) killFill(w);
  else if (w.special.active <= 0) w.special.charge = Math.min(maxCharge(w), w.special.charge + w.stats.killCharge / chargeSlowdown(w.avatar));
  dropCoins(w, e);
  if (isTornado(w) && synergy(w, 'fireStorm') && inRect(twisterRect(w), e.x, e.y, e.r)) w.twister.hold = FIRE_STORM;
  if (w.stats.explode) {
    const was = w.src;
    const r = (BLAST_R + e.r) * (e.tinted && synergy(w, 'thermite') ? THERMITE : 1);
    const vapour = synergy(w, 'acidVapour');
    w.src = 'blast';
    w.blasts.push({ x: e.x, y: e.y, r, life: 0.3 });
    for (const o of w.enemies) {
      if (o === e || o.hp <= 0 || o.y - o.r >= FIELD_H) continue;
      if ((o.x - e.x) ** 2 + (o.y - e.y) ** 2 <= (r + o.r) ** 2) {
        hurt(w, o, BLAST_DAMAGE * w.stats.damageCards, false, false);
        if (vapour) addRot(w, o, 1);
      }
    }
    // Wärmegewitter: the explosion throws a spark on
    if (synergy(w, 'heatThunder')) spark(w, e, BLAST_DAMAGE * w.stats.damageCards, e);
    w.src = was;
  }
}

function fireVolley(w: World, e: Enemy, pattern: ShotPattern): void {
  const p = w.hard && pattern.hard ? { ...pattern, ...pattern.hard } : pattern;
  const slow = ((e.chill ?? 0) > 0 ? CHILL_SLOW : 1) * w.stats.enemyShotSpeed;
  const wild = (e.gust ?? 0) > 0 || (e.wildTill ?? 0) > w.time ? (Math.random() - 0.5) * 1.2 : 0; // Verweht: the aim is thrown off
  const def = ENEMY_DEFS[e.kind];
  e.volleys = (e.volleys ?? 0) + 1;
  // the soot yeti throws a snowball upward with every second volley
  if (def.throws && e.volleys % def.throws.every === 0) {
    const ball = makeEnemy(def.throws.kind, e.x, e.y - e.r);
    if (!nearCloud(w, ball)) w.enemies.push(ball);
  }
  // the pivot arm: every third turn a ring of slow drops
  if (def.ring && e.volleys % def.ring.every === 0) {
    for (let i = 0; i < def.ring.count; i++) {
      const a = e.age + (i * Math.PI * 2) / def.ring.count;
      w.enemyShots.push({ x: e.x, y: e.y, vx: Math.cos(a) * def.ring.speed * slow, vy: Math.sin(a) * def.ring.speed * slow, r: shotRadius(w.campaign), from: e.kind });
    }
  }
  // a sweep starts to one side of the cloud and turns across it
  const target = aimPoint(w, e);
  const base = (p.aimed || p.ringAim ? Math.atan2(target.y - e.y, target.x - e.x) - (p.sweep ? (p.sweep * (p.count - 1)) / 2 : 0) : e.age) + wild;
  if (p.burst) {
    // a burst: the first shot goes now, the rest follow on the same line
    e.burstAngle = base;
    e.burstLeft = p.count;
    e.burstCd = 0;
    stepBurst(w, e, p, 0);
    return;
  }
  const arc = p.arc;
  for (let i = 0; i < p.count; i++) {
    const a = p.aimed ? base + (p.count > 1 ? (i / (p.count - 1) - 0.5) * arc : 0) : base + (i * arc) / p.count;
    w.enemyShots.push({ x: e.x, y: e.y, vx: Math.cos(a) * p.speed * slow, vy: Math.sin(a) * p.speed * slow, r: shotRadius(w.campaign), cap: e.kind === 'plasticBottle', from: e.kind });
  }
}

/** Fires the next shot of a running burst when its time has come. */
function stepBurst(w: World, e: Enemy, p: ShotPattern, dt: number): void {
  if (!e.burstLeft) return;
  e.burstCd = (e.burstCd ?? 0) - dt;
  if (e.burstCd > 0) return;
  const slow = ((e.chill ?? 0) > 0 ? CHILL_SLOW : 1) * w.stats.enemyShotSpeed;
  const a = e.burstAngle ?? 0;
  w.enemyShots.push({ x: e.x, y: e.y, vx: Math.cos(a) * p.speed * slow, vy: Math.sin(a) * p.speed * slow, r: shotRadius(w.campaign), cap: e.kind === 'plasticBottle', from: e.kind });
  e.burstLeft--;
  if (p.sweep) e.burstAngle = a + p.sweep;
  // the looks of bottles and matchsticks fire their salvos at different gaps
  e.burstCd = ENEMY_DEFS[e.kind].lookGaps?.[lookOf(e)] ?? p.burst ?? 0.3;
}

/** Glass shard: after `interval` s a cone of sunlight gathers for `g.telegraph` s towards the cloud's place, then its focus burns for `g.burn` s. */
function stepGlint(w: World, e: Enemy, g: NonNullable<(typeof ENEMY_DEFS)[EnemyKind]['glint']>, interval: number, dt: number): void {
  if (e.glint) {
    e.glint.left -= dt;
    if (e.glint.left > 0) return;
    if (!e.glint.burning) {
      e.glint.burning = true;
      e.glint.left = g.burn;
      return;
    }
    e.glint = undefined;
    e.fireCd = interval;
    return;
  }
  e.fireCd -= dt / (e.homeFire ?? 1);
  if (e.fireCd > 0) return;
  // the focus lies where the cloud is now, but no farther than the glass can focus
  const dx = w.player.x - e.x;
  const dy = w.player.y - e.y;
  const k = Math.min(1, g.range / Math.max(1, Math.hypot(dx, dy)));
  e.glint = { left: g.telegraph, x: e.x + dx * k, y: e.y + dy * k, burning: false };
}

/** Speed of a stubble fire's tongues of flame. */
export const TONGUE_SPEED = 150;

/** Seconds the cable of a gondola is shown before the gondola appears. */
export const CABLE_TELEGRAPH = 1;

/** How fast an enemy drifts up inside its ice block. */
export const FROZEN_DRIFT = 12;

/** Afterimage: the trail ticks this often for this share of a drop's damage. */
const TRAIL_TICK = 0.1;
export const TRAIL_DAMAGE = 0.12;

/** A circle touches the cloud's elliptical hitbox (approximated by growing both axes by the radius). */
export function hitsPlayer(w: World, x: number, y: number, r: number): boolean {
  // Eye of the Storm: a smaller hitbox during Wasserhose
  const pr = swirlStorm(w) && lv(w, 'stormEye') > 0 ? w.player.r * EYE_SHRINK : w.player.r;
  const rx = pr + r;
  const ry = pr * HIT_ASPECT + r;
  return ((w.player.x - x) / rx) ** 2 + ((w.player.y - y) / ry) ** 2 <= 1;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function step(w: World, dt: number, input: Input): void {
  if (w.status !== 'playing') return;
  // Kältewelle (world tour): everything runs 15 % slower
  if (w.run && hasMod(w, 'cold')) dt *= COLD_PACE;
  w.time += dt;
  w.invulnerable = Math.max(0, w.invulnerable - dt);
  w.coverCd = Math.max(0, w.coverCd - dt);
  w.rodCd = Math.max(0, w.rodCd - dt);
  w.coverFx = Math.max(0, w.coverFx - dt);

  const px = w.player.x;
  const py = w.player.y;
  // the hard-only enemies (plan 15): the cloud glides on frost and is pushed in a leaf blower's cone
  const [mx, my] = foeMove(w, input.dx * w.stats.move, input.dy * w.stats.move, dt);
  w.player.x = clamp(w.player.x + mx, PLAYER_ZONE.minX, PLAYER_ZONE.maxX);
  w.player.y = clamp(w.player.y + my, PLAYER_ZONE.minY, PLAYER_ZONE.maxY);
  const moved = dt > 0 ? Math.hypot(w.player.x - px, w.player.y - py) / dt : 0;
  w.foes.speed = moved;

  // Wolkenbruch runs down; otherwise the special charges on its own (and by kills, see addKill).
  const sp = w.special;
  if (sp.afterglow > 0) sp.afterglow = Math.max(0, sp.afterglow - dt);
  if (sp.active > 0) {
    sp.active = Math.max(0, sp.active - dt);
    if (sp.active === 0) {
      sp.afterglow = w.stats.afterglow; // Afterglow: faster fire after the special
      if (isBlood(w)) avalancheEnd(w);
    }
  } else {
    sp.charge = Math.min(maxCharge(w), sp.charge + (isMammatus(w) ? pouchFill(w, dt) : (dt / (SPECIAL_CHARGE_TIME * chargeSlowdown(w.avatar))) * w.stats.chargeRate));
  }

  stepOver(w, dt);
  const short = w.over.short > 0;

  // The cloud fires continuously, no button or finger needed.
  // (not the Mammatuswolke, which only empties its pouches, nor the Schäfchenwolke, whose extras do all the work)
  w.fireCooldown -= dt;
  if (short) w.fireCooldown = Math.max(0, w.fireCooldown);
  else if (w.fireCooldown <= 0 && !isMammatus(w) && !isFlock(w)) {
    const st = w.stats;
    const storm = sp.active > 0 || steadyBurst(w);
    const glow = sp.afterglow > 0 ? 1.5 : 1;
    const hail = w.avatar === 'hailCloud';
    const swirl = isSwirl(w);
    const gustAv = isGust(w);
    // the three newer clouds' specials do not speed up the fire (rage, the downburst and the fog do their work)
    const plain = gustAv || isBlood(w) || isVirga(w) || isAcid(w) || isRust(w);
    w.fireCooldown = Math.max(-dt, w.fireCooldown) + ((storm ? st.fireInterval / (hail ? BLIZZARD_FIRE : swirl ? RING_STORM_FIRE : plain ? 1 : SPECIAL_FIRE_FACTOR) : st.fireInterval) / glow) * (w.avatar === 'thundercell' ? BOLT_INTERVAL_FACTOR : w.avatar === 'rainbowCloud' ? BEAM_INTERVAL_FACTOR : hail ? HAIL_INTERVAL_FACTOR : swirl ? RING_INTERVAL_FACTOR : gustAv ? FAN_INTERVAL_FACTOR : isBlood(w) ? FLAKE_INTERVAL_FACTOR / rageRate(w) : isVirga(w) ? VIRGA_INTERVAL_FACTOR : isAcid(w) ? BEAD_INTERVAL_FACTOR : 1);
    if (w.avatar === 'thundercell') fireBolt(w, st.chainJumps + (storm ? SPECIAL_EXTRA_DROPS : 0), BOLT_DAMAGE * st.damage);
    else if (w.avatar === 'rainbowCloud') hitBeams(w, storm);
    else if (hail) fireHail(w);
    else if (swirl) fireRing(w);
    else if (gustAv) fireFan(w, storm);
    else if (isBlood(w)) fireFlakes(w);
    else if (isVirga(w)) startSalvo(w, storm, w.fireCooldown);
    else if (isAcid(w)) fireBeads(w);
    else if (isRust(w)) fireRust(w, storm);
    else if (isAurora(w) || isTornado(w)) {
      // the curtain and the funnel are no volleys: they hurt on their own rhythm (stepCurtain, stepTwister)
    }
    else {
    const drops = storm ? st.drops + SPECIAL_EXTRA_DROPS : st.drops;
    const spacing = drops > 1 ? DROP_SPACING : 0;
    w.volleys++;
    const split = st.aftershower && w.volleys % AFTERSHOWER_EVERY === 0;
    // Freezing Rain, Thundershower: the drops make enemies wet; Downpour level 2: so do Wolkenbruch's
    const wet = (storm && st.puddles) || synergy(w, 'freezingRain') || synergy(w, 'thundershower');
    for (let i = 0; i < drops; i++) {
      // each drop starts a little off its place (2026-12-09), so the rain does not fall in exactly straight lines
      const off = (i - (drops - 1) / 2) * spacing + (w.rand() * 2 - 1) * DROP_JITTER_X;
      const lag = (w.rand() * 2 - 1) * DROP_JITTER_Y;
      w.shots.push({ x: w.player.x + off, y: w.player.y + SHELF_OFFSET * cloudScale(w.player.r) + lag, vx: 0, vy: st.dropSpeed, r: st.dropRadius, dmg: st.damage, pierce: st.pierce, hit: new Set(), wet, split });
    }
    }
  }
  if (isVirga(w) && !short) stepSalvo(w, dt);
  w.rbeams = [];
  w.rtails = [];
  if (w.avatar === 'rainbowCloud' && w.status === 'playing' && !short) {
    for (const b of aimBeams(w, sp.active > 0)) {
      w.rbeams.push(b.pts);
      if (b.tail) w.rtails.push(b.tail);
    }
  }
  if (isFlock(w)) stepFlock(w, dt);
  if (isMammatus(w)) stepMammatus(w, dt);
  else if (short) w.beam = null;
  else stepExtras(w, dt);
  stepNewExtras(w, dt, (id) => extraFrom(w, id));
  stepClose(w, dt);
  if (isSwirl(w)) stepRings(w, dt);
  // Sogtrichter: the waterspout swallows small shots, never those of a boss
  if (swirlStorm(w) && !w.midWave && synergy(w, 'suctionSpout')) for (const es of w.enemyShots) {
    if (es.r <= 0 || es.r > WASH_R || !es.from || es.shape || es.y < w.player.y || Math.abs(es.x - w.player.x) > FUNNEL_HALF + es.r) continue;
    es.r = -1;
    markBlock(w, es.x, es.y);
  }
  if (isGust(w)) stepGusts(w, dt);
  stepGale(w);
  if (isAurora(w)) stepCurtain(w, dt);
  if (isTornado(w)) {
    stepTwister(w, dt, moved);
    w.rockTime = w.twister.stage >= 3 ? w.rockTime + dt : 0;
  }
  if (isBlood(w)) stepBlood(w, dt);
  if (isBlood(w) || lv(w, 'bloodFlakes') > 0) stepScour(w, dt);
  if (isVirga(w)) stepVirga(w, dt);
  stepSpot(w, dt);
  stepWind(w, dt);
  stepDust(w, dt);
  for (const a of w.arcs) a.life -= dt;
  w.arcs = w.arcs.filter((a) => a.life > 0);

  const x = w.extreme;
  while (w.nextSpawn < w.script.length) {
    const room = w.enemies.length < EXTREME.cap;
    let s = room ? x?.waiting.shift() : undefined;
    if (!s) {
      if (w.script[w.nextSpawn].t > w.time) break;
      // the world tour's later laps send many extras: they wait while the field is full (plan 13, for weak phones)
      if (w.run?.extras && w.enemies.length >= RUN_ENEMY_CAP) break;
      s = w.script[w.nextSpawn++];
      // "Extrem": only its crowd waits, the others come on time
      if (x && s.crowd && !room) {
        x.waiting.push(s);
        continue;
      }
    }
    const def = ENEMY_DEFS[s.kind];
    // a hard-only enemy comes only while none of its kind is on the field (plan 15)
    if (def.hard && w.enemies.some((o) => o.kind === s.kind && o.hp > 0)) continue;
    // a gondola first shows its cable for a second (plan 05 §5): `x` is the side it comes from, `y` the cable's height
    if (def.cable) w.cables.push({ y: s.y ?? 250, dir: s.x < FIELD_W / 2 ? 1 : -1, left: CABLE_TELEGRAPH, kind: s.kind, ice: s.ice });
    // a conveyor belt crosses the field diagonally from the terrace on `x`'s side for a while
    else if (def.belt) w.belts.push({ ...laneOf(w, s), left: def.belt.time, cd: 0 }); else {
      // a blast charge is laid on a terrace at height `y`, a sea mine rises to it, everything else comes from below
      const fixed = !!(def.ground || def.fuse || def.anchor);
      const e = makeEnemy(s.kind, s.x, def.fuse || def.anchor ? (s.y ?? 300) : def.ground ? GROUND_Y - def.r - 6 : FIELD_H + def.r + 4, s.ice);
      tuneEnemy(w, e);
      if (s.vx !== undefined) e.bvx = s.vx;
      if (s.star) e.star = true;
      if (s.bounty) e.bounty = true;
      addEnemy(w, e, fixed, fixed);
      // moths circle every second lamp of these kinds (the searchlight only from section 3)
      if (w.campaign === 'night' && MOTH_HOSTS.includes(s.kind) && (s.kind !== 'skyBeamer' || w.section >= 3) && w.mothCount++ % 2 === 0) {
        const moth = makeEnemy('moth', e.x + 20, e.y);
        moth.host = e;
        w.enemies.push(moth);
      }
    }
  }
  stepCompanions(w, dt);
  for (const c of w.cables) {
    c.left -= dt;
    if (c.left <= 0) {
      const e = makeEnemy(c.kind, c.dir > 0 ? -30 : FIELD_W + 30, c.y, c.ice);
      tuneEnemy(w, e);
      e.dir = c.dir;
      w.enemies.push(e);
    }
  }
  w.cables = w.cables.filter((c) => c.left > 0);
  // belts carry beltLumps along their line and let them fall at the end
  for (const b of w.belts) {
    b.left -= dt;
    b.cd -= dt;
    if (b.cd <= 0 && b.left > 0) {
      b.cd = ENEMY_DEFS.conveyor.belt!.every;
      const len = Math.hypot(b.x1 - b.x0, b.y1 - b.y0);
      const v = ENEMY_DEFS.conveyor.belt!.speed;
      // the lumps come out of the box's gate on the rim
      const e = makeEnemy('beltLump', b.x0 + ((b.x1 - b.x0) / len) * BELT_BOX, b.y0 + ((b.y1 - b.y0) / len) * BELT_BOX);
      e.bvx = ((b.x1 - b.x0) / len) * v;
      e.bvy = ((b.y1 - b.y0) / len) * v;
      e.g = 0;
      e.endX = b.x1;
      w.enemies.push(e);
    }
  }
  w.belts = w.belts.filter((b) => b.left > 0);

  // Rain Swirl: the swirl cloud's rings fling drizzle; Hail Swirl: the whirlwind takes hailstones round once more;
  // Snow Swirl: rings catch flakes and sling them round; Snowstorm: gusts carry flakes along
  const ringSpots: [number, number, number][] = synergy(w, 'rainSwirl') || synergy(w, 'snowSwirl') ? w.rings.map((r) => [r.x, r.y, ringRadius(w, r.age)]) : [];
  const rainSwirl = synergy(w, 'rainSwirl');
  const snowSwirl = synergy(w, 'snowSwirl');
  const hailSwirl = synergy(w, 'hailSwirl') && lv(w, 'whirlwind') > 0;
  const snowDevil = synergy(w, 'snowDevil') ? twisterRect(w) : null;
  const gusts = synergy(w, 'snowstorm') ? w.shots.filter((g) => g.kind === 'gust' && g.r > 0) : [];
  // Gust Roller: gusts blow enemy shots away like the whirlwind
  if (synergy(w, 'gustRoller')) {
    for (const g of w.shots) {
      if (g.kind !== 'gust' || g.r <= 0) continue;
      for (const es of w.enemyShots) {
        if (es.r <= 0 || es.shape || (g.x - es.x) ** 2 + (g.y - es.y) ** 2 > (WHIRL_REACH + es.r) ** 2) continue;
        es.r = -1;
        markBlock(w, es.x, es.y);
      }
    }
  }
  const smogY = w.smog?.y ?? null;
  for (const sh of w.shots) {
    sh.x += sh.vx * dt;
    sh.y += sh.vy * dt;
    // Smogdecke: a shot that passes the band loses half its damage
    if (smogY !== null && !sh.smog && sh.dmg !== undefined && sh.y >= smogY && sh.y <= smogY + SMOG_H) {
      sh.smog = true;
      sh.dmg *= SMOG_DAMAGE;
    }
    if (sh.life !== undefined && (sh.life -= dt) <= 0 && sh.r > 0) {
      if (w.log) logMisses(w, [sh]);
      sh.r = -1;
    }
    if (sh.virga !== undefined && sh.r > 0) {
      if (sh.salvo) shrink(sh);
      if (sh.y >= sh.virga) {
        if (sh.kind === 'dry') dryBurst(w, sh);
        else evaporate(w, sh);
      }
    }
    if (sh.flung || sh.r <= 0) continue;
    if (rainSwirl && sh.kind === 'mist' && sh.pierce !== undefined) {
      const ring = ringSpots.find(([x, y, rad]) => (sh.x - x) ** 2 + (sh.y - y) ** 2 <= rad * rad);
      if (ring) {
        sh.flung = true;
        sh.vx += (sh.x >= ring[0] ? 1 : -1) * 120;
        sh.pierce += 1;
      }
    }
    if (snowSwirl && sh.kind === 'flake') {
      const ring = ringSpots.find(([x, y, rad]) => (sh.x - x) ** 2 + (sh.y - y) ** 2 <= rad * rad);
      if (ring) {
        // slung round the ring: the flake flies on along its edge
        const d = Math.hypot(sh.x - ring[0], sh.y - ring[1]) || 1;
        sh.flung = true;
        sh.vx = (-(sh.y - ring[1]) / d) * 160;
        sh.vy = ((sh.x - ring[0]) / d) * 160;
        sh.life = (sh.life ?? 0) + 1;
      }
    }
    if (hailSwirl && sh.kind === 'hail' && sh.pierce !== undefined) {
      // the stone crosses the whirlwinds' path round the cloud: the spin hardens it, it pierces one enemy more
      const k = Math.hypot((sh.x - w.player.x) / WHIRL_ORBIT[0], (sh.y - w.player.y) / WHIRL_ORBIT[1]);
      if (k >= 1 && k <= HAIL_SWIRL_BAND) {
        sh.flung = true;
        sh.pierce += 1;
      }
    }
    // Snow Devil: a flake that crosses the tornado's funnel is spun out sideways as three
    if (snowDevil && sh.kind === 'flake' && inRect(snowDevil, sh.x, sh.y, 0)) {
      sh.flung = true;
      for (const dir of [-1, 1]) w.shots.push({ ...sh, hit: new Set(), vx: dir * SNOW_DEVIL_SPEED, vy: sh.vy * 0.5, src: 'snowDevil' });
      continue;
    }
    if (gusts.length > 0 && sh.kind === 'flake') {
      const g = gusts.find((o) => (o.x - sh.x) ** 2 + (o.y - sh.y) ** 2 <= 18 * 18);
      if (g) {
        sh.flung = true;
        sh.vx = g.vx * 0.6;
        sh.vy = g.vy * 0.6;
        sh.life = (sh.life ?? 0) + 1;
      }
    }
  }
  const born: Enemy[] = [];
  for (const e of w.enemies) {
    const def = ENEMY_DEFS[e.kind];
    // a moth circles its lamp; once the lamp is out it flies off free: points and a little charge
    if (def.moth) {
      const h = e.host;
      if (h && h.hp > 0 && h.y > -h.r - 5) {
        e.age += dt;
        const a = e.age * 3 + e.phase;
        e.x = clamp(h.x + Math.cos(a) * 24, 14, FIELD_W - 14);
        e.y = h.y + Math.sin(a) * 14;
        e.baseX = e.x;
      } else {
        bloom(w, e);
        e.hp = 0;
      }
      continue;
    }
    if (e.held) continue;
    // a mid-boss and its parts are moved by midboss.ts; their statuses still wear off here
    if (e.mid || e.part) {
      for (const k of ['stun', 'nass', 'chill', 'gust'] as const) if ((e[k] ?? 0) > 0) e[k]! -= dt;
      e.age += dt;
      continue;
    }
    if (e.stun && e.stun > 0) {
      e.stun -= dt;
      continue;
    }
    for (const k of ['nass', 'chill', 'gust'] as const) if ((e[k] ?? 0) > 0) e[k]! -= dt;
    if ((e.chill ?? 0) <= 0) e.deepChill = undefined;
    const slowF = ((e.chill ?? 0) > 0 ? (e.deepChill ? COLD_FRONT_SLOW : CHILL_SLOW) : 1) * (blizzard(w) ? BLIZZARD_SLOW : 1) * (e.inCurtain && lv(w, 'magnetStorm') > 0 ? MAGNET_SLOW : 1) * (e.inCurtain && (e.chill ?? 0) > 0 && synergy(w, 'polarFrost') ? POLAR_FROST_SLOW : 1);
    // an object on the ground or a blast charge first rises from the bottom edge; its clock starts once it is in place
    if (e.riseTo !== undefined) {
      e.y = Math.max(e.riseTo, e.y - RISE_SPEED * slowF * dt);
      if (e.y <= e.riseTo) e.riseTo = undefined;
      continue;
    }
    e.age += dt * slowF;
    const frozen = (e.ice ?? 0) > 0;
    if (frozen) {
      // in its ice block: it only drifts up slowly and does not shoot, hover or spit (plan 05 §3)
      if (!def.ground) e.y -= FROZEN_DRIFT * slowF * dt;
      keepInView(e);
      e.x = e.baseX + Math.sin(e.age * def.swaySpeed + e.phase) * def.swayAmp;
      continue;
    }
    // a hard-only enemy moves and attacks on its own (plan 15)
    if (def.hard) {
      stepFoe(w, e, dt * slowF, born);
      continue;
    }
    if (def.hover && e.hoverLeft === undefined && e.y <= def.hover.y) {
      e.hoverLeft = def.hover.time;
      e.hoverY = e.y;
    }
    const hovering = (e.hoverLeft ?? 0) > 0;
    if (hovering) e.hoverLeft! -= dt;
    // a hovering drone that was pushed down flies back up to its height
    if (hovering && e.hoverY !== undefined && e.y > e.hoverY) e.y = Math.max(e.hoverY, e.y - def.speed * slowF * dt);
    if (def.ballistic) {
      // flung up, slowed by gravity, falls back; a belt lump rolls on its line and drops at the end
      if (e.endX !== undefined && ((e.bvx ?? 0) > 0 ? e.baseX >= e.endX : e.baseX <= e.endX)) {
        e.g = def.ballistic.g;
        e.bvx = (e.bvx ?? 0) * 0.3;
        e.endX = undefined;
      }
      e.bvy = (e.bvy ?? 0) + (e.g ?? def.ballistic.g) * slowF * dt;
      e.y += e.bvy * slowF * dt;
      e.baseX += (e.bvx ?? 0) * slowF * dt;
      if ((e.bvy ?? 0) > 0 && e.y > FIELD_H + e.r + 10) e.hp = 0; // fell back into the pit: not a kill
    } else if (def.cable) e.baseX += (e.dir ?? 1) * def.cable.speed * slowF * dt;
    else if (!def.ground && !hovering) e.y -= def.speed * slowF * dt;
    // the dump truck drives to and fro along the lowest terrace
    if (def.drive) {
      e.dir ??= e.baseX < FIELD_W / 2 ? 1 : -1;
      e.baseX += e.dir * def.drive * slowF * dt;
      if (e.baseX < 40) e.dir = 1;
      else if (e.baseX > FIELD_W - 40) e.dir = -1;
    }
    // gusts: light enemies drift with the wind
    if (def.light) e.baseX += windNow(w) * dt;
    // the current turns (plan 06 §5): from section 4 on everything drifts in a gentle curve
    if (w.campaign === 'ocean' && w.section >= 4 && !def.cable && !def.ground) e.baseX += Math.sin(w.time * 0.4) * OCEAN_DRIFT * dt;
    // nothing is carried out at the sides (in the pit since 2026-12-13, everywhere since 2026-12-27): a flung lump bounces
    // off, everything else stays at the edge; a lump still rolling on a belt comes in from the edge and is left alone
    const inward = keepInView(e);
    if ((e.bvx ?? 0) * inward < 0) e.bvx = -(e.bvx ?? 0) * PIT_WALL_BOUNCE;
    e.x = e.baseX + Math.sin(e.age * def.swaySpeed + e.phase) * def.swayAmp;
    if (def.lifetime && e.age >= def.lifetime) e.hp = 0; // leaves on its own, not a kill

    // searchlight: every few seconds 3 embers fly along its beam
    if (def.beam && e.hp > 0 && e.y < FIELD_H - 40) {
      e.fireCd -= dt * slowF * rotFire(w, e);
      if (e.fireCd <= 0) {
        e.fireCd = def.beam.every * w.tune.fire;
        const a = -Math.PI / 2 + Math.sin(e.age * def.beam.sweep + e.phase) * BEAM_SWEEP;
        for (let i = 0; i < 3; i++) w.enemyShots.push({ x: e.x + Math.cos(a) * (e.r + i * 14), y: e.y - e.r + Math.sin(a) * (e.r + i * 14), vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, r: shotRadius(w.campaign), from: e.kind });
      }
    }
    // a blast charge counts down, then bursts: ring of embers and 4 lumps (not a kill); shot before that it is defused
    if (def.fuse && e.hp > 0) {
      e.tele = (e.tele ?? def.fuse) - dt * slowF;
      if (e.tele <= 0) {
        fireVolley(w, e, def.pattern!);
        const n = def.fuseLumps ?? 0;
        for (let i = 0; i < n; i++) {
          const lump = makeEnemy('coalLump', e.x, e.y);
          lump.bvx = (i - (n - 1) / 2) * 50;
          born.push(lump);
        }
        // a stubble fire flares: two tongues of flame shoot straight up
        for (let i = 0; i < (def.tongues ?? 0); i++) w.enemyShots.push({ x: e.x + (i - ((def.tongues ?? 1) - 1) / 2) * 14, y: e.y - e.r, vx: 0, vy: -TONGUE_SPEED * w.stats.enemyShotSpeed, r: shotRadius(w.campaign), from: e.kind });
        e.hp = 0;
      }
    }
    // the dump truck tips its load: a volley of lumps
    if (def.lobs && e.hp > 0 && e.y < FIELD_H) {
      e.fireCd -= dt * slowF * rotFire(w, e);
      if (e.fireCd <= 0) {
        e.fireCd = fireGap(def, w.tune.fire);
        for (let i = 0; i < def.lobs.n; i++) {
          const lump = makeEnemy(def.lobs.kind, e.x, e.y - e.r);
          lump.bvx = (i - (def.lobs.n - 1) / 2) * 60;
          born.push(lump);
        }
      }
    }
    // a crop duster leaves a trail of poison mist that rises slowly and fades
    if (def.mist && e.hp > 0 && e.x > 8 && e.x < FIELD_W - 8) {
      e.fireCd -= dt * slowF * rotFire(w, e);
      if (e.fireCd <= 0) {
        e.fireCd = def.mist.every * w.tune.fire;
        w.enemyShots.push({ x: e.x - (e.dir ?? 1) * e.r, y: e.y + 4, vx: 0, vy: -def.mist.speed * w.stats.enemyShotSpeed, r: shotRadius(w.campaign), life: def.mist.life, mist: true, from: e.kind });
      }
    }
    if (def.pattern?.burst && e.hp > 0) stepBurst(w, e, def.pattern, dt * slowF);
    if (def.pattern && def.fireInterval > 0 && e.y < FIELD_H - 40 && e.hp > 0 && (!def.cable || (e.x > 8 && e.x < FIELD_W - 8))) {
      if (e.tele !== undefined) {
        // announced: the lid is up until the volley flies (plan 06 §4)
        e.tele -= dt * slowF;
        if (e.tele <= 0) {
          e.tele = undefined;
          fireVolley(w, e, def.pattern);
        }
      } else {
        e.fireCd -= dt * slowF * rotFire(w, e);
        if (e.fireCd <= 0) {
          const gap = fireGap(def, w.tune.fire);
          e.fireCd = gap;
          if (def.telegraph) e.tele = def.telegraph;
          else fireVolley(w, e, def.pattern);
          // by turns: the others of its kind wait at least half a gap, so their volleys never come together
          if (def.alternate) for (const o of w.enemies) if (o !== e && o.kind === e.kind && o.hp > 0) o.fireCd = Math.max(o.fireCd, gap / 2);
        }
      }
    }
    if (def.glint && e.hp > 0 && e.y < FIELD_H - 40) stepGlint(w, e, def.glint, fireGap(def, w.tune.fire), dt * slowF);
    // Afterimage: the beam's colour trail keeps hurting for a moment
    if ((e.trail ?? 0) > 0 && e.hp > 0) {
      e.trail! -= dt;
      e.trailAcc = (e.trailAcc ?? 0) + dt;
      while (e.trailAcc >= TRAIL_TICK && e.hp > 0) {
        e.trailAcc -= TRAIL_TICK;
        w.src = 'trail';
        hurt(w, e, TRAIL_DAMAGE * w.stats.damage, false, false);
      }
    }
    if (def.spawnInterval && def.spawns && e.hp > 0 && e.spawnCd !== undefined) {
      e.spawnCd -= dt * slowF;
      if (e.spawnCd <= 0) {
        e.spawnCd = def.spawnInterval;
        born.push(makeEnemy(def.spawns, e.x, e.y - e.r));
      }
    }
  }
  // what enemies spit, fling or leave behind never appears in or right next to the cloud
  w.enemies.push(...born.filter((b) => !nearCloud(w, b)));
  // the mid-boss between waves 3 and 4 (plan 12): it arrives, moves and attacks
  if (w.midState === 'pending' || w.midState === 'active' || w.midFx.length > 0) {
    stepMid(w, dt);
    midFell(w);
  }
  if (w.run) stepRun(w, dt);
  stepFoes(w, dt, (x, y) => markBlock(w, x, y));
  const st = w.stats;
  const shotPace = runShotSpeed(w);
  const wallRect = isTornado(w) && lv(w, 'wallCloud') > 0 ? twisterRect(w) : null;
  const red = w.foes.light === 'red';
  const rustFog = isRust(w) && w.special.active > 0;
  for (const es of w.enemyShots) {
    // the smog light's red stops every shot where it is; a dust devil moves the shots it holds itself (plan 15)
    if (es.hold) continue;
    if (red && !es.shape) {
      es.frozen = true;
      continue;
    }
    // Haze: enemy shots close to the cloud slow down
    const slip = lv(w, 'slipstream') > 0 && es.y > w.player.y && Math.abs(es.x - w.player.x) <= st.shelfWidth / 2 ? SLIPSTREAM : 1;
    // Wall Cloud: shots inside the tornado's funnel are slowed
    const wall = wallRect && inRect(wallRect, es.x, es.y, es.r) ? WALL_CLOUD_SLOW : 1;
    // Rostwolke: rusted shots fly slower, Rostnebel slows every shot; the two do not multiply (no crawling shots)
    const rusty = Math.min(es.slow ?? 1, rustFog ? RUST_FOG_SLOW : 1);
    const f = rusty * wall * slip * (st.haze < 1 && (es.x - w.player.x) ** 2 + (es.y - w.player.y) ** 2 <= HAZE_RANGE ** 2 ? st.haze : 1) * (blizzard(w) ? BLIZZARD_SLOW : 1) * shotPace;
    es.x += es.vx * dt * f;
    es.x += windNow(w) * dt;
    es.y += es.vy * dt * f;
    // a gust of the Smoke Dragon flies in a sideways wave
    if (es.wave) {
      es.wave.t += dt * f;
      es.x += Math.cos(es.wave.t * es.wave.freq) * es.wave.amp * dt * f;
    }
    // a spark of the Light Eater rises, slows, falls back and burns out; poison mist fades
    if (es.grav) es.vy += es.grav * dt * f;
    if (es.life !== undefined) {
      es.life -= dt;
      if (es.life <= 0) es.r = 0;
    }
  }
  // the last enemy of a section is down: every coin still out flies to the cloud, then the section ends at once
  if (w.status === 'playing' && sectionDone(w)) for (const c of w.coinDrops) c.caught = true;
  stepCoins(w, dt);
  for (const b of w.blasts) b.life -= dt;
  w.blasts = w.blasts.filter((b) => b.life > 0);
  for (const f of w.hitFx) f.life -= dt;
  w.hitFx = w.hitFx.filter((f) => f.life > 0);
  for (const b of w.bloomFx) b.life -= dt;
  w.bloomFx = w.bloomFx.filter((b) => b.life > 0);

  if (isAcid(w) || lv(w, 'acidShower') > 0) fadeRot(w, dt);
  if (isAcid(w)) stepAcid(w, dt);
  if (isRust(w) || lv(w, 'rustShower') > 0) stepRust(w, dt);
  for (const p of w.splashes) p.life -= dt;
  if (w.splashes.length) w.splashes = w.splashes.filter((p) => p.life > 0);
  for (const p of w.bursts) p.life -= dt;
  if (w.bursts.length) w.bursts = w.bursts.filter((p) => p.life > 0);
  // Quench: drops put out soot balls (not bottle caps), one per charge of the tank; the tank refills over time
  if (st.quench > 0) {
    w.tank = Math.min(st.quench, (w.tank ?? st.quench) + dt / st.quenchRefill);
    for (const sh of w.shots) {
      if (sh.r <= 0 || !isDrop(sh) || w.tank < 1) continue;
      for (const es of w.enemyShots) {
        if (es.r <= 0 || es.cap || w.tank < 1) continue;
        const rr = sh.r + es.r;
        if ((sh.x - es.x) ** 2 + (sh.y - es.y) ** 2 > rr * rr) continue;
        es.r = -1;
        w.tank -= 1;
        if ((sh.pierce ?? 0) > 0) sh.pierce!--;
        else {
          sh.r = -1;
          break;
        }
      }
    }
  }

  // Prairie: shots that fly into a dust front are caught there and wash a hole (plan 11 §3)
  const caught = catchShots(w, w.shots);
  if (w.log && caught.length) logMisses(w, caught);
  viaShot = true;
  // Shots against enemies; enemies can only be hit once they are (partly) inside the field.
  for (const sh of w.shots) {
    if (sh.r <= 0) continue;
    for (const e of w.enemies) {
      if (e.hp <= 0 || e.y - e.r >= FIELD_H || sh.hit?.has(e) || ENEMY_DEFS[e.kind].moth) continue;
      const rr = sh.r + e.r;
      if ((sh.x - e.x) ** 2 + (sh.y - e.y) ** 2 <= rr * rr) {
        w.src = sh.src ?? sh.kind ?? 'drop';
        // the shot wets before it hits, so Freezing Rain can freeze on the same hit
        if (sh.wet) e.nass = NASS_TIME;
        const wasGust = (e.gust ?? 0) > 0;
        let dmg = sh.dmg ?? BASE_DAMAGE;
        // a hard-only enemy may throw the shot back, soak it up or be doused by it (plan 15)
        const share = ENEMY_DEFS[e.kind].hard || e.burn ? foeShot(w, sh, e) : 1;
        if (share <= 0) {
          markBlock(w, sh.x, sh.y);
          if ((sh.pierce ?? 0) > 0 && !e.burn) {
            sh.pierce!--;
            sh.hit?.add(e);
            continue;
          }
          sh.r = -1;
          break;
        }
        dmg *= share;
        const close = Math.hypot(e.x - w.player.x, e.y - w.player.y) - e.r <= LOW_PASS.reach;
        // Steinschlag: a stone that hits nearby passes one enemy more; Grundböe: who is hit nearby aims badly
        if (close && sh.kind === 'hail' && !sh.near && synergy(w, 'rockfall')) {
          sh.near = true;
          sh.pierce = (sh.pierce ?? 0) + 1;
        }
        if (close && sh.kind === 'gust' && synergy(w, 'groundGust')) e.wildTill = w.time + GROUND_GUST;
        e.tinted = isRust(w) && (sh.rust ?? 0) > 0;
        // Black Ice: chilled enemies take more from hail; Diamond Dust: flakes in the curtain hit twice as hard
        if (sh.kind === 'hail' && (e.chill ?? 0) > 0 && synergy(w, 'blackIce')) dmg *= CHILL_BONUS;
        if (sh.kind === 'flake' && e.inCurtain && synergy(w, 'diamondDust')) dmg *= DIAMOND_DUST_BONUS;
        hurt(w, e, dmg, false, true, shotUnit(sh), sh.kind === 'hail' || (sh.pierce ?? 0) > 0 || (sh.kind === undefined && (sh.hit?.size ?? 0) > 0));
        onHit(w, sh, e);
        // Blutflocken lay Schliff (Rote Lawine: two stacks); Saharaschnee: so do the snowflakes
        if (sh.kind === 'bflake' || (sh.kind === 'flake' && synergy(w, 'saharaSnow'))) addScour(w, e, sh.scours ?? (sh.kind === 'bflake' && w.special.active > 0 ? 2 : 1));
        extraHit(w, sh, e);
        // Korrosion: rust drops corrode
        if (sh.kind === 'rust' && synergy(w, 'corrosion')) addRot(w, e, 1);
        // Ätzperlen lay Zersetzt; Säureschauer: so does the drop, on everything its burst reaches
        if (sh.bead) addRot(w, e, rotHit(w, e));
        if (sh.kind === 'acid') acidBurst(w, sh, e);
        // Trockenschauer: the drop chills what it passes
        if (sh.kind === 'dry') e.chill = Math.max(e.chill ?? 0, CHILL_TIME);
        // Ätzhagel: a hailstone bursts on a corroded enemy and spreads the acid
        if (sh.kind === 'hail' && (e.rot ?? 0) > 0 && synergy(w, 'causticHail')) causticBurst(w, e);
        if ((sh.rust ?? 0) > 0) rustHit(w, sh, e, dmg);
        // a gust of the gust cloud pushes small enemies back (Verweht); Gale Warning lets them crash into others
        if (sh.kind === 'gust' && e.hp > 0 && e.r <= RING_SMALL && !ENEMY_DEFS[e.kind].hard) {
          // Driving Rain: wet enemies fly further
          if (!e.gust && !anchored(e)) e.y += 16 * ((e.nass ?? 0) > 0 && synergy(w, 'drivingRain') ? DRIVING_RAIN_PUSH : 1);
          e.gust = GUST_TIME;
          if (lv(w, 'galeWarning') > 0) e.gale = true;
        }
        // Hail Gale: a hailstone that pushed an enemy sends it into the next one
        if (sh.kind === 'hail' && e.hp > 0 && !wasGust && (e.gust ?? 0) > 0 && synergy(w, 'hailGale')) e.gale = true;
        // Squall: a drop that pushed an enemy back scatters into droplets towards its neighbours
        if (sh.kind === undefined && !sh.src && !wasGust && (e.gust ?? 0) > 0 && synergy(w, 'squall')) squall(w, sh, e);
        // Virga: every enemy passed costs a big drop part of the way it has left
        if (sh.salvo && sh.virga !== undefined && counts(e)) {
          sh.virga = sh.y + Math.max(0, sh.virga - sh.y) * VIRGA_HIT_KEEP;
          sh.salvo.hits = (sh.salvo.hits ?? 0) + 1;
        }
        if ((sh.pierce ?? 0) > 0) {
          sh.pierce!--;
          sh.hit?.add(e);
          // Ice Core: every enemy passed makes the hailstone hit harder
          if (sh.kind === 'hail' && lv(w, 'iceCore') > 0) sh.dmg = (sh.dmg ?? 0) * ICE_CORE_BONUS;
          // Soaked Through: a drop that passed an enemy goes on weaker
          if (sh.kind === undefined) sh.dmg = (sh.dmg ?? 0) * PIERCE_KEEP;
          continue;
        }
        sh.r = -1; // consumed
        break;
      }
    }
  }

  // Shots against the boss: see bossZones (all zones share the stack's hit points).
  if (w.boss) {
    const core = w.boss.core;
    const zones = bossZones(w.boss);
    const lid = bossLid(w.boss);
    for (const sh of w.shots) {
      if (sh.r <= 0 || sh.hit?.has(core)) continue;
      // phase 2: the lid stops shots without damage
      if (lid && (sh.x - lid.x) ** 2 + (sh.y - lid.y) ** 2 <= (sh.r + lid.r) ** 2) {
        markBlock(w, sh.x, sh.y);
        sh.r = -1;
        continue;
      }
      const zone = zones.find((z) => (sh.x - z.x) ** 2 + (sh.y - z.y) ** 2 <= (sh.r + z.r) ** 2);
      if (!zone) continue;
      w.src = sh.src ?? sh.kind ?? 'drop';
      hitZone(w, zone, rollDamage(sh.dmg ?? BASE_DAMAGE, w.rand, shotUnit(sh)));
      if (sh.bead || sh.kind === 'acid' || (sh.kind === 'rust' && synergy(w, 'corrosion'))) {
        addBossRot(w, sh.kind === 'acid' ? ACID_SHOWER.stacks : 1);
        w.bossRotAt = { x: zone.x, y: zone.y };
      }
      if ((sh.pierce ?? 0) > 0) {
        sh.pierce!--;
        sh.hit?.add(core);
      } else sh.r = -1;
    }
    viaShot = false;
    stepBoss(w, (w.hard ? dt * HARD.bossPace : dt) * (w.run?.pace ?? 1));
  }
  viaShot = false;

  // One hit ends the run (not during the grace after a card pick), unless Cloud Cover takes it. Nothing hurts once the
  // boss or mid-boss has fallen: it collapses for COLLAPSE_TIME, and the Clear-Cutter's flame used to linger and end a won run
  // (owner's report, 2026-12-20, world tour).
  const bossDown = (!!w.boss && w.boss.core.hp <= 0) || (!!w.mid && w.mid.e.hp <= 0);
  if (w.invulnerable <= 0 && !bossDown) {
    for (const e of w.enemies) {
      if (e.hp <= 0 || ENEMY_DEFS[e.kind].flower) continue; // flowers are harmless: the cloud floats over them
      if (hitsPlayer(w, e.x, e.y, e.r)) {
        struck(w, `contact:${e.kind}`);
        break;
      }
    }
    for (const es of w.enemyShots) {
      if (es.r <= 0) continue;
      if (hitsPlayer(w, es.x, es.y, es.r)) {
        struck(w, `shot:${es.from ?? (w.boss ? 'boss' : '?')}`, es);
      }
    }
    for (const h of bossHazards(w.boss)) {
      if (hitsPlayer(w, h.x, h.y, h.r)) {
        struck(w, `boss:${w.boss!.kind}`);
      }
    }
    // the Clear-Cutter's flame cone
    if (w.boss?.cut && w.boss.core.hp > 0 && inFlame(w.boss, w.player.x, w.player.y, Math.max(0, w.player.r - SWEEP_PAD))) {
      struck(w, 'boss:cutter:flame');
    }
    // the Garbage Maelstrom's rising oil rings
    if (w.boss?.mael && w.boss.core.hp > 0 && inOil(w.boss, w.player.x, w.player.y, Math.max(0, w.player.r - SWEEP_PAD))) {
      struck(w, 'boss:maelstrom:oil');
    }
    // a glass shard's burning focus
    for (const e of w.enemies) {
      const g = e.glint;
      if (g?.burning && e.hp > 0 && hitsPlayer(w, g.x, g.y, ENEMY_DEFS[e.kind].glint!.focusR)) {
        struck(w, `glint:${e.kind}`);
      }
    }
    // a mid-boss's lines: lasers, fishing lines
    if (w.midFx.length > 0 && midFxHits(w, (x, y, r) => hitsPlayer(w, x, y, r))) struck(w, `mid:${w.mid?.kind ?? '?'}`);
    // the hard-only enemies' vines, quake rings and carts (plan 15)
    const foe = foeHits(w, (x, y, r) => hitsPlayer(w, x, y, r));
    if (foe) struck(w, foe);
  }

  const inField = (s: Shot) => s.y > -10 && s.y < FIELD_H + 10 && s.x > -10 && s.x < FIELD_W + 10;
  w.enemyShots = w.enemyShots.filter((s) => s.r > 0 && inField(s));
  if (w.log) {
    logMisses(w, w.shots.filter((s) => s.r > 0 && !inField(s)));
    logEnemies(w);
    logGone(w);
  }
  w.shots = w.shots.filter((s) => s.r > 0 && inField(s));
  // Reine Luft: an enemy of the waves gone without a kill (flowers, animals and moths are saved or harmless; the
  // hard-only enemies are left out, some of them shrug off whole kinds of shots, and so are charges and fires that go off
  // on their own after a second or two, and thrown lumps; the boss and mid-boss fights never count)
  if (!w.boss && !w.midWave) {
    for (const e of w.enemies) {
      if (e.end || (e.hp > 0 && e.y > -e.r - 10 && e.x > -60 && e.x < FIELD_W + 60)) continue;
      const def = ENEMY_DEFS[e.kind];
      if (!def.flower && !def.moth && !def.hard && !def.fuse && !def.ballistic && !ANIMALS.includes(e.kind)) w.missed++;
    }
  }
  w.enemies = w.enemies.filter((e) => e.hp > 0 && e.y > -e.r - 10 && e.x > -60 && e.x < FIELD_W + 60);
  stepMark(w);
  for (const f of w.shatters) f.life -= dt;
  w.shatters = w.shatters.filter((f) => f.life > 0);

  // A section ends once its time is up and every enemy is gone (defeated or flown off), so the card
  // pick never cuts off enemies on screen.
  if (w.status === 'playing' && sectionDone(w) && w.coinDrops.length === 0) {
    w.status = 'cleared';
    if (w.rockTime >= ROCK_TIME) w.rock = true;
  }
  if (w.log && w.status !== 'playing') logSectionEnd(w);
}
