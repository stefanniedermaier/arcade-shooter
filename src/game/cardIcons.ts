/**
 * Pictograms of the upgrade cards (concept of 2026-12-10): a base sign says what a card affects, up to two small
 * discs say how. Drawn like the sprites (scripts/sprites/lib.js pencil()): a light tint, hatching at -32° and a rough
 * graphite outline. The colours are theme variables, so the icons follow light and dark mode. Synergies have no
 * sign of their own: they are shown as a recipe, base weapon + card.
 */
import type { CardId, Category } from './cards';
import type { AvatarId } from './save';

export type Glyph = 'drop' | 'bolt' | 'beam' | 'hail' | 'ring' | 'gust' | 'curtain' | 'aim' | 'cloud' | 'star' | 'foe' | 'eshot' | 'mist' | 'sbolt' | 'sun' | 'hail3' | 'flake' | 'whirl' | 'slot';
export type Mod = 'up' | 'down' | 'rate' | 'fast' | 'big' | 'small' | 'pierce' | 'jump' | 'wind' | 'time' | 'split' | 'plus' | 'wet' | 'cold' | 'zap' | 'boom';
type Colour = Category | 'ink';

/** Ids of the shared <defs> (IconDefs.vue): the rough filter and one hatch pattern per colour. */
export const ROUGH = 'ci-rough';
export const HATCH_COLOURS: Colour[] = ['weapon', 'projectile', 'element', 'special', 'control', 'risk', 'ink'];
const cssVar = (c: Colour) => (c === 'ink' ? 'var(--ink)' : `var(--cat-${c})`);
export const hatchId = (c: Colour) => `ci-h-${c}`;
export function hatchPattern(c: Colour): string {
  return `<pattern id="${hatchId(c)}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)"><line x1="0" y1="-1" x2="0" y2="6" style="stroke:${cssVar(c)}" stroke-width="1.7" stroke-opacity=".85"/></pattern>`;
}

/** pencil(): light tint, hatching, then a rough graphite outline drawn twice (overdraw). */
const pen = (d: string, c: Colour, noFill = false) =>
  `<g>${noFill ? '' : `<path d="${d}" style="fill:${cssVar(c)}" fill-opacity=".16" fill-rule="evenodd"/><path d="${d}" fill="url(#${hatchId(c)})" fill-rule="evenodd"/>`}<path d="${d}" fill="none" style="stroke:var(--ink)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" filter="url(#${ROUGH})"/><path d="${d}" fill="none" style="stroke:var(--ink)" stroke-width="1.4" stroke-opacity=".45" transform="translate(1.2 .8)" stroke-linejoin="round"/></g>`;
const strokes = (d: string, c: Colour, w = 5) =>
  `<path d="${d}" fill="none" style="stroke:${cssVar(c)}" stroke-width="${w + 2.5}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".35"/><path d="${d}" fill="none" style="stroke:var(--ink)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" filter="url(#${ROUGH})"/>`;
const circ = (x: number, y: number, r: number, ry = r) => `M${x - r} ${y}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0Z`;
const stone = (x: number, y: number, r: number) => {
  let p = '';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const rr = r * (0.88 + ((i * 37) % 5) * 0.035);
    p += (i ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1);
  }
  return p + 'Z';
};
/** A real snowflake: six arms with two side branches each (flakeD in the sprite generator). */
const flake = (x: number, y: number, s: number) => {
  let p = '';
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 2;
    const P = (r: number, o: number) => `${(x + Math.cos(a + o) * r * s).toFixed(1)} ${(y + Math.sin(a + o) * r * s).toFixed(1)}`;
    p += `M${x} ${y}L${P(10, 0)}M${P(5.4, 0)}L${P(8, 0.45)}M${P(5.4, 0)}L${P(8, -0.45)}M${P(7.6, 0)}L${P(9.4, 0.25)}M${P(7.6, 0)}L${P(9.4, -0.25)}`;
  }
  return p;
};

