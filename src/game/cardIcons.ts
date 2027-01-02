/**
 * Pictograms of the upgrade cards (concept of 2026-12-10): a base sign says what a card affects, up to two small
 * discs say how. Drawn like the sprites (scripts/sprites/lib.js pencil()): hatching at -32°, a sparse second layer, crossed
 * shadow hatching and a rough graphite outline, with the paper grain. The colours are theme variables, so the icons follow light and dark mode. Synergies have no
 * sign of their own: they are shown as a recipe, base weapon + card.
 */
import type { CardId, Category, RetiredCard } from './cards';
import type { AvatarId } from './save';

export type Glyph = 'drop' | 'bolt' | 'beam' | 'hail' | 'ring' | 'gust' | 'curtain' | 'funnel' | 'aim' | 'cloud' | 'star' | 'foe' | 'eshot' | 'mist' | 'sbolt' | 'sun' | 'hail3' | 'flake' | 'whirl' | 'slot' | 'coin' | 'bflake' | 'streaks' | 'adrop' | 'rdrop' | 'acidrop' | 'drydrop' | 'pouch' | 'flock'
  | 'xring' | 'xgust' | 'xcurtain' | 'xflake' | 'xrust' | 'xpouch';
export type Mod = 'up' | 'down' | 'rate' | 'fast' | 'big' | 'small' | 'pierce' | 'jump' | 'wind' | 'time' | 'split' | 'plus' | 'wet' | 'cold' | 'zap' | 'boom' | 'shield';
type Colour = Category | 'ink';

/** Ids of the shared <defs> (IconDefs.vue): the rough outline filter and the paper grain, as in the sprites. */
export const ROUGH = 'ci-rough';
export const GRAIN = 'ci-grain';
/** The shared defs of the pictograms (rough outline, paper grain): IconDefs.vue in the app, the static Weather Guide pages. */
export const ICON_DEFS = `<filter id="${ROUGH}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="2.4" xChannelSelector="R" yChannelSelector="G"/></filter><filter id="${GRAIN}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 3 -0.45" result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/></filter>`;
const cssVar = (c: Colour | string) => (c === 'ink' ? 'var(--ink)' : c.startsWith('var(') || c.startsWith('color-mix(') ? c : `var(--cat-${c})`);
/** The darker pencil of a colour, for the crossed shadow hatching. */
const shadeOf = (col: string) => `color-mix(in srgb, ${col} 55%, var(--pencil-shade))`;

/* Deterministic randomness: each drawing seeds from its own path, so a pictogram looks the same on every render. */
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const reseed = (s: string) => {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483646;
  seed = h + 1;
};
let uid = 0;
const f = (v: number) => v.toFixed(1);
const dash = () => Array.from({ length: 6 }, () => f(6 + rnd() * 26)).join(' ');
const BIG = 'x="-50" y="-50" width="200" height="200"';

