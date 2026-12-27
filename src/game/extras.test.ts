import { describe, expect, it } from 'vitest';
import { offerCards, type Levels } from './cards';
import { FIELD_H } from './field';
import { migrate, type AvatarId } from './save';
import { ACID_SHOWER, DRY_SHOWER, SUN_REACH, createBossWorld, createWorld, step, type Enemy, type World } from './sim';

const idle = { dx: 0, dy: 0 };
const DT = 1 / 60;

function quiet(levels: Levels, avatar: AvatarId = 'rainCloud'): World {
  const w = createWorld([], levels, 0, 1, 0, avatar);
  w.fireCooldown = 1e9;
  w.rand = () => 0.99;
  w.invulnerable = 1e9;
  w.length = Infinity;
  return w;
}
function enemy(w: World, x: number, y: number, r = 17): Enemy {
  const e: Enemy = { kind: 'smogPuff', x, y, baseX: x, hp: 1e6, r, age: 0, phase: 0, fireCd: 1e9, stun: 1e9 };
  w.enemies.push(e);
  return e;
}
/** Damage an enemy at this spot takes in `time` seconds. */
function damage(levels: Levels, dx: number, dy: number, time = 6, avatar: AvatarId = 'rainCloud'): number {
  const w = quiet(levels, avatar);
  const e = enemy(w, w.player.x + dx, w.player.y + dy);
  for (let t = 0; t < time; t += DT) step(w, DT, idle);
  return 1e6 - e.hp;
}

describe('Sun Behind turns to the enemies (2026-12-27)', () => {
  it('turns to an enemy at the side, and sweeps while there is none', () => {
    const w = quiet({ sunBehind: 1 });
    const e = enemy(w, w.player.x + 120, w.player.y + 120);
    for (let i = 0; i < 90; i++) step(w, DT, idle);
    expect(w.beam!.angle).toBeCloseTo(Math.atan2(e.y - w.player.y, e.x - w.player.x), 1);
    w.enemies = [];
    const seen: number[] = [];
    for (let i = 0; i < 400; i++) {
      step(w, DT, idle);
      seen.push(w.beam!.angle);
    }
    expect(Math.max(...seen)).toBeGreaterThan(Math.PI / 2 + 0.3);
    expect(Math.min(...seen)).toBeLessThan(Math.PI / 2 - 0.3);
  });

  it('reaches further with every level', () => {
    expect(damage({ sunBehind: 1 }, 0, SUN_REACH[0] + 40)).toBe(0);
    expect(damage({ sunBehind: 2 }, 0, SUN_REACH[0] + 40)).toBeGreaterThan(0);
    expect(damage({ sunBehind: 2 }, 0, SUN_REACH[1] + 40)).toBe(0);
    expect(damage({ sunBehind: 3 }, 0, SUN_REACH[1] + 40)).toBeGreaterThan(0);
  });

  it('no level is weaker than the one before, and Double Rainbow grows with the levels too', () => {
    for (const avatar of ['rainCloud', 'rainbowCloud'] as AvatarId[]) {
      const d = [1, 2, 3].map((n) => damage({ sunBehind: n }, 60, 200, 6, avatar));
      expect(d[1]).toBeGreaterThanOrEqual(d[0]);
      expect(d[2]).toBeGreaterThanOrEqual(d[1]);
      if (avatar === 'rainbowCloud') expect(d[2]).toBeGreaterThan(d[0] * 1.15);
    }
  });

  it('turns to a boss', () => {
    const w = createBossWorld({ sunBehind: 3 }, 0);
    w.fireCooldown = 1e9;
    w.invulnerable = 1e9;
    const hp = w.boss!.core.hp;
    for (let i = 0; i < 900; i++) step(w, DT, idle);
    expect(w.boss!.core.hp).toBeLessThan(hp);
  });

  it('High Pressure and Weather Front speed up the sun and the whirlwind', () => {
    for (const id of ['sunBehind', 'whirlwind'] as const) {
      const at = id === 'sunBehind' ? [0, 150] : [0, 60];
      const base = damage({ [id]: 1 }, at[0], at[1], 30);
      expect(base).toBeGreaterThan(0);
      expect(damage({ [id]: 1, heavyRain: 3 }, at[0], at[1], 30)).toBeGreaterThan(base * 1.3);
      expect(damage({ [id]: 1, weatherFront: 1 }, at[0], at[1], 30)).toBeGreaterThan(base * 1.08);
    }
  });
});