/** Base signs in a 100 × 100 box. */
const G: Record<Glyph, (c: Colour) => string> = {
  drop: (c) => pen('M50 12C63 33 73 47 73 62A23 23 0 0 1 27 62C27 47 37 33 50 12Z', c),
  bolt: (c) => pen('M60 8L28 54H47L37 92L74 40H54L66 8Z', c),
  beam: (c) => `<path d="M38 14H62L70 88H30Z" fill="url(#${hatchId(c)})"/><path d="M38 14L30 88H43L45 14Z" fill="#e8574a" fill-opacity=".45"/><path d="M45 14L43 88H57L55 14Z" fill="#f0c419" fill-opacity=".5"/><path d="M55 14L57 88H70L62 14Z" fill="#3f7fd6" fill-opacity=".45"/>` + pen('M38 14H62L70 88H30Z', c, true),
  hail: (c) => pen(stone(50, 54, 30), c) + strokes('M38 42q6-6 14-5', 'ink', 3),
  ring: (c) => pen(circ(50, 54, 34, 18) + circ(50, 54, 16, 8), c) + strokes('M22 30q28-16 58 0', c, 3.5),
  gust: (c) => strokes('M14 38H60A12 12 0 1 0 48 26M14 56H74A12 12 0 1 1 62 68M14 74H42', c, 6),
  curtain: (c) => pen('M16 18Q33 10 50 18T84 18L82 80Q74 90 66 80Q58 90 50 80Q42 90 34 80Q26 90 18 80Z', c) + strokes('M34 22V76M50 22V76M66 22V76', c, 2.5),
  aim: (c) => pen(circ(50, 50, 30) + circ(50, 50, 12), c) + strokes('M50 8V30M50 70V92M8 50H30M70 50H92', 'ink', 4),
  cloud: (c) => pen('M24 72A16 16 0 0 1 25 40A20 20 0 0 1 62 31A17 17 0 0 1 81 53A14 14 0 0 1 77 72Z', c),
  star: (c) => pen('M50 12L60 38L87 40L66 57L73 84L50 69L27 84L34 57L13 40L40 38Z', c),
  foe: (c) => pen('M50 18L58 31L73 27L71 43L84 52L71 61L73 77L58 73L50 86L42 73L27 77L29 61L16 52L29 43L27 27L42 31Z', c) + '<circle cx="43" cy="51" r="4.5" style="fill:var(--ink)"/><circle cx="57" cy="51" r="4.5" style="fill:var(--ink)"/>',
  eshot: () => pen(circ(50, 60, 22), 'risk') + strokes('M40 30l-4-14M50 28V12M60 30l4-14', 'ink', 3.5),
  mist: (c) => strokes('M30 20l-4 14M46 16l-4 14M62 20l-4 14M74 30l-4 14M24 46l-4 14M40 42l-4 14M56 46l-4 14M70 58l-4 14M34 66l-4 14M50 66l-4 14', c, 4),
  sbolt: (c) => pen('M58 14L34 52H48L40 86L68 44H53L62 14Z', c),
  sun: (c) => pen(circ(50, 50, 17), c) + strokes('M50 12V24M50 76V88M12 50H24M76 50H88M23 23l8 8M69 69l8 8M23 77l8-8M69 31l8-8', 'ink', 4.5),
  hail3: (c) => pen(stone(34, 38, 15) + stone(66, 40, 15) + stone(50, 68, 15), c),
  flake: (c) => `<circle cx="50" cy="50" r="30" style="fill:${cssVar(c)}" fill-opacity=".14"/>` + strokes(flake(50, 50, 3.6), c, 4.5),
  whirl: (c) => pen('M18 20Q50 10 82 20Q76 32 64 38Q60 50 54 58Q52 70 50 86Q44 72 46 60Q36 50 34 40Q22 32 18 20Z', c) + strokes('M28 26q22 8 44 0M38 40q12 5 24 0M45 54q5 3 10 0', 'ink', 2.5),
  slot: () => `<rect x="18" y="18" width="64" height="64" rx="14" fill="none" style="stroke:var(--cat-projectile)" stroke-width="4" stroke-dasharray="9 7" filter="url(#${ROUGH})"/><text x="50" y="62" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="34" style="fill:var(--ink)">+1</text>`,
};
/** Extra projectiles take a slot: they are drawn inside a dashed frame. */
const EXTRA: Glyph[] = ['mist', 'sbolt', 'sun', 'hail3', 'flake', 'whirl'];

