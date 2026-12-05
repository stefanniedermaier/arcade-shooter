/**
 * Starry night (plan 08 §3): the constellation of each section, five stars at fixed places in the sky.
 * The stars light up when marked enemies (those with a small star glint) go out.
 */
export const CONSTELLATIONS: [number, number][][] = [
  // 1 Kleiner Wagen / Little Dipper
  [[60, 120], [100, 96], [140, 104], [176, 140], [150, 176]],
  // 2 Kassiopeia / Cassiopeia (a W)
  [[50, 190], [92, 150], [136, 196], [180, 152], [224, 200]],
  // 3 Schwan / Cygnus (a cross)
  [[250, 90], [250, 140], [250, 190], [214, 140], [286, 140]],
  // 4 Orion's belt and shoulders
  [[70, 70], [120, 110], [150, 118], [180, 126], [230, 80]],
  // 5 Leier / Lyra
  [[280, 220], [250, 190], [300, 180], [262, 250], [304, 244]],
];
export const CONSTELLATION_NAMES = ['littleDipper', 'cassiopeia', 'cygnus', 'orion', 'lyra'] as const;
/** What a finished constellation gives: special charge and points. */
export const CONSTELLATION_CHARGE = 0.15;
export const CONSTELLATION_POINTS = 500;