/** Parallel pencil strokes across the whole box, each a little wobbly, thicker or lighter (lines() of the sprites). */
function lines(ang: number, gap: number, col: string, w: number, op: [number, number]): string {
  const a = (ang * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, R = 76;
  let s = '';
  for (let t = -R; t <= R; t += gap * (0.7 + rnd() * 0.6)) {
    const px = 50 + nx * t, py = 50 + ny * t, j1 = (rnd() - 0.5) * 3, j2 = (rnd() - 0.5) * 3;
    s += `<path d="M${f(px - dx * R + nx * j1)} ${f(py - dy * R + ny * j1)}L${f(px + dx * R + nx * j2)} ${f(py + dy * R + ny * j2)}" stroke-opacity="${(op[0] + rnd() * (op[1] - op[0])).toFixed(2)}" stroke-width="${f(w * (0.7 + rnd() * 0.6))}"/>`;
  }
  return `<g style="stroke:${col}" stroke-linecap="round" fill="none">${s}</g>`;
}

/** The hatching inside a mask: base strokes, a sparse second layer and crossed shadow strokes on the lower right. */
function hatch(id: string, col: string, shadowMask: string | null, k = 1): string {
  const shade = shadowMask ? `<g mask="url(#${shadowMask})">${lines(30, 4.2 * k, shadeOf(col), 2.1 * k, [0.5, 0.95])}</g>` : '';
  return `<g mask="url(#${id})" filter="url(#${GRAIN})">${lines(-32, 4.4 * k, col, 2.3 * k, [0.6, 1])}${lines(-23, 8.8 * k, col, 1.8 * k, [0.25, 0.55])}${shade}</g>`;
}

/** pencil(): a shape coloured in like the sprites (hatching, shadow hatching, grain, a few strokes over the edge),
 * then a rough graphite outline. */
function pen(d: string, c: Colour | string, outline = true, k = 1): string {
  reseed(d + c + k);
  const id = `ci${uid++}`, col = cssVar(c), sh = 7 * k;
  const shape = `<path d="${d}" fill-rule="evenodd"/>`;
  const defs = `<mask id="${id}c" maskUnits="userSpaceOnUse" ${BIG}><g fill="#fff">${shape}</g><g fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="${dash()}" filter="url(#${ROUGH})">${shape}</g></mask>`
    + `<mask id="${id}s" maskUnits="userSpaceOnUse" ${BIG}><rect ${BIG} fill="#fff"/><g fill="#000" transform="translate(${-sh} ${-sh})">${shape}</g></mask>`;
  const out = outline
    ? `<path d="${d}" fill="none" fill-rule="evenodd" style="stroke:var(--ink)" stroke-width="${f(3.2 * k)}" stroke-opacity=".85" stroke-linejoin="round" stroke-dasharray="${dash()} 400" filter="url(#${ROUGH})"/><path d="${d}" fill="none" style="stroke:var(--ink)" stroke-width="${f(2.4 * k)}" stroke-linejoin="round" filter="url(#${ROUGH})"/>`
    : '';
  return `<defs>${defs}</defs>${hatch(`${id}c`, col, `${id}s`, k)}${out}`;
}

/** A pencil line: graphite on its own, or a coloured band hatched like pen() with a graphite core. */
function strokes(d: string, c: Colour | string, w = 5): string {
  const core = `<path d="${d}" fill="none" style="stroke:var(--ink)" stroke-width="${c === 'ink' ? w : f(w * 0.5)}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".9" filter="url(#${ROUGH})"/>`;
  if (c === 'ink') return core;
  reseed(d + c);
  const id = `ci${uid++}`;
  const band = `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w + 6}" stroke-linecap="round" stroke-linejoin="round" filter="url(#${ROUGH})"/>`;
  return `<defs><mask id="${id}" maskUnits="userSpaceOnUse" ${BIG}>${band}</mask></defs>${hatch(id, cssVar(c), null)}${core}`;
}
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
/** Blutschnee's flake (plan 18): five evenly spread arms with side twigs. */
const flake5 = (x: number, y: number, s: number) => {
  let p = '';
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const P = (r: number, o: number) => `${(x + Math.cos(a + o) * r * s).toFixed(1)} ${(y + Math.sin(a + o) * r * s).toFixed(1)}`;
    p += `M${P(3, 0)}L${P(10, 0)}M${P(6, 0)}L${P(8.6, 0.5)}M${P(6, 0)}L${P(8.6, -0.5)}`;
  }
  return p;
};

