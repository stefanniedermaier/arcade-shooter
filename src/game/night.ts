/**
 * Starry night (plan 08 §3): the constellation of each section, five stars at fixed places in the sky.
 * The stars light up when marked enemies (those with a small star glint) go out.
 */
export const CONSTELLATIONS: [number, number][][] = [
  // 1 Kleiner Wagen / Little Dipper (Ursa Minor): Polaris, Yildun, epsilon, zeta, Kochab (the Little Dipper's handle and bowl)
  [[246, 95], [204, 107], [160, 132], [134, 181], [129, 233]],
  // 2 Kassiopeia / Cassiopeia: the W – Segin, Ruchbah, gamma, Schedar, Caph
  [[114, 100], [143, 142], [181, 139], [205, 182], [246, 150]],
  // 3 Schwan / Cygnus: Deneb, Sadr, Albireo, Delta and Gienah (the Northern Cross)
  [[209, 118], [231, 148], [291, 222], [274, 119], [204, 186]],
  // 4 Orion: Betelgeuse, Bellatrix, Alnilam, Rigel, Saiph
  [[114, 186], [182, 195], [157, 264], [206, 327], [131, 340]],
  // 5 Leier / Lyra: Vega, zeta, delta, gamma, beta
  [[305, 131], [274, 156], [235, 170], [215, 255], [253, 242]],
];
/**
 * How a constellation is drawn (2026-12-12): the further real stars that appear once it is complete (`extra`, after the
 * five key stars in the numbering of `lines`), its lines as pairs of star numbers, a radius per star (by brightness),
 * the hatched figure (`figure`, a sprite in field units with its `box`) and where its name stands. Real positions:
 * right ascension and declination projected around the constellation's centre (east to the left, as in the sky),
 * scaled to fit the sky; the figures in scripts/sprites/lib.js (NIGHT) are drawn around the same numbers.
 */
export interface ConstellationArt {
  extra: [number, number][];
  lines: [number, number][];
  size: number[];
  figure: string;
  /** The figure sprite's box in field units (x, y, width, height), as in scripts/sprites/specs.js. */
  box: [number, number, number, number];
  label: [number, number];
}
export const CONSTELLATION_ART: ConstellationArt[] = [
  {
    // eta and Pherkad close the bowl
    extra: [[104, 175], [94, 235]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 5], [5, 6], [6, 4], [4, 3]],
    size: [2.1, 1.5, 1.5, 1.5, 2.0, 1.0, 1.5],
    figure: 'conUrsaMinor',
    box: [50, 80, 205, 195],
    label: [150, 250],
  },
  {
    // eta between gamma and Schedar, zeta below Schedar
    extra: [[192, 169], [212, 210]],
    lines: [[0, 1], [1, 2], [2, 5], [5, 3], [3, 4], [3, 6]],
    size: [1.6, 1.7, 1.9, 1.9, 1.9, 1.3, 1.2],
    figure: 'conCassiopeia',
    box: [94, 68, 170, 165],
    label: [112, 236],
  },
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
  {
    // Meissa, Mintaka, Alnitak, the shield (pi 2–5) and the club (mu, nu, chi 1)
    extra: [[159, 163], [166, 256], [146, 271], [259, 172], [261, 189], [259, 202], [252, 231], [98, 165], [89, 119], [119, 70]],
    lines: [[0, 5], [5, 1], [0, 7], [1, 6], [6, 2], [2, 7], [7, 4], [6, 3], [1, 9], [8, 9], [9, 10], [10, 11], [0, 12], [12, 13], [13, 14]],
    size: [2.6, 2.1, 2.0, 2.7, 1.9, 1.3, 1.8, 1.9, 1.1, 1.3, 1.2, 1.2, 1.1, 1.0, 1.0],
    figure: 'conOrion',
    box: [80, 58, 195, 292],
    label: [214, 340],
  },
  {
    // epsilon above Vega
    extra: [[276, 115]],
    lines: [[0, 5], [5, 1], [0, 1], [1, 2], [2, 3], [3, 4], [4, 1]],
    size: [2.8, 1.5, 1.5, 1.7, 1.6, 1.1],
    figure: 'conLyra',
    box: [196, 110, 116, 166],
    label: [214, 282],
  },
];
export const CONSTELLATION_NAMES = ['littleDipper', 'cassiopeia', 'cygnus', 'orion', 'lyra'] as const;
/** What a finished constellation gives: special charge and points. */
export const CONSTELLATION_CHARGE = 0.15;
export const CONSTELLATION_POINTS = 500;
