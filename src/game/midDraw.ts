import type { Graphics } from 'pixi.js';
import { FIELD_W } from './field';
import { CRANE, FOX, WHEEL, foxAt, fuseAt, sparkGuarded, snowPath, wheelColour } from './midbosses2';
import { CRAB, HORN, SPIDER, TOWER, VICE, bellAt, cageY, echoFrom, knotAt, leapAt, slotAngles, strands, threadY } from './midbosses3';
import type { World } from './sim';

/**
 * How the second and third mid-bosses (midbosses2.ts, midbosses3.ts) are drawn beyond their enemies' sprites: scenery that cannot be hit (crane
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
    case 'vice': return m.x.jaws.flatMap((j, i) => [
      { tex: 'viceJaw', x: i ? FIELD_W - j.k : j.k, y: VICE.bottom - 220, flip: i === 1 },
      ...j.bolts.map((y) => ({ tex: 'viceBolt', x: i ? FIELD_W - j.k - 6 : j.k + 6, y, flip: i === 1 })),
    ]);
    case 'canCrab': return m.x.shell > 0 ? [{ tex: `crabHouse${m.x.house}`, x: e.x, y: e.y - 26 }] : [];
    case 'windingTower': return [{ tex: 'towerFrame', x: e.x, y: e.y + 140 }];
    case 'seedDrill': return m.x.blooms.map((b) => ({ tex: 'coverFlower', x: b.x, y: 520 + (b.y - 520) * b.grow, scale: 0.4 + 0.6 * b.grow, rot: b.wilt ? 1.2 : 0, alpha: b.wilt ? 0.6 : Math.min(1, b.t * 1.5) }));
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

/** Stars round something stunned. */
function stars(g: Graphics, x: number, y: number, t: number): void {
  for (let i = 0; i < 3; i++) {
    const a = t * 4 + (i * Math.PI * 2) / 3;
    g.star(x + Math.cos(a) * 30, y + Math.sin(a) * 8, 5, 5.5, 2.6);
  }
  g.fill({ color: 0xffd040 }).stroke({ width: 1, color: 0x5a3a08 });
}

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
        // an iron ring round the spark: hits do nothing yet; it is gone with the first charge
        if (sparkGuarded(f)) {
          ink.circle(from.x, from.y, 17).stroke({ width: 6, color: 0x1c140e, alpha: 0.95 });
          ink.circle(from.x, from.y, 17).stroke({ width: 2.6, color: 0xd8dce2 });
        }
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
    case 'pitchSpider': {
      for (const t of m.x.threads) {
        const k = calm ? 1 : Math.min(1, t.age / 0.35);
        const shake = m.mode === 'pluck' && !calm ? 5 : 0;
        for (let i = 0; i <= 36 * k; i++) {
          const px = i * 10, py = threadY(t, px) + Math.sin(i * 0.52) * shake * Math.sin(w.time * 45);
          if (i) back.lineTo(px, py); else back.moveTo(px, py);
        }
        back.stroke({ width: 3.4, color: 0x3a2a3a, alpha: 0.95 });
        // the pluck shows its gap: two dashed green edges up to the top; pitch gathers everywhere else
        if (m.mode === 'pluck') {
          for (const q of [-1, 1]) dashes(back, [{ x: m.x.gap + q * SPIDER.gap, y: 30 }, { x: m.x.gap + q * SPIDER.gap, y: threadY(t, m.x.gap) }], 2, 0x2e7a3a, 0.85);
          for (let i = 0; i < SPIDER.slots; i++) {
            const px = ((i + 0.5) * FIELD_W) / SPIDER.slots;
            if (Math.abs(px - m.x.gap) > SPIDER.gap) back.circle(px, threadY(t, px) + 4, 2 + 4 * (1 - m.modeT / SPIDER.pluckWarn));
          }
          back.fill({ color: warn, alpha: 0.9 });
        }
        const kn = knotAt(m, t);
        if (!m.x.open) back.circle(kn.x, kn.y, 8).fill({ color: 0x3a2a3a }).circle(kn.x, kn.y, 13).stroke({ width: 3, color: 0x7a707a });
        else {
          back.circle(kn.x, kn.y, 20).fill({ color: 0xffb030, alpha: 0.35 * pulse }).circle(kn.x, kn.y, 18).stroke({ width: 3.4, color: warn });
          // knocks left
          for (let i = 0; i < (t.hit.taps ?? 0); i++) ink.circle(kn.x - 12 + i * 6, kn.y - 26, 2.2);
          ink.fill({ color: warn });
        }
      }
      if (m.x.line) {
        const l = m.x.line;
        if (m.mode === 'cast') dashes(back, [{ x: l.x0, y: l.y0 }, { x: l.x1, y: l.y1 }], 3, warn, pulse);
        else back.moveTo(e.x, e.y).lineTo(l.x1, l.y1).stroke({ width: 3.4, color: 0x3a2a3a, alpha: 0.95 });
        if (m.mode === 'hang') {
          for (let i = 0; i < (e.taps ?? 0); i++) ink.circle(e.x - 14 + i * 7, e.y - 46, 2.6);
          ink.fill({ color: warn });
        }
      }
      if (m.mode === 'jump') dashes(back, Array.from({ length: 21 }, (_, i) => leapAt(m, i / 20)), 2, warn, 0.7);
      const web = m.x.web;
      if (web) {
        for (const [a, b] of strands(web)) back.moveTo(web.x + a.dx, web.y + a.dy).lineTo(web.x + b.dx, web.y + b.dy);
        back.stroke({ width: 2.4, color: 0x3a2a3a, alpha: web.k < 1 ? 0.25 + 0.35 * web.k : 0.95 });
        // the slit is marked: two dashed edges
        const h = SPIDER.rings[2];
        for (const s of [-1, 1]) dashes(back, [{ x: web.x + web.slit + s * (SPIDER.slit - 6), y: web.y - h }, { x: web.x + web.slit + s * (SPIDER.slit - 6), y: web.y + h }], 2, 0x2e7a3a, 0.8);
      }
      if (m.mode === 'back') stars(ink, e.x, e.y - 52, calm ? 0 : w.time);
      break;
    }
    case 'grumbleHorn': {
      const b = bellAt(m);
      if (m.burst > 0) for (let i = 0; i < 3; i++) {
        const r = 34 + i * 16 + (0.35 - m.burst) * 40;
        back.moveTo(b.x + Math.cos(-1.35) * r, b.y + Math.sin(-1.35) * r).arc(b.x, b.y, r, -1.35, -0.35).stroke({ width: 2.6, color: 0x5a4a44, alpha: 0.8 - i * 0.2 });
      }
      for (const o of m.x.echoes) if (o.t <= HORN.show && o.a !== 0) {
        const from = echoFrom(o);
        const col = o.hit ? 0x2e7a3a : warn;
        for (const r of [14, 24, 34]) back.circle(from.x, from.y, r).stroke({ width: 3, color: col, alpha: Math.max(0.7, pulse) });
        // where the wave will fly: through the cloud and on; green once it ends in the bell
        const len = o.hit ? Math.hypot(b.x - from.x, b.y - from.y) : 760;
        dashes(back, [{ x: from.x, y: from.y }, { x: from.x + Math.cos(o.a) * len, y: from.y + Math.sin(o.a) * len }], o.t < HORN.lock ? 4.5 : 3, col, 0.95);
        if (o.hit) back.circle(b.x, b.y, HORN.bellR + 4).stroke({ width: 4, color: col, alpha: 0.95 });
        for (const a of slotAngles(o.a, o.slots, true)) for (const r of [56, 92]) dashes(back, circle(from.x + Math.cos(a) * r, from.y + Math.sin(a) * r, 6.5, 10), 2.2, warn, 0.8);
      }
      // the wave: three bows, one behind the other
      for (const o of m.x.waves) for (let i = 0; i < 3; i++) {
        const cx = o.x - Math.cos(o.a) * (16 + i * 9), cy = o.y - Math.sin(o.a) * (16 + i * 9), r = 30 - i * 5;
        for (const [width, color] of [[8, 0x2a1c3a], [4, 0xffe9b0]] as const) ink.moveTo(cx + Math.cos(o.a - 0.65) * r, cy + Math.sin(o.a - 0.65) * r).arc(cx, cy, r, o.a - 0.65, o.a + 0.65).stroke({ width, color, alpha: 0.95 - i * 0.2, cap: 'round' });
      }
      if (m.mode === 'stun') stars(ink, b.x, b.y - 40, calm ? 0 : w.time);
      break;
    }
    case 'canCrab':
      if (m.x.shell > 0) {
        // three steps of cracks tell how much the house still takes
        const step = Math.min(3, 3 - Math.ceil((m.x.shell / (m.x.house === 2 ? CRAB.barrel : CRAB.can)) * 3));
        for (let i = 0; i < step; i++) {
          const x = e.x - 16 + i * 14, y = e.y - 50 + (i % 2) * 6;
          ink.moveTo(x, y).lineTo(x + 6, y + 10).lineTo(x - 1, y + 17).lineTo(x + 7, y + 28);
        }
        if (step > 0) ink.stroke({ width: 4.4, color: 0x140c06, alpha: 0.95, join: 'round' });
      } else stars(ink, e.x, e.y - 24, calm ? 0 : w.time);
      break;
    case 'windingTower': {
      const [l, r] = [cageY(m.x.tilt, -1), cageY(m.x.tilt, 1)];
      const lift = m.mode === 'enter' ? e.y - TOWER.y : 0;
      for (const [c, y, s] of [[m.parts[0], l, -1], [m.parts[1], r, 1]] as const) {
        if (!c) continue;
        back.moveTo(e.x + s * 29, e.y - 6).quadraticCurveTo(c.x, e.y - 110, c.x, Math.min(y - 28, 170) + lift).lineTo(c.x, y - 28 + lift).stroke({ width: 3, color: 0xe0dcd0, alpha: 0.95 });
        // the stop at the top it must not reach
        back.moveTo(c.x - 24, 165 + lift).lineTo(c.x + 24, 165 + lift).stroke({ width: 4, color: 0xffb35c, alpha: 0.95 });
        if (m.mode === 'idle' && Math.abs(m.x.tilt) > 0.12) arrow(back, c.x + s * -36, y + (s * m.x.tilt > 0 ? 12 : -12), s * m.x.tilt > 0 ? Math.PI / 2 : -Math.PI / 2, 11);
      }
      back.stroke({ width: 3, color: warn, alpha: 0.9, cap: 'round' });
      if (m.mode === 'stun') stars(ink, e.x, e.y - 44, calm ? 0 : w.time);
      break;
    }
    case 'neonSnake': {
      for (const c of m.x.plan) {
        const x = 18 + c.c * 36, y = 204 + c.r * 36;
        dashes(back, [{ x: x - 15, y: y - 15 }, { x: x + 15, y: y - 15 }, { x: x + 15, y: y + 15 }, { x: x - 15, y: y + 15 }, { x: x - 15, y: y - 15 }], 2.4, warn, 0.9);
      }
      for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) back.circle(18 + i * 36, 204 + j * 36, 1.4);
      back.fill({ color: 0x8aa0e0, alpha: 0.5 });
      for (let i = 0; i < m.stars; i++) back.star(40 + i * 40, 74 + ((i * 37) % 26), 4, 8, 2.8).fill({ color: 0xfff6c8, alpha: 0.95 });
      if (m.mode === 'dizzy') stars(ink, e.x, e.y - 30, calm ? 0 : w.time);
      break;
    }
    case 'seedDrill':
      for (const b of m.x.blooms) {
        const y = 520 + (b.y - 520) * b.grow;
        back.moveTo(b.x, 532).lineTo(b.x, y).stroke({ width: 6, color: b.wilt ? 0x8a7a3a : 0x3a7a28 });
      }
      // how long a dry seed still waits: a ring that closes
      for (const p of m.parts) if (p.kind === 'seedling' && p.hp > 0) back.moveTo(p.x, p.y - 20).arc(p.x, p.y, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, p.fireCd / 4)).stroke({ width: 2.6, color: warn, alpha: 0.8 });
      if (m.x.spray && m.x.spray.tele <= 0) back.rect(m.x.spray.x - 34, 0, 68, 560).fill({ color: 0x9ab020, alpha: 0.2 });
      break;
    default:
  }
}