/** Base signs in a 100 × 100 box. */
const G: Record<Glyph, (c: Colour) => string> = {
  drop: (c) => pen('M50 12C63 33 73 47 73 62A23 23 0 0 1 27 62C27 47 37 33 50 12Z', c),
  bolt: (c) => pen('M60 8L28 54H47L37 92L74 40H54L66 8Z', c),
  beam: () => pen('M38 14L30 88H43L45 14Z', 'var(--danger)', false) + pen('M45 14L43 88H57L55 14Z', 'special', false) + pen('M55 14L57 88H70L62 14Z', 'weapon', false) + strokes('M38 14H62L70 88H30Z', 'ink', 2.6),
  hail: (c) => pen(stone(50, 54, 30), c) + strokes('M38 42q6-6 14-5', 'ink', 3),
  ring: (c) => pen(circ(50, 54, 34, 18) + circ(50, 54, 16, 8), c) + strokes('M22 30q28-16 58 0', c, 3.5),
  gust: (c) => strokes('M14 38H60A12 12 0 1 0 48 26M14 56H74A12 12 0 1 1 62 68M14 74H42', c, 6),
  // the tornado's funnel: wide under the cloud, tapering to a foot, with turning streaks
  funnel: (c) => pen('M14 14Q50 6 86 14Q78 30 64 44Q58 60 54 74Q52 84 46 88Q44 78 42 70Q38 52 30 38Q20 26 14 14Z', c) + strokes('M24 22Q50 30 76 22M34 38Q50 44 64 38M42 56Q50 60 56 56', c, 2.5),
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
  flake: (c) => strokes(flake(50, 50, 3.6), c, 4.5),
  whirl: (c) => pen('M18 20Q50 10 82 20Q76 32 64 38Q60 50 54 58Q52 70 50 86Q44 72 46 60Q36 50 34 40Q22 32 18 20Z', c) + strokes('M28 26q22 8 44 0M38 40q12 5 24 0M45 54q5 3 10 0', 'ink', 2.5),
  // Blutschnee: a five-armed flake around a red core
  bflake: (c) => strokes(flake5(50, 52, 3.8), c, 5) + pen(circ(50, 52, 11), 'var(--danger)'),
  // Virga: big drops one after another that shrink on their way and evaporate in a burst
  streaks: (c) => pen('M50 3C56 13 60 18 60 25A10 10 0 0 1 40 25C40 18 44 13 50 3ZM50 37C55 45 58 49 58 54A8 8 0 0 1 42 54C42 49 45 45 50 37Z', c) + strokes('M50 71v-1M50 92v-8M34 88l6-5M66 88l-6-5M26 76h9M74 76h-9', 'ink', 4),
  // Ätzperlen: three pearls in a narrow stream, the front one with a corrosion ring
  adrop: (c) => pen('M50 14a9 9 0 1 0 0.01 0ZM50 40a10 10 0 1 0 0.01 0ZM50 66a12 12 0 1 0 0.01 0Z', c) + strokes('M30 78a22 22 0 0 0 40 0', 'var(--danger)', 4),
  // Rostwolke: a jagged clot of rust with two flakes above
  rdrop: (c) => pen('M50 24L58 38L68 41L66 52L74 61L67 69L66 79L54 78L47 85L39 77L29 77L30 65L25 57L34 49L35 39L43 37Z', c) + pen('M36 12l5 7-5 7-5-7zM62 8l4 6-4 6-4-6z', 'var(--danger)'),
  // Säureschauer: a thick drop bursting to both sides; Trockenschauer: a drop that ends in a ring of short strokes
  acidrop: (c) => pen('M50 6C61 24 70 34 70 46A20 20 0 0 1 30 46C30 34 39 24 50 6Z', c) + pen(circ(20, 74, 7) + circ(50, 84, 8) + circ(80, 74, 7), 'control'),
  drydrop: (c) => pen('M50 6C58 19 64 26 64 34A14 14 0 0 1 36 34C36 26 42 19 50 6Z', c) + strokes('M50 60v-3M50 92v-9M30 86l8-7M70 86l-8-7M20 68h12M80 68H68', 'ink', 5),
  // Mammatuswolke: a full pouch below a strip of cloud, its rain falling
  pouch: (c) => pen('M12 30A13 13 0 0 1 30 14A18 18 0 0 1 62 12A14 14 0 0 1 86 30Z', 'ink') + pen('M28 30C23 48 32 64 50 64C68 64 77 48 72 30Z', c) + strokes('M38 72v18M50 74v20M62 72v18', c, 5) + strokes('M37 38q1 10 9 15', 'ink', 3),
  // a big cloud between two small ones
  flock: (c) => pen('M26 50A12 12 0 0 1 30 27A18 18 0 0 1 62 23A13 13 0 0 1 74 48A9 9 0 0 1 68 50Z', 'ink') + pen('M10 80A9 9 0 0 1 14 63A11 11 0 0 1 33 63A9 9 0 0 1 38 80Z', c) + pen('M62 80A9 9 0 0 1 66 63A11 11 0 0 1 85 63A9 9 0 0 1 90 80Z', c) + strokes('M18 87v7M31 87v7M70 87v7M83 87v7', c, 4),
  xring: (c) => G.ring(c), xgust: (c) => G.gust(c), xcurtain: (c) => G.curtain(c), xflake: (c) => G.bflake(c), xrust: (c) => G.rdrop(c), xpouch: (c) => G.pouch(c),
  // Kopfgeld: a coin
  coin: () => pen(circ(50, 50, 32), 'special') + strokes('M50 34V66M41 41q9-8 18 0M41 59q9 8 18 0', 'ink', 4),
  slot: () => `<rect x="18" y="18" width="64" height="64" rx="14" fill="none" style="stroke:var(--cat-projectile)" stroke-width="4" stroke-dasharray="9 7" filter="url(#${ROUGH})"/><text x="50" y="62" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="34" style="fill:var(--ink)">+1</text>`,
};
/** Extra projectiles take a slot: they are drawn inside a dashed frame. */
const EXTRA: Glyph[] = ['mist', 'sbolt', 'sun', 'hail3', 'flake', 'whirl', 'acidrop', 'drydrop', 'xring', 'xgust', 'xcurtain', 'xflake', 'xrust', 'xpouch'];

