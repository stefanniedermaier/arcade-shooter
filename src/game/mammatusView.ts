import { Container, Graphics, Sprite, Texture, TilingSprite } from 'pixi.js';
import { cloudScale } from './cards';
import { FIELD_H } from './field';
import { maxCharge, pourRect, POUR_TIME, type World } from './sim';
import type { Sprites } from './sprites';

/**
 * How the Mammatuswolke is drawn (plan 24 §3): pouches of their own below the body that swell and turn blue as they fill,
 * the rain cloud's flat layer below, as wide as the rain would fall, and the column of rain while the pouches empty.
 */

/** Where the pouches hang, in the cloud's drawing (before its scale): three, or four with Zweite Zelle. */
const HANG: Record<number, [number, number][]> = {
  3: [[-24, 7], [0, 10], [24, 7]],
  4: [[-32, 6], [-11, 10], [11, 10], [32, 6]],
};
/** The rain layer's width without a full pouch, and how far it stands out over the rain on each side. */
const LAYER_EMPTY = 40;
const LAYER_MARGIN = 14;
/** The rain's edges fade over this far; the damage ends in the fade's middle. */
export const FADE = 18;
/** Height of the rain's repeating tile and how fast it falls (units, units per second). */
export const TILE_H = 256;
export const FALL = 620;
/** Drawn at this many pixels per unit. */
export const RES = 2;

const PAPER = {
  dark: { wash: 'rgba(140,196,255,.2)', drop: '169,212,255', shine: '255,255,255', splash: 0xe4f2ff },
  light: { wash: 'rgba(60,120,200,.18)', drop: '52,108,178', shine: '236,246,255', splash: 0x2f62a4 },
};

function seeded(s: number) {
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** A tile of falling rain, repeating from top to bottom, soft at both sides. */
export function rainTile(width: number, light: boolean): Texture {
  const paper = light ? PAPER.light : PAPER.dark;
  const w = width + 2 * FADE;
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * RES);
  cv.height = TILE_H * RES;
  const ctx = cv.getContext('2d')!;
  ctx.scale(RES, RES);
  ctx.fillStyle = paper.wash;
  ctx.fillRect(0, 0, w, TILE_H);
  ctx.lineCap = 'round';
  const rnd = seeded(4711);
  for (let i = 0; i < w * 1.5; i++) {
    const x = rnd() * w;
    const y = rnd() * TILE_H;
    const len = 16 + rnd() * 46;
    const shine = i % 6 === 0;
    ctx.strokeStyle = `rgba(${shine ? paper.shine : paper.drop},${((shine ? 0.5 : 0.35) + rnd() * 0.4).toFixed(2)})`;
    ctx.lineWidth = 0.9 + rnd() * 0.9;
    ctx.beginPath();
    // drawn twice, so a stroke over the edge goes on at the other end
    for (const o of [0, -TILE_H]) {
      ctx.moveTo(x, y + o);
      ctx.lineTo(x, y + o + len);
    }
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'destination-in';
  const edge = (2 * FADE) / w;
  const fade = ctx.createLinearGradient(0, 0, w, 0);
  for (const [p, a] of [[0, 0], [0.35, 0.16], [0.7, 0.7], [1, 1]]) {
    fade.addColorStop(p * edge, `rgba(0,0,0,${a})`);
    fade.addColorStop(1 - p * edge, `rgba(0,0,0,${a})`);
  }
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, w, TILE_H);
  return Texture.from(cv);
}

