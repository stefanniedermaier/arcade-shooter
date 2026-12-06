import { ENEMY_SHOT_SCALE } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import { fan, shoot } from './shots';
import type { Boss, BossPart, BossZone, World } from './sim';

/**
 * The Light Eater (plan 08 §7): an LED billboard tower as wide as the field, in the control zone. Two
 * floodlight wings sweep searchlight beams and shoot aimed bursts while the cloud is seen; the central
 * screen shows the next attack as a preview 1 s ahead. The screen's glass is protected (stops shots)
 * until both wings are dark. As with the other bosses the plan's 40 hits per zone were a placeholder:
 * 4000 (×10) each, to be settled in playtests.
 */
export const ZONE_HP = 4000;
export const LIGHT_EATER_HP = 3 * ZONE_HP;
export const LIGHT_EATER_MARKS = [2 / 3, 1 / 3];
export const SCREEN = { x: FIELD_W / 2, y: 505, r: 32 };
export const WING_Y = 470;
export const WING_DX = 135;
/** Stars that appear above a zone that goes dark. */
export const STARS_PER_ZONE = 6;
export const BEAM_HALF = 0.13;

export type LightId = 'wingL' | 'wingR' | 'screen';
export type Preview = 'fan' | 'ring' | 'curtain';
export interface LightPart extends BossPart {
  id: LightId;
  /** Already counted as dark (its stars are lit). */
  dark: boolean;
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
}

/** Seconds a preview is shown (shorter from phase 2 on), and between screen attacks per phase. */
export const PREVIEW_TIME = [1, 0.8, 0.7];
export const SCREEN_GAP = [4, 3, 1.8];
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
    lite: { parts, cd: 2, preview: null, turn: 0, wingCd: [1.5, 2.6], gaps: [100, 260] },
  };
}

export const lightPart = (b: Boss, id: LightId): LightPart => b.lite!.parts.find((p) => p.id === id)!;
export const wingsDark = (b: Boss) => (lightPart(b, 'wingL').hp <= 0 ? 1 : 0) + (lightPart(b, 'wingR').hp <= 0 ? 1 : 0);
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

/** The beams of the wings that are still lit: they cross each other, mirrored. */
export function lightEaterBeams(b: Boss): { x: number; y: number; angle: number; half: number }[] {
  const out: { x: number; y: number; angle: number; half: number }[] = [];
  const sway = Math.sin(b.t * 0.8) * 0.5;
  for (const [id, side] of [['wingL', 1], ['wingR', -1]] as const) {
    const p = lightPart(b, id);
    if (p.hp > 0) out.push({ x: p.x, y: p.y, angle: -Math.PI / 2 + side * (0.45 + sway), half: BEAM_HALF });
  }
  return out;
}

export function setLightEaterHealth(b: Boss, share: number): void {
  for (const p of b.lite!.parts) p.hp = p.maxHp * share;
  syncLightEater(b);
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
 * Phase 1: the wings sweep their beams and fire aimed bursts of 3 while the cloud is seen; the screen fires a
 * simple fan every 4 s. Phase 2 (a wing dark): the remaining wing and the screen attack as a pair, the previews
 * are quicker and fan, ring and curtain alternate. Phase 3 (both dark): the screen alone, every 1.8 s.
 */
export function stepLightEater(w: World, b: Boss, dt: number): void {
  const l = b.lite!;
  syncLightEater(b);
  b.phase = wingsDark(b);
  // every zone that goes dark makes a group of stars appear above it
  for (const p of l.parts) {
    if (p.hp <= 0 && !p.dark) {
      p.dark = true;
      w.lit += STARS_PER_ZONE;
    }
  }
  const wings = [lightPart(b, 'wingL'), lightPart(b, 'wingR')];
  wings.forEach((p, i) => {
    if (p.hp <= 0) return;
    l.wingCd[i] -= dt;
    if (l.wingCd[i] <= 0) {
      if (w.seen) {
        l.wingCd[i] = WING_GAP;
        fan(w, p.x, p.y - 30, Math.atan2(w.player.y - p.y, w.player.x - p.x), 3, 0.3, 100);
      } else l.wingCd[i] = 0.3; // waits for the beam to find the cloud
    }
  });
  if (l.preview) {
    l.preview.left -= dt;
    if (l.preview.left <= 0) {
      attack(w, b, l.preview.attack);
      l.preview = null;
      l.cd = SCREEN_GAP[b.phase];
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