const LINES: Partial<Record<Mod, string>> = {
  up: 'M20 31V10M11 19l9-9 9 9', down: 'M20 9v21M11 21l9 9 9-9',
  // Schneller: two chevrons kept inside the disc's rim (owner, 2026-12-16: the left one touched it)
  fast: 'M11.5 13l7 7-7 7M21.5 13l7 7-7 7',
  big: 'M10 30L30 10M10 30v-9M10 30h9M30 10h-9M30 10v9', small: 'M9 31l9-9M18 22v8M18 22h-8M31 9l-9 9M22 18h8M22 18v-8', pierce: 'M7 20h26M26 13l7 7-7 7M17 10v20',
  jump: 'M8 27l7-14 7 14 8-14', wind: 'M8 14h16a4 4 0 1 0-4-4M8 21h20a4 4 0 1 1-4 4M8 28h9', time: 'M20 13v8l5 3', split: 'M20 22V10M20 22l-9 8M20 22l9 8',
};
const DRAWN: Partial<Record<Mod, string>> = {
  // Öfter (owner, 2026-12-16): a circle arrow running clockwise; the head is a filled triangle set on the arc's end,
  // across it and pointing on along it, so no arm of it lies on the arc (a chevron head's inner arm did); the whole
  // sign sits 1.5 to the right, so the head does not pull it off centre
  rate: '<path d="M28.9 15.3A9 9 0 1 1 13 17.4" fill="none" style="stroke:var(--ink)" stroke-width="3.6" stroke-linecap="round"/>'
    + '<path d="M8.7 15.8L15.1 11.8L17.4 19Z" style="fill:var(--ink);stroke:var(--ink)" stroke-width="1.4" stroke-linejoin="round"/>',
  plus: '<text x="20" y="27.5" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="19" style="fill:var(--ink)">+1</text>',
  wet: pen('M20 7c5 8 8.5 12 8.5 16.5a8.5 8.5 0 0 1-17 0C11.5 19 15 15 20 7Z', 'projectile'),
  cold: `<path d="${flake(20, 20, 1.45)}" style="stroke:var(--cat-weapon)" stroke-width="1.7" stroke-linecap="round"/>`,
  zap: pen('M23 5L11 22h8.5l-3 13 12-17h-8.5z', 'special'),
  shield: pen('M20 6l12 4.5v8.5c0 7.5-5.2 13-12 15.5C13.2 32 8 26.5 8 19v-8.5z', 'control'),
  boom: pen('M20 5l3 8.5 8.5-3-3 8.5 8.5 3-8.5 3 3 8.5-8.5-3-3 8.5-3-8.5-8.5 3 3-8.5-8.5-3 8.5-3-3-8.5 8.5 3z', 'risk'),
};
const MOD_COLOUR: Partial<Record<Mod, string>> = { up: 'var(--success)', down: 'var(--danger)' };
const mod = (m: Mod | undefined, x: number, y: number) => {
  if (!m) return '';
  const col = MOD_COLOUR[m];
  const inner = DRAWN[m] ?? `${m === 'time' ? '<circle cx="20" cy="21" r="10" fill="none" style="stroke:var(--ink)" stroke-width="3.2"/>' : ''}<path d="${LINES[m]}" fill="none" style="stroke:${col ?? 'var(--ink)'}" stroke-width="${col ? 4.6 : 3.6}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<g transform="translate(${x} ${y})"><circle cx="20" cy="20" r="18" style="fill:var(--surface);stroke:var(--ink)" stroke-width="3" filter="url(#${ROUGH})"/>${inner}</g>`;
};

