import { ENEMY_DEFS, type EnemyKind } from './enemies';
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
}

export type Status = 'playing' | 'dead' | 'cleared';

export interface World {
  time: number;
  status: Status;
  player: { x: number; y: number; r: number };
  shots: Shot[];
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
export const PLAYER_HITBOX = 4;
export const FIRE_INTERVAL = 0.2;
export const SHOT_SPEED = 520;
/** Rain-spread: angles in radians from straight down. */
const SPREAD = [-0.2, 0, 0.2];

export function createWorld(script: Spawn[] = buildSection1()): World {
  return {
    time: 0,
    status: 'playing',
    player: { x: FIELD_W / 2, y: 80, r: PLAYER_HITBOX },
    shots: [],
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
    for (const a of SPREAD) {
      w.shots.push({ x: w.player.x, y: w.player.y + 14, vx: Math.sin(a) * SHOT_SPEED, vy: Math.cos(a) * SHOT_SPEED, r: 3 });
    }
  }

  while (w.nextSpawn < w.script.length && w.script[w.nextSpawn].t <= w.time) {
    const s = w.script[w.nextSpawn++];
    const def = ENEMY_DEFS[s.kind];
    w.enemies.push({ kind: s.kind, x: s.x, y: FIELD_H + def.r + 4, baseX: s.x, hp: def.hp, r: def.r, age: 0, phase: s.x * 0.05 });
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
  }

  // Shots against enemies.
  for (const sh of w.shots) {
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

  w.shots = w.shots.filter((s) => s.r > 0 && s.y < FIELD_H + 10 && s.x > -10 && s.x < FIELD_W + 10);
  w.enemies = w.enemies.filter((e) => e.hp > 0 && e.y > -e.r - 10);

  if (w.status === 'playing' && w.time >= SECTION_1_LENGTH && w.nextSpawn >= w.script.length) w.status = 'cleared';
}
