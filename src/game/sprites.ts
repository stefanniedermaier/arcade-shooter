import { CanvasSource, Rectangle, Texture } from 'pixi.js';

/** Hatching variants swap about every 150 ms: the lines "boil" like a hand-drawn animation (design sketches). */
export const BOIL_MS = 150;

// Sprite SVGs are generated from the approved sketches by `npm run sprites` (scripts/).
const FILES = import.meta.glob('../assets/sprites/*.svg', { query: '?url', import: 'default', eager: true }) as Record<string, string>;

/** Highest pixels per field unit for the full-screen backgrounds. */
const BG_RES = 1.25;

export type Sprites = Record<string, Texture[]>;

/** URL of a sprite's first hatching variant, for images outside the play field (card pictures). */
export function spriteUrl(name: string): string | undefined {
  return Object.entries(FILES).find(([path]) => path.endsWith(`/${name}-0.svg`))?.[1];
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`sprite failed to load: ${url}`));
    img.src = url;
  });
}

/**
 * A texture source for a canvas at `res` pixels per field unit. Passing the resolution to the
 * constructor lets PixiJS compute the pixel size as `width / res * res`, which is not always a whole
 * number (394.00000000000006); it then "resizes" the canvas, and setting a canvas's size clears it –
 * the sprite stayed empty at some screen sizes. Setting the resolution afterwards keeps the size.
 */
function canvasSource(cv: HTMLCanvasElement, res: number): CanvasSource {
  const source = new CanvasSource({ resource: cv });
  source.resolution = res;
  return source;
}

/** True if the canvas holds no visible pixel (sampled on a coarse grid, enough for hatched sprites). */
function isBlank(cv: HTMLCanvasElement): boolean {
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
  const step = 4 * 7; // every 7th pixel
  for (let i = 3; i < data.length; i += step) if (data[i] > 8) return false;
  return true;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Draw an SVG image into a canvas. Safari sometimes draws SVGs with filters and masks as empty (or
 * only partly) right after loading; this showed as sprites that blinked or were missing entirely.
 * So decode first, check the result and redraw a few times until the sprite shows up.
 */
async function rasterise(img: HTMLImageElement, w: number, h: number): Promise<HTMLCanvasElement | null> {
  try {
    await img.decode();
  } catch {
    // decode() is optional; drawing still works after onload
  }
  for (let attempt = 0; attempt < 8; attempt++) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    cv.getContext('2d')!.drawImage(img, 0, 0, w, h);
    if (!isBlank(cv)) return cv;
    await wait(30 + attempt * 40);
  }
  return null;
}

/** Side length of one atlas page in pixels; small enough for every GPU. */
const ATLAS = 2048;
/** Transparent gap between packed sprites, so neighbours never bleed into each other. */
const PAD = 2;

interface Raster {
  name: string;
  variant: number;
  cv: HTMLCanvasElement;
}

/**
 * Pack the sprite canvases into as few atlas pages as possible (shelf packing, tallest first).
 * With one texture per sprite there were 50+ textures in a frame, and some GPUs/drivers then
 * sampled the wrong texture in a batch: the player cloud was invisible, smog puffs blinked and
 * drops showed dark boxes. A handful of atlas pages avoids that and draws faster.
 */
function pack(items: Raster[], res: number, out: Sprites): void {
  const sorted = [...items].sort((p, q) => q.cv.height - p.cv.height);
  let page: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let placed: [Raster, number, number][] = [];
  let x = 0;
  let y = 0;
  let rowH = 0;
  const flush = () => {
    if (!page) return;
    const source = canvasSource(page, res);
    for (const [it, px, py] of placed) {
      const frame = new Rectangle(px / res, py / res, it.cv.width / res, it.cv.height / res);
      (out[it.name] ??= [])[it.variant] = new Texture({ source, frame });
    }
    page = null;
    placed = [];
  };
  for (const it of sorted) {
    const w = Math.min(it.cv.width, ATLAS - PAD);
    const h = Math.min(it.cv.height, ATLAS - PAD);
    if (x + w + PAD > ATLAS) {
      x = 0;
      y += rowH;
      rowH = 0;
    }
    if (!page || y + h + PAD > ATLAS) {
      flush();
      page = document.createElement('canvas');
      page.width = ATLAS;
      page.height = ATLAS;
      ctx = page.getContext('2d')!;
      x = 0;
      y = 0;
      rowH = 0;
    }
    ctx!.drawImage(it.cv, x + PAD, y + PAD);
    placed.push([it, x + PAD, y + PAD]);
    x += w + PAD;
    rowH = Math.max(rowH, h + PAD);
  }
  flush();
}

