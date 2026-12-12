import { describe, expect, it } from 'vitest';
import { CAMPAIGN_SPRITES, neededIn } from './campaignSprites';
import { CAMPAIGNS } from './campaigns';
import { ENEMY_DEFS, THREE_LOOKS, type EnemyKind } from './enemies';
import { SPRITE_FILES } from './spriteUrls';
import { maxSpriteRes } from './sprites';
import { SECTION_COUNT, buildSection } from './waves';

const names = new Set(Object.keys(SPRITE_FILES).map((p) => /([^/]+)-\d+\.svg$/.exec(p)![1]));

/** Enemies that bosses put on the field themselves (cutter.ts, dragon.ts, maelstrom.ts, excavator.ts, boss.ts, sim.ts). */
const BOSS_ADDS: Record<string, EnemyKind[]> = {
  city: ['pipeDrone'],
  forest: ['emberSprite', 'bud'],
  mountains: ['blackSnow', 'snowball'],
  ocean: ['fish', 'gull', 'turtle'],
  mine: ['coalLump', 'beltLump'],
  night: ['moth'],
  prairie: ['bale', 'cropDuster', 'chaffSwirl'],
};

/** Every kind a campaign can show: its sections' scripts, what bosses add, and what enemies spawn, sprout, throw or split into. */
function kindsOf(campaign: (typeof CAMPAIGNS)[number]): Set<EnemyKind> {
  const kinds = new Set<EnemyKind>(BOSS_ADDS[campaign]);
  for (let s = 1; s <= SECTION_COUNT; s++) for (const sp of buildSection(s, campaign)) kinds.add(sp.kind);
  for (let grew = true; grew; ) {
    grew = false;
    for (const k of [...kinds]) {
      const d = ENEMY_DEFS[k];
      for (const more of [d.spawns, d.sproutKind ?? (d.sprouts ? 'bud' : undefined), d.lobs?.kind, d.splits?.kind, d.throws?.kind, d.moth ? 'moth' : undefined]) {
        if (more && !kinds.has(more as EnemyKind)) {
          kinds.add(more as EnemyKind);
          grew = true;
        }
      }
    }
  }
  return kinds;
}

describe('sprites per campaign (start on weaker phones)', () => {
  it('lists only sprites that exist, each in one campaign', () => {
    const seen = new Set<string>();
    for (const list of Object.values(CAMPAIGN_SPRITES)) {
      for (const n of list) {
        expect(seen.has(n), n).toBe(false);
        seen.add(n);
        expect([...names].some((s) => s === n || s.replace(/\d+$/, '') === n), n).toBe(true);
      }
    }
  });

  it('loads every enemy a campaign can show, in every look', () => {
    for (const c of CAMPAIGNS) {
      for (const k of kindsOf(c)) {
        const sprites = [...names].filter((s) => s === k || (THREE_LOOKS.includes(k) && s.replace(/\d+$/, '') === k));
        if (!sprites.length) continue; // drawn without a sprite (e.g. the conveyor)
        for (const s of sprites) expect(neededIn(c, s), `${c}: ${s}`).toBe(true);
      }
    }
  });

  it('skips other campaigns’ sprites, keeps the shared ones', () => {
    expect(neededIn('city', 'dragonHead')).toBe(false);
    expect(neededIn('city', 'bud1')).toBe(false);
    expect(neededIn('forest', 'bud1')).toBe(true);
    expect(neededIn('forest', 'plasticBag2')).toBe(false);
    for (const c of CAMPAIGNS) for (const shared of ['cloud', 'cloudF', 'cloudI', 'thundercell', 'gustCloud', 'drop', 'soot', 'iceShell', 'sun', 'bgRainbow']) expect(neededIn(c, shared)).toBe(true);
    // a run draws well under half of all sprites
    const all = Object.keys(SPRITE_FILES).length;
    for (const c of CAMPAIGNS) {
      const n = Object.keys(SPRITE_FILES).filter((p) => neededIn(c, /([^/]+)-\d+\.svg$/.exec(p)![1])).length;
      expect(n, c).toBeLessThan(all / 2);
    }
  });

  it('draws sprites at 3× only on phones with plenty of memory', () => {
    expect(maxSpriteRes({ deviceMemory: 8 })).toBe(3);
    expect(maxSpriteRes({ deviceMemory: 4 })).toBe(2);
    expect(maxSpriteRes({})).toBe(2);
  });
});
