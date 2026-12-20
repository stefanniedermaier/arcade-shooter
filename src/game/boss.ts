import type { CampaignId } from './campaigns';
import { CUTTER_MARKS, hurtCutterPart, type CutterPart, cutterHazards, cutterShield, cutterZones, createCutter, setCutterHealth, stepCutter, syncCutter } from './cutter';
import { LIGHT_EATER_MARKS, createLightEater, lightEaterBeams, lightEaterGlass, lightEaterZones, setLightEaterHealth, stepLightEater, syncLightEater } from './lighteater';
import { COMBINE_MARKS, combineLid, combineZones, createCombine, setCombineHealth, stepCombine, syncCombine } from './combine';
import { EXCAVATOR_MARKS, createExcavator, excavatorScreen, excavatorZones, setExcavatorHealth, stepExcavator, syncExcavator } from './excavator';
import { createMaelstrom, MAELSTROM_MARKS, maelstromVeil, maelstromZones, setMaelstromHealth, stepMaelstrom, syncMaelstrom } from './maelstrom';
import { DRAGON_MARKS, createDragon, dragonDamage, dragonVeil, dragonZones, setDragonHealth, stepDragon, syncDragon } from './dragon';
import { ENEMY_DEFS, shotRadius } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import { fan, shoot } from './shots';
import { WIN_BONUS, bloom } from './spawn';
import type { Boss, BossPart, BossZone, Enemy, World } from './sim';

export { CUTTER_MARKS };

/**
 * The Factory Stack as in the approved sketch (design/sketches/sketches-v3.html, "Boss: Fabrikschlot"):
 * one tall stack rising from the bottom edge with a side pipe on each side. Coordinates follow the
 * sketch: sketch x 200 is the stack's centre, sketch y + 340 is the field y.
 */
/**
 * Hit points of the stack per phase (one health bar for all). Phase 1 was raised to three times the
 * others after a playtest on 2026-12-04, where it lasted only 9 s, and halved again on 2026-12-08.
 */
export const PHASE_HP = [6000, 4000, 4000];
export const BOSS_HP = PHASE_HP[0] + PHASE_HP[1] + PHASE_HP[2];
/**
 * Health fractions at which phase 2 (Überdruck) and phase 3 (Kernschmelze) start. Phase 2's share is
 * split evenly between the two pipe drones; the stack itself is lidded then.
 */
export const PHASE_AT = [(PHASE_HP[1] + PHASE_HP[2]) / BOSS_HP, PHASE_HP[2] / BOSS_HP];
/** The glowing opening at the top of the stack: the weak point. */
export const OPENING_Y = FIELD_H - 218;
export const OPENING_R = 30;
/** Phase 3: the glow spreads over the whole stack, these circles along the tower can be hit too. */
export const BODY_ZONES: [number, number][] = [[OPENING_Y + 46, 34], [OPENING_Y + 90, 38], [OPENING_Y + 134, 42]];
/** Side pipes: mouth offset from the stack's centre. */
export const PIPE_DX = 120;
export const PIPE_Y = FIELD_H - 186;
/** Phase 1: hit zones of each side pipe, as offsets from its mouth (dy, r). */
export const PIPE_ZONES: [number, number][] = [[0, 18], [40, 12], [74, 12]];
/** Seconds the stack takes to collapse after it falls, before the run is won (plan 03 §4). */
export const COLLAPSE_TIME = 2;
/** Phase 3 spiral: seconds per round, pause between rounds, and the speed-up per round. */
const SPIRAL_ROUND = 4;
const SPIRAL_PAUSE = 1.2;
const SPIRAL_SPEEDUP = 0.9;
/** Phase 3 (owner, 2026-12-15: it needed more and harder attacks): besides the spirals, aimed embers – a fan of
 * EMBER_N at the cloud every EMBER_EVERY s (EMBER_EVERY_LATE from round 3 on) – and in each breather between rounds
 * a burst of BURST_N soot balls upwards with lanes between them. */
const EMBER_EVERY = 1.9;
const EMBER_EVERY_LATE = 1.4;
const EMBER_N = 3;
const EMBER_SPREAD = 0.2;
const EMBER_SPEED = 105;
const BURST_N = 9;

