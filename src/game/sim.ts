import type { AvatarId } from './save';
import { CHILL_SLOW, CHILL_TIME, GUST_TIME, NASS_BOLT_BONUS, NASS_TIME, BOLT_DAMAGE, BOLT_INTERVAL_FACTOR, SPECIAL_CHARGE_TIME, SPECIAL_EXTRA_DROPS, SPECIAL_FIRE_FACTOR, CLOUD_WIDTH, DROP_SPACING, cloudScale, computeStats, takeCard, type CardId, type Levels, type Stats } from './cards';
import { createBoss, stepBoss } from './boss';
import { ENEMY_DEFS, ENEMY_SHOT_RADIUS, type EnemyKind, type ShotPattern } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import { SECTION_LENGTHS, buildSection, type Spawn } from './waves';

export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** Player drops only: damage, remaining pass-throughs and the enemies already hit. */
  dmg?: number;
  pierce?: number;
  hit?: Set<object>;
  /** Enemy shots: a bottle cap instead of a soot ball. */
  cap?: boolean;
}

export interface Enemy {
  kind: EnemyKind;
  x: number;
  y: number;
  baseX: number;
  hp: number;
  r: number;
  age: number;
  phase: number;
  fireCd: number;
  /** Countdown to the next spawned puff (smokestack). */
  spawnCd?: number;
  /** Seconds left of Thunderclap's stun: no movement, no shots. */
  stun?: number;
  /** Seconds left of the statuses Nass, Unterkühlt (chilled) and Verweht (gusted), plan 02 §3. */
  nass?: number;
  chill?: number;
  gust?: number;
}

/** `pick`: an elite was defeated, the run waits for a card pick. */
export interface Chimney {
  dx: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  r: number;
  cd: number;
}

/** The Factory Stack: an invulnerable base with chimneys as the only targets. */
export interface Boss {
  x: number;
  y: number;
  chimneys: Chimney[];
  /** Number of chimneys already down (0 to 2). */
  phase: number;
  t: number;
  bottleCd: number;
  ringCd: number;
}

export type Status = 'playing' | 'dead' | 'cleared' | 'pick' | 'won';

export interface World {
  time: number;
  status: Status;
  player: { x: number; y: number; r: number };
  shots: Shot[];
  enemyShots: Shot[];
  enemies: Enemy[];
  fireCooldown: number;
  script: Spawn[];
  nextSpawn: number;
  kills: number;
  levels: Levels;
  stats: Stats;
  section: number;
  /** Length of this section in seconds. */
  length: number;
  boss: Boss | null;
  /** Wolkenbruch: charge 0 to 1, and the seconds it still runs (0 = not active). */
  special: { charge: number; active: number };
  avatar: AvatarId;
  /** Lightning drawn this frame and a little after: polyline of points and the seconds left. */
  arcs: { pts: [number, number][]; life: number; seed: number }[];
}

export interface Input {
  /** Movement this frame in field units (touchpad delta, or keys times speed times dt). */
  dx: number;
  dy: number;
}

/** The cloud lives in the upper part of the field and fires downwards (plan 01 §4). */
export const PLAYER_ZONE = { minX: 14, maxX: FIELD_W - 14, minY: 28, maxY: FIELD_H * 0.5 };
export { BASE_FIRE_INTERVAL as FIRE_INTERVAL } from './cards';

export function createWorld(script: Spawn[] = buildSection(1), levels: Levels = {}, kills = 0, section = 1, charge = 0, avatar: AvatarId = 'rainCloud'): World {
  const stats = computeStats(levels);
  return {
    time: 0,
    status: 'playing',
    player: { x: FIELD_W / 2, y: 80, r: stats.hitbox },
    shots: [],
    enemyShots: [],
    enemies: [],
    fireCooldown: 0,
    script,
    nextSpawn: 0,
    kills,
    levels,
    stats,
    section,
    length: SECTION_LENGTHS[Math.min(section, SECTION_LENGTHS.length) - 1],
    boss: null,
    special: { charge, active: 0 },
    avatar,
    arcs: [],
  };
}

