import { FIELD_H, FIELD_W } from './field';
import { aimAt, clamp, fan, part, place, prop, ring, rise, rnd, shot, tap, wound, type MidKind, type MidState, type Step } from './midkit';
import type { Enemy, World } from './sim';

/**
 * The third mid-boss of every campaign (owner, 2026-12-26, after the design sheet; plan 12, 0.13.0). Again each hands the
 * cloud something to do besides aiming at it:
 *
 * - City, **Schraubstock**: two steel jaws close in from the sides. Hits on a jaw's nut turn it back; fully open, the
 *   spindle breaks through. From half health the jaws jerk in one after the other, the resting one fires rows of bolts.
 * - Forest, **Pechspinne** (version 2, plan 22): plucks her thread, and a row of pitch with a gap flies up. The knot at the thread's
 *   far end tears it: she falls on her back. From half health she climbs a line up to the cloud and must be shaken off;
 *   every third time a wheel web with a slit rises instead.
 * - Mountains, **Grollhorn** (version 2, plan 22): the rock face throws every blast back, with a sound wave aimed at the cloud. Lured into
 *   its bell, the wave chokes the horn. From half health every third blast sets off an avalanche in marked lanes.
 * - Ocean, **Dosenkrebs**: a crab in a can. The can broken, it runs for the next house on the ground – which can be shot
 *   away first. From half health it wears an oil barrel and lays marked oil films.
 * - Mine, **Förderturm**: two cages on one rope. A cage that is hit sinks, the other rises until it crashes into the
 *   wheel. From half health the tower pulls back with coal.
 * - Night, **Neonschlange**: moves on a grid, its next cells marked, grows by the lamps it eats; near the cloud it looks
 *   no more where it goes and bites itself.
 * - Prairie, **Sämaschine**: sows. Watered seeds become sunflowers that catch enemy shots, dry ones thistles that fire.
 *   From half health it sprays weedkiller down a marked strip.
 */
export type ThirdKind = 'vice' | 'pitchSpider' | 'grumbleHorn' | 'canCrab' | 'windingTower' | 'neonSnake' | 'seedDrill';

/** A jaw: how far it is in, whether its nut can break the spindle, seconds it rests, the jerk and the bolts it holds. */
export interface Jaw { k: number; loaded: boolean; rest: number; to: number; bolts: number[] }
/** A thread across the field; `beads` holds its knot once that can be hit. */
export interface Thread { y0: number; y1: number; beads: Enemy[]; hit: { taps?: number; tapAt?: number }; age: number }
/** A knot of the wheel web: spoke, ring and its place from the middle; `e` is what is hit. */
export interface Knot { s: number; r: number; dx: number; dy: number; e: Enemy }
export interface Web { x: number; y: number; k: number; slit: number; knots: Knot[]; hit: { taps?: number; tapAt?: number } }
/** `t`: seconds until it leaves the wall; `y`: where on the wall; `a`: its aim; `hit`: its line ends in the bell. */
export interface Echo { t: number; a: number; slots: number[]; y: number; hit: boolean }
/** The sound wave in the middle of an echo: it hurts the cloud, and chokes the horn if it flies into its bell. */
export interface Wave { x: number; y: number; a: number }
export interface Cell { c: number; r: number }
export interface Bloom { x: number; y: number; grow: number; t: number; wilt: boolean }

/** What one of these keeps besides the shared state. */
export interface MidExtra {
  jaws: Jaw[];
  turn: number;
  threads: Thread[];
  on: Thread | null;
  web: Web | null;
  echoes: Echo[];
  waves: Wave[];
  shell: number;
  /** The can crab's house: 0 bucket, 1 boot, 2 oil barrel, 3 the can it comes in; `shell`: hits it still takes. */
  house: number;
  tilt: number;
  cells: Cell[];
  plan: Cell[];
  go: number;
  len: number;
  /** Seconds the snake still minds its own body near the cloud, after a bite. */
  wary: number;
  blooms: Bloom[];
  spray: { x: number; tele: number; left: number } | null;
  /** Forest: the knot of her thread (glows once she has plucked it), the gap of the next pluck, and the line she climbs. */
  open: boolean;
  gap: number;
  line: { x0: number; y0: number; x1: number; y1: number } | null;
}
export const newExtra = (): MidExtra => ({ jaws: [], turn: 0, threads: [], on: null, web: null, echoes: [], waves: [], shell: 0, house: 0, tilt: 0, cells: [], plan: [], go: 0, len: 0, wary: 0, blooms: [], spray: null, open: false, gap: 0, line: null });

const marked = (w: World, x0: number, y0: number, x1: number, y1: number, tele: number) => w.midFx.push({ x0, y0, x1, y1, w: 6, tele, live: 0, look: 'line', harmless: true });
/** Gone without counting as a kill (threads, knots). */
const drop = (e: Enemy) => {
  e.hp = 0;
  e.felled = true;
  e.end = 'saved';
};

// ---- City: the vice
/** Insets in units: jaws start at `open`, creep in to `most` (45 % of the width always stays free), a nut works from `load` on. */
export const VICE = { y: 486, open: 6, most: 97, load: 45, creep: 9, push: 4.5, bottom: 430, pad: 26, rest: 2.5, cost: 0.1, jerk: 34, every: 2.7, warn: 1, row: 50 };
// ---- Forest: the pitch spider
/** `tap`: least seconds between two knocks that count; `gap`: half the gap of a plucked row; `plucks` per thread; `below`: how far under the cloud
 *  she hangs, `hang` seconds long unless `shakes` knocks get her off. */
export const SPIDER = { heights: [300, 360, 420], taps: 5, tap: 0.3, knotX: 46, fall: 0.06, shake: 0.5, back: 2.2, ground: 510, jump: 0.85, arc: 60, settle: 0.7, pluckWarn: 1.1, pluckEvery: 3.4, plucks: 3, slots: 15, gap: 38, rise: 150, fanCd: 1.5,
  cast: 1, climb: 0.75, hang: 2.8, shakes: 4, below: 135, rings: [52, 104, 156], spokes: 10, slit: 37, weave: 1.7, up: 62, knot: 2 };
