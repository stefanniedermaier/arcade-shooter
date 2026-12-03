import { DROP_SPACING, computeStats, type Levels, type Stats } from './cards';
import { ENEMY_DEFS, ENEMY_SHOT_RADIUS, ENEMY_SHOT_SPEED, type EnemyKind } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import { SECTION_1_LENGTH, buildSection1, type Spawn } from './waves';

export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** Player drops only: damage, remaining pass-throughs and the enemies already hit. */
  dmg?: number;
  pierce?: number;
  hit?: Set<Enemy>;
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
}

export type Status = 'playing' | 'dead' | 'cleared';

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
}

export interface Input {
  /** Movement this frame in field units (touchpad delta, or keys times speed times dt). */
  dx: number;
  dy: number;
}

/** The cloud lives in the upper part of the field and fires downwards (plan 01 §4). */
export const PLAYER_ZONE = { minX: 14, maxX: FIELD_W - 14, minY: 28, maxY: FIELD_H * 0.5 };
export { BASE_FIRE_INTERVAL as FIRE_INTERVAL } from './cards';

export function createWorld(script: Spawn[] = buildSection1(), levels: Levels = {}, kills = 0, section = 1): World {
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
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function step(w: World, dt: number, input: Input): void {
  if (w.status !== 'playing') return;
  w.time += dt;

  w.player.x = clamp(w.player.x + input.dx * w.stats.move, PLAYER_ZONE.minX, PLAYER_ZONE.maxX);
  w.player.y = clamp(w.player.y + input.dy * w.stats.move, PLAYER_ZONE.minY, PLAYER_ZONE.maxY);

  // The cloud fires continuously, no button or finger needed.
  w.fireCooldown -= dt;
  if (w.fireCooldown <= 0) {
    const st = w.stats;
    w.fireCooldown = st.fireInterval;
    for (let i = 0; i < st.drops; i++) {
      const off = (i - (st.drops - 1) / 2) * DROP_SPACING;
      w.shots.push({ x: w.player.x + off, y: w.player.y + 14, vx: 0, vy: st.dropSpeed, r: st.dropRadius, dmg: st.damage, pierce: st.pierce, hit: new Set() });
    }
  }

  while (w.nextSpawn < w.script.length && w.script[w.nextSpawn].t <= w.time) {
    const s = w.script[w.nextSpawn++];
    const def = ENEMY_DEFS[s.kind];
    w.enemies.push({ kind: s.kind, x: s.x, y: FIELD_H + def.r + 4, baseX: s.x, hp: def.hp, r: def.r, age: 0, phase: s.x * 0.05, fireCd: def.fireInterval });
  }

  for (const sh of w.shots) {
    sh.x += sh.vx * dt;
    sh.y += sh.vy * dt;
  }
  for (const e of w.enemies) {
    const def = ENEMY_DEFS[e.kind];
    e.age += dt;
    e.y -= def.speed * dt;
    e.x = e.baseX + Math.sin(e.age * def.swaySpeed + e.phase) * def.swayAmp;
    if (def.fireInterval > 0 && e.y < FIELD_H - 40) {
      e.fireCd -= dt;
      if (e.fireCd <= 0) {
        e.fireCd = def.fireInterval;
        const dx = w.player.x - e.x;
        const dy = w.player.y - e.y;
        const len = Math.hypot(dx, dy) || 1;
        w.enemyShots.push({ x: e.x, y: e.y, vx: (dx / len) * ENEMY_SHOT_SPEED, vy: (dy / len) * ENEMY_SHOT_SPEED, r: ENEMY_SHOT_RADIUS });
      }
    }
  }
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
        e.hp -= sh.dmg ?? 1;
        if (e.hp <= 0) w.kills++;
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

  if (w.status === 'playing' && w.time >= SECTION_1_LENGTH && w.nextSpawn >= w.script.length) w.status = 'cleared';
}
