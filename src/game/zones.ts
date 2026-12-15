import type { BossPart, BossZone } from './sim';

/**
 * A long, thin boss part (the combine's reel and auger, the excavator's boom) as a row of `n` circles of radius `r`
 * from (ax, ay) to (bx, by), all hitting the same part. One circle in the middle left the part's ends untouchable and
 * stood out above and below the drawing (owner, 2026-12-15). Weapons that hit an area count each part once
 * (see `onePerPart`).
 */
export function zoneChain(part: BossPart, ax: number, ay: number, bx: number, by: number, r: number, n: number): BossZone[] {
  return Array.from({ length: n }, (_, i) => {
    const k = n === 1 ? 0.5 : i / (n - 1);
    return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, r, part };
  });
}

/** Area weapons (curtain, funnel, swirl rings): hit a part once, however many of its circles they touch. */
export function onePerPart(): (z: BossZone) => boolean {
  const seen = new Set<unknown>();
  return (z) => {
    const key = z.part ?? z;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  };
}
