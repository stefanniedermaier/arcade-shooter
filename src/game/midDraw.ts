import type { Graphics } from 'pixi.js';
import { FIELD_W } from './field';
import { CRANE, FOX, WHEEL, foxAt, fuseAt, snowPath, wheelColour } from './midbosses2';
import type { World } from './sim';

/**
 * How the second mid-bosses (midbosses2.ts) are drawn beyond their enemies' sprites: scenery that cannot be hit (crane
 * mast, wheel, dark gondolas, phantoms, blast charges) as sprites, and the lines that tell what comes next.
 */
export interface MidProp { tex: string; x: number; y: number; rot?: number; flip?: boolean; alpha?: number; scale?: number }

export const WHEEL_COLOURS = [0xff5ac8, 0x4ae0ff, 0xffd84a, 0x8aff7a];

export function midProps(w: World): MidProp[] {
  const m = w.mid;
  if (!m) return [];
  const e = m.e;
  switch (m.kind) {
    case 'wreckingBall': return [{ tex: 'craneMast', x: e.x, y: e.y + 112 }];
    case 'emberFox': return m.mode !== 'jump' ? [] : m.ghosts.map((g) => ({ tex: 'emberFoxBlind', ...foxAt(g.from, g.to, Math.min(1, Math.max(0, 1 - m.modeT / FOX.jump))), flip: g.to < g.from, alpha: 0.9 }));
    case 'blastMaster': return m.fuses.flatMap((f) => f.charges.filter((c) => !c.gone && f.laid * f.pts[f.pts.length - 1].s >= c.s).map((c) => ({ tex: 'blastCharge', x: c.x, y: c.y, scale: 1.15 })));
    case 'ferrisWheel': return [
      { tex: 'wheelStand', x: e.x, y: e.y + 78 },
      { tex: 'wheelRim', x: e.x, y: e.y, rot: m.angle },
      ...m.parts.filter((c) => (c.off ?? 0) > 0).map((c) => ({ tex: 'wheelCarDark', x: c.x, y: c.y })),
    ];
    default: return [];
  }
}

/** A dashed way through points; `skip` moves the dashes along it. */
function dashes(g: Graphics, pts: { x: number; y: number }[], width: number, color: number, alpha: number): void {
  let on = true, left = 7;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    let s = 0;
    while (s < len) {
      const n = Math.min(left, len - s);
      if (on) g.moveTo(a.x + ((b.x - a.x) * s) / len, a.y + ((b.y - a.y) * s) / len).lineTo(a.x + ((b.x - a.x) * (s + n)) / len, a.y + ((b.y - a.y) * (s + n)) / len);
      s += n;
      left -= n;
      if (left <= 0) {
        on = !on;
        left = on ? 7 : 8;
      }
    }
  }
  g.stroke({ width, color, alpha, cap: 'round' });
}
const circle = (x: number, y: number, r: number, n = 48) => Array.from({ length: n + 1 }, (_, i) => ({ x: x + Math.cos((i / n) * Math.PI * 2) * r, y: y + Math.sin((i / n) * Math.PI * 2) * r }));
const arrow = (g: Graphics, x: number, y: number, a: number, size: number) => {
  for (const k of [-2.5, 2.5]) g.moveTo(x, y).lineTo(x + Math.cos(a + k) * size, y + Math.sin(a + k) * size);
};

