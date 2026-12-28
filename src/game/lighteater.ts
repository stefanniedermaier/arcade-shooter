import { ENEMY_SHOT_SCALE } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import { fan, shoot } from './shots';
import type { Boss, BossPart, BossZone, World } from './sim';

/**
 * The Light Eater (plan 08 §7, three phases of its own after the owner's draft of 2026-12-12): a billboard on a
 * pole with two lattice arms that carry floodlight boxes. Phase 1: the lit arms sweep searchlight beams and fire
 * aimed bursts while the cloud is seen. At half its hit points an arm breaks: its lamps shatter, the beam goes out,
 * the box hangs from its cable and the torn cable sprays sparks; it stays a target. Phase 2 starts once both arms
 * are broken, phase 3 once both have fallen off; then the billboard's glass breaks and it is the last target.
 * The billboard announces its own attacks on the screen in every phase. As with the other bosses the plan's 40
 * hits per zone were a placeholder: 4000 (×10) each, to be settled in playtests.
 */
export const ZONE_HP = 4000;
export const LIGHT_EATER_HP = 3 * ZONE_HP;
export const LIGHT_EATER_MARKS = [2 / 3, 1 / 3];
export const SCREEN = { x: FIELD_W / 2, y: 505, r: 32 };
export const WING_Y = 470;
export const WING_DX = 135;
/** Stars that appear above the screen when it goes dark, and above an arm when it breaks and again when it falls. */
export const STARS_PER_ZONE = 6;
export const STARS_PER_STAGE = 3;
/** An arm breaks at this many hit points left (half of its zone). */
export const BREAK_HP = ZONE_HP / 2;
/** Where a broken arm's box hangs and where its torn cable ends, from the lit box's place (left arm; mirrored). */
export const HANG = { dx: 8, dy: 34 };
export const CABLE_END = { dx: 24, dy: 4 };
/** Spark fountain of a broken arm: every SPARK_GAP s, the cable end flashes SPARK_WARN s before; SPARKS sparks in a
 * fan of ±SPARK_ARC around straight up, SPARK_SPEED fast, pulled back by SPARK_GRAVITY, gone after SPARK_LIFE s. */
export const SPARK_GAP = 1.6;
export const SPARK_WARN = 0.4;
export const SPARKS = 6;
export const SPARK_ARC = (35 * Math.PI) / 180;
/** Since 2026-12-14 they fly clearly farther (owner): up to about 320 units high and well out to the sides (was 70–120
 * fast for 2.5 s: up to about 175 units, the lower half of the field only). */
export const SPARK_SPEED: [number, number] = [95, 160];
export const SPARK_GRAVITY = 40;
export const SPARK_LIFE = 3.6;
export const BEAM_HALF = 0.13;

export type LightId = 'wingL' | 'wingR' | 'screen';
export type Preview = 'fan' | 'ring' | 'curtain';
export interface LightPart extends BossPart {
  id: LightId;
  /** Already counted as dark (its stars are lit). */
  dark: boolean;
  /** Arms only: the lamps are broken (stars for it already lit). */
  broken?: boolean;
}
export interface LightEaterState {
  parts: LightPart[];
  cd: number;
  /** The announced attack, shown on the screen, and the seconds until it comes. */
  preview: { attack: Preview; left: number } | null;
  turn: number;
  /** Seconds to the next burst of each wing. */
  wingCd: [number, number];
  gaps: [number, number];
  /** Seconds to the next spark fountain of each broken arm. */
  sparkCd: [number, number];
  /** Phase 3: seconds to the next bundle of sparks from a torn cable, and whose turn it is. */
  cable: { cd: number; side: 0 | 1 };
}

/** Seconds a preview is shown (shorter from phase 2 on), and between screen attacks per phase. */
export const PREVIEW_TIME = [1, 0.8, 0.7];
export const SCREEN_GAP = [4, 3, 1.4];
/**
 * Phase 3 since 2026-12-28 (owner: too harmless; the screen was alone, every 1.8 s): the screen attacks sooner and the torn cables of the
 * fallen arms take turns shooting a bundle of 3 sparks at the cloud, announced by a flash (`SPARK_WARN`).
 */
export const SCREEN_GAP_HARD = 1.1;
export const CABLE_GAP = { normal: 2.6, hard: 1.5 };
export const CABLE_SPEED = 95;
export const WING_GAP = 2.2;