/** The boss of a campaign: the Factory Stack (City) or the Clear-Cutter (Forest). */
export function createBoss(campaign: CampaignId = 'city'): Boss {
  if (campaign === 'forest') return createCutter();
  if (campaign === 'mountains') return createDragon();
  if (campaign === 'ocean') return createMaelstrom();
  if (campaign === 'mine') return createExcavator();
  if (campaign === 'night') return createLightEater();
  if (campaign === 'prairie') return createCombine();
  const core: BossPart = { x: FIELD_W / 2, y: OPENING_Y, r: OPENING_R, hp: BOSS_HP, maxHp: BOSS_HP };
  return { kind: 'stack', x: FIELD_W / 2, t: 0, phase: 0, core, pipesOut: false, drones: [], fanCd: 1.2, pipeCd: 2, pipeTurn: 0, wallCd: 1.5, wallGap: 0, spiralCd: 0, spiralAngle: -Math.PI / 2, round: 0, roundT: 0 };
}

/** Remaining hit points of the stack as a fraction (for the health bar). */
export function bossHealth(b: Boss): number {
  return Math.max(0, b.core.hp) / b.core.maxHp;
}

/**
 * Where the boss can be hit; all zones share the stack's hit points. Phase 1: the opening and both side
 * pipes. Phase 2: nothing (the stack is lidded, the drones carry the damage). Phase 3: the opening and
 * the whole glowing stack.
 */
export function bossZones(b: Boss): BossZone[] {
  if (b.kind === 'cutter') return b.core.hp > 0 ? cutterZones(b) : [];
  if (b.kind === 'dragon') return b.core.hp > 0 ? dragonZones(b) : [];
  if (b.kind === 'maelstrom') return b.core.hp > 0 ? maelstromZones(b) : [];
  if (b.kind === 'excavator') return b.core.hp > 0 ? excavatorZones(b) : [];
  if (b.kind === 'lighteater') return b.core.hp > 0 ? lightEaterZones(b) : [];
  if (b.kind === 'combine') return b.core.hp > 0 ? combineZones(b) : [];
  if (b.core.hp <= 0 || b.phase === 1) return [];
  const zones = [{ x: b.x, y: OPENING_Y, r: OPENING_R }];
  if (b.phase === 0) for (const side of [-1, 1]) for (const [dy, r] of PIPE_ZONES) zones.push({ x: b.x + side * PIPE_DX, y: PIPE_Y + dy, r });
  if (b.phase >= 2) for (const [y, r] of BODY_ZONES) zones.push({ x: b.x, y, r });
  return zones;
}

/** Phase 2: the lid on the opening; shots that hit it are stopped without doing damage. */
export function bossLid(b: Boss): { x: number; y: number; r: number } | null {
  if (b.kind === 'cutter') return cutterShield(b);
  if (b.kind === 'dragon') return dragonVeil(b);
  if (b.kind === 'maelstrom') return maelstromVeil(b);
  if (b.kind === 'excavator') return excavatorScreen(b);
  if (b.kind === 'lighteater') return lightEaterGlass(b);
  if (b.kind === 'combine') return b.core.hp > 0 ? combineLid(b) : null;
  return b.core.hp > 0 && b.phase === 1 ? { x: b.x, y: OPENING_Y, r: OPENING_R } : null;
}

/** A hit on a boss zone: parts of the Clear-Cutter have their own hit points, everything else shares the core's. */
export function damageBoss(b: Boss, zone: BossZone, dmg: number): void {
  if (zone.part) {
    if (b.kind === 'cutter') {
      hurtCutterPart(b, zone.part as CutterPart, dmg);
      return;
    }
    zone.part.hp -= b.kind === 'dragon' ? dragonDamage(b, zone.part, dmg) : dmg;
    if (b.kind === 'dragon') syncDragon(b);
    else if (b.kind === 'maelstrom') syncMaelstrom(b);
    else if (b.kind === 'excavator') syncExcavator(b);
    else if (b.kind === 'lighteater') syncLightEater(b);
    else if (b.kind === 'combine') syncCombine(b);
  } else b.core.hp -= dmg;
}

/** Start a boss at a share of its hit points (test aid `?bossHp=`, to reach the later phases). */
export function setBossHealth(b: Boss, share: number): void {
  if (b.kind === 'cutter') {
    setCutterHealth(b, share);
    return;
  }
  if (b.kind === 'dragon') {
    setDragonHealth(b, share);
    return;
  }
  if (b.kind === 'maelstrom') {
    setMaelstromHealth(b, share);
    return;
  }
  if (b.kind === 'excavator') {
    setExcavatorHealth(b, share);
    return;
  }
  if (b.kind === 'lighteater') {
    setLightEaterHealth(b, share);
    return;
  }
  if (b.kind === 'combine') {
    setCombineHealth(b, share);
    return;
  }
  b.core.hp = b.core.maxHp * share;
  // at or below phase 3, skip the drones of phase 2
  if (share <= PHASE_AT[1]) Object.assign(b, { phase: 2, pipesOut: true });
}