/** `back`: under the enemies; `ink`: over the enemy shots; `warn`: the colour of announcements on this campaign's paper. */
export function drawSecondMid(w: World, back: Graphics, ink: Graphics, warn: number, calm: boolean): void {
  const m = w.mid;
  if (!m || w.status === 'cleared') return;
  const e = m.e;
  const pulse = calm ? 0.8 : 0.65 + 0.3 * Math.sin(w.time * 7);
  switch (m.kind) {
    case 'wreckingBall': {
      const b = m.parts[0];
      if (m.mode === 'idle') dashes(back, circle(e.x, e.y, CRANE.reach), 2, warn, 0.75);
      if (!b) break;
      back.moveTo(e.x, e.y).lineTo(b.x, b.y).stroke({ width: 3, color: 0xd0ccd8, alpha: 0.95 });
      // how much swing is left in the ball
      const k = Math.max(0, (b.taps ?? 0) / CRANE.brake);
      if (m.mode === 'idle' && k < 0.98) back.moveTo(b.x, b.y - b.r - 5).arc(b.x, b.y, b.r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k).stroke({ width: 3, color: 0xffe090, alpha: 0.95 });
      // crashed: stars over the crane
      if (m.mode === 'down') for (let i = 0; i < 3; i++) {
        const a = (calm ? 0 : w.time * 4) + (i * Math.PI * 2) / 3;
        ink.star(e.x + Math.cos(a) * 34, e.y - 52 + Math.sin(a) * 9, 5, 5, 2.4).fill({ color: 0xffe070 });
      }
      break;
    }
    case 'emberFox':
      if (m.mode === 'jump') for (const j of [{ from: m.from, to: m.slot }, ...m.ghosts]) dashes(back, Array.from({ length: 21 }, (_, i) => foxAt(j.from, j.to, i / 20)), 2, warn, 0.6);
      break;
    case 'sootBall': {
      if (m.mode !== 'idle') break;
      const way = snowPath(e.x, e.y, m.vx, m.vy, e.r);
      dashes(back, way, 2.2, warn, 0.8);
      if (m.parts.some((p) => p.kind === 'sootTwin')) dashes(back, way.map((p) => ({ x: FIELD_W - p.x, y: p.y })), 2.2, warn, 0.8);
      break;
    }
    case 'trashKraken':
      for (const a of m.arms) if (a.state === 'warn') for (let i = 0; i < 5; i++) {
        const t = (w.time * 0.9 + i * 0.23) % 1;
        const x = 10 + i * 11;
        back.circle(a.side < 0 ? x : FIELD_W - x, a.y + 14 - t * 34, 3 + (i % 3) * 1.6).stroke({ width: 1.8, color: 0xdff4f0, alpha: 1 - t * 0.6 });
      }
      for (const b of m.blots) {
        const near = Math.hypot(b.x - w.player.x, b.y - w.player.y) < b.r + 26;
        const r = b.r * (0.55 + 0.45 * Math.min(1, b.life * 1.6));
        const alpha = Math.min(1, b.life * 2.4) * (near ? 0.5 : 0.9);
        const pts: number[] = [];
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * Math.PI * 2;
          const k = r * (1 + 0.12 * Math.sin(a * 5 + b.x) + 0.07 * Math.sin(a * 3 + b.y));
          pts.push(b.x + Math.cos(a) * k, b.y + Math.sin(a) * k * 0.8);
        }
        ink.poly(pts).fill({ color: 0x0a0814, alpha });
        ink.circle(b.x + r * 1.05, b.y + r * 0.62, 6).fill({ color: 0x0a0814, alpha });
        // shots under the ink always show their outline
        for (const s of w.enemyShots) if (((s.x - b.x) / r) ** 2 + ((s.y - b.y) / (r * 0.8)) ** 2 < 1.15) ink.circle(s.x, s.y, s.r + 1).stroke({ width: 1.8, color: 0xff9a4a, alpha: 0.95 });
      }
      break;
    case 'blastMaster':
      for (const f of m.fuses) {
        const total = f.pts[f.pts.length - 1].s;
        const end = f.laid * total;
        const line = f.pts.filter((p) => p.s <= end && (f.back || p.s >= f.at));
        for (const c of f.charges) if (!c.gone && c.s <= end) {
          const soon = !f.back && f.laid >= 1 && c.s - f.at < 110;
          back.circle(c.x, c.y, 50).fill({ color: 0xff6a1a, alpha: soon ? 0.2 : 0.08 });
          dashes(back, circle(c.x, c.y, 50, 32), soon ? 3 : 2, warn, soon ? pulse : 0.6);
        }
        if (line.length < 2) continue;
        const from = f.laid >= 1 && !f.back ? fuseAt(f, f.at) : line[0];
        const trace = () => {
          back.moveTo(from.x, from.y);
          for (const p of line) back.lineTo(p.x, p.y);
        };
        trace();
        back.stroke({ width: 6, color: 0x1c140e, alpha: 0.9, join: 'round' });
        trace();
        back.stroke({ width: 2.6, color: 0xd8c8a8, join: 'round' });
      }
      break;
    case 'ferrisWheel': {
      if (m.mode === 'enter') break;
      if (m.phase === 2) {
        // the colour that fires now rings the hub; an arrow tells the next turn
        back.circle(e.x, e.y, 34).stroke({ width: 4, color: WHEEL_COLOURS[wheelColour(m)], alpha: 0.95 });
        if (m.flip < 1.2) {
          const r = WHEEL.r + 34, a0 = -Math.PI / 2, dir = -m.spin;
          const a1 = a0 + dir * 0.7;
          back.moveTo(e.x + Math.cos(a0 - dir * 0.5) * r, e.y + Math.sin(a0 - dir * 0.5) * r).arc(e.x, e.y, r, a0 - dir * 0.5, a1, dir < 0);
          arrow(back, e.x + Math.cos(a1) * r, e.y + Math.sin(a1) * r, a1 + (dir * Math.PI) / 2, 13);
          back.stroke({ width: 3.4, color: warn, alpha: pulse, cap: 'round' });
        }
      }
      // every gondola put out lights a star for the rest of the fight
      for (let i = 0; i < m.stars; i++) back.star(40 + i * 40, 74 + ((i * 37) % 26), 4, 8, 2.8).fill({ color: 0xfff6c8, alpha: 0.95 });
      break;
    }
    case 'scarecrow':
      if (m.mode !== 'enter') dashes(back, [{ x: FIELD_W / 2, y: 40 }, { x: FIELD_W / 2, y: 600 }], 1.6, warn, 0.45);
      break;
    default:
  }
}