/** Each cloud's base weapon; 'W' in the card table stands for it. */
export const BASE_GLYPH: Record<AvatarId, Glyph> = { rainCloud: 'drop', thundercell: 'bolt', rainbowCloud: 'beam', hailCloud: 'hail', swirlCloud: 'ring', gustCloud: 'gust', auroraCloud: 'curtain', tornadoCloud: 'funnel', bloodSnowCloud: 'bflake', virgaCloud: 'streaks', acidCloud: 'adrop', rustCloud: 'rdrop', mammatusCloud: 'pouch', flockCloud: 'flock' };

/** Base sign and modifiers per card, from the concept page. */
const ICONS: Record<CardId | RetiredCard, [Glyph | 'W', Mod?, Mod?]> = {
  heavyRain: ['W', 'rate'], fatDrops: ['W', 'up', 'big'], downdraft: ['W', 'up', 'jump'], compact: ['cloud', 'small'], updraft: ['cloud', 'fast'], cloudCover: ['cloud', 'shield'],
  haze: ['eshot', 'down'], quench: ['eshot', 'wet'], humidAir: ['star', 'rate'], staticBuildup: ['star', 'zap'], afterglow: ['star', 'time'],
  secondCell: ['star', 'plus'], wetness: ['foe', 'wet'], charged: ['foe', 'jump'], chilled: ['foe', 'cold'], gusts: ['foe', 'wind'],
  heatLightning: ['sbolt'], snowFlurry: ['flake'], sunBehind: ['sun'], hailShower: ['hail3'], icePellets: ['hail3', 'cold'], whirlwind: ['whirl'], drizzleVeil: ['mist'], acidShower: ['acidrop'], dryShower: ['drydrop', 'cold'],
  // the other clouds' attacks as extras: their own sign inside the slot frame
  swirlRing: ['xring'], windGust: ['xgust'], lightCurtain: ['xcurtain'], bloodFlakes: ['xflake'], rustShower: ['xrust'], pouchPour: ['xpouch'],
  weatherFront: ['slot'], stormFront: ['W', 'up', 'big'], endlessRain: ['W', 'rate', 'down'], heatStorm: ['foe', 'boom', 'fast'],
  closeCall: ['eshot', 'up'], lowPass: ['aim', 'up'], overvoltage: ['star', 'rate', 'boom'], bounty: ['coin', 'boom'],
  spray: ['drop', 'plus'], soakedThrough: ['drop', 'pierce'], aftershower: ['drop', 'split'], downpour: ['star', 'time'],
  chainReaction: ['bolt', 'jump'], flashover: ['bolt', 'up'], lightningRod: ['eshot', 'zap'], thunderclap: ['star', 'down'],
  refraction: ['beam', 'jump'], afterimage: ['beam', 'time'], glare: ['foe', 'down'], spectrum: ['star', 'plus'],
  broadFront: ['hail', 'plus'], graupel: ['hail', 'split'], iceCore: ['hail', 'pierce'], whiteout: ['star', 'cold'],
  whirlpool: ['ring', 'big'], seaSpray: ['ring', 'split'], catchRing: ['eshot', 'down'], stormEye: ['star', 'small'],
  downburst: ['gust', 'big'], galeWarning: ['gust', 'jump'], slipstream: ['eshot', 'down'], stormLow: ['star', 'time'],
  touchdown: ['funnel', 'down'], inertia: ['funnel', 'time'], wallCloud: ['eshot', 'down'], thermal: ['star', 'up'],
  corona: ['curtain', 'big'], magnetStorm: ['curtain', 'down'], lightVeil: ['curtain', 'time'], stardust: ['star', 'zap'],
  puddles: ['star', 'wet'],
  boilingPoint: ['W', 'time'], coldBlood: ['W', 'shield'], deepScour: ['foe', 'plus'], shatter: ['W', 'split'],
  moistBelow: ['W', 'pierce'], coldPool: ['W', 'cold'], denseVeil: ['W', 'plus'], evapCooling: ['star', 'cold'],
  wideDrops: ['eshot', 'big'], concentrate: ['W', 'up'], corrode: ['eshot', 'boom'], acidSplash: ['W', 'split'],
  wideRust: ['eshot', 'big'], deepRust: ['W', 'up'], rustThrough: ['eshot', 'boom'], rustSplash: ['W', 'split'],
  heavyPouches: ['W', 'big'], suction: ['eshot', 'rate'], washout: ['eshot', 'wet'], bulging: ['W', 'up'],
  bellwether: ['flock', 'up'], tightFlock: ['flock', 'plus'], widePasture: ['flock', 'big'], ballOfWool: ['eshot', 'shield'],
  overDamage: ['W', 'up', 'plus'], overRate: ['W', 'rate', 'plus'], overCharge: ['star', 'rate', 'plus'], overCoins: ['cloud', 'up', 'plus'],
};

