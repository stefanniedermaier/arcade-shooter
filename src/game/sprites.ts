import { CanvasSource, Rectangle, Texture } from 'pixi.js';
import type { SpriteNeed } from './campaignSprites';
import { SPRITE_FILES as FILES } from './spriteUrls';

export { spriteUrl } from './spriteUrls';

/** Hatching variants swap about every 150 ms: the lines "boil" like a hand-drawn animation (design sketches). */
export const BOIL_MS = 150;

/** Sprites drawn as repeating tiles (TilingSprite): kept out of the atlas. */
const TILES = ['seaSwell', 'seaRipple'];

/** Highest pixels per field unit for the full-screen backgrounds. */
const BG_RES = 1.25;

/**
 * Highest pixels per field unit for the sprites: 3 on phones with plenty of memory, 2 otherwise. `deviceMemory` is
 * rounded down to a power of two (a 6 GB phone reports 4) and missing in Safari and Firefox, where 2 is the safe choice
 * (iOS limits the memory of all canvases of a page).
 */
export function maxSpriteRes(nav: { deviceMemory?: number } = (typeof navigator === 'undefined' ? {} : navigator) as { deviceMemory?: number }): number {
  return (nav.deviceMemory ?? 0) >= 8 ? 3 : 2;
}

/** Sprites rasterised at the same time: drawing all of them at once needed hundreds of MB at the peak. */
const PARALLEL = 4;
/** More than this share of sprites failing to draw is an error, not a gap to fill. */
const MAX_FAILED = 0.1;

export type Sprites = Record<string, Texture[]>;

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

/**
 * A 2D canvas kept in main memory. Chrome on Android keeps ordinary 2D canvases on the GPU and may drop their pixels
 * under memory pressure: on a Redmi Note 8 the backgrounds, the cloud and the drops came out empty (the sprites drawn
 * first, which waited longest). `willReadFrequently` makes the canvas a plain bitmap that keeps what was drawn.
 */
function canvas2d(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  return [cv, cv.getContext('2d', { willReadFrequently: true })!];
}

/** A small canvas to check sprites on, so the check does not copy every full-size sprite's pixels. */
let probe: CanvasRenderingContext2D | null = null;
const PROBE = 64;

/** True if the canvas holds no visible pixel (checked on a 64 × 64 copy, enough for hatched sprites). */
function isBlank(cv: HTMLCanvasElement): boolean {
  probe ??= canvas2d(PROBE, PROBE)[1];
  probe.clearRect(0, 0, PROBE, PROBE);
  probe.drawImage(cv, 0, 0, PROBE, PROBE);
  const data = probe.getImageData(0, 0, PROBE, PROBE).data;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 8) return false;
  return true;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Drawing the sprites may hold the main thread this long before it lets the browser paint a frame. */
const FRAME_BUDGET = 40;
/** Lets the browser paint (the loading bar): the next animation frame, or a short timeout in a hidden tab, where
 * animation frames do not come. */
const nextFrame = () => new Promise<void>((r) => {
  const done = () => r();
  requestAnimationFrame(done);
  setTimeout(done, 50);
});
/** Share of the loading bar for fetching the sprite files; drawing them is the rest. */
const FETCH_SHARE = 0.25;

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
    const [cv, ctx] = canvas2d(w, h);
    ctx.drawImage(img, 0, 0, w, h);
    if (!isBlank(cv)) return cv;
    cv.width = 0; // frees the pixels now, not when the canvas is collected
    await wait(30 + attempt * 40);
  }
  return null;
}

/** A pale edge round a sprite, in field units, and its colour (the Randomizer, plan 28: dark outlines on dark ground). */
const RIM = 1.5;
const RIM_COLOUR = '#f4f0e4';
function withRim(cv: HTMLCanvasElement, res: number): HTMLCanvasElement {
  // as wide on every side, so the sprite keeps its centre
  const pad = Math.ceil((RIM + 1) * res);
  const [out, ctx] = canvas2d(cv.width + 2 * pad, cv.height + 2 * pad);
  const [edge, ink] = canvas2d(out.width, out.height);
  for (let i = 0; i < 12; i++) ink.drawImage(cv, pad + Math.cos((i * Math.PI) / 6) * RIM * res, pad + Math.sin((i * Math.PI) / 6) * RIM * res);
  ink.globalCompositeOperation = 'source-in';
  ink.fillStyle = RIM_COLOUR;
  ink.fillRect(0, 0, edge.width, edge.height);
  ctx.globalAlpha = 0.85;
  ctx.drawImage(edge, 0, 0);
  ctx.globalAlpha = 1;
  ctx.drawImage(cv, pad, pad);
  for (const c of [cv, edge]) c.width = c.height = 0;
  return out;
}