export function createLightEater(): Boss {
  const parts: LightPart[] = [
    { id: 'wingL', x: FIELD_W / 2 - WING_DX, y: WING_Y, r: 26, hp: ZONE_HP, maxHp: ZONE_HP, dark: false },
    { id: 'wingR', x: FIELD_W / 2 + WING_DX, y: WING_Y, r: 26, hp: ZONE_HP, maxHp: ZONE_HP, dark: false },
    { id: 'screen', x: SCREEN.x, y: SCREEN.y, r: SCREEN.r, hp: ZONE_HP, maxHp: ZONE_HP, dark: false },
  ];
  const core: BossPart = { x: FIELD_W / 2, y: SCREEN.y, r: SCREEN.r, hp: LIGHT_EATER_HP, maxHp: LIGHT_EATER_HP };
  return {
    kind: 'lighteater', x: FIELD_W / 2, t: 0, phase: 0, core, pipesOut: false, drones: [], fanCd: 0, pipeCd: 0, pipeTurn: 0, wallCd: 0, wallGap: 0, spiralCd: 0, spiralAngle: 0, round: 0, roundT: 0,
    lite: { parts, cd: 2, preview: null, turn: 0, wingCd: [1.5, 2.6], gaps: [100, 260], sparkCd: [SPARK_GAP, SPARK_GAP * 1.5], cable: { cd: 1.5, side: 0 } },
  };
}

export const lightPart = (b: Boss, id: LightId): LightPart => b.lite!.parts.find((p) => p.id === id)!;
export const wingsDark = (b: Boss) => (lightPart(b, 'wingL').hp <= 0 ? 1 : 0) + (lightPart(b, 'wingR').hp <= 0 ? 1 : 0);
/** An arm whose lamps are out: below half its hit points. */
export const armBroken = (p: LightPart) => p.hp <= BREAK_HP;
export const armsBroken = (b: Boss) => (armBroken(lightPart(b, 'wingL')) ? 1 : 0) + (armBroken(lightPart(b, 'wingR')) ? 1 : 0);
/** Phase 0 while an arm still shines, 1 once both are broken, 2 once both have fallen. */
export const lightPhase = (b: Boss) => (wingsDark(b) === 2 ? 2 : armsBroken(b) === 2 ? 1 : 0);
/** Where the torn cable of an arm ends (the sparks come from here). */
export function cableEnd(id: 'wingL' | 'wingR'): { x: number; y: number } {
  const side = id === 'wingL' ? 1 : -1;
  return { x: FIELD_W / 2 - side * WING_DX + side * CABLE_END.dx, y: WING_Y + CABLE_END.dy };
}
/** The screen can only be hurt once both wings are dark. */
export const screenLocked = (b: Boss) => wingsDark(b) < 2;

export function syncLightEater(b: Boss): void {
  b.core.hp = b.lite!.parts.reduce((sum, p) => sum + Math.max(0, p.hp), 0);
}

export function lightEaterZones(b: Boss): BossZone[] {
  const locked = screenLocked(b);
  return b.lite!.parts.filter((p) => p.hp > 0 && (p.id !== 'screen' || !locked)).map((p) => ({ x: p.x, y: p.y, r: p.r, part: p }));
}

/** The protected glass of the screen: it stops shots while a wing is still lit. */
export function lightEaterGlass(b: Boss): { x: number; y: number; r: number } | null {
  const s = lightPart(b, 'screen');
  return s.hp > 0 && screenLocked(b) ? { x: s.x, y: s.y, r: s.r + 2 } : null;
}

/** The beams of the arms that are still lit: they cross each other, mirrored. */
export function lightEaterBeams(b: Boss): { x: number; y: number; angle: number; half: number }[] {
  const out: { x: number; y: number; angle: number; half: number }[] = [];
  const sway = Math.sin(b.t * 0.8) * 0.5;
  for (const [id, side] of [['wingL', 1], ['wingR', -1]] as const) {
    const p = lightPart(b, id);
    if (!armBroken(p)) out.push({ x: p.x, y: p.y, angle: -Math.PI / 2 + side * (0.45 + sway), half: BEAM_HALF });
  }
  return out;
}

export function setLightEaterHealth(b: Boss, share: number): void {
  for (const p of b.lite!.parts) p.hp = p.maxHp * share;
  syncLightEater(b);
  for (const p of b.lite!.parts) if (p.id !== 'screen' && armBroken(p)) hang(p);
}

/** A broken arm's box drops onto its cable: the target moves with it. */
function hang(p: LightPart): void {
  const side = p.id === 'wingL' ? 1 : -1;
  p.x = FIELD_W / 2 - side * WING_DX + side * HANG.dx;
  p.y = WING_Y + HANG.dy;
}

/** A fan of sparks from the torn cable: up, spread, pulled back down, burning out. */
function sparks(w: World, x: number, y: number): void {
  for (let i = 0; i < SPARKS; i++) {
    const a = -Math.PI / 2 + (i / (SPARKS - 1) - 0.5) * 2 * SPARK_ARC + (w.rand() - 0.5) * 0.12;
    const v = (SPARK_SPEED[0] + w.rand() * (SPARK_SPEED[1] - SPARK_SPEED[0])) * w.stats.enemyShotSpeed;
    w.enemyShots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4 * ENEMY_SHOT_SCALE, shape: 'spark', grav: SPARK_GRAVITY, life: SPARK_LIFE });
  }
}

