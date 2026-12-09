import { describe, expect, it } from 'vitest';
import { CAMPAIGNS } from './campaigns';
import { ENEMY_DEFS, lookOf, type EnemyKind } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import { createWorld, step, type Enemy, type World } from './sim';
import { SPAWN_GAP, SPAWN_SHIFT, makeEnemy, sprout } from './spawn';
import { SECTION_COUNT, buildSection } from './waves';

const idle = { dx: 0, dy: 0 };
const quiet = (w: World) => {
  w.fireCooldown = 99;
  w.invulnerable = 1e9;
  w.extraCd = { heatLightning: 99, snowFlurry: 99, hailShower: 99, drizzleVeil: 99 };
  w.rand = () => 0.5;
  return w;
};
const touching = (a: Enemy, b: Enemy) => Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r;

describe('spawning', () => {
  it('two enemies spawned at the same moment and place do not overlap; the second moves only a little sideways', () => {
    const w = quiet(createWorld([{ t: 0, kind: 'smogPuff', x: 180 }, { t: 0, kind: 'smogPuff', x: 180 }]));
    step(w, 0.01, idle);
    const [a, b] = w.enemies;
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(a.r + b.r + SPAWN_GAP - 1e-6);
    expect(Math.abs(b.baseX - 180)).toBeLessThanOrEqual(SPAWN_SHIFT);
  });

  it('with no room at the side, a new enemy starts further down and enters a moment later', () => {
    const w = quiet(createWorld(Array.from({ length: 6 }, () => ({ t: 0, kind: 'smogPuff' as EnemyKind, x: 180 }))));
    step(w, 0.01, idle);
    for (const a of w.enemies) for (const b of w.enemies) if (a !== b) expect(touching(a, b)).toBe(false);
    expect(Math.max(...w.enemies.map((e) => e.y))).toBeGreaterThan(FIELD_H + 40);
  });

  it('ground objects move sideways to a free place, never into the air', () => {
    const w = quiet(createWorld([{ t: 0, kind: 'smokestack', x: 100 }, { t: 0, kind: 'smokestack', x: 100 }]));
    step(w, 0.01, idle);
    const [a, b] = w.enemies.filter((e) => e.kind === 'smokestack');
    expect(a.y).toBe(b.y);
    expect(touching(a, b)).toBe(false);
  });

  it('buds sprouting from a put-out enemy spread out instead of overlapping', () => {
    const w = quiet(createWorld([], {}, 0, 1, 0, 'rainCloud', 'forest'));
    sprout(w, { x: 180, y: 400 }, 3);
    for (const a of w.enemies) for (const b of w.enemies) if (a !== b) expect(touching(a, b)).toBe(false);
  });

  it('in no section of any campaign does an enemy coming from below appear inside another one', () => {
    for (const c of CAMPAIGNS) {
      for (let n = 1; n <= SECTION_COUNT; n++) {
        const w = quiet(createWorld(buildSection(n, c), {}, 0, n, 0, 'rainCloud', c));
        const seen = new Set<Enemy>();
        // until every enemy of the script has come in (cables and belts bring theirs a little later)
        for (let i = 0; i < 1300 && w.status === 'playing' && (w.nextSpawn < w.script.length || w.cables.length > 0 || w.belts.length > 0); i++) {
          step(w, 0.05, idle);
          for (const e of w.enemies) {
            if (seen.has(e)) continue;
            seen.add(e);
            // thrown coal flies fast (it is placed free, but one frame later it may already pass something)
            if (e.y <= FIELD_H || ENEMY_DEFS[e.kind].moth || ENEMY_DEFS[e.kind].ballistic) continue;
            for (const o of w.enemies) if (o !== e && !ENEMY_DEFS[o.kind].moth && !ENEMY_DEFS[o.kind].ballistic && o.hp > 0) expect(touching(e, o), `${c} ${n} ${e.kind} at ${e.x} vs ${o.kind}`).toBe(false);
          }
        }
        expect(w.nextSpawn, `${c} ${n}`).toBe(w.script.length);
      }
    }
    // simulates every section of every campaign: slower on a shared CI runner than the default 5 s allow
  }, 30000);

  it('a lone enemy keeps its place', () => {
    const w = quiet(createWorld([{ t: 0, kind: 'sootFlake', x: 90 }]));
    step(w, 0.001, idle);
    expect(w.enemies[0].baseX).toBe(90);
    expect(makeEnemy('sootFlake', FIELD_W / 2, 0).baseX).toBe(FIELD_W / 2);
  });
});

describe('looks', () => {
  it('a bag keeps its look when the swirl cloud\'s rings pull it sideways', () => {
    const w = createWorld([], {}, 0, 1, 0, 'swirlCloud');
    w.fireCooldown = 99;
    w.rand = () => 0.5;
    const bag = makeEnemy('plasticBag', 200, 400);
    bag.hp = 1e9;
    const look = lookOf(bag);
    w.enemies.push(bag);
    w.rings.push({ x: 160, y: 400, age: 0 });
    const x0 = bag.baseX;
    for (let i = 0; i < 30; i++) step(w, 1 / 60, { dx: 0, dy: 0 });
    expect(bag.baseX).not.toBeCloseTo(x0, 0);
    expect(lookOf(bag)).toBe(look);
  });
});