// ---- Mountains: the grumble horn
/** `reply`: seconds after a blast until the echoes show; `show`/`lock`: how long they show and stand still; `walls`: heights they come from (below the buttons
 *  at the top); `through`: what its brass lets through. */
export const HORN = { x: 104, y: 476, bell: [66, -52], slots: 7, spread: 1.5, every: [3.1, 3.8], reply: 0.5, show: 1.5, lock: 0.35, walls: [110, 155, 200], lanes: 6,
  wave: 180, waveR: 17, bellR: 34, choke: 0.07, stun: 2.4, through: 0.65 };
// ---- Ocean: the can crab
/** `tap`: a shell loses one knock per this many seconds at most, so a fast cloud does not break it at once (0.15 until 0.13.1). */
export const CRAB = { y: 516, can: 5, barrel: 8, tap: 0.4, crack: 0.05, through: 0.3, run: 95, film: [1.4, 2.4] };
// ---- Mine: the winding tower
export const TOWER = { y: 285, mid: 350, reach: 150, x: 44, tap: 0.075, cost: 0.12, stun: 2 };
// ---- Night: the neon snake
/** `step`: seconds per cell by phase; `hold`: closer to the cloud than this its head does not fire (owner, 2026-12-29: the hardest mid-boss – a third of its
 *  shots left less than a second to dodge); `links`, `volley`: in phase 2 every so many links fire, every so many seconds. */
export const SNAKE = { cell: 36, cols: 10, rows: 10, top: 204, step: [0.42, 0.36], start: 7, most: 12, after: 5, cost: 0.1, dizzy: 2, wary: 9, near: 3, hold: 150, links: 4, volley: 3, lamps: 3, taps: 3 };
// ---- Prairie: the seed drill
export const SEED = { y: 496, ground: 528, taps: 3, dry: 4, grow: 2, stand: 6, top: 330, catch: 30, most: 5, strip: 34, warn: 1.2, spray: 1.8 };

export const cellAt = (c: Cell) => ({ x: SNAKE.cell / 2 + c.c * SNAKE.cell, y: SNAKE.top + c.r * SNAKE.cell });
export const cageY = (tilt: number, side: -1 | 1) => TOWER.mid + side * tilt * TOWER.reach;
export const bellAt = (m: MidState) => ({ x: m.e.x + HORN.bell[0], y: m.e.y + HORN.bell[1] });
/** The angles of a blast's filled slots round `a`; an echo has them mirrored. */
export const slotAngles = (a: number, slots: number[], mirrored = false) => slots.map((s) => a + ((mirrored ? HORN.slots - 1 - s : s) / (HORN.slots - 1) - 0.5) * HORN.spread);
export const echoFrom = (o: Echo) => ({ x: FIELD_W - 8, y: o.y });
export const threadY = (t: Thread, x: number) => t.y0 + ((t.y1 - t.y0) * x) / FIELD_W;

export const THIRD_START: Record<ThirdKind, (w: World, m: MidState) => void> = {
  vice(w, m) {
    for (const x of [0, FIELD_W]) {
      m.x.jaws.push({ k: VICE.open, loaded: false, rest: 0, to: VICE.open, bolts: [] });
      m.parts.push(prop(w, 'viceNut', x, VICE.bottom - 14));
    }
  },
  pitchSpider() { /* she spins her first threads when she is there */ },
  grumbleHorn(w, m) {
    const b = prop(w, 'hornBell', m.e.x, m.e.y);
    m.parts.push(b);
  },
  canCrab(_w, m) {
    m.x.shell = CRAB.can;
    m.x.house = 3;
  },
  windingTower(w, m) {
    for (const x of [TOWER.x, FIELD_W - TOWER.x]) m.parts.push(prop(w, 'mineCage', x, FIELD_H + 60));
    m.x.tilt = 0.3;
  },
  neonSnake(w, m) {
    m.x.len = SNAKE.start;
    for (let i = 0; i <= SNAKE.start; i++) m.x.cells.push({ c: 4, r: 11 + i });
    m.x.plan = [1, 2, 3].map((i) => ({ c: 4, r: 11 - i }));
    for (let i = 0; i < SNAKE.start; i++) m.parts.push(prop(w, 'snakeBody', m.e.x, FIELD_H + 60));
  },
  seedDrill() { /* nothing sown yet */ },
};

/** What a hit on it or one of its parts really takes from that enemy's own hit points (see `midHurt`). */
export function thirdHurt(w: World, m: MidState, e: Enemy, dealt: number): number {
  if (e === m.e) {
    if (m.kind === 'canCrab') {
      if (m.x.shell <= 0) return dealt * 2;
      if (dealt > 0 && tap(w, e, CRAB.tap) && --m.x.shell <= 0) wound(m, CRAB.crack);
      return dealt * CRAB.through;
    }
    if (m.kind === 'pitchSpider') {
      // hanging on her line she shakes loose
      if (m.mode === 'hang' && tap(w, e, SPIDER.tap) && e.taps! <= 0) letGo(m);
      return m.mode === 'back' ? dealt * 2 : dealt;
    }
    return m.kind === 'grumbleHorn' ? dealt * (m.mode === 'stun' ? 2 : HORN.through) : dealt;
  }
  if (dealt <= 0) return dealt;
  switch (e.kind) {
    case 'viceNut': {
      const j = m.x.jaws[m.parts.indexOf(e)];
      if (!j?.loaded || !tap(w, e, 0.13)) return 0;
      j.k = Math.max(VICE.open, j.k - VICE.push);
      j.to = j.k;
      if (j.k <= VICE.open) {
        j.loaded = false;
        j.rest = VICE.rest;
        j.bolts = [];
        wound(m, VICE.cost);
        m.flash = Math.max(m.flash, 0.25);
      }
      return 0;
    }
    case 'spiderThread': {
      const t = m.x.on;
      m.e.hp -= dealt * SPIDER.shake;
      if (t?.beads.includes(e) && tap(w, t.hit, SPIDER.tap) && t.hit.taps! <= 0) tear(m, t);
      return 0;
    }
    case 'webKnot':
      if (m.x.web && tap(w, m.x.web.hit, 0.12)) m.e.hp -= dealt * SPIDER.shake;
      if (tap(w, e, 0.1) && e.taps! <= 0) drop(e);
      return 0;
    case 'hornBell':
      // the metal passes the hit on
      m.e.hp -= dealt * (m.mode === 'stun' ? 2 : HORN.through);
      return 0;
    case 'mineCage': {
      const side = m.parts.indexOf(e) === 0 ? -1 : 1;
      if (m.mode !== 'stun' && tap(w, e, 0.13)) m.x.tilt = clamp(m.x.tilt + side * TOWER.tap, -1, 1);
      return 0;
    }
    case 'snakeBody':
      m.e.hp -= dealt * 0.4;
      return 0;
    case 'snakeLamp':
      if (tap(w, e, 0.15) && e.taps! <= 0) {
        drop(e);
        m.stars = Math.min(8, m.stars + 1);
      }
      return 0;
    case 'seedling':
      if ((e.off ?? 0) <= 0 && tap(w, e, 0.18) && e.taps! <= 0) {
        // it shoots up: no target any more, a flower grows in its place
        m.x.blooms.push({ x: e.x, y: SEED.top + (e.phase % 1) * 40, grow: 0, t: SEED.stand, wilt: false });
        drop(e);
      }
      return 0;
    default:
      return dealt;
  }
}

