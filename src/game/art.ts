/**
 * Pencil-style art (plan 01 §3), drawn in code onto canvases at load time: an opaque base, diagonal
 * hatching with a crossed darker hatching on the shadow side, a thin uneven outline in a lighter tone
 * and, for enemies, ember eye slits. Each sprite exists in two hatching variants that the play field
 * swaps about every 150 ms ("boiling" lines like a hand-drawn animation).
 */
export const BOIL_MS = 150;
const RES = 2;
const PAD = 4;

/** Small seeded random generator so a texture looks the same on every start. */
function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export type Path = (c: CanvasRenderingContext2D) => void;

export interface Pencil {
  w: number;
  h: number;
  path: Path;
  /** Base colour (opaque), hatching colour, outline colour. */
  fill: string;
  hatch: string;
  outline: string;
  seed: number;
  /** Ember eye slits: x, y and the gap between the two slits. */
  eyes?: [number, number, number];
  /** Extra details drawn on top, before the eyes. */
  detail?: Path;
  alpha?: number;
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil((w + 2 * PAD) * RES);
  cv.height = Math.ceil((h + 2 * PAD) * RES);
  const c = cv.getContext('2d')!;
  c.scale(RES, RES);
  c.translate(PAD, PAD);
  return [cv, c];
}

function lines(c: CanvasRenderingContext2D, w: number, h: number, step: number, slope: number, rand: () => number): void {
  c.beginPath();
  for (let x = slope > 0 ? -h * slope : 0; x < (slope > 0 ? w + 6 : w + h * -slope + 6); x += step) {
    const j = (rand() - 0.5) * 1.2;
    const over = 1 + rand() * 2;
    c.moveTo(x + j, h + over);
    c.lineTo(x + j + h * slope, -over);
  }
  c.stroke();
}

/** One hatched, outlined sprite as a canvas; `variant` 0 or 1 changes only the hatching strokes. */
export function pencilCanvas(o: Pencil, variant = 0): HTMLCanvasElement {
  const [cv, c] = canvas(o.w, o.h);
  const rand = rng(o.seed * 7 + variant * 131);
  c.globalAlpha = o.alpha ?? 1;
  // thin, slightly uneven outline, drawn first and half covered by the fill, so overlapping
  // circles (clouds) show only their outer contour
  c.strokeStyle = o.outline;
  c.lineWidth = 1.7;
  for (const [dx, dy] of [[0, 0], [0.5 * (variant ? -1 : 1), 0.4]]) {
    c.save();
    c.translate(dx, dy);
    o.path(c);
    c.globalAlpha = 0.85 * (o.alpha ?? 1);
    c.stroke();
    c.restore();
  }
  c.globalAlpha = o.alpha ?? 1;
  o.path(c);
  c.fillStyle = o.fill;
  c.fill();
  c.save();
  o.path(c);
  c.clip();
  c.lineWidth = 0.9;
  c.strokeStyle = o.hatch;
  c.globalAlpha = 0.5 * (o.alpha ?? 1);
  lines(c, o.w, o.h, 3, 0.7, rand);
  // crossed, darker hatching on the shadow side (lower right)
  c.save();
  c.beginPath();
  c.moveTo(o.w, o.h * 0.35);
  c.lineTo(o.w, o.h);
  c.lineTo(o.w * 0.3, o.h);
  c.closePath();
  c.clip();
  c.strokeStyle = '#0b0a14';
  c.globalAlpha = 0.45;
  lines(c, o.w, o.h, 3.2, -0.7, rand);
  c.restore();
  c.restore();
  c.globalAlpha = o.alpha ?? 1;
  o.detail?.(c);
  c.globalAlpha = 1;
  if (o.eyes) {
    const [x, y, gap] = o.eyes;
    c.shadowColor = '#ff7a2a';
    c.shadowBlur = 4;
    c.fillStyle = '#ffa04a';
    c.fillRect(x, y, 5, 1.6);
    c.fillRect(x + gap, y, 5, 1.6);
  }
  return cv;
}

/** A projectile with a soft halo in its own shape (a blurred, enlarged copy), not a circle. */
export function haloCanvas(w: number, h: number, path: Path, core: string, halo: string): HTMLCanvasElement {
  const margin = 6;
  const [cv, c] = canvas(w + 2 * margin, h + 2 * margin);
  c.translate(margin, margin);
  c.shadowColor = halo;
  c.shadowBlur = 10;
  c.fillStyle = halo;
  for (let i = 0; i < 2; i++) {
    path(c);
    c.fill();
  }
  c.shadowBlur = 0;
  path(c);
  c.fillStyle = core;
  c.fill();
  return cv;
}

/** Dusk sky: dark indigo paper, dense diagonal hatching, grain, and the brown smog layer below. */
export function skyCanvas(w: number, h: number, smogFrom: number): { sky: HTMLCanvasElement; smog: HTMLCanvasElement } {
  const rand = rng(99);
  const sky = document.createElement('canvas');
  sky.width = w * RES;
  sky.height = h * RES;
  const c = sky.getContext('2d')!;
  c.scale(RES, RES);
  c.fillStyle = '#1d1840';
  c.fillRect(0, 0, w, h);
  c.lineWidth = 0.8;
  for (let i = 0; i < 1800; i++) {
    const x = rand() * (w + 60) - 30;
    const y = rand() * h;
    const len = 14 + rand() * 26;
    c.strokeStyle = rand() < 0.7 ? '#3a3a86' : '#2b2864';
    c.globalAlpha = 0.12 + rand() * 0.18;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + len * 0.55, y - len);
    c.stroke();
  }
  c.globalAlpha = 1;
  const smog = document.createElement('canvas');
  smog.width = w * RES;
  smog.height = (h - smogFrom) * RES;
  const s = smog.getContext('2d')!;
  s.scale(RES, RES);
  s.fillStyle = '#3a2a22';
  s.fillRect(0, 0, w, h - smogFrom);
  s.strokeStyle = '#7a5a44';
  s.lineWidth = 0.8;
  for (let i = 0; i < 900; i++) {
    const x = rand() * (w + 40) - 20;
    const y = rand() * (h - smogFrom);
    const len = 10 + rand() * 22;
    s.globalAlpha = 0.1 + rand() * 0.2;
    s.beginPath();
    s.moveTo(x, y);
    s.lineTo(x + len * 0.55, y - len);
    s.stroke();
  }
  // paper grain over both
  for (const [ctx, cw, ch] of [[c, w, h], [s, w, h - smogFrom]] as const) {
    for (let i = 0; i < 2500; i++) {
      ctx.globalAlpha = 0.05 + rand() * 0.08;
      ctx.fillStyle = rand() < 0.5 ? '#ffffff' : '#000000';
      ctx.fillRect(rand() * cw, rand() * ch, 1, 1);
    }
  }
  return { sky, smog };
}
