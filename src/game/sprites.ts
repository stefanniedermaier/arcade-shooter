import { CanvasSource, Texture } from 'pixi.js';

/** Hatching variants swap about every 150 ms: the lines "boil" like a hand-drawn animation (design sketches). */
export const BOIL_MS = 150;

// Sprite SVGs are generated from the approved sketches by `npm run sprites` (scripts/).
const FILES = import.meta.glob('../assets/sprites/*.svg', { query: '?url', import: 'default', eager: true }) as Record<string, string>;

/** Highest pixels per field unit for the full-screen backgrounds. */
const BG_RES = 1.25;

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
 * Rasterise every sprite SVG once, at `res` pixels per field unit (screen scale times device pixel
 * ratio), so lines stay sharp on high-DPI screens. Result: texture list per sprite, one per hatching variant.
 */
export async function loadSprites(res: number): Promise<Sprites> {
  const out: Sprites = {};
  await Promise.all(
    Object.entries(FILES).map(async ([path, url]) => {
      const m = /([^/]+)-(\d+)\.svg$/.exec(path);
      if (!m) return;
      const img = await loadImage(url);
      // The backgrounds are soft hatching over a full screen: a lower resolution looks the same and
      // keeps the textures small (very large canvas textures were not shown on some GPUs).
      const r = m[1].startsWith('bg') && m[1] !== 'bgCity' ? Math.min(res, BG_RES) : res;
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const cv = document.createElement('canvas');
      cv.width = Math.ceil(w * r);
      cv.height = Math.ceil(h * r);
      cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height);
      const tex = new Texture({ source: new CanvasSource({ resource: cv, resolution: r }) });
      (out[m[1]] ??= [])[Number(m[2])] = tex;
    }),
  );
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
