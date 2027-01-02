import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import type { CampaignId } from './campaigns';
import { BACKDROP } from './campaignSprites';
import { FIELD_H as H, FIELD_W as W } from './field';
import { seeded } from './randomizer';
import type { Sprites } from './sprites';

/**
 * The Randomizer's background (plan 28, owner: "ähnlich dem Stil von AC Shadows"): one world with jagged rifts that show others, a white glowing
 * edge of pixels, threads of light, a neighbourhood that crumbles into a grid of dots, and rising dust. The wave's picture is
 * drawn once into canvases; each frame moves only the dust, the sparks on the edges and the small marks. At the boss its own
 * world is there, with what is left of the last wave's at the field's edges.
 */
export interface RiftView {
  layer: Container;
  /** `age`: seconds since the wave began (its rifts tear open); `t`: a running clock. */
  update(age: number, t: number, still: boolean): void;
  destroy(): void;
}

/** A pixel of the edges, the width of a rift's columns, canvas pixels per field unit. */
const C = 3;
const CW = 12;
const RES = 1.5;
/** Seconds a rift takes to open. */
export const TEAR = 0.9;
/** Where a world's horizon lies, so a rift shows it and not only sky. */
const HORIZON: Record<CampaignId, number> = { city: 500, forest: 470, mountains: 520, ocean: 480, mine: 420, night: 500, prairie: 470 };
/** Light paper turns to night by multiplying, dark paper gets a thin veil: orange shots keep 3:1 nearly everywhere. */
const LIGHT: CampaignId[] = ['forest', 'mountains', 'prairie'];
const TAU = Math.PI * 2;

type Ctx = CanvasRenderingContext2D;
function canvas(): [HTMLCanvasElement, Ctx] {
  const cv = document.createElement('canvas');
  cv.width = W * RES;
  cv.height = H * RES;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.scale(RES, RES);
  return [cv, g];
}

/** A world's background in field units, from the sprites already drawn. */
function paintWorld(g: Ctx, textures: Sprites, c: CampaignId, dy = 0): void {
  const { sky, ground, y } = BACKDROP[c];
  for (const [name, top] of [[sky, 0], [ground, y]] as const) {
    const tx = textures[name]?.[0];
    const img = tx?.source?.resource as HTMLCanvasElement | undefined;
    if (!img?.width) continue;
    const h = (W * img.height) / img.width;
    g.drawImage(img, 0, top + dy, W, h);
    // moved down: the sky's first rows fill the gap above
    if (name === sky && dy > 0) g.drawImage(img, 0, 0, img.width, 4, 0, 0, W, dy + 1);
  }
}
function toNight(g: Ctx, c: CampaignId, rift: boolean): void {
  const light = LIGHT.includes(c);
  if (light) g.globalCompositeOperation = 'multiply';
  g.fillStyle = light ? (rift ? '#465385' : '#434f80') : `rgba(9,13,30,${rift ? 0.36 : 0.46})`;
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
}

interface Rift { x: number; y: number; rx: number; ry: number; cols: [number, number, number][]; edge: [number, number][] }
/** The outline: columns of random height, its border as pixels. */
function outline(r: () => number, x: number, y: number, rx: number, ry: number): Rift {
  const cols: [number, number, number][] = [];
  const m = Math.ceil(rx / CW);
  const snap = (v: number) => Math.round(v / C) * C;
  for (let i = -m; i <= m; i++) {
    const u = Math.min(1, Math.abs(i * CW) / rx);
    const e = Math.sqrt(Math.max(0, 1 - u ** 2.4)) * ry;
    if (e < 6) continue;
    cols.push([snap(x + i * CW), snap(y - e - (r() - 0.5) * ry * 0.34), snap(y + e * 0.92 + (r() - 0.5) * ry * 0.34)]);
  }
  const inside = new Set<number>();
  const id = (a: number, b: number) => (a + 600) * 4000 + b + 1000;
  for (const [a, t, b] of cols) for (let v = t; v < b; v += C) for (let q = 0; q < CW; q += C) inside.add(id(a + q, v));
  const edge: [number, number][] = [];
  for (const [a0, t, b] of cols) for (let v = t; v < b; v += C) for (let q = 0; q < CW; q += C) {
    const a = a0 + q;
    if (a < 0 || a > W || v < 0 || v > H) continue;
    if (!inside.has(id(a - C, v)) || !inside.has(id(a + C, v)) || !inside.has(id(a, v - C)) || !inside.has(id(a, v + C))) edge.push([a, v]);
  }
  return { x, y, rx, ry, cols, edge };
}
const clipTo = (g: Ctx, rift: Rift) => {
  g.beginPath();
  for (const [a, t, b] of rift.cols) if (b > t) g.rect(a, t, CW, b - t);
  g.clip();
};
/** A short line of light that fades downwards (`len` < 0: upwards). */
function thread(g: Ctx, x: number, y: number, w: number, len: number, alpha: number): void {
  const l = g.createLinearGradient(0, y, 0, y + len);
  l.addColorStop(0, `rgba(214,234,255,${alpha})`);
  l.addColorStop(1, 'rgba(214,234,255,0)');
  g.fillStyle = l;
  g.fillRect(x, Math.min(y, y + len), w, Math.abs(len));
}
/** The glowing edge, torn in places, with threads of light running off it. */
function glow(g: Ctx, r: () => number, rift: Rift): void {
  g.save();
  g.shadowColor = 'rgba(190,222,255,.95)';
  g.shadowBlur = 7 * RES;
  const off = () => (r() < 0.18 ? (r() - 0.5) * 7 : 0);
  for (const [a, b] of rift.edge) {
    if (r() < 0.16) continue;
    g.fillStyle = `rgba(236,245,255,${(0.45 + r() * 0.45).toFixed(2)})`;
    g.fillRect(a + off(), b + off(), C, C);
  }
  g.restore();
  for (const [a, t, b] of rift.cols) {
    if (r() < 0.55) thread(g, a + (r() < 0.5 ? 0 : CW - 2), b, 1.6, 14 + r() * rift.ry * 0.45, 0.42);
    if (r() < 0.4) thread(g, a + (r() < 0.5 ? 0 : CW - 2), t, 1.6, -(10 + r() * rift.ry * 0.3), 0.36);
  }
}