/** Three sparks from a torn cable straight at the cloud. */
function cableSparks(w: World, from: { x: number; y: number }): void {
  const base = Math.atan2(w.player.y - from.y, w.player.x - from.x);
  const v = CABLE_SPEED * w.stats.enemyShotSpeed;
  for (let i = -1; i <= 1; i++) {
    const a = base + i * 0.18;
    w.enemyShots.push({ x: from.x, y: from.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4 * ENEMY_SHOT_SCALE, shape: 'spark' });
  }
}

function attack(w: World, b: Boss, a: Preview): void {
  const s = lightPart(b, 'screen');
  if (a === 'fan') fan(w, s.x, s.y - 34, Math.atan2(w.player.y - s.y, w.player.x - s.x), 5, 1.2, 95);
  else if (a === 'ring') {
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + b.lite!.turn * 0.15;
      if (Math.sin(ang) < 0.1) shoot(w, s.x, s.y - 20, ang, 55);
    }
  } else {
    const l = b.lite!;
    l.gaps = [Math.min(150, Math.max(50, l.gaps[0] + (w.rand() - 0.5) * 100)), Math.min(310, Math.max(210, l.gaps[1] + (w.rand() - 0.5) * 100))];
    const v = 50 * w.stats.enemyShotSpeed;
    for (let x = 10; x <= FIELD_W - 10; x += 22) {
      if (l.gaps.some((g) => Math.abs(x - g) < 40)) continue;
      w.enemyShots.push({ x, y: FIELD_H - 20, vx: 0, vy: -v, r: 6 * ENEMY_SHOT_SCALE });
    }
  }
}

/**
 * Phase 1: the lit arms sweep their beams and fire aimed bursts of 3 while the cloud is seen; the screen fires a
 * simple fan every 4 s. A broken arm sprays a fan of sparks every 1.6 s instead. Phase 2 (both arms broken): the
 * screen's previews are quicker and fan, ring and curtain alternate. Phase 3 (both arms fallen): the screen attacks
 * faster still, and the torn cables take turns shooting sparks at the cloud.
 */
export function stepLightEater(w: World, b: Boss, dt: number): void {
  const l = b.lite!;
  syncLightEater(b);
  b.phase = lightPhase(b);
  // every arm that breaks, every arm that falls and the screen going dark make a group of stars appear above it
  for (const p of l.parts) {
    if (p.id !== 'screen' && armBroken(p) && !p.broken) {
      p.broken = true;
      hang(p);
      w.lit += STARS_PER_STAGE;
    }
    if (p.hp <= 0 && !p.dark) {
      p.dark = true;
      w.lit += p.id === 'screen' ? STARS_PER_ZONE : STARS_PER_STAGE;
    }
  }
  const wings = [lightPart(b, 'wingL'), lightPart(b, 'wingR')];
  wings.forEach((p, i) => {
    if (p.hp <= 0) return;
    if (armBroken(p)) {
      l.sparkCd[i] -= dt;
      if (l.sparkCd[i] <= 0) {
        l.sparkCd[i] = SPARK_GAP;
        const c = cableEnd(p.id as 'wingL' | 'wingR');
        sparks(w, c.x, c.y);
      }
      return;
    }
    l.wingCd[i] -= dt;
    if (l.wingCd[i] <= 0) {
      if (w.seen) {
        l.wingCd[i] = WING_GAP;
        fan(w, p.x, p.y - 30, Math.atan2(w.player.y - p.y, w.player.x - p.x), 3, 0.3, 100);
      } else l.wingCd[i] = 0.3; // waits for the beam to find the cloud
    }
  });
  if (b.phase === 2 && lightPart(b, 'screen').hp > 0 && (l.cable.cd -= dt) <= 0) {
    cableSparks(w, cableEnd(l.cable.side === 0 ? 'wingL' : 'wingR'));
    l.cable = { cd: w.hard ? CABLE_GAP.hard : CABLE_GAP.normal, side: l.cable.side === 0 ? 1 : 0 };
  }
  if (l.preview) {
    l.preview.left -= dt;
    if (l.preview.left <= 0) {
      attack(w, b, l.preview.attack);
      l.preview = null;
      l.cd = b.phase === 2 && w.hard ? SCREEN_GAP_HARD : SCREEN_GAP[b.phase];
    }
    return;
  }
  l.cd -= dt;
  if (l.cd <= 0) {
    const order: Preview[] = b.phase === 0 ? ['fan'] : ['fan', 'ring', 'curtain'];
    l.preview = { attack: order[l.turn % order.length], left: PREVIEW_TIME[b.phase] };
    l.turn++;
  }
}
