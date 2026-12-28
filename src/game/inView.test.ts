import { describe, expect, it } from 'vitest';
import { CAMPAIGNS } from './campaigns';
import { COIN_EDGE, COIN_LIFE, scatter, stepCoins } from './coins';
import { ENEMY_DEFS } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import { createWorld, step } from './sim';
import { addEnemy, makeEnemy } from './spawn';
import { buildSection, SECTION_COUNT } from './waves';

describe('coins and enemies stay in view (owner, 2026-12-27)', () => {
  it.each(CAMPAIGNS)('no enemy of the waves leaves %s at the sides, also with a tornado and whirlwinds', (c) => {
    for (let n = 1; n <= SECTION_COUNT; n++) {
      const w = createWorld(buildSection(n, c, true), { whirlwind: 1 }, 0, n, 0, 'tornadoCloud', c, 0, true);
      let seed = n;
      w.rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const out = new Set<string>();
      for (let i = 0; i < 70 * 30 && w.status === 'playing'; i++) {
        w.invulnerable = 9;
        step(w, 1 / 30, { dx: 6 * Math.cos(i / 40), dy: 0 });
        for (const e of w.enemies) {
          const def = ENEMY_DEFS[e.kind];
          // cable cars and planes cross the field, belt lumps roll in from the edge, hard-only enemies move on their own
          if (e.hp <= 0 || def.cable || def.hard || e.endX !== undefined) continue;
          if (e.x < e.r * 1.4 - 0.01 || e.x > FIELD_W - e.r * 1.4 + 0.01) out.add(e.kind);
        }
      }
      expect([...out], `section ${n}`).toEqual([]);
    }
  });

  it('an enemy that would come in at the edge is moved in by its sway', () => {
    const w = createWorld([], {});
    for (const x of [5, FIELD_W - 5]) {
      const e = makeEnemy('plasticBag', x, 300);
      addEnemy(w, e);
      expect(e.baseX).toBeGreaterThanOrEqual(e.r + 46);
      expect(e.baseX).toBeLessThanOrEqual(FIELD_W - e.r - 46);
    }
  });

  it('coins that burst at an edge or a corner stop there, and none is lost before its time', () => {
    const w = createWorld([], {});
    w.player.x = FIELD_W / 2;
    w.player.y = FIELD_H / 2;
    for (const [x, y] of [[0, 5], [FIELD_W, 5], [0, FIELD_H + 10], [FIELD_W, FIELD_H + 10]]) scatter(w, x, y, 10, 10);
    for (let t = 0; t < COIN_LIFE - 0.1; t += 1 / 30) {
      stepCoins(w, 1 / 30);
      for (const k of w.coinDrops) {
        if (k.caught) continue;
        expect(k.x).toBeGreaterThanOrEqual(COIN_EDGE);
        expect(k.x).toBeLessThanOrEqual(FIELD_W - COIN_EDGE);
        expect(k.y).toBeGreaterThanOrEqual(COIN_EDGE);
        expect(k.y).toBeLessThanOrEqual(FIELD_H - COIN_EDGE);
      }
    }
    expect(w.lostCoins).toBe(0);
  });
});
