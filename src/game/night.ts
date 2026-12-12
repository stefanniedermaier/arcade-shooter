/**
 * Starry night (plan 08 §3): the constellation of each section, five stars at fixed places in the sky.
 * The stars light up when marked enemies (those with a small star glint) go out.
 */
export const CONSTELLATIONS: [number, number][][] = [
  // 1 Kleiner Wagen / Little Dipper
  [[60, 120], [100, 96], [140, 104], [176, 140], [150, 176]],
  // 2 Kassiopeia / Cassiopeia (a W)
  [[50, 190], [92, 150], [136, 196], [180, 152], [224, 200]],
  // 3 Schwan / Cygnus, the real stars (draft 2026-12-12): Deneb, Sadr, Albireo, Delta and Gienah (the Northern Cross)
  [[209, 118], [231, 148], [291, 222], [274, 119], [204, 186]],
  // 4 Orion's belt and shoulders
  [[70, 70], [120, 110], [150, 118], [180, 126], [230, 80]],
  // 5 Leier / Lyra
  [[280, 220], [250, 190], [300, 180], [262, 250], [304, 244]],
];
/**
 * How a constellation is drawn (draft 2026-12-12, Cygnus first): the further real stars that appear once it is complete
 * (`extra`, after the five key stars in the numbering of `lines`), its lines as pairs of star numbers, a brightness per
 * star (radius), and the hatched figure (`figure`: a sprite drawn in field units). Real positions: right ascension and
 * declination projected around the constellation's centre, 6 field units per degree, east to the left as in the sky.
 */
export interface ConstellationArt {
  extra: [number, number][];
  lines: [number, number][];
  size: number[];
  figure?: string;
  /** The figure sprite's box in field units (x, y, width, height), as in scripts/sprites/specs.js. */
  box: [number, number, number, number];
  label: [number, number];
}
export const CONSTELLATION_ART: (ConstellationArt | undefined)[] = [
  undefined,
  undefined,
  {
    // eta (the neck), zeta (the lower wing tip), iota and kappa (the upper wing tip)
    extra: [[261, 180], [173, 209], [292, 80], [306, 70]],
    // tail to head: Deneb – Sadr – eta – Albireo; the wings: kappa – iota – Delta – Sadr – Gienah – zeta
    lines: [[0, 1], [1, 5], [5, 2], [8, 7], [7, 3], [3, 1], [1, 4], [4, 6]],
    size: [2.6, 2.1, 1.8, 1.7, 1.9, 1.3, 1.4, 1.2, 1.1],
    figure: 'conCygnus',
    box: [160, 50, 160, 190],
    label: [214, 244],
  },
  undefined,
  undefined,
];
export const CONSTELLATION_NAMES = ['littleDipper', 'cassiopeia', 'cygnus', 'orion', 'lyra'] as const;
/** What a finished constellation gives: special charge and points. */
export const CONSTELLATION_CHARGE = 0.15;
export const CONSTELLATION_POINTS = 500;