/** What hurts the cloud besides shots and enemies: the Clear-Cutter's flying saw blades. */
export const bossHazards = (b: Boss | null): { x: number; y: number; r: number }[] => (b && b.kind === 'cutter' && b.core.hp > 0 ? cutterHazards(b) : []);

/** Where the boss bar shows its marks (the stack's phase 2 and 3, the Clear-Cutter's second and third part). */
export const bossMarks = (b: Boss): number[] => (b.kind === 'cutter' ? CUTTER_MARKS : b.kind === 'dragon' ? DRAGON_MARKS : b.kind === 'maelstrom' ? MAELSTROM_MARKS : b.kind === 'excavator' ? EXCAVATOR_MARKS : b.kind === 'lighteater' ? LIGHT_EATER_MARKS : b.kind === 'combine' ? COMBINE_MARKS : PHASE_AT);

const UP = -Math.PI / 2;

/** The pipes break off and fly on as drones; each carries half of phase 2's share of the stack's health. */
function startPhase2(w: World, b: Boss, phase3At: number): void {
  b.phase = 1;
  b.pipesOut = true;
  // a huge hit in phase 1 never skips the drones: at least half of phase 2 is left for them
  const span = b.core.maxHp * (PHASE_AT[0] - PHASE_AT[1]);
  b.core.hp = Math.max(b.core.hp, phase3At + span / 2);
  const hp = (b.core.hp - phase3At) / 2;
  const def = ENEMY_DEFS.pipeDrone;
  for (const side of [-1, 1]) {
    const x = b.x + side * PIPE_DX;
    // they sway around the pipe's own place (out at the sides, mirrored), so they never block the stack
    const e: Enemy = { kind: 'pipeDrone', x, y: PIPE_Y, baseX: x, hp, r: def.r, age: 0, phase: side > 0 ? Math.PI : 0, fireCd: 1 + (side > 0 ? 1.2 : 0) };
    w.enemies.push(e);
    b.drones.push({ e, last: hp });
  }
}

/**
 * Phase 1 (Qualm): soot balls rise from the stack in fans, the side pipes fire aimed bursts; the
 * opening and the pipes can be hit. Phase 2 (Überdruck): the pipes break off and fly as drones, the
 * stack is lidded and blows smog walls with a gap upwards; damage to the drones comes off its health. Phase 3 (Kernschmelze): the glow spreads over the whole stack (all of it can be
 * hit), spirals of soot balls rise, faster with every round. Every pattern leaves lanes.
 */