/** One rift's picture: the other world, its picture shifted in stripes, light falling in from above, the edge. */
function paintRift(r: () => number, textures: Sprites, rift: Rift, c: CampaignId): HTMLCanvasElement {
  const [cv, g] = canvas();
  g.save();
  clipTo(g, rift);
  g.fillStyle = '#070a16';
  g.fillRect(0, 0, W, H);
  paintWorld(g, textures, c, Math.round(rift.y + rift.ry * 0.35 - HORIZON[c]));
  toNight(g, c, true);
  for (let i = 0; i < 9; i++) {
    const y = rift.y - rift.ry + r() * rift.ry * 2;
    const h = 2 + r() * 9;
    const o = (r() - 0.5) * 22;
    if (y < 0 || y + h > H) continue;
    g.drawImage(cv, 0, y * RES, W * RES, h * RES, o, y, W, h);
    g.fillStyle = 'rgba(190,225,255,.10)';
    g.fillRect(0, y, W, 1);
  }
  for (let i = 0; i < 10; i++) {
    const col = rift.cols[Math.floor(r() * rift.cols.length)];
    thread(g, col[0] + r() * 8, col[1], 2 + r() * 6, 70, 0.34);
  }
  g.restore();
  glow(g, r, rift);
  return cv;
}

interface Mote { x: number; y: number; s: number; v: number; a: number; p: number }
interface Mark { x: number; y: number; k: number; p: number; s: number }
const PALE = 0xdcebff;
function drawMark(g: Graphics, { x, y, k, s }: Mark): void {
  if (k === 0) g.moveTo(x - s, y).lineTo(x + s, y).moveTo(x, y - s).lineTo(x, y + s);
  else if (k === 1) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.moveTo(x + a * s, y + b * s * 0.45).lineTo(x + a * s, y + b * s).lineTo(x + a * s * 0.45, y + b * s);
  else if (k === 2) g.moveTo(x - 3, y - 3).lineTo(x + 3, y + 3).moveTo(x + 3, y - 3).lineTo(x - 3, y + 3);
  else for (let i = 0; i < 7; i++) g.moveTo(x - 20 + i * 6, y).lineTo(x - 20 + i * 6 + (i % 3 ? 2 : 4), y);
}