function draw(base: Glyph, c: Colour, m1?: Mod, m2?: Mod): string {
  const inner = EXTRA.includes(base)
    ? `<rect x="3" y="3" width="94" height="94" rx="20" fill="none" style="stroke:var(--cat-projectile)" stroke-width="3.5" stroke-dasharray="9 7" filter="url(#${ROUGH})"/><g transform="translate(10 8) scale(.8)">${G[base](c)}</g>`
    : G[base](c);
  return inner + mod(m1, 58, 58) + mod(m2, 2, 58);
}

/** The markup is built once per pictogram, so re-renders hand the same string to v-html. */
const memo = new Map<string, string>();
const once = (key: string, make: () => string) => {
  let m = memo.get(key);
  if (m === undefined) memo.set(key, (m = make()));
  return m;
};

/** The inner markup of a card's pictogram (viewBox 0 0 100 100) for this cloud, coloured by the card's category. */
export function cardIcon(id: CardId | RetiredCard, category: Category, avatar: AvatarId): string {
  const [base, m1, m2] = ICONS[id] ?? ['aim'];
  return once(`${id} ${category} ${avatar}`, () => draw(base === 'W' ? BASE_GLYPH[avatar] : base, category, m1, m2));
}

/** A cloud's base weapon, for the left side of a synergy recipe. */
export function baseIcon(avatar: AvatarId): string {
  return once(`base ${avatar}`, () => draw(BASE_GLYPH[avatar], 'weapon'));
}

export const hasIcon = (id: string): id is CardId => id in ICONS;

/** A base sign on its own (the weather guide explains them one by one). */
export function glyphIcon(g: Glyph, c: Colour = 'weapon'): string {
  return once(`glyph ${g} ${c}`, () => draw(g, c));
}

/** A modifier disc on its own, filling the 100 × 100 box. */
export function modIcon(m: Mod): string {
  return once(`mod ${m}`, () => `<g transform="translate(4 4) scale(2.3)">${mod(m, 0, 0)}</g>`);
}

/** The modifiers in the order the weather guide lists them. */
export const MODS: Mod[] = ['up', 'down', 'rate', 'fast', 'big', 'small', 'plus', 'pierce', 'jump', 'split', 'time', 'wet', 'cold', 'wind', 'zap', 'boom', 'shield'];
/** The base signs besides the clouds' weapons. */
export const SIGNS: Glyph[] = ['cloud', 'star', 'foe', 'eshot', 'slot'];
/** The extra projectiles, each in its dashed slot frame. */
export const EXTRA_SIGNS: Glyph[] = EXTRA;

/**
 * The difficulty badges (owner, 2026-12-16: in the game's coloured-pencil hatching): a disc hatched in the level's
 * colour with a graphite outline, and its sign drawn over it in graphite – a dot for Einfach, one chevron for Normal,
 * two for Schwer, a skull for Extrem (owner, 2026-12-28). Two drawings: `small` for the badges of 14 to 20 px (coarser hatching, thicker lines, so it does not
 * turn to mush), `large` for the slider's thumb and the cloud cards (30 px and more).
 */