export function thirdTurn(m: MidState): void {
  const x = m.x;
  if (m.kind === 'vice') for (const j of x.jaws) j.to = j.k;
  if (m.kind === 'pitchSpider') {
    for (const t of [...x.threads]) tear(m, t);
    x.on = null;
    m.mode = 'fall';
    m.vy = 0;
    m.cd = [1.4, 0.6, 3.5];
    x.open = false;
    x.turn = 0;
    m.count = 0;
  }
  if (m.kind === 'canCrab') {
    x.shell = CRAB.barrel;
    x.house = 2;
  }
  if (m.kind === 'neonSnake') x.plan.length = Math.min(2, x.plan.length);
  if (m.kind === 'grumbleHorn') {
    m.count = 0;
    x.echoes = [];
    m.mode = 'idle';
    m.cd[0] = 1;
  }
}

/** Lines that hurt but are no `midFx`: the wheel web's strands between two knots that still hold. */
export function thirdHits(w: World, hits: (x: number, y: number, r: number) => boolean): boolean {
  if (w.mid?.x.waves.some((o) => hits(o.x, o.y, HORN.waveR))) return true;
  const web = w.mid?.x.web;
  if (!web || web.k < 1) return false;
  return strands(web).some(([a, b]) => {
    const dx = b.dx - a.dx, dy = b.dy - a.dy;
    const px = w.player.x - web.x - a.dx, py = w.player.y - web.y - a.dy;
    const k = clamp((px * dx + py * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return hits(web.x + a.dx + dx * k, web.y + a.dy + dy * k, 2);
  });
}
/** The strands left: between neighbouring knots on a spoke or a ring, never across the slit. */
export function strands(web: Web): [Knot, Knot][] {
  const out: [Knot, Knot][] = [];
  const live = web.knots.filter((n) => n.e.hp > 0);
  const get = (s: number, r: number) => live.find((n) => n.s === (s + SPIDER.spokes) % SPIDER.spokes && n.r === r);
  for (const n of live) for (const o of [get(n.s + 1, n.r), get(n.s, n.r + 1)]) if (o && (n.dx - web.slit) * (o.dx - web.slit) > 0) out.push([n, o]);
  return out;
}

// ---- the spider's threads and web
function tear(m: MidState, t: Thread): void {
  for (const b of t.beads) drop(b);
  m.x.threads = m.x.threads.filter((o) => o !== t);
}
/** She loses her hold: down on her back. */
function letGo(m: MidState): void {
  m.x.line = null;
  m.mode = 'fall';
  m.vy = 0;
}
/** A new thread at another height; its knot sits at one edge and is no target before she has plucked it once. */
function spin(w: World, m: MidState): Thread {
  const old = m.x.threads[0];
  const free = SPIDER.heights.filter((h) => !old || Math.abs((old.y0 + old.y1) / 2 - h) > 30);
  const h = free[Math.floor(rnd(w) * free.length) % free.length];
  const lean = (rnd(w) - 0.5) * 40;
  if (old) tear(m, old);
  const t: Thread = { y0: h - lean, y1: h + lean, beads: [], hit: { taps: SPIDER.taps }, age: 0 };
  m.spin = m.spin > 0 ? -1 : 1;
  m.x.threads.push(t);
  m.x.open = false;
  m.x.turn = 0;
  return t;
}
export const knotAt = (m: MidState, t: Thread) => { const x = m.spin > 0 ? SPIDER.knotX : FIELD_W - SPIDER.knotX; return { x, y: threadY(t, x) }; };
/** She jumps onto a new thread, on the side away from its knot. */
function leap(w: World, m: MidState): void {
  const t = spin(w, m);
  m.x.on = t;
  m.tx = m.spin > 0 ? 200 + rnd(w) * 100 : 160 - rnd(w) * 100;
  m.ty = threadY(t, m.tx) - 8;
  m.vx = m.e.x;
  m.vy = m.e.y;
  m.mode = 'jump';
  m.modeT = SPIDER.jump;
}
export const leapAt = (m: MidState, k: number) => ({ x: m.vx + (m.tx - m.vx) * k, y: m.vy + (m.ty - m.vy) * k - Math.sin(k * Math.PI) * SPIDER.arc });
function weave(w: World, m: MidState): void {
  // the slit is never where the cloud is now
  const cloud = w.player.x - FIELD_W / 2;
  let slit = (rnd(w) - 0.5) * 200;
  if (Math.abs(slit - cloud) < 70) slit = clamp(cloud + (cloud > 0 ? -120 : 120), -100, 100);
  const web: Web = { x: FIELD_W / 2, y: 410, k: 0, slit, knots: [], hit: {} };
  SPIDER.rings.forEach((r, ri) => {
    for (let s = 0; s < SPIDER.spokes; s++) {
      const a = ((s + 0.5) / SPIDER.spokes) * Math.PI * 2;
      const dx = Math.cos(a) * r, dy = Math.sin(a) * r;
      if (Math.abs(dx - slit) < SPIDER.slit) continue;
      const e = prop(w, 'webKnot', web.x + dx, web.y + dy);
      e.taps = SPIDER.knot;
      web.knots.push({ s, r: ri, dx, dy, e });
    }
  });
  m.x.web = web;
}

// ---- the snake's way
const same = (a: Cell, b: Cell) => a.c === b.c && a.r === b.r;
const far = (a: Cell, b: Cell) => Math.abs(a.c - b.c) + Math.abs(a.r - b.r);
export const playerCell = (w: World): Cell => ({ c: clamp(Math.floor(w.player.x / SNAKE.cell), 0, SNAKE.cols - 1), r: clamp(Math.round((w.player.y - SNAKE.top) / SNAKE.cell), 0, SNAKE.rows - 1) });
/** Its next cell: towards a lamp close by or the cloud. It keeps off its own body – unless the cloud is near: then it sees nothing else
 *  (but for `wary` seconds after it bit itself it takes care, or it would kill itself). */
function nextCell(w: World, m: MidState): Cell {
  const line = [...m.x.plan].reverse().concat(m.x.cells);
  const head = line[0], neck = line[1];
  const cloud = playerCell(w);
  const real = { c: cloud.c, r: (w.player.y - SNAKE.top) / SNAKE.cell };
  const lamps = m.parts.filter((p) => p.kind === 'snakeLamp' && p.hp > 0).map((p) => ({ c: Math.floor(p.x / SNAKE.cell), r: Math.round((p.y - SNAKE.top) / SNAKE.cell) }));
  const lamp = lamps.sort((a, b) => far(a, head) - far(b, head))[0];
  const target = lamp && far(lamp, head) < Math.min(6, far(cloud, head)) ? lamp : cloud;
  const greedy = m.x.wary <= 0 && target === cloud && Math.hypot(real.c - head.c, real.r - head.r) <= SNAKE.near;
  const ways = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([c, r]) => ({ c: head.c + c, r: head.r + r })).filter((n) => n.c >= 0 && n.c < SNAKE.cols && n.r >= 0 && n.r < SNAKE.rows && !same(n, neck));
  const body = line.slice(1, m.x.len);
  const free = ways.filter((n) => !body.some((b) => same(b, n)));
  const pool = greedy || !free.length ? ways : free;
  return pool.map((n) => ({ n, d: far(n, target) + rnd(w) * 0.6 })).sort((a, b) => a.d - b.d)[0].n;
}
function lamp(w: World, m: MidState): void {
  const spots: Cell[] = [];
  for (let c = 0; c < SNAKE.cols; c++) for (let r = 1; r < SNAKE.rows; r++) {
    const n = { c, r };
    if (far(n, m.x.cells[0]) > 3 && !m.x.cells.some((b) => same(b, n)) && Math.hypot(cellAt(n).x - w.player.x, cellAt(n).y - w.player.y) > 80) spots.push(n);
  }
  if (!spots.length) return;
  const at = cellAt(spots[Math.floor(rnd(w) * spots.length) % spots.length]);
  const p = prop(w, 'snakeLamp', at.x, at.y);
  p.taps = SNAKE.taps;
  m.parts.push(p);
  w.enemies.push(p);
}
/** Head and body between the cells they left and the ones they go to. */
function crawl(w: World, m: MidState): void {
  const { cells, plan, go } = m.x;
  const at = (i: number) => {
    const to = cellAt(i === 0 ? plan[0] ?? cells[0] : cells[i - 1]);
    const from = cellAt(cells[Math.min(i, cells.length - 1)]);
    return { x: from.x + (to.x - from.x) * go, y: from.y + (to.y - from.y) * go };
  };
  const h = at(0);
  place(m.e, h.x, h.y);
  const next = cellAt(plan[0] ?? cells[0]), here = cellAt(cells[0]);
  if (next.x !== here.x || next.y !== here.y) m.angle = Math.atan2(next.y - here.y, next.x - here.x);
  const body = m.parts.filter((p) => p.kind === 'snakeBody');
  while (body.length < m.x.len) {
    const p = prop(w, 'snakeBody', 0, 0);
    body.push(p);
    m.parts.push(p);
    w.enemies.push(p);
  }
  body.forEach((p, i) => {
    if (i >= m.x.len) return drop(p);
    const q = at(i + 1);
    p.look = i;
    place(p, q.x, q.y);
  });
}

export const THIRD_STEP: Record<ThirdKind, Step> = {
  /* City: the jaws creep in and leave the cloud less and less room; the motor between them fires */
  vice(w, m, d) {
    const e = m.e;
    const x = m.x;
    const seat = () => m.parts.forEach((n, i) => place(n, i === 0 ? x.jaws[0].k + 6 : FIELD_W - x.jaws[1].k - 6, VICE.bottom - 14));
    if (m.mode === 'enter') {
      e.x = e.baseX = FIELD_W / 2;
      if (rise(m, VICE.y, d, 80)) m.mode = 'idle';
      seat();
      return;
    }
    if (m.phase === 2 && m.cd[1] <= 0) {
      // one jaw warns, then jerks; the other rests and holds rows of bolts with one height free
      x.turn = 1 - x.turn;
      const go = x.jaws[x.turn], hold = x.jaws[1 - x.turn];
      m.mode = 'warn';
      m.modeT = VICE.warn;
      if (go.rest <= 0) go.to = Math.min(VICE.most, go.k + VICE.jerk);
      const free = clamp(w.player.y + (rnd(w) - 0.5) * 120, 70, 330);
      hold.bolts = [-3, -2, -1, 1, 2, 3].map((i) => free + i * VICE.row).filter((y) => y > 34 && y < VICE.bottom - 40);
      for (const y of hold.bolts) marked(w, x.turn === 1 ? hold.k : FIELD_W - hold.k, y, x.turn === 1 ? FIELD_W - go.k : go.k, y, VICE.warn);
      m.cd[1] = VICE.every;
    }
    if (m.mode === 'warn') {
      m.modeT -= d;
      if (m.modeT <= 0) {
        m.mode = 'idle';
        const hold = x.jaws[1 - x.turn];
        const left = x.turn === 1;
        for (const y of hold.bolts) shot(w, e, left ? hold.k + 6 : FIELD_W - hold.k - 6, y, left ? 0 : Math.PI, 165);
        hold.bolts = [];
      }
    }
    x.jaws.forEach((j, i) => {
      if (j.rest > 0) j.rest -= d;
      else if (m.phase === 1) j.to = j.k = Math.min(VICE.most, j.k + VICE.creep * d);
      else if (!(m.mode === 'warn' && x.turn === i)) j.k = Math.min(j.to, j.k + 170 * d);
      if (j.k >= VICE.load) j.loaded = true;
    });
    seat();
    // no room behind the jaws: they push the cloud, and shots break on them
    w.player.x = clamp(w.player.x, x.jaws[0].k + VICE.pad - 12, FIELD_W - x.jaws[1].k - VICE.pad + 12);
    for (const s of w.enemyShots) if (s.y < VICE.bottom && (s.x < x.jaws[0].k - 2 || s.x > FIELD_W - x.jaws[1].k + 2)) s.r = 0;
    if (m.cd[0] <= 0) {
      m.burst = 3;
      m.burstCd = 0;
      m.cd[0] = m.phase === 1 ? 1.15 : 3;
    }
    if (m.burst > 0 && (m.burstCd -= d) <= 0) {
      fan(w, e, e.x, e.y - 30, m.phase === 1 ? 2 : 1, 0.34, 132);
      // the pair of phase 1 passes left and right of the middle, so the second volley also aims at the cloud (owner, 2026-12-27)
      if (m.phase === 1 && m.burst === 2) shot(w, e, e.x, e.y - 30, Math.atan2(w.player.y - e.y + 30, w.player.x - e.x), 132);
      m.burst--;
      m.burstCd = 0.2;
    }
  },

  /* Forest: she plucks her thread, a row of drops with a gap flies up; its knot far from her tears it. Then: she climbs at the cloud */
  pitchSpider(w, m, d) {
    const e = m.e;
    const x = m.x;
    if (m.mode === 'enter') {
      e.x = e.baseX = FIELD_W / 2;
      if (rise(m, SPIDER.ground, d, 90)) leap(w, m);
      return;
    }
    for (const t of x.threads) t.age += d;
    m.modeT -= d;
    if (m.mode === 'fall') {
      m.vy += 900 * d;
      place(e, e.x, Math.min(SPIDER.ground, e.y + m.vy * d));
      if (e.y >= SPIDER.ground) {
        // the turn of the phase only drops her: no free seconds on her back
        const turned = m.phase === 2 && m.count === 0;
        m.count++;
        m.mode = turned ? 'walk' : 'back';
        m.modeT = turned ? 0.6 : SPIDER.back;
        if (!turned) wound(m, SPIDER.fall);
      }
      return;
    }
    if (m.mode === 'back') {
      if (m.modeT <= 0) {
        if (m.phase === 1) leap(w, m);
        else {
          m.mode = 'walk';
          m.modeT = 1.1;
        }
      }
      return;
    }
    if (m.phase === 1) {
      if (m.mode === 'jump') {
        const p = leapAt(m, clamp(1 - m.modeT / SPIDER.jump, 0, 1));
        place(e, p.x, p.y);
        if (m.modeT <= 0) {
          m.mode = 'sit';
          m.modeT = SPIDER.settle;
          m.cd[0] = 1.2;
        }
        return;
      }
      if (x.on && !x.threads.includes(x.on)) {
        x.on = null;
        letGo(m);
        return;
      }
      if (!x.on) return;
      const knot = knotAt(m, x.on);
      for (const b of x.on.beads) place(b, knot.x, knot.y);
      if (m.mode === 'sit') {
        // she creeps along the half away from the knot
        const nx = clamp(e.x + Math.sin(w.time * 1.1) * 40 * d, m.spin > 0 ? 170 : 50, m.spin > 0 ? FIELD_W - 50 : FIELD_W - 170);
        place(e, nx, threadY(x.on, nx) - 8);
        if (m.modeT <= 0) {
          if (x.turn >= SPIDER.plucks) return leap(w, m);
          m.mode = 'pluck';
          m.modeT = SPIDER.pluckWarn;
          // the gap is near enough to reach and never where the cloud is
          const side = w.player.x < 120 ? 1 : w.player.x > FIELD_W - 120 ? -1 : rnd(w) < 0.5 ? -1 : 1;
          x.gap = clamp(w.player.x + side * (75 + rnd(w) * 45), 46, FIELD_W - 46);
        }
        if (m.cd[0] <= 0) {
          fan(w, e, e.x, e.y - 22, 3, 0.7, 112);
          m.cd[0] = SPIDER.fanCd;
        }
      } else if (m.mode === 'pluck' && m.modeT <= 0) {
        for (let i = 0; i < SPIDER.slots; i++) {
          const px = ((i + 0.5) * FIELD_W) / SPIDER.slots;
          if (Math.abs(px - x.gap) > SPIDER.gap) shot(w, e, px, threadY(x.on, px), -Math.PI / 2, SPIDER.rise);
        }
        x.turn++;
        m.mode = 'sit';
        m.modeT = SPIDER.pluckEvery - SPIDER.pluckWarn;
        m.cd[0] = 1;
        if (!x.open) {
          x.open = true;
          const b = prop(w, 'spiderThread', knot.x, knot.y);
          x.on.beads.push(b);
          m.parts.push(b);
          w.enemies.push(b);
        }
      }
      return;
    }
    if (m.mode === 'walk') {
      const go = 46 * d;
      e.x = e.baseX = clamp(e.x + clamp(w.player.x - e.x, -go, go), 40, FIELD_W - 40);
      if (m.cd[0] <= 0) {
        fan(w, e, e.x, e.y - 22, 3, 0.6, 115);
        m.cd[0] = 1.3;
      }
      if (m.modeT <= 0 && !x.web) {
        x.turn++;
        if (x.turn % 3 === 0) {
          weave(w, m);
          m.modeT = 2.6;
        } else {
          // her line: from her through the cloud to the top edge
          const px = clamp(w.player.x, 40, FIELD_W - 40);
          x.line = { x0: e.x, y0: e.y - 20, x1: px, y1: 0 };
          m.mode = 'cast';
          m.modeT = SPIDER.cast;
        }
      }
    } else if (m.mode === 'cast' && x.line) {
      if (m.modeT <= 0) {
        m.mode = 'climb';
        m.modeT = SPIDER.climb;
        m.vx = e.x;
        m.vy = e.y;
        const y = clamp(w.player.y + SPIDER.below, 210, 330);
        const k = (y - x.line.y0) / (x.line.y1 - x.line.y0);
        m.tx = x.line.x0 + (x.line.x1 - x.line.x0) * k;
        m.ty = y;
      }
    } else if (m.mode === 'climb') {
      const k = clamp(1 - m.modeT / SPIDER.climb, 0, 1);
      place(e, m.vx + (m.tx - m.vx) * k, m.vy + (m.ty - m.vy) * k);
      if (m.modeT <= 0) {
        m.mode = 'hang';
        m.modeT = SPIDER.hang;
        e.taps = SPIDER.shakes;
        e.tapAt = w.time;
        ring(w, e, e.x, e.y, 10, 95, rnd(w) * 0.6);
        m.cd[0] = 0.9;
      }
    } else if (m.mode === 'hang') {
      if (m.cd[0] <= 0) {
        fan(w, e, e.x, e.y - 18, 3, 0.9, 105);
        m.cd[0] = 0.9;
      }
      if (m.modeT <= 0) {
        // not shaken off: she lets herself down
        x.line = null;
        m.mode = 'down';
      }
    } else if (m.mode === 'down') {
      place(e, e.x, Math.min(SPIDER.ground, e.y + 260 * d));
      if (e.y >= SPIDER.ground) {
        m.mode = 'walk';
        m.modeT = 1.2;
      }
    }
    if (x.web) {
      const web = x.web;
      if (web.k < 1) {
        web.k = Math.min(1, web.k + d / SPIDER.weave);
        if (web.k >= 1) {
          const parts = web.knots.map((n) => n.e);
          m.parts.push(...parts);
          w.enemies.push(...parts);
        }
      } else web.y -= SPIDER.up * d;
      for (const n of web.knots) place(n.e, web.x + n.dx, web.y + n.dy);
      if (web.y < -SPIDER.rings[2] - 10 || web.knots.every((n) => n.e.hp <= 0)) {
        for (const n of web.knots) if (n.e.hp > 0) drop(n.e);
        x.web = null;
      }
    }
  },

  /* Mountains: a pattern from the bell, its echo from the wall */
  grumbleHorn(w, m, d) {
    const e = m.e;
    const x = m.x;
    const bell = m.parts[0];
    const b = bellAt(m);
    if (bell) place(bell, b.x, b.y);
    if (m.mode === 'enter') {
      e.x = e.baseX = HORN.x;
      if (rise(m, HORN.y, d, 90)) m.mode = 'idle';
      return;
    }
    m.modeT -= d;
    if (m.mode === 'stun' && m.modeT <= 0) {
      m.mode = 'idle';
      m.cd[0] = 0.7;
    }
    if (m.mode !== 'stun' && m.cd[0] <= 0) {
      // three of the four outer places; the middle is the shot now and the sound wave in the echo
      const outer = [0, 1, 5, 6];
      outer.splice(Math.floor(rnd(w) * 4) % 4, 1);
      const a = aimAt(w, b.x, b.y);
      for (const s of slotAngles(a, [3, ...outer])) shot(w, e, b.x, b.y, s, 125);
      // only the right wall answers (owner, 2026-12-28): the horn stands on the left, so an echo from there was one too many
      x.echoes.push({ t: HORN.reply + HORN.show, a: 0, slots: outer, y: HORN.walls[Math.floor(rnd(w) * 3) % 3], hit: false });
      m.count++;
      m.burst = 0.35;
      // every third blast shakes an avalanche loose: four of six lanes
      if (m.phase === 2 && m.count % 3 === 0) {
        const lanes = [0, 1, 2, 3, 4, 5];
        for (let k = 0; k < 2; k++) lanes.splice(Math.floor(rnd(w) * lanes.length) % lanes.length, 1);
        const wide = FIELD_W / HORN.lanes;
        for (const l of lanes) w.midFx.push({ x0: (l + 0.5) * wide, y0: 560, x1: (l + 0.5) * wide, y1: -20, w: 16, tele: 1.4, live: 0, look: 'lane', harmless: true, snow: true });
      }
      m.cd[0] = HORN.every[m.phase - 1];
    }
    m.burst = Math.max(0, m.burst - d);
    for (const o of x.echoes) {
      const from = echoFrom(o);
      // it follows the cloud while it shows, and stands still for the last moment
      if (o.t > HORN.lock || o.a === 0) {
        o.a = aimAt(w, from.x, from.y);
        const dx = b.x - from.x, dy = b.y - from.y;
        // no promise while the horn will still be stunned when the wave gets there
        const deaf = m.mode === 'stun' && m.modeT > o.t + (Math.hypot(dx, dy) - HORN.bellR) / HORN.wave;
        o.hit = !deaf && Math.abs(dx * Math.sin(o.a) - dy * Math.cos(o.a)) < HORN.bellR && dx * Math.cos(o.a) + dy * Math.sin(o.a) > 0;
      }
      o.t -= d;
      if (o.t <= 0) {
        for (const s of slotAngles(o.a, o.slots, true)) shot(w, e, from.x, from.y, s, 125);
        x.waves.push({ x: from.x, y: from.y, a: o.a });
      }
    }
    x.echoes = x.echoes.filter((o) => o.t > 0);
    for (const o of x.waves) {
      o.x += Math.cos(o.a) * HORN.wave * d;
      o.y += Math.sin(o.a) * HORN.wave * d;
      if (Math.hypot(o.x - b.x, o.y - b.y) < HORN.bellR) {
        // its own echo down the throat
        o.y = 9999;
        if (m.mode !== 'stun') {
          m.mode = 'stun';
          m.modeT = HORN.stun;
          m.flash = Math.max(m.flash, 0.25);
          wound(m, HORN.choke);
        }
      }
    }
    x.waves = x.waves.filter((o) => o.x > -30 && o.x < FIELD_W + 30 && o.y > -30 && o.y < 660);
    for (const f of w.midFx) if (f.snow && f.tele - d <= 0) {
      f.snow = undefined;
      for (let i = 0; i < 3; i++) shot(w, e, f.x0 + (i - 1) * 7, 4 - i * 4, Math.PI / 2, 215 - i * 38);
    }
  },

  /* Ocean: shell, run, next shell */
  canCrab(w, m, d) {
    const e = m.e;
    const x = m.x;
    if (m.mode === 'enter') {
      e.x = e.baseX = FIELD_W / 2;
      if (rise(m, CRAB.y, d, 80)) {
        m.mode = 'idle';
        m.spin = 1;
        house(w, m);
        house(w, m);
      }
      return;
    }
    const houses = m.parts.filter((p) => p.kind === 'crabHouse' && p.hp > 0);
    for (const h of houses) h.y = Math.max(CRAB.y + 6, h.y - 60 * d);
    if (m.cd[1] <= 0) {
      if (houses.length < (m.phase === 1 ? 2 : 1)) house(w, m);
      m.cd[1] = 5;
    }
    if (x.shell > 0) {
      e.x = e.baseX = e.x + m.spin * 26 * d;
      if (e.x < 60 || e.x > FIELD_W - 60) m.spin = e.x < 60 ? 1 : -1;
    } else {
      const to = houses.sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0];
      if (to) m.spin = to.x > e.x ? 1 : -1;
      else if (e.x < 40 || e.x > FIELD_W - 40) m.spin = e.x < 40 ? 1 : -1;
      e.x = e.baseX = e.x + m.spin * CRAB.run * d;
      if (to && Math.abs(to.x - e.x) < 6 && to.y < CRAB.y + 20) {
        x.house = m.phase === 2 ? 2 : (to.look ?? 0);
        x.shell = m.phase === 2 ? CRAB.barrel : CRAB.can;
        drop(to);
      }
    }
    if (m.cd[0] <= 0) {
      m.count++;
      const side = m.count % 2 ? -1 : 1;
      fan(w, e, e.x + side * 42, e.y - 20, x.shell > 0 ? 4 : 2, 0.75, 118);
      m.cd[0] = m.phase === 1 ? 0.95 : 1.7;
    }
    if (m.phase === 2 && m.cd[2] <= 0) {
      const y = clamp(w.player.y + (rnd(w) - 0.5) * 70, 60, 400);
      w.midFx.push({ x0: 0, y0: y, x1: FIELD_W, y1: y, w: 13, tele: CRAB.film[0], live: CRAB.film[1], look: 'oil' });
      m.cd[2] = 5.5;
    }
  },

  /* Mine: two cages on one rope */
  windingTower(w, m, d) {
    const e = m.e;
    const x = m.x;
    const seat = (sink = 0) => m.parts.forEach((c, i) => place(c, i === 0 ? TOWER.x : FIELD_W - TOWER.x, cageY(x.tilt, i === 0 ? -1 : 1) + sink));
    if (m.mode === 'enter') {
      e.x = e.baseX = FIELD_W / 2;
      if (rise(m, TOWER.y, d, 130)) m.mode = 'idle';
      seat(e.y - TOWER.y);
      return;
    }
    if (m.mode === 'stun') {
      m.modeT -= d;
      x.tilt *= Math.max(0, 1 - d * 1.6);
      if (m.modeT <= 0) m.mode = 'idle';
      seat();
      return;
    }
    // left alone it swings back to the middle; in the second phase coal pulls the wet cage up again
    const back = (m.phase === 1 ? 0.05 : 0.16) * d;
    x.tilt = Math.abs(x.tilt) < back ? 0 : x.tilt - Math.sign(x.tilt) * back;
    m.angle += (x.tilt - m.vx) * 4;
    m.vx = x.tilt;
    seat();
    if (Math.abs(x.tilt) >= 0.97) {
      const up = m.parts[x.tilt > 0 ? 0 : 1];
      wound(m, TOWER.cost);
      m.flash = Math.max(m.flash, 0.25);
      w.midFx.push({ x0: up.x, y0: up.y - 20, x1: up.x, y1: up.y - 20, w: 34, tele: 0, live: 0.35, look: 'blast', harmless: true });
      if (m.phase === 2) for (let i = -2; i <= 2; i++) shot(w, e, up.x, up.y, -Math.PI / 2 + i * 0.3 + (up.x < FIELD_W / 2 ? 0.35 : -0.35), 190, { grav: 120, life: 6 });
      m.mode = 'stun';
      m.modeT = TOWER.stun;
      return;
    }
    if (m.cd[0] <= 0) {
      m.count++;
      const left = m.count % 2 === 0;
      const c = m.parts[left ? 0 : 1];
      // level with the cage, and one that climbs
      for (const a of [0, 0.75]) shot(w, e, c.x + (left ? 24 : -24), c.y, left ? -a : Math.PI + a, 116);
      m.cd[0] = m.phase === 1 ? 1.6 : 2;
    }
    if (m.cd[1] <= 0) {
      fan(w, e, e.x, e.y - 24, m.phase === 1 ? 3 : 2, 0.7, 104);
      m.cd[1] = m.phase === 1 ? 2.4 : 3;
    }
    if (m.phase === 2 && m.cd[2] <= 0) {
      const a = aimAt(w, e.x, e.y);
      for (let i = -1; i <= 1; i++) shot(w, e, e.x, e.y - 24, clamp(a, -2.6, -0.5) + i * 0.3, 200, { grav: 120, life: 6 });
      m.cd[2] = 4.4;
    }
  },

  /* Night: cell by cell after the cloud */
  neonSnake(w, m, d) {
    const e = m.e;
    const x = m.x;
    if (m.mode === 'dizzy') {
      m.modeT -= d;
      crawl(w, m);
      if (m.modeT <= 0) m.mode = 'idle';
      return;
    }
    x.wary -= d;
    x.go += d / SNAKE.step[m.phase - 1];
    while (x.go >= 1 && x.plan.length) {
      x.go -= 1;
      const to = x.plan.shift()!;
      const bite = m.mode !== 'enter' && x.cells.slice(2, x.len).some((c) => same(c, to));
      x.cells.unshift(to);
      x.cells.length = Math.min(x.cells.length, SNAKE.most + 2);
      if (m.mode === 'enter' && to.r <= 8) m.mode = 'idle';
      for (const p of m.parts) if (p.kind === 'snakeLamp' && p.hp > 0 && Math.hypot(p.x - cellAt(to).x, p.y - cellAt(to).y) < 8) {
        drop(p);
        x.len = Math.min(SNAKE.most, x.len + 2);
      }
      while (x.plan.length < (m.phase === 1 ? 3 : 2)) x.plan.push(nextCell(w, m));
      if (bite) {
        wound(m, SNAKE.cost);
        x.len = SNAKE.after;
        x.go = 0;
        m.mode = 'dizzy';
        m.modeT = SNAKE.dizzy;
        x.wary = SNAKE.wary;
        // its links rest for a while too
        m.cd[2] = 5;
        m.flash = Math.max(m.flash, 0.25);
        break;
      }
    }
    crawl(w, m);
    if (m.mode !== 'idle') return;
    if (m.cd[1] <= 0) {
      if (m.parts.filter((p) => p.kind === 'snakeLamp' && p.hp > 0).length < SNAKE.lamps) lamp(w, m);
      m.cd[1] = 2.6;
    }
    if (m.cd[0] <= 0 && Math.hypot(e.x - w.player.x, e.y - w.player.y) > SNAKE.hold) {
      fan(w, e, e.x, e.y, 3, 0.7, 112);
      m.cd[0] = m.phase === 1 ? 1.9 : 2.8;
    }
    if (m.phase === 2 && m.cd[2] <= 0) {
      for (const p of m.parts) if (p.kind === 'snakeBody' && p.hp > 0 && (p.look ?? 0) % SNAKE.links === 1) for (const s of [-1, 1]) shot(w, e, p.x, p.y, -Math.PI / 2 + s * 0.6, 84);
      m.cd[2] = SNAKE.volley;
    }
  },

  /* Prairie: what is sown grows into cover or into thistles */
  seedDrill(w, m, d) {
    const e = m.e;
    const x = m.x;
    if (m.mode === 'enter') {
      e.x = e.baseX = FIELD_W / 2;
      e.dir = 1;
      if (rise(m, SEED.y, d, 90)) m.mode = 'idle';
      return;
    }
    e.dir = (e.dir ?? 1) as 1 | -1;
    e.x = e.baseX = e.x + e.dir * (m.phase === 1 ? 36 : 44) * d;
    if (e.x < 64) e.dir = 1;
    if (e.x > FIELD_W - 64) e.dir = -1;
    const grown = m.parts.filter((p) => p.hp > 0 && (p.kind === 'seedling' || p.kind === 'thistle'));
    if (m.cd[1] <= 0) {
      const sx = clamp(e.x - e.dir * 58, 20, FIELD_W - 20);
      if (grown.length + x.blooms.length < SEED.most && ![...grown, ...x.blooms].some((p) => Math.abs(p.x - sx) < 36)) {
        const s = prop(w, 'seedling', sx, SEED.ground);
        s.taps = SEED.taps;
        s.popT = undefined;
        s.fireCd = SEED.dry;
        m.parts.push(s);
        w.enemies.push(s);
      }
      m.cd[1] = m.phase === 1 ? 1.5 : 1;
    }
    for (const p of grown) {
      p.fireCd -= d;
      if (p.fireCd > 0) continue;
      if (p.kind === 'seedling') {
        // dry too long: a thistle
        drop(p);
        const t = part(w, 'thistle', p.x, SEED.ground - 24);
        t.fireCd = 0.8;
        m.parts.push(t);
        w.enemies.push(t);
      } else {
        fan(w, p, p.x, p.y - 12, 1, 0, 104);
        p.fireCd = 2.2;
      }
    }
    for (const b of x.blooms) {
      if (b.grow < 1) b.grow = Math.min(1, b.grow + d / SEED.grow);
      else b.t -= b.wilt ? d * 6 : d;
      if (b.grow >= 1 && !b.wilt) for (const s of w.enemyShots) if (Math.hypot(s.x - b.x, s.y - b.y) < SEED.catch) s.r = 0;
    }
    x.blooms = x.blooms.filter((b) => b.t > 0);
    if (m.cd[0] <= 0) {
      fan(w, e, e.x, e.y - 24, m.phase === 1 ? 5 : 4, 1, 112);
      m.cd[0] = m.phase === 1 ? 1.5 : 1.8;
    }
    if (m.phase === 2 && m.cd[2] <= 0) {
      const sx = clamp(w.player.x, SEED.strip, FIELD_W - SEED.strip);
      x.spray = { x: sx, tele: SEED.warn, left: SEED.spray };
      w.midFx.push({ x0: sx, y0: 560, x1: sx, y1: -20, w: SEED.strip, tele: SEED.warn, live: 0, look: 'lane', harmless: true });
      m.burstCd = 0;
      m.cd[2] = 6;
    }
    if (x.spray) {
      const s = x.spray;
      if (s.tele > 0) s.tele -= d;
      else {
        s.left -= d;
        m.burstCd -= d;
        for (const b of x.blooms) if (Math.abs(b.x - s.x) < SEED.strip) b.wilt = true;
        if (m.burstCd <= 0) {
          m.count++;
          for (const k of m.count % 2 ? [-1, 1] : [0]) shot(w, e, s.x + k * 22, 2, Math.PI / 2, 205, { poison: true });
          m.burstCd = 0.26;
        }
        if (s.left <= 0) x.spray = null;
      }
    }
  },
};

/** The next house comes up out of the sand, away from the crab. */
function house(w: World, m: MidState): void {
  const spots = [50, 130, 230, 310].filter((x) => Math.abs(x - m.e.x) > 70 && !m.parts.some((p) => p.kind === 'crabHouse' && p.hp > 0 && Math.abs(p.x - x) < 50));
  if (!spots.length) return;
  const h = part(w, 'crabHouse', spots[Math.floor(rnd(w) * spots.length) % spots.length], FIELD_H + 30);
  m.count++;
  h.look = m.count % 2;
  m.parts.push(h);
  w.enemies.push(h);
}
export const isThird = (k: MidKind): k is ThirdKind => k in THIRD_STEP;