/** `wave` 1 to 10 with `home` and the worlds of its rifts; 11: the boss's world shows through, `home` is what is left at the edges. */
export function createRiftView(textures: Sprites, seed: number, wave: number, home: CampaignId, others: readonly CampaignId[]): RiftView {
  const r = seeded(seed + wave * 7919);
  const boss = wave > 10;
  const layer = new Container();
  const made: Texture[] = [];
  const show = (cv: HTMLCanvasElement) => {
    const tx = Texture.from(cv, true);
    made.push(tx);
    const sp = new Sprite(tx);
    sp.scale.set(1 / RES);
    return sp;
  };
  const [cv, g] = canvas();
  paintWorld(g, textures, home);
  toNight(g, home, false);
  const n = boss ? 1 : others.length;
  const first = r() < 0.5 ? 118 : 242;
  const spots = [[first, 250], [first > 180 ? 84 : 280, 455], [first > 180 ? 70 : 290, n > 2 ? 175 : 400]];
  const rifts = Array.from({ length: n }, (_, i) => (boss ? outline(r, 180, 330, 205, 400) : outline(r, spots[i][0], spots[i][1], (i ? 34 : 52) + wave * (i ? 2.4 : 5), (i ? 52 : 88) + wave * (i ? 3 : 7))));
  const side = rifts[0].x > 180 ? -1 : 1;
  if (boss) {
    g.save();
    g.globalCompositeOperation = 'destination-out';
    clipTo(g, rifts[0]);
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    g.restore();
    glow(g, r, rifts[0]);
    // nothing behind the HUD: its ink fits the boss's own sky
    const fade = g.createLinearGradient(0, 110, 0, 165);
    fade.addColorStop(0, '#000');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = fade;
    g.fillRect(0, 0, W, 165);
    g.restore();
  } else {
    // the world next to a rift falls apart into a grid of dots
    const spread = 0.35 + 0.065 * wave;
    for (let y = 0; y < H; y += 6) for (let x = 0; x < W; x += 6) {
      const near = Math.min(...rifts.slice(0, 2).map((d, i) => (i === 0
        ? Math.hypot((x - (d.x + side * (d.rx + 30))) / (110 * spread + 20), (y - (d.y + d.ry * 0.75)) / (150 * spread + 20))
        : Math.hypot((x - d.x) / (90 * spread + 20), (y - d.y - 40) / (90 * spread + 20)))));
      if (near + r() * 0.35 >= 1) continue;
      g.fillStyle = 'rgba(8,10,22,.8)';
      g.fillRect(x, y, 6, 2.4);
      g.fillRect(x, y, 2.4, 6);
      if (r() < 0.1) g.fillRect(x, y, 6, 6);
    }
  }
  layer.addChild(show(cv));
  const torn = boss ? [] : rifts.map((d, i) => {
    const sp = show(paintRift(r, textures, d, others[i]));
    sp.pivot.set(d.x * RES, d.y * RES);
    sp.position.set(d.x, d.y);
    layer.addChild(sp);
    return sp;
  });
  const bits = new Graphics();
  layer.addChild(bits);
  const dust: Mote[] = Array.from({ length: Math.round(boss ? 50 : 60 + wave * 11) }, () => {
    const o = rifts[Math.floor(r() * n)];
    const a = r() * TAU;
    const k = 0.9 + r() * r() * 1.6;
    return { x: o.x + Math.cos(a) * o.rx * k + (r() < 0.5 ? side * r() * 120 : 0), y: o.y + Math.sin(a) * o.ry * k, s: r() < 0.1 ? 3.4 : r() < 0.5 ? 2.2 : 1.4, v: 3 + r() * 9, a: 0.2 + r() * 0.5, p: r() * TAU };
  }).filter((p) => p.x > 0 && p.x < W);
  const marks: Mark[] = Array.from({ length: boss ? 5 : Math.round(4 + wave * 0.7) }, () => ({ x: 14 + r() * (W - 28), y: 110 + r() * 470, k: Math.floor(r() * 4), p: r() * TAU, s: 4 + r() * 5 }));
  let drawn = false;
  return {
    layer,
    update(age, t, still) {
      const open = still ? 1 : 1 - Math.max(0, 1 - age / TEAR) ** 2;
      for (const sp of torn) sp.scale.set((0.25 + 0.75 * open) / RES, Math.max(0.02, open) / RES);
      // nothing moves: one picture is enough
      if (still && drawn) return;
      drawn = still;
      bits.clear();
      for (const p of dust) {
        const y = still ? p.y : (((p.y - t * p.v) % H) + H) % H;
        bits.rect(p.x, y, p.s, p.s).fill({ color: PALE, alpha: p.a * open * (still ? 0.8 : 0.65 + 0.35 * Math.sin(t * 1.2 + p.p)) });
      }
      if (!still && open === 1) for (const d of rifts) for (let i = 0; i < 20 && d.edge.length; i++) {
        const at = t * 1.6 + i * 0.37;
        const [a, b] = d.edge[(i * 131 + Math.floor(at) * 57) % d.edge.length];
        bits.rect(a - 0.5, b - 0.5 - (at % 1) * 5, C + 1, C + 1).fill({ color: 0xffffff, alpha: Math.sin((at % 1) * Math.PI) * 0.8 });
      }
      for (const m of marks) {
        const alpha = still ? 0.35 : Math.max(0, Math.sin(t * 0.5 + m.p)) * 0.5;
        if (alpha < 0.03) continue;
        drawMark(bits, m);
        bits.stroke({ width: 1.2, color: PALE, alpha });
      }
    },
    destroy() {
      layer.destroy({ children: true });
      for (const tx of made) tx.destroy(true);
    },
  };
}