/** The boss fight comes after section 5; it has no wave script, the boss does all the work. */
export function createBossWorld(levels: Levels, kills: number, charge = 0, avatar: AvatarId = 'rainCloud'): World {
  const w = createWorld([], levels, kills, SECTION_LENGTHS.length + 1, charge, avatar);
  w.length = Infinity;
  w.boss = createBoss();
  return w;
}

/** Take a card in the middle of a section (after an elite): update stats and hitbox, resume play. */
export function applyCard(w: World, id: CardId): void {
  w.levels = takeCard(w.levels, id);
  w.stats = computeStats(w.levels);
  w.player.r = w.stats.hitbox;
  if (w.status === 'pick') w.status = 'playing';
}

/** Trigger Wolkenbruch if it is fully charged; returns whether it started. */
export function activateSpecial(w: World): boolean {
  if (w.status !== 'playing' || w.special.active > 0 || w.special.charge < 1) return false;
  w.special.charge = 0;
  w.special.active = w.stats.specialDuration;
  if (w.stats.stun > 0) for (const e of w.enemies) if (e.y - e.r < FIELD_H) e.stun = w.stats.stun;
  return true;
}

interface Target { x: number; y: number; r: number; hp: number; e?: Enemy }

/** Chain lightning (thundercell): hits the nearest visible target, then jumps on to the nearest unhit one. */
function fireBolt(w: World, extraJumps: number): void {
  const st = w.stats;
  const pool: Target[] = w.enemies.filter((e) => e.hp > 0 && e.y - e.r < FIELD_H).map((e) => ({ x: e.x, y: e.y, r: e.r, hp: e.hp, e }));
  if (w.boss) for (const c of w.boss.chimneys) if (c.hp > 0) pool.push({ x: c.x, y: c.y, r: c.r, hp: c.hp });
  const pts: [number, number][] = [[w.player.x, w.player.y + 10]];
  let from = { x: w.player.x, y: w.player.y };
  let dmg = BOLT_DAMAGE * st.damage;
  const hits: [Target, number][] = [];
  for (let jump = 0; jump <= st.chainJumps + extraJumps && pool.length > 0; jump++) {
    let best = 0;
    let bestD = Infinity;
    pool.forEach((t, i) => {
      const d = (t.x - from.x) ** 2 + (t.y - from.y) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    });
    const t = pool.splice(best, 1)[0];
    hits.push([t, dmg]);
    pts.push([t.x, t.y]);
    from = t;
    dmg *= st.jumpKeep;
  }
  if (hits.length === 0) return;
  w.arcs.push({ pts, life: 0.12, seed: Math.floor(w.time * 1000) });
  for (const [t, d] of hits) {
    if (t.e) {
      hurt(w, t.e, d, true);
    } else {
      const c = w.boss!.chimneys.find((ch) => ch.x === t.x && ch.y === t.y);
      if (c) c.hp -= d;
    }
  }
}

/** One hit on an enemy: damage (bolts do more to wet enemies), statuses from Element cards, a Charged spark, the kill. */
function hurt(w: World, e: Enemy, dmg: number, bolt: boolean, spark = true): void {
  const st = w.stats;
  e.hp -= bolt && (e.nass ?? 0) > 0 ? dmg * NASS_BOLT_BONUS : dmg;
  if (st.wet) e.nass = NASS_TIME;
  if (st.chill) e.chill = CHILL_TIME;
  if (st.gust && e.r <= 14) {
    if (!e.gust) e.y += 14; // pushed back, away from the cloud
    e.gust = GUST_TIME;
  }
  if (e.hp <= 0) {
    addKill(w, e);
    return;
  }
  if (spark && st.sparkChance > 0 && Math.random() < st.sparkChance) {
    let near: Enemy | undefined;
    let best = 80 * 80;
    for (const o of w.enemies) {
      if (o === e || o.hp <= 0 || o.y - o.r >= FIELD_H) continue;
      const d2 = (o.x - e.x) ** 2 + (o.y - e.y) ** 2;
      if (d2 < best) { best = d2; near = o; }
    }
    if (near) {
      w.arcs.push({ pts: [[e.x, e.y], [near.x, near.y]], life: 0.1, seed: Math.floor(w.time * 1000) + 7 });
      hurt(w, near, dmg * 0.5, false, false);
    }
  }
}