const LINES: Partial<Record<Mod, string>> = {
  up: 'M20 31V10M11 19l9-9 9 9', down: 'M20 9v21M11 21l9 9 9-9', rate: 'M29 14a11 11 0 1 0 2 9M24 8l6 6-6 5', fast: 'M9 11l9 9-9 9M21 11l9 9-9 9',
  big: 'M10 30L30 10M10 30v-9M10 30h9M30 10h-9M30 10v9', small: 'M9 31l9-9M18 22v8M18 22h-8M31 9l-9 9M22 18h8M22 18v-8', pierce: 'M7 20h26M26 13l7 7-7 7M17 10v20',
  jump: 'M8 27l7-14 7 14 8-14', wind: 'M8 14h16a4 4 0 1 0-4-4M8 21h20a4 4 0 1 1-4 4M8 28h9', time: 'M20 13v8l5 3', split: 'M20 22V10M20 22l-9 8M20 22l9 8',
};
const DRAWN: Partial<Record<Mod, string>> = {
  plus: '<text x="20" y="27.5" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="19" style="fill:var(--ink)">+1</text>',
  wet: '<path d="M20 8c5 8 8 12 8 16a8 8 0 0 1-16 0c0-4 3-8 8-16Z" style="fill:var(--cat-projectile)"/>',
  cold: `<path d="${flake(20, 20, 1.45)}" style="stroke:var(--cat-weapon)" stroke-width="1.7" stroke-linecap="round"/>`,
  zap: '<path d="M23 6L12 22h8l-3 12 11-16h-8z" style="fill:var(--cat-special);stroke:var(--ink)" stroke-width="2" stroke-linejoin="round"/>',
  boom: '<path d="M20 6l3 8 8-3-3 8 8 3-8 3 3 8-8-3-3 8-3-8-8 3 3-8-8-3 8-3-3-8 8 3z" style="fill:var(--cat-risk);stroke:var(--ink)" stroke-width="1.8" stroke-linejoin="round"/>',
};
const MOD_COLOUR: Partial<Record<Mod, string>> = { up: 'var(--success)', down: 'var(--danger)' };
const mod = (m: Mod | undefined, x: number, y: number) => {
  if (!m) return '';
  const col = MOD_COLOUR[m];
  const inner = DRAWN[m] ?? `${m === 'time' ? '<circle cx="20" cy="21" r="10" fill="none" style="stroke:var(--ink)" stroke-width="3.2"/>' : ''}<path d="${LINES[m]}" fill="none" style="stroke:${col ?? 'var(--ink)'}" stroke-width="${col ? 4.6 : 3.6}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<g transform="translate(${x} ${y})"><circle cx="20" cy="20" r="18" style="fill:var(--surface);stroke:var(--ink)" stroke-width="3" filter="url(#${ROUGH})"/>${inner}</g>`;
};

/** Each cloud's base weapon; 'W' in the card table stands for it. */
export const BASE_GLYPH: Record<AvatarId, Glyph> = { rainCloud: 'drop', thundercell: 'bolt', rainbowCloud: 'beam', hailCloud: 'hail', swirlCloud: 'ring', gustCloud: 'gust', auroraCloud: 'curtain' };

