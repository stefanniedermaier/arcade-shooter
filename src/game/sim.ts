import { ENEMY_DEFS, ENEMY_SHOT_RADIUS, ENEMY_SHOT_SPEED, type EnemyKind } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import { SECTION_1_LENGTH, buildSection1, type Spawn } from './waves';

export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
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
}

export interface Input {
  /** Movement this frame in field units (touchpad delta, or keys times speed times dt). */
  dx: number;
  dy: number;
  firing: boolean;
}

/** The cloud lives in the upper part of the field and fires downwards (plan 01 §4). */
export const PLAYER_ZONE = { minX: 14, maxX: FIELD_W - 14, minY: 28, maxY: FIELD_H * 0.5 };
/** Small hitbox, bullet-hell style (plan 01 §5). */
export const PLAYER_HITBOX = 3;
export const FIRE_INTERVAL = 0.15;
export const SHOT_SPEED = 520;
/** Three drops fall straight down side by side. */
const DROP_OFFSETS = [-12, 0, 12];

export function createWorld(script: Spawn[] = buildSection1()): World {
  return {
    time: 0,
    status: 'playing',
    player: { x: FIELD_W / 2, y: 80, r: PLAYER_HITBOX },
    shots: [],
    enemyShots: [],
    enemies: [],
    fireCooldown: 0,
    script,
    nextSpawn: 0,
    kills: 0,
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function step(w: World, dt: number, input: Input): void {
  if (w.status !== 'playing') return;
  w.time += dt;

  w.player.x = clamp(w.player.x + input.dx, PLAYER_ZONE.minX, PLAYER_ZONE.maxX);
  w.player.y = clamp(w.player.y + input.dy, PLAYER_ZONE.minY, PLAYER_ZONE.maxY);

  // Automatic fire while the finger is down.
  w.fireCooldown -= dt;
  if (input.firing && w.fireCooldown <= 0) {
    w.fireCooldown = FIRE_INTERVAL;
    for (const off of DROP_OFFSETS) w.shots.push({ x: w.player.x + off, y: w.player.y + 14, vx: 0, vy: SHOT_SPEED, r: 3 });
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

  // Drops destroy enemy shots they touch (both disappear).
  for (const sh of w.shots) {
    if (sh.r <= 0) continue;
    for (const es of w.enemyShots) {
      if (es.r <= 0) continue;
      const rr = sh.r + es.r;
      if ((sh.x - es.x) ** 2 + (sh.y - es.y) ** 2 <= rr * rr) {
        sh.r = -1;
        es.r = -1;
        break;
      }
    }
  }

  // Shots against enemies.
  for (const sh of w.shots) {
    if (sh.r <= 0) continue;
    for (const e of w.enemies) {
      if (e.hp <= 0) continue;
      const rr = sh.r + e.r;
      if ((sh.x - e.x) ** 2 + (sh.y - e.y) ** 2 <= rr * rr) {
        e.hp -= 1;
        sh.r = -1; // consumed
        if (e.hp <= 0) w.kills++;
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
