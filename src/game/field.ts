/** Logical play field (portrait). All game logic runs in these units. */
export const FIELD_W = 360;
export const FIELD_H = 640;
/**
 * Ground line of the city: raised above the control zone (lowest fifth), where fingers would cover
 * the skyline and the ground enemies on a phone. Below it is plain dark ground.
 */
export const GROUND_Y = FIELD_H - 110;

/**
 * The open-pit mine's terraces (2026-12-12, after the sketch): `PIT_STEPS` steps on both sides from the rim at `PIT_TOP`
 * down to the coal seam at `PIT_SEAM`, each `PIT_STEP_W` wider than the one above. The sprites (`PIT` in
 * scripts/sprites/lib.js) draw the same numbers; the belt boxes stand on these steps.
 */
export const PIT_TOP = 170;
export const PIT_SEAM = 505;
export const PIT_STEPS = 5;
export const PIT_STEP_W = 27;
/** The top of step `i` (0 = the rim) and how far it reaches into the field from either edge. */
export const pitStep = (i: number) => ({ y: PIT_TOP + (i * (PIT_SEAM - PIT_TOP)) / PIT_STEPS, w: PIT_STEP_W * (i + 1) });

export interface FieldFit {
  scale: number;
  x: number;
  y: number;
}

/** Fit the portrait field into a screen, centred; tablets and desktop get side margins. */
export function fitField(screenW: number, screenH: number): FieldFit {
  const scale = Math.min(screenW / FIELD_W, screenH / FIELD_H);
  return { scale, x: (screenW - FIELD_W * scale) / 2, y: (screenH - FIELD_H * scale) / 2 };
}