export function stepBoss(w: World, dt: number): void {
  const b = w.boss;
  if (!b) return;
  b.t += dt;

  if (b.kind === 'cutter') syncCutter(b);
  if (b.kind === 'dragon') syncDragon(b);
  if (b.kind === 'maelstrom') syncMaelstrom(b);
  if (b.kind === 'excavator') syncExcavator(b);
  if (b.kind === 'lighteater') syncLightEater(b);
  if (b.kind === 'combine') syncCombine(b);
  if (b.core.hp <= 0) {
    // the boss collapses and the sky clears; nothing is left that could hit the cloud. In the forest
    // every flower on screen blooms at once (plan 04 §6) and the rainbow rises.
    if (b.down === undefined) {
      b.down = 0;
      for (const e of w.enemies) if (e.hp > 0 && ENEMY_DEFS[e.kind].flower) bloom(w, e);
    }
    b.down += dt;
    // the Clear-Cutter's flame goes out with it (it used to keep burning through the collapse)
    if (b.cut) b.cut.sweep = null;
    w.enemyShots = [];
    w.enemies = [];
    w.dust = [];
    if (b.down >= COLLAPSE_TIME) {
      w.status = 'won';
      w.score += Math.round(WIN_BONUS * (w.run?.points ?? 1));
    }
    return;
  }
  if (b.kind === 'cutter') {
    stepCutter(w, b, dt);
    return;
  }
  if (b.kind === 'dragon') {
    stepDragon(w, b, dt);
    return;
  }
  if (b.kind === 'maelstrom') {
    stepMaelstrom(w, b, dt);
    return;
  }
  if (b.kind === 'excavator') {
    stepExcavator(w, b, dt);
    return;
  }
  if (b.kind === 'lighteater') {
    stepLightEater(w, b, dt);
    return;
  }
  if (b.kind === 'combine') {
    stepCombine(w, b, dt);
    return;
  }
  const max = b.core.maxHp;
  const phase2At = max * PHASE_AT[0];
  const phase3At = max * PHASE_AT[1];
  if (b.phase === 0 && b.core.hp <= phase2At) startPhase2(w, b, phase3At);
  if (b.phase === 1) {
    // every point a drone loses comes off the stack's health; with both down, phase 3 starts
    for (const d of b.drones) {
      const now = Math.max(0, d.e.hp);
      b.core.hp -= d.last - now;
      d.last = now;
    }
    if (b.drones.every((d) => d.last <= 0)) {
      b.core.hp = Math.min(b.core.hp, phase3At);
      b.phase = 2;
    }
  }
  b.x = FIELD_W / 2 + Math.sin(b.t * 0.45) * 26;
  b.core.x = b.x;
  const top = OPENING_Y - 6;

  if (b.phase === 0) {
    // fans of 7 straight up, shifted every volley so the lanes move
    b.fanCd -= dt;
    if (b.fanCd <= 0) {
      b.fanCd = 2.0;
      fan(w, b.x, top, UP + (b.t % 4 < 2 ? 0.12 : -0.12), 7, 1.5, 78);
    }
    // the side pipes take turns firing aimed bursts of three
    b.pipeCd -= dt;
    if (b.pipeCd <= 0) {
      b.pipeCd = 1.3;
      const side = b.pipeTurn++ % 2 ? 1 : -1;
      const px = b.x + side * PIPE_DX;
      const aim = Math.atan2(w.player.y - PIPE_Y, w.player.x - px);
      fan(w, px, PIPE_Y - 10, aim, 3, 0.28, 95);
    }
    return;
  }

  if (b.phase === 1) {
    // smog walls: a row of soot balls across the field with one gap, the gap wanders
    b.wallCd -= dt;
    if (b.wallCd <= 0) {
      b.wallCd = 2.3;
      const gapW = 74;
      b.wallGap = Math.max(gapW / 2 + 10, Math.min(FIELD_W - gapW / 2 - 10, (b.wallGap || FIELD_W / 2) + (w.rand() - 0.5) * 200));
      const v = 62 * w.stats.enemyShotSpeed;
      for (let x = 10; x <= FIELD_W - 10; x += 22) {
        if (Math.abs(x - b.wallGap) < gapW / 2) continue;
        w.enemyShots.push({ x, y: FIELD_H - 70, vx: 0, vy: -v, r: shotRadius(w.campaign) });
      }
    }
    return;
  }

  // phase 3: spirals in rounds, each round faster than the last
  b.roundT += dt;
  const speedUp = Math.pow(SPIRAL_SPEEDUP, Math.min(b.round, 6));
  if (b.roundT >= SPIRAL_ROUND + SPIRAL_PAUSE) {
    b.roundT = 0;
    b.round++;
  }
  // aimed embers from the opening, all through the phase (in the breathers too)
  b.fanCd -= dt;
  if (b.fanCd <= 0) {
    b.fanCd = b.round >= 3 ? EMBER_EVERY_LATE : EMBER_EVERY;
    fan(w, b.x, top, Math.atan2(w.player.y - top, w.player.x - b.x), EMBER_N, EMBER_SPREAD, EMBER_SPEED);
  }
  if (b.roundT >= SPIRAL_ROUND) {
    // the breather between rounds: one burst upwards, its balls far enough apart to pass between
    if (!b.burst) {
      b.burst = true;
      fan(w, b.x, top, UP, BURST_N, 1.9, 80);
    }
    return;
  }
  b.burst = false;
  b.spiralAngle += dt * 1.1 / speedUp * (b.round % 2 ? -1 : 1);
  b.spiralCd -= dt;
  if (b.spiralCd <= 0) {
    b.spiralCd = 0.2 * speedUp;
    for (let arm = 0; arm < 3; arm++) {
      const a = b.spiralAngle + (arm * Math.PI * 2) / 3;
      // only the upper half rises towards the cloud; the lower half would vanish at once
      if (Math.sin(a) < -0.05) shoot(w, b.x, top, a, 72 / Math.sqrt(speedUp));
    }
  }
}

/** The searchlight beams of a boss (the Light Eater's wings). */
export const bossBeams = (b: Boss) => (b.kind === 'lighteater' && b.core.hp > 0 ? lightEaterBeams(b) : []);