export function createMammatusView(textures: Sprites, light: boolean, calm: boolean) {
  const pouches = new Container();
  const rain = new Container();
  const splash = new Graphics();
  const column = new TilingSprite({ texture: Texture.EMPTY, width: 1, height: 1 });
  column.anchor.set(0.5, 0);
  column.tileScale.set(1 / RES);
  rain.addChild(column, splash);
  rain.visible = false;
  const pairs = Array.from({ length: 4 }, () => {
    const empty = new Sprite(textures.pouchEmpty?.[0]);
    const full = new Sprite(textures.pouchFull?.[0]);
    empty.anchor.set(0.5);
    full.anchor.set(0.5);
    pouches.addChild(empty, full);
    return { empty, full };
  });
  const tiles = new Map<number, Texture>();
  let layer = LAYER_EMPTY;

  /** The layer's width at a fill of `q` pouches: at every full pouch as wide as its rain. */
  const layerAt = (w: World, q: number) => {
    const at = (n: number) => {
      if (n < 1) return LAYER_EMPTY;
      const r = pourRect(w, n);
      return r.x1 - r.x0 + 2 * LAYER_MARGIN;
    };
    const n = Math.floor(q);
    return at(n) + (at(Math.min(maxCharge(w), n + 1)) - at(n)) * (q - n);
  };

  /** Draws the frame; returns the rain layer's width. */
  function update(w: World, dt: number, boil: number, alpha: number): number {
    const on = w.special.active > 0;
    const n = w.pour.n;
    const max = maxCharge(w);
    // while they empty, the pouches run out visibly
    const q = Math.min(max, w.special.charge + (on ? n * Math.min(1, w.special.active / POUR_TIME[n - 1]) : 0));
    const k = cloudScale(w.player.r);
    const hang = HANG[max] ?? HANG[3];
    pouches.position.set(w.player.x, w.player.y);
    pouches.scale.set(k);
    pouches.alpha = alpha;
    pairs.forEach(({ empty, full }, i) => {
      const at = hang[i];
      empty.visible = full.visible = !!at;
      if (!at) return;
      const v = Math.max(0, Math.min(1, q - i));
      const sway = v >= 1 && !calm ? Math.sin(w.time * 4 + i * 2) * 0.05 : 0;
      empty.texture = textures.pouchEmpty[boil];
      full.texture = textures.pouchFull[boil];
      empty.position.set(at[0], at[1]);
      full.position.set(at[0], at[1]);
      empty.scale.set(1, 1 + 0.9 * v);
      empty.alpha = 1 - 0.9 * v;
      full.scale.set(0.76 + 0.24 * v, 0.45 + 0.55 * v + sway);
      full.alpha = v >= 1 ? 1 : 0.8 * v;
    });

    rain.visible = on && w.status === 'playing';
    splash.clear();
    if (rain.visible) {
      const r = pourRect(w);
      const width = Math.round(r.x1 - r.x0);
      let tile = tiles.get(width);
      if (!tile) tiles.set(width, (tile = rainTile(width, light)));
      if (column.texture !== tile) column.texture = tile;
      const full = width + 2 * FADE;
      column.position.set(w.player.x, r.y0);
      column.setSize(full, Math.max(1, FIELD_H - r.y0));
      column.tilePosition.set(0, calm ? 0 : (w.time * FALL) % TILE_H);
      const gone = POUR_TIME[n - 1] + w.pour.more - w.special.active;
      column.alpha = 0.8 * Math.min(1, w.special.active * 6, 0.3 + gone * 7);
      // small splashes on the ground
      for (let i = 0; i < width / 14; i++) {
        const x = r.x0 + 7 + i * 14;
        const s = calm ? 0.6 : (w.time * 3 + i * 0.37) % 1;
        splash.moveTo(x - 3 - 6 * s, FIELD_H - 3 - 9 * s).lineTo(x - 1 - 3 * s, FIELD_H - 1 - 3 * s);
        splash.moveTo(x + 3 + 6 * s, FIELD_H - 3 - 9 * s).lineTo(x + 1 + 3 * s, FIELD_H - 1 - 3 * s);
      }
      splash.stroke({ width: 1.6, color: (light ? PAPER.light : PAPER.dark).splash, alpha: 0.7 * column.alpha, cap: 'round' });
    }
    layer += (layerAt(w, on ? n : q) - layer) * Math.min(1, dt * 9);
    return layer;
  }

  return { pouches, rain, update };
}
