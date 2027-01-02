import { bossZones } from './boss';
import { ANIMALS, ENEMY_DEFS } from './enemies';
import { FIELD_H } from './field';
import type { BossPart, BossZone, Enemy, World } from './sim';

/**
 * Gewitterzelle: the marked target (owner, 2027-01-02; plan 27). A tap on an enemy or a part of a boss marks it, and every bolt
 * of the cloud strikes it first, then jumps on as ever. The mark has no time limit: it stays until the target is beaten, has left
 * the field or another one is marked. Heat Lightning and the sparks of other cards do not follow it.
 */
export interface Mark { e?: Enemy; part?: BossPart }

/** How far beside its target a tap may land: a finger's width, and a little more than the target's own size. */
export const MARK_REACH = 26;
export const MARK_EDGE = 10;

export const canMark = (w: World) => w.avatar === 'thundercell';
/** What can be marked: on the field and no flower, animal or moth (they do no harm). */
const markable = (e: Enemy) => e.hp > 0 && e.y - e.r < FIELD_H && !ENEMY_DEFS[e.kind].flower && !ENEMY_DEFS[e.kind].moth && !ANIMALS.includes(e.kind);
const shooter = (e: Enemy) => !!ENEMY_DEFS[e.kind].pattern || !!ENEMY_DEFS[e.kind].hard || !!e.mid;
/** The part a zone belongs to: zones without one are the boss's core. */
export const partOf = (w: World, z: BossZone): BossPart => z.part ?? w.boss!.core;

/** What a tap at a spot would mark: shooters before the rest, then the nearest. */
export function findMark(w: World, x: number, y: number): Mark | null {
  if (!canMark(w)) return null;
  let best: Mark | null = null;
  let bestD = Infinity;
  const look = (o: { x: number; y: number; r: number }, mark: Mark, first: boolean) => {
    const d = Math.hypot(o.x - x, o.y - y);
    if (d > Math.max(MARK_REACH, o.r + MARK_EDGE)) return;
    const rank = Math.max(0, d - o.r) + (first ? 0 : 1e4);
    if (rank < bestD || (rank === bestD && !best)) {
      bestD = rank;
      best = mark;
    }
  };
  for (const e of w.enemies) if (markable(e)) look(e, { e }, shooter(e));
  if (w.boss) for (const z of bossZones(w.boss)) look(z, { part: partOf(w, z) }, true);
  return best;
}
/** Marks what lies at a spot; returns whether there was something. */
export function markAt(w: World, x: number, y: number): boolean {
  const mark = findMark(w, x, y);
  if (mark) w.mark = mark;
  return !!mark;
}

/** Keyboard and gamepad: marks the shooter or boss part nearest to the cloud; pressed again the next one further away, then from the start. */
export function markNext(w: World): boolean {
  if (!canMark(w)) return false;
  const far = (o: { x: number; y: number }) => (o.x - w.player.x) ** 2 + (o.y - w.player.y) ** 2;
  const all = w.enemies.filter(markable);
  const foes = all.some(shooter) || w.boss ? all.filter(shooter) : all;
  const list: { mark: Mark; d: number }[] = foes.map((e) => ({ mark: { e }, d: far(e) }));
  if (w.boss) for (const z of bossZones(w.boss)) {
    const part = partOf(w, z);
    const known = list.find((o) => o.mark.part === part);
    if (known) known.d = Math.min(known.d, far(z));
    else list.push({ mark: { part }, d: far(z) });
  }
  if (!list.length) return false;
  list.sort((a, b) => a.d - b.d);
  const at = list.findIndex(({ mark }) => w.mark && mark.e === w.mark.e && mark.part === w.mark.part);
  w.mark = list[(at + 1) % list.length].mark;
  return true;
}

/** Takes the mark off a target that is beaten or gone. */
export function stepMark(w: World): void {
  const m = w.mark;
  if (!m) return;
  if (m.e ? m.e.hp <= 0 || !w.enemies.includes(m.e) : !w.boss || w.boss.core.hp <= 0 || (m.part?.hp ?? 0) <= 0) w.mark = null;
}

/** Where the marked target is: for a boss part the zone the bolt would strike, the nearest to the cloud; null while it cannot be hit. */
export function markSpot(w: World): { x: number; y: number; r: number } | null {
  const m = w.mark;
  if (!m) return null;
  if (m.e) return markable(m.e) ? m.e : null;
  if (!w.boss) return null;
  const far = (z: BossZone) => (z.x - w.player.x) ** 2 + (z.y - w.player.y) ** 2;
  return bossZones(w.boss).filter((z) => partOf(w, z) === m.part).sort((a, b) => far(a) - far(b))[0] ?? null;
}