/** Side length of one atlas page in pixels; small enough for every GPU. */
const ATLAS = 2048;
/** Transparent gap between packed sprites, so neighbours never bleed into each other. */
const PAD = 2;

/**
 * Packs sprite canvases into atlas pages as they come (shelf packing; the sprites arrive roughly tallest first). Each
 * sprite's own canvas is freed as soon as it is on a page, so only a few full-size canvases exist at any time.
 * With one texture per sprite there were 50+ textures in a frame, and some GPUs/drivers then sampled the wrong texture
 * in a batch: the player cloud was invisible, smog puffs blinked and drops showed dark boxes. A handful of atlas pages
 * avoids that and draws faster.
 */
class Packer {
  private page: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private placed: [string, number, Rectangle][] = [];
  private x = 0;
  private y = 0;
  private rowH = 0;

  constructor(private readonly res: number, private readonly out: Sprites) {}

  add(name: string, variant: number, cv: HTMLCanvasElement): void {
    const w = Math.min(cv.width, ATLAS - PAD);
    const h = Math.min(cv.height, ATLAS - PAD);
    if (this.x + w + PAD > ATLAS) {
      this.x = 0;
      this.y += this.rowH;
      this.rowH = 0;
    }
    if (!this.page || this.y + h + PAD > ATLAS) {
      this.flush();
      [this.page, this.ctx] = canvas2d(ATLAS, ATLAS);
      this.x = 0;
      this.y = 0;
      this.rowH = 0;
    }
    this.ctx!.drawImage(cv, this.x + PAD, this.y + PAD);
    const r = this.res;
    this.placed.push([name, variant, new Rectangle((this.x + PAD) / r, (this.y + PAD) / r, cv.width / r, cv.height / r)]);
    // the sprite now lives on the atlas page: free its own canvas
    cv.width = 0;
    cv.height = 0;
    this.x += w + PAD;
    this.rowH = Math.max(this.rowH, h + PAD);
  }

  flush(): void {
    if (!this.page) return;
    const source = canvasSource(this.page, this.res);
    for (const [name, variant, frame] of this.placed) (this.out[name] ??= [])[variant] = new Texture({ source, frame });
    this.page = null;
    this.ctx = null;
    this.placed = [];
  }
}

/**
 * Rasterise every sprite SVG once, at `res` pixels per field unit (screen scale times device pixel
 * ratio), so lines stay sharp on high-DPI screens. Result: texture list per sprite, one per hatching variant.
 * Game sprites are packed into shared atlas pages; the full-screen backgrounds keep their own textures.
 * A variant that cannot be drawn is replaced by another variant of the same sprite, so nothing blinks.
 */
/**
 * Sprites drawn ahead of time (the boss rush, owner 2026-12-20: the next fight's world is drawn while its shop is open,
 * so the fight starts without a loading screen). One entry at most; `loadSprites` takes it when size and set match.
 */
const preloaded = new Map<string, Promise<Sprites>>();
const preloadKey = (res: number, need: SpriteNeed) => `${res}:${need.key}`;
/** Start drawing a play field's sprites in the background; a later `loadSprites` with the same size takes them. */
export function preloadSprites(res: number, need: SpriteNeed): void {
  const key = preloadKey(res, need);
  if (preloaded.has(key)) return;
  preloaded.clear();
  const p = drawSprites(res, need);
  p.catch(() => preloaded.delete(key));
  preloaded.set(key, p);
}
/** Whether sprites drawn ahead are waiting for this size and set. */
export const hasPreloaded = (res: number, need: SpriteNeed) => preloaded.has(preloadKey(res, need));

