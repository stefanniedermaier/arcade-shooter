/** Logical play field (portrait). All game logic runs in these units. */
export const FIELD_W = 360;
export const FIELD_H = 640;
/**
 * Ground line of the city: raised above the control zone (lowest fifth), where fingers would cover
 * the skyline and the ground enemies on a phone. Below it is plain dark ground.
 */
export const GROUND_Y = FIELD_H - 110;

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