describe('Acid Shower and Dry Shower (2026-12-27)', () => {
  it('are offered to every cloud but the one that has the attack itself', () => {
    const offered = (id: string, avatar: AvatarId) => offerCards({}, () => 0.999, 90, undefined, avatar).some((c) => c.id === id);
    expect(offered('acidShower', 'rainCloud')).toBe(true);
    expect(offered('dryShower', 'rainCloud')).toBe(true);
    expect(offered('acidShower', 'acidCloud')).toBe(false);
    expect(offered('dryShower', 'acidCloud')).toBe(true);
    expect(offered('dryShower', 'virgaCloud')).toBe(false);
    expect(offered('acidShower', 'virgaCloud')).toBe(true);
  });

  it('Acid Shower corrodes the enemy hit and its neighbours, and that wears off on any cloud', () => {
    const w = quiet({ acidShower: 1 });
    const hit = enemy(w, w.player.x, w.player.y + 100);
    const near = enemy(w, w.player.x + 45, w.player.y + 110);
    const far = enemy(w, w.player.x + 140, w.player.y + 110);
    for (let i = 0; i < 40; i++) step(w, DT, idle);
    expect(hit.rot).toBe(ACID_SHOWER.stacks);
    expect(near.rot).toBe(ACID_SHOWER.stacks);
    expect(near.hp).toBeLessThan(1e6);
    expect(far.rot).toBeUndefined();
    w.extraCd.acidShower = 1e9;
    w.shots = [];
    for (let i = 0; i < 60 * 5; i++) step(w, DT, idle);
    expect(hit.rot).toBe(0);
  });

  it('Acid Shower corrodes the boss, and that wears off too', () => {
    const w = createBossWorld({ acidShower: 1 }, 0);
    w.fireCooldown = 1e9;
    w.invulnerable = 1e9;
    let most = 0;
    for (let i = 0; i < 900; i++) {
      step(w, DT, idle);
      most = Math.max(most, w.bossRot);
    }
    expect(most).toBeGreaterThanOrEqual(ACID_SHOWER.stacks);
    w.extraCd.acidShower = 1e9;
    w.shots = [];
    for (let i = 0; i < 60 * 5; i++) step(w, DT, idle);
    expect(w.bossRot).toBe(0);
  });

  it('Dry Shower passes every enemy, chills it and bursts at its height', () => {
    const w = quiet({ dryShower: 1 });
    const row = [80, 140, 200].map((dy) => enemy(w, w.player.x, w.player.y + dy));
    const beside = enemy(w, w.player.x + 45, w.player.y + FIELD_H * DRY_SHOWER.fall[0]);
    for (let i = 0; i < 100; i++) step(w, DT, idle);
    for (const e of row) {
      expect(e.hp).toBeLessThan(1e6);
      expect(e.chill).toBeGreaterThan(0);
    }
    expect(beside.hp).toBeLessThan(1e6);
    expect(w.shots.some((s) => s.kind === 'dry' && s.y > s.virga!)).toBe(false);
  });

  it('Dry Shower hurts the boss', () => {
    const w = createBossWorld({ dryShower: 1 }, 0);
    w.fireCooldown = 1e9;
    w.invulnerable = 1e9;
    const hp = w.boss!.core.hp;
    for (let i = 0; i < 900; i++) step(w, DT, idle);
    expect(w.boss!.core.hp).toBeLessThan(hp);
  });
});

describe('retired synergies (2026-12-27)', () => {
  it('an older save that found them still loads', () => {
    const save = migrate({ app: 'cumulo', version: 1, seen: { synergies: ['shock', 'thunderGust', 'acidDrizzle', 'rustDrizzle', 'sunshower'] } });
    expect(save!.seen.synergies).toEqual(['sunshower']);
  });
});