export async function loadSprites(res: number, need: SpriteNeed, onProgress?: (share: number) => void): Promise<Sprites> {
  const key = preloadKey(res, need);
  const ahead = preloaded.get(key);
  if (ahead) {
    preloaded.delete(key);
    try {
      const out = await ahead;
      onProgress?.(1);
      return out;
    } catch {
      // drawn ahead and failed: try once more now, with the loading bar
    }
  }
  return drawSprites(res, need, onProgress);
}

async function drawSprites(res: number, need: SpriteNeed, onProgress?: (share: number) => void): Promise<Sprites> {
  const out: Sprites = {};
  // every sprite file: name and hatching variant; only those the play field needs are drawn
  const all = Object.entries(FILES).flatMap(([path, url]) => {
    const m = /([^/]+)-(\d+)\.svg$/.exec(path);
    return m ? [{ name: m[1], variant: Number(m[2]), url }] : [];
  });
  const todo = all.filter((f) => need.has(f.name));
  const packer = new Packer(res, out);
  let done = 0;
  let failed = 0;
  // load the images first (small), then draw the tallest first so the atlas rows are packed tightly
  // (both steps move the bar: on a phone's first visit fetching is much of the wait)
  let fetched = 0;
  const loaded = await Promise.all(todo.map(async (f) => {
    const img = await loadImage(f.url).catch(() => null);
    onProgress?.((FETCH_SHARE * ++fetched) / todo.length);
    return { ...f, img };
  }));
  const scale = (f: { name: string }) => (f.name.startsWith('bg') && f.name !== 'bgCity' ? Math.min(res, BG_RES) : res);
  loaded.sort((p, q) => (q.img?.naturalHeight ?? 0) * scale(q) - (p.img?.naturalHeight ?? 0) * scale(p));
  const one = async (f: (typeof loaded)[number]) => {
    let cv: HTMLCanvasElement | null = null;
    try {
      if (f.img) {
        // The backgrounds are soft hatching over a full screen: a lower resolution looks the same and
        // keeps the textures small (very large canvas textures were not shown on some GPUs).
        const r = scale(f);
        cv = await rasterise(f.img, Math.ceil(f.img.naturalWidth * r), Math.ceil(f.img.naturalHeight * r));
        if (cv && need.rim?.(f.name)) cv = withRim(cv, r);
        // tiling patterns (the ocean's waves) need a texture of their own: tiled from an atlas page, phone GPUs
        // sampled them as coarse blocks (owner's screenshot, 2026-12-14)
        if (cv && (f.name.startsWith('bg') || TILES.includes(f.name))) (out[f.name] ??= [])[f.variant] = new Texture({ source: canvasSource(cv, r) });
        else if (cv) packer.add(f.name, f.variant, cv);
      }
    } catch {
      cv = null; // one sprite that cannot be drawn leaves a gap, filled below
    }
    if (!cv) failed++;
    onProgress?.(FETCH_SHARE + ((1 - FETCH_SHARE) * ++done) / loaded.length);
  };
  // a few at a time: drawing all of them at once needed hundreds of MB at the peak. Drawing is synchronous and the
  // awaits between sprites are only microtasks, so without a pause the browser painted no frame until the end: on
  // phones the loading bar stood at 0 for seconds and then jumped to 100.
  let next = 0;
  let since = performance.now();
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    while (next < loaded.length) {
      await one(loaded[next++]);
      if (performance.now() - since > FRAME_BUDGET) {
        await nextFrame();
        since = performance.now();
      }
    }
  }));
  packer.flush();
  if (failed > todo.length * MAX_FAILED) throw new Error(`${failed} of ${todo.length} sprites could not be drawn`);
  // fill gaps: a missing variant uses one that did load
  for (const list of Object.values(out)) {
    const any = list.find(Boolean);
    for (let i = 0; i < list.length; i++) list[i] ??= any!;
  }
  // sprites of other campaigns (and ones that failed for good) are empty textures, one per variant
  for (const f of all) {
    const list = (out[f.name] ??= []);
    list[f.variant] ??= list.find(Boolean) ?? Texture.EMPTY;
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