function addKill(w: World, e: Enemy): void {
  w.kills++;
  if (w.special.active <= 0) w.special.charge = Math.min(1, w.special.charge + w.stats.killCharge);
  if (ENEMY_DEFS[e.kind].elite) w.status = 'pick';
}

function makeEnemy(kind: EnemyKind, x: number, y: number): Enemy {
  const def = ENEMY_DEFS[kind];
  return { kind, x, y, baseX: x, hp: def.hp, r: def.r, age: 0, phase: x * 0.05, fireCd: Math.min(def.fireInterval, 0.5), spawnCd: def.spawnInterval };
}

function fireVolley(w: World, e: Enemy, p: ShotPattern): void {
  const slow = (e.chill ?? 0) > 0 ? CHILL_SLOW : 1;
  const wild = (e.gust ?? 0) > 0 ? (Math.random() - 0.5) * 1.2 : 0; // Verweht: the aim is thrown off
  const base = (p.aimed ? Math.atan2(w.player.y - e.y, w.player.x - e.x) : e.age) + wild;
  for (let i = 0; i < p.count; i++) {
    const a = p.aimed ? base + (p.count > 1 ? (i / (p.count - 1) - 0.5) * p.arc : 0) : base + (i * p.arc) / p.count;
    w.enemyShots.push({ x: e.x, y: e.y, vx: Math.cos(a) * p.speed * slow, vy: Math.sin(a) * p.speed * slow, r: ENEMY_SHOT_RADIUS, cap: e.kind === 'plasticBottle' });
  }
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function step(w: World, dt: number, input: Input): void {
  if (w.status !== 'playing') return;
  w.time += dt;

  w.player.x = clamp(w.player.x + input.dx * w.stats.move, PLAYER_ZONE.minX, PLAYER_ZONE.maxX);
  w.player.y = clamp(w.player.y + input.dy * w.stats.move, PLAYER_ZONE.minY, PLAYER_ZONE.maxY);

  // Wolkenbruch runs down; otherwise the special charges on its own (and by kills, see addKill).
  const sp = w.special;
  if (sp.active > 0) sp.active = Math.max(0, sp.active - dt);
  else sp.charge = Math.min(1, sp.charge + (dt / SPECIAL_CHARGE_TIME) * w.stats.chargeRate);

  // The cloud fires continuously, no button or finger needed.
  w.fireCooldown -= dt;
  if (w.fireCooldown <= 0) {
    const st = w.stats;
    const storm = sp.active > 0;
    w.fireCooldown = (storm ? st.fireInterval / SPECIAL_FIRE_FACTOR : st.fireInterval) * (w.avatar === 'thundercell' ? BOLT_INTERVAL_FACTOR : 1);
    if (w.avatar === 'thundercell') fireBolt(w, storm ? SPECIAL_EXTRA_DROPS : 0);
    else {
    const drops = storm ? st.drops + SPECIAL_EXTRA_DROPS : st.drops;
    // The wider front still has to fit the cloud's width.
    const spacing = storm ? Math.min(DROP_SPACING, (CLOUD_WIDTH * cloudScale(st.hitbox) - 2 * st.dropRadius) / (drops - 1)) : st.dropSpacing;
    for (let i = 0; i < drops; i++) {
      const off = (i - (drops - 1) / 2) * spacing;
      w.shots.push({ x: w.player.x + off, y: w.player.y + 14, vx: 0, vy: st.dropSpeed, r: st.dropRadius, dmg: st.damage, pierce: st.pierce, hit: new Set() });
    }
    }
  }
  for (const a of w.arcs) a.life -= dt;
  w.arcs = w.arcs.filter((a) => a.life > 0);

  while (w.nextSpawn < w.script.length && w.script[w.nextSpawn].t <= w.time) {
    const s = w.script[w.nextSpawn++];
    const def = ENEMY_DEFS[s.kind];
    w.enemies.push(makeEnemy(s.kind, s.x, def.ground ? FIELD_H - def.r - 6 : FIELD_H + def.r + 4));
  }

  for (const sh of w.shots) {
    sh.x += sh.vx * dt;
    sh.y += sh.vy * dt;
  }
  const born: Enemy[] = [];
  for (const e of w.enemies) {
    const def = ENEMY_DEFS[e.kind];
    if (e.stun && e.stun > 0) {
      e.stun -= dt;
      continue;
    }
    for (const k of ['nass', 'chill', 'gust'] as const) if ((e[k] ?? 0) > 0) e[k]! -= dt;
    const slowF = (e.chill ?? 0) > 0 ? CHILL_SLOW : 1;
    e.age += dt * slowF;
    if (!def.ground) e.y -= def.speed * slowF * dt;
    e.x = e.baseX + Math.sin(e.age * def.swaySpeed + e.phase) * def.swayAmp;
    if (def.lifetime && e.age >= def.lifetime) e.hp = 0; // leaves on its own, not a kill

    if (def.pattern && def.fireInterval > 0 && e.y < FIELD_H - 40 && e.hp > 0) {
      e.fireCd -= dt * slowF;
      if (e.fireCd <= 0) {
        e.fireCd = def.fireInterval;
        fireVolley(w, e, def.pattern);
      }
    }
    if (def.spawnInterval && e.hp > 0 && e.spawnCd !== undefined) {
      e.spawnCd -= dt * slowF;
      if (e.spawnCd <= 0) {
        e.spawnCd = def.spawnInterval;
        born.push(makeEnemy('smogPuff', e.x, e.y - e.r));
      }
    }
  }
  w.enemies.push(...born);
  for (const es of w.enemyShots) {
    es.x += es.vx * dt;
    es.y += es.vy * dt;
  }

  // Shots against enemies; enemies can only be hit once they are (partly) inside the field.
  for (const sh of w.shots) {
    if (sh.r <= 0) continue;
    for (const e of w.enemies) {
      if (e.hp <= 0 || e.y - e.r >= FIELD_H || sh.hit?.has(e)) continue;
      const rr = sh.r + e.r;
      if ((sh.x - e.x) ** 2 + (sh.y - e.y) ** 2 <= rr * rr) {
        hurt(w, e, sh.dmg ?? 1, false);
        if ((sh.pierce ?? 0) > 0) {
          sh.pierce!--;
          sh.hit?.add(e);
          continue;
        }
        sh.r = -1; // consumed
        break;
      }
    }
  }

  // Shots against the boss's chimneys (the base itself cannot be hurt).
  if (w.boss) {
    for (const sh of w.shots) {
      if (sh.r <= 0) continue;
      for (const c of w.boss.chimneys) {
        if (c.hp <= 0 || sh.hit?.has(c)) continue;
        const rr = sh.r + c.r;
        if ((sh.x - c.x) ** 2 + (sh.y - c.y) ** 2 > rr * rr) continue;
        c.hp -= sh.dmg ?? 1;
        if ((sh.pierce ?? 0) > 0) {
          sh.pierce!--;
          sh.hit?.add(c);
          continue;
        }
        sh.r = -1;
        break;
      }
    }
    stepBoss(w, dt);
  }

  // One hit ends the run.
  for (const e of w.enemies) {
    if (e.hp <= 0) continue;
    const rr = e.r + w.player.r;
    if ((w.player.x - e.x) ** 2 + (w.player.y - e.y) ** 2 <= rr * rr) {
      w.status = 'dead';
      break;
    }
  }

  for (const es of w.enemyShots) {
    if (es.r <= 0) continue;
    const rr = es.r + w.player.r;
    if ((w.player.x - es.x) ** 2 + (w.player.y - es.y) ** 2 <= rr * rr) w.status = 'dead';
  }

  const inField = (s: Shot) => s.y > -10 && s.y < FIELD_H + 10 && s.x > -10 && s.x < FIELD_W + 10;
  w.enemyShots = w.enemyShots.filter((s) => s.r > 0 && inField(s));
  w.shots = w.shots.filter((s) => s.r > 0 && inField(s));
  w.enemies = w.enemies.filter((e) => e.hp > 0 && e.y > -e.r - 10);

  if (w.status === 'playing' && !w.boss && w.time >= w.length && w.nextSpawn >= w.script.length) w.status = 'cleared';
}