/** Base sign and modifiers per card, from the concept page. */
const ICONS: Record<CardId | 'puddles', [Glyph | 'W', Mod?, Mod?]> = {
  heavyRain: ['W', 'rate'], fatDrops: ['W', 'up', 'big'], downdraft: ['W', 'fast'], compact: ['cloud', 'small'], updraft: ['cloud', 'fast'],
  haze: ['eshot', 'down'], quench: ['eshot', 'wet'], humidAir: ['star', 'rate'], staticBuildup: ['star', 'zap'], afterglow: ['star', 'time'],
  secondCell: ['star', 'plus'], wetness: ['foe', 'wet'], charged: ['foe', 'jump'], chilled: ['foe', 'cold'], gusts: ['foe', 'wind'],
  heatLightning: ['sbolt'], snowFlurry: ['flake'], sunBehind: ['sun'], hailShower: ['hail3'], whirlwind: ['whirl'], drizzleVeil: ['mist'],
  weatherFront: ['slot'], stormFront: ['W', 'up', 'big'], endlessRain: ['W', 'rate', 'down'], heatStorm: ['foe', 'boom', 'fast'],
  spray: ['drop', 'plus'], soakedThrough: ['drop', 'pierce'], aftershower: ['drop', 'split'], downpour: ['star', 'time'],
  chainReaction: ['bolt', 'jump'], flashover: ['bolt', 'up'], lightningRod: ['eshot', 'zap'], thunderclap: ['star', 'down'],
  refraction: ['beam', 'jump'], afterimage: ['beam', 'time'], glare: ['foe', 'down'], spectrum: ['star', 'plus'],
  broadFront: ['hail', 'plus'], graupel: ['hail', 'split'], iceCore: ['hail', 'pierce'], whiteout: ['star', 'cold'],
  whirlpool: ['ring', 'big'], seaSpray: ['ring', 'split'], catchRing: ['eshot', 'down'], stormEye: ['star', 'small'],
  downburst: ['gust', 'big'], galeWarning: ['gust', 'jump'], slipstream: ['eshot', 'down'], stormLow: ['star', 'time'],
  corona: ['curtain', 'big'], magnetStorm: ['curtain', 'down'], lightVeil: ['curtain', 'time'], stardust: ['star', 'zap'],
  puddles: ['star', 'wet'],
};

function draw(base: Glyph, c: Colour, m1?: Mod, m2?: Mod): string {
  const inner = EXTRA.includes(base)
    ? `<rect x="3" y="3" width="94" height="94" rx="20" fill="none" style="stroke:var(--cat-projectile)" stroke-width="3.5" stroke-dasharray="9 7" filter="url(#${ROUGH})"/><g transform="translate(10 8) scale(.8)">${G[base](c)}</g>`
    : G[base](c);
  return inner + mod(m1, 58, 58) + mod(m2, 2, 58);
}

/** The inner markup of a card's pictogram (viewBox 0 0 100 100) for this cloud, coloured by the card's category. */
export function cardIcon(id: CardId | 'puddles', category: Category, avatar: AvatarId): string {
  const [base, m1, m2] = ICONS[id] ?? ['aim'];
  return draw(base === 'W' ? BASE_GLYPH[avatar] : base, category, m1, m2);
}

/** A cloud's base weapon, for the left side of a synergy recipe. */
export function baseIcon(avatar: AvatarId): string {
  return draw(BASE_GLYPH[avatar], 'weapon');
}

export const hasIcon = (id: string): id is CardId => id in ICONS;

/** A base sign on its own (the weather guide explains them one by one). */
export function glyphIcon(g: Glyph, c: Colour = 'weapon'): string {
  return draw(g, c);
}

/** A modifier disc on its own, filling the 100 × 100 box. */
export function modIcon(m: Mod): string {
  return `<g transform="translate(4 4) scale(2.3)">${mod(m, 0, 0)}</g>`;
}

/** The modifiers in the order the weather guide lists them. */
export const MODS: Mod[] = ['up', 'down', 'rate', 'fast', 'big', 'small', 'plus', 'pierce', 'jump', 'split', 'time', 'wet', 'cold', 'wind', 'zap', 'boom'];
/** The base signs besides the clouds' weapons. */
export const SIGNS: Glyph[] = ['cloud', 'star', 'foe', 'eshot', 'slot'];
/** The extra projectiles, each in its dashed slot frame. */
export const EXTRA_SIGNS: Glyph[] = EXTRA;
