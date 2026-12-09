import { MeshPlane, Texture } from 'pixi.js';

/**
 * The aurora cloud's light curtain as it is drawn (owner, 2026-12-09): it grows out of the cloud, narrow at the top and
 * widening, fades out softly to the left, the right and the bottom, and waves gently instead of showing vertical stripes
 * that wander sideways. Its damage area is still `curtainRect` (sim.ts); the soft edges lie around that rectangle.
 */

const COLS = 9;
const ROWS = 18;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The curtain's light: green near the cloud, violet towards its end, soft folds, every edge fading out. */
function curtainTexture(): Texture {
  const W = 64;
  const H = 256;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    // green (95, 224, 160) near the cloud to violet (168, 144, 255) at the end
    const k = smooth(0.15, 0.95, v);
    const r = 95 + (168 - 95) * k;
    const g = 224 + (144 - 224) * k;
    const b = 160 + (255 - 160) * k;
    for (let x = 0; x < W; x++) {
      const u = x / (W - 1);
      const side = smooth(0, 0.3, u) * smooth(0, 0.3, 1 - u);
      const ends = smooth(0, 0.06, v) * (1 - smooth(0.55, 1, v));
      // soft folds: a slow wave across, slanting a little downwards, never a hard stripe
      const folds = 0.78 + 0.22 * Math.sin(u * Math.PI * 3 + v * 4);
      const i = (y * W + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255 * side * ends * folds;
    }
  }
  ctx.putImageData(img, 0, 0);
  return Texture.from(cv);
}

export interface CurtainShape {
  /** Where the curtain hangs from: the cloud's centre and the lower edge of the cloud. */
  topX: number;
  topY: number;
  /** The damage area (curtainRect): the curtain's lower part trails towards its centre and ends around its bottom. */
  x0: number;
  x1: number;
  y1: number;
  /** Width of the cloud, where the curtain starts. */
  cloudW: number;
  time: number;
}

export function createAuroraCurtain() {
  const mesh = new MeshPlane({ texture: curtainTexture(), verticesX: COLS, verticesY: ROWS });
  mesh.autoResize = false;
  const pos = mesh.geometry.positions;

  function update(s: CurtainShape): void {
    const width = s.x1 - s.x0;
    const centre = (s.x0 + s.x1) / 2;
    // the faded tail reaches a little beyond the damage area, so the fade's middle lies about at its end
    const len = Math.max(20, (s.y1 - s.topY) * 1.25);
    // the soft side fades take 30 % on each side: the full band is wider than the damage area
    const full = width * 1.35;
    const top = Math.min(full, s.cloudW * 0.7);
    for (let j = 0; j < ROWS; j++) {
      const v = j / (ROWS - 1);
      const y = s.topY + v * len;
      // narrow at the cloud, full width after the first quarter
      const w = top + (full - top) * smooth(0, 0.3, v);
      // the top hangs from the cloud, lower down it trails towards the damage area; a slow wave grows downwards
      const cx = s.topX + (centre - s.topX) * smooth(0, 0.45, v) + Math.sin(s.time * 1.3 + v * 3.5) * 6 * v;
      for (let i = 0; i < COLS; i++) {
        const u = i / (COLS - 1);
        const ripple = Math.sin(s.time * 1.9 + u * 2.6 + v * 5) * 2.5 * v;
        const k = (j * COLS + i) * 2;
        pos[k] = cx + (u - 0.5) * w + ripple;
        pos[k + 1] = y;
      }
    }
    mesh.geometry.getBuffer('aPosition').update();
  }

  return { mesh, update };
}