export type DifficultyLevel = 'easy' | 'normal' | 'hard' | 'extreme';
export const DIFFICULTY_COLOUR: Record<DifficultyLevel, string> = { easy: 'var(--band-rare)', normal: 'var(--success)', hard: 'var(--danger)', extreme: 'var(--band-epic)' };
/** The skull in paper colour with graphite eyes; small it has bigger eyes and a single gap between the teeth. */
const skull = (small: boolean) => {
  const e = small ? 9 : 8;
  return `<g filter="url(#${ROUGH})" stroke-linecap="round" stroke-linejoin="round"><rect width="100" height="100" fill="none"/>`
    + `<path d="M50 17C30 17 19 30 19 45C19 55 24 62 32 65V76Q32 81 37 81H63Q68 81 68 76V65C76 62 81 55 81 45C81 30 70 17 50 17Z" style="fill:var(--surface);stroke:var(--ink)" stroke-width="${small ? 6 : 4}"/>`
    + `<g style="fill:var(--ink)"><circle cx="37" cy="46" r="${e}"/><circle cx="63" cy="46" r="${e}"/><path d="M50 55L45.5 64H54.5Z"/></g>`
    + `<path d="${small ? 'M50 72V80' : 'M44 71V80M50 71V80M56 71V80'}" fill="none" style="stroke:var(--ink)" stroke-width="${small ? 5 : 3}"/></g>`;
};
export function difficultyIcon(level: DifficultyLevel, size: 'small' | 'large'): string {
  return once(`difficulty ${level} ${size}`, () => {
    const small = size === 'small';
    const col = DIFFICULTY_COLOUR[level];
    // contrast (owner, 2026-12-16: the small Schwer badge was hard to read): the disc is filled with the level's colour
    // and hatched over in its darker pencil, and the sign is cut out in paper colour with a graphite edge – about
    // 5:1 against the colour in both themes, where graphite on a light hatching was not
    const k = small ? 2.3 : 1.15;
    const disc = `<circle cx="50" cy="50" r="43" style="fill:${col}"/>` + pen(circ(50, 50, 43), shadeOf(col), true, k);
    const w = small ? 15 : 11;
    // one rough group over the whole box: the filter region follows the bounding box, which a thick stroke outgrows
    const mark = (d: string, sw: number) => `<g filter="url(#${ROUGH})" stroke-linecap="round" stroke-linejoin="round" fill="none"><rect width="100" height="100" stroke="none"/><path d="${d}" style="stroke:var(--ink)" stroke-width="${sw + (small ? 7 : 5)}" stroke-opacity=".9"/><path d="${d}" style="stroke:var(--surface)" stroke-width="${sw}"/></g>`;
    const sign = level === 'easy'
      ? `<circle cx="50" cy="50" r="${small ? 17 : 15}" style="fill:var(--ink)" filter="url(#${ROUGH})"/><circle cx="50" cy="50" r="${small ? 12 : 11}" style="fill:var(--surface)" filter="url(#${ROUGH})"/>`
      : level === 'extreme'
        ? skull(small)
        : level === 'normal'
        ? mark('M29 60L50 39L71 60', w)
        : small
          // the small badge: the two chevrons further apart, so they do not merge
          ? mark('M30 46L50 26L70 46', 12) + mark('M30 76L50 56L70 76', 12)
          : mark('M29 50L50 29L71 50', w) + mark('M29 72L50 51L71 72', w);
    return disc + sign;
  });
}

/**
 * A strip of pencil hatching `w` × `h` (in px when drawn 1:1), for the difficulty slider's track: strokes at -32° with
 * a sparse second layer and the paper grain, in a colour or a CSS variable. The caller clips it to the track's shape.
 */
export function hatchStrip(w: number, h: number, col: string): string {
  return once(`strip ${w} ${h} ${col}`, () => {
    reseed(`strip${w}${h}${col}`);
    const layer = (ang: number, gap: number, sw: number, op: [number, number]) => {
      // parallel strokes `gap` apart, each through a point on the strip's middle line and long enough to cross it
      const a = (ang * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a), L = h / Math.abs(dy) / 2 + 2;
      let d = '';
      for (let x = -L; x <= w + L; x += (gap / Math.abs(dy)) * (0.7 + rnd() * 0.6)) {
        const j = (rnd() - 0.5) * 1.5;
        d += `<path d="M${f(x - dx * L + j)} ${f(h / 2 - dy * L)}L${f(x + dx * L - j)} ${f(h / 2 + dy * L)}" stroke-opacity="${(op[0] + rnd() * (op[1] - op[0])).toFixed(2)}" stroke-width="${f(sw * (0.7 + rnd() * 0.6))}"/>`;
      }
      return d;
    };
    return `<g style="stroke:${cssVar(col)}" stroke-linecap="round" fill="none" filter="url(#${GRAIN})">${layer(-32, 2.8, 1.3, [0.6, 1])}${layer(-23, 5.6, 1, [0.25, 0.55])}</g>`;
  });
}