/**
 * Rasterise every sprite SVG once, at `res` pixels per field unit (screen scale times device pixel
 * ratio), so lines stay sharp on high-DPI screens. Result: texture list per sprite, one per hatching variant.
 * Game sprites are packed into shared atlas pages; the full-screen backgrounds keep their own textures.
 * A variant that cannot be drawn is replaced by another variant of the same sprite, so nothing blinks.
 */
export async function loadSprites(res: number): Promise<Sprites> {
  const out: Sprites = {};
  const sprites: Raster[] = [];
  await Promise.all(
    Object.entries(FILES).map(async ([path, url]) => {
      const m = /([^/]+)-(\d+)\.svg$/.exec(path);
      if (!m) return;
      const img = await loadImage(url);
      const bg = m[1].startsWith('bg');
      // The backgrounds are soft hatching over a full screen: a lower resolution looks the same and
      // keeps the textures small (very large canvas textures were not shown on some GPUs).
      const r = bg && m[1] !== 'bgCity' ? Math.min(res, BG_RES) : res;
      const cv = await rasterise(img, Math.ceil(img.naturalWidth * r), Math.ceil(img.naturalHeight * r));
      if (!cv) return;
      if (bg) (out[m[1]] ??= [])[Number(m[2])] = new Texture({ source: canvasSource(cv, r) });
      else sprites.push({ name: m[1], variant: Number(m[2]), cv });
    }),
  );
  pack(sprites, res, out);
  // fill gaps: a missing variant uses one that did load
  for (const list of Object.values(out)) {
    const any = list.find(Boolean);
    for (let i = 0; i < list.length; i++) list[i] ??= any!;
  }
  for (const name of new Set(Object.keys(FILES).map((p) => /([^/]+)-\d+\.svg$/.exec(p)?.[1]))) {
    if (name && !out[name]) out[name] = [Texture.EMPTY];
  }
  return out;
}

/** Lightning (plan 01 §3): one continuous jagged arc through all points, with side branches and an end spark. */
export interface Bolt {
  main: [number, number][];
  branches: [number, number][][];
  spark: [number, number][][];
}

function rng(seed: number): () => number {
  let s = (seed % 2147483646) + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function boltPath(pts: [number, number][], seed: number): Bolt {
  const rnd = rng(seed);
  const main: [number, number][] = [pts[0]];
  const branches: [number, number][][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    const n = Math.max(4, Math.round(len / 9));
    const side = rnd() < 0.5 ? -1 : 1;
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const j = k === n ? 0 : (rnd() - 0.5) * Math.min(12, len * 0.14);
      const bow = Math.sin(Math.PI * t) * len * 0.07 * side;
      const x = ax + (bx - ax) * t + nx * (j + bow);
      const y = ay + (by - ay) * t + ny * (j + bow);
      main.push([x, y]);
      if (k < n && rnd() < 0.25) {
        const bl = 6 + rnd() * 8;
        const sg = rnd() < 0.5 ? -1 : 1;
        branches.push([[x, y], [x + ((bx - ax) / len) * bl + nx * bl * 0.8 * sg, y + ((by - ay) / len) * bl + ny * bl * 0.8 * sg]]);
      }
    }
  }
  const [ex, ey] = pts[pts.length - 1];
  const spark: [number, number][][] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + rnd() * 0.5;
    const r = 5 + rnd() * 4;
    spark.push([[ex, ey], [ex + Math.cos(a) * r, ey + Math.sin(a) * r]]);
  }
  return { main, branches, spark };
}
