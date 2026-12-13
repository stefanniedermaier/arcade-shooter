import { FIELD_H } from './field';
import type { Shot, World } from './sim';

/**
 * Prairie (plan 11 §3): dust fronts. A band of blown topsoil, the field's full width, is announced for `DUST_TELE` s at
 * its start, then rises through the field. It swallows the cloud's shots; each one washes a round hole into it that
 * stays open, and only through the holes can anything inside or behind the band be hit. Enemy shots fly through.
 */
export interface DustFront {
  /** Top edge of the band. */
  y: number;
  /** Seconds it is still only announced (it does not move or block yet). */
  tele: number;
  /** Rising speed in units per second. */
  speed: number;
  /** Holes washed into it: centre relative to the band's top edge, and radius. */
  holes: { x: number; dy: number; r: number }[];
}

export const DUST_TELE = 1.5;
export const DUST_H = 70;
export const DUST_SPEED = 70;
/** Radius of the hole one shot washes into the band. */
export const DUST_HOLE = 12;
/** Area weapons (curtain, rings, funnel) wash holes a little smaller, one per damage tick where they touch the band. */
export const DUST_WASH = 10;
/** A band holds at most this many holes (by then it is mostly washed away). */
export const DUST_MAX_HOLES = 160;
/** Seconds between fronts by section (none in section 1), and until the first one of a section. */
export const DUST_EVERY = [0, 15, 15, 10, 10];
export const DUST_FIRST = 6;

/** Starts a front whose top edge is at `y` (the campaign's start at the bottom edge). */
export function addDustFront(w: World, y = FIELD_H, speed = DUST_SPEED, tele = DUST_TELE): void {
  w.dust.push({ y, tele, speed, holes: [] });
}

/** Fronts come by the section's rhythm; each one rises until it has left the field at the top. */
export function stepDust(w: World, dt: number): void {
  for (const d of w.dust) {
    if (d.tele > 0) d.tele -= dt;
    else d.y -= d.speed * dt;
  }
  w.dust = w.dust.filter((d) => d.y + DUST_H > -20);
  if (w.campaign !== 'prairie' || w.boss) return;
  const every = DUST_EVERY[w.section - 1] ?? 10;
  if (every <= 0) return;
  w.dustCd -= dt;
  if (w.dustCd <= 0) {
    w.dustCd = every;
    addDustFront(w);
  }
}

/** Whether the hole list of `d` leaves the point (x, y) open. */
const inHole = (d: DustFront, x: number, y: number, pad = 0) => d.holes.some((h) => (h.x - x) ** 2 + (h.dy - (y - d.y)) ** 2 <= (h.r + pad) ** 2);

/** The front that covers (x, y), if any: inside a band that blocks and not in one of its holes. */
export function dustAt(w: World, x: number, y: number): DustFront | undefined {
  for (const d of w.dust) if (d.tele <= 0 && y >= d.y && y <= d.y + DUST_H && !inHole(d, x, y)) return d;
  return undefined;
}

/** Washes a hole at (x, y) into the front `d`. */
export function wash(d: DustFront, x: number, y: number, r = DUST_HOLE): void {
  if (d.holes.length < DUST_MAX_HOLES) d.holes.push({ x, dy: y - d.y, r });
}

/** A hit on something the dust covers washes a hole there instead of doing damage; true if the dust took it. */
export function dustTakes(w: World, x: number, y: number, r = DUST_WASH): boolean {
  const d = dustAt(w, x, y);
  if (!d) return false;
  wash(d, x, y, r);
  return true;
}

/** Area weapons wash a hole where their rectangle (x0..x1, y0..y1) touches a band: one per damage tick and band. */
export function washRect(w: World, x0: number, x1: number, y0: number, y1: number, rand: () => number): void {
  for (const d of w.dust) {
    if (d.tele > 0) continue;
    const top = Math.max(y0, d.y);
    const bottom = Math.min(y1, d.y + DUST_H);
    if (top > bottom) continue;
    wash(d, x0 + (x1 - x0) * rand(), top + (bottom - top) * rand(), DUST_WASH);
  }
}

/** The cloud's shots that fly into a band are caught, each washing a hole where it went in. Returns the caught ones. */
export function catchShots(w: World, shots: Shot[]): Shot[] {
  if (w.dust.length === 0) return [];
  const caught: Shot[] = [];
  for (const sh of shots) {
    if (sh.r <= 0) continue;
    const d = dustAt(w, sh.x, sh.y);
    if (!d) continue;
    wash(d, sh.x, sh.y);
    sh.r = -1;
    caught.push(sh);
  }
  return caught;
}
