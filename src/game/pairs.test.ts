import { describe, expect, it } from 'vitest';
import { ALL_AVATARS, type AvatarId } from './save';
import { CARDS, offerCards, PAIR_DEFS, PAIR_IDS, pairsOf, partnersOf, recipesFor, recipesWith, SYNERGIES, type CardId, type Levels } from './cards';
import { bossZones } from './boss';
import { BLOOD_FLAKES, LIGHT_CURTAIN, loaded, PAIR, POUCH_POUR, pouchRect, RUST_SHOWER, sunDog, veilOn, veilRect } from './extras';
import { createBossWorld, createWorld, fireBolt, RUST_SLOW, step, type Enemy, type Shot, type World } from './sim';

const idle = { dx: 0, dy: 0 };
const DT = 1 / 60;
const NEW: CardId[] = ['swirlRing', 'windGust', 'lightCurtain', 'bloodFlakes', 'rustShower', 'pouchPour'];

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
/** A small shot of an ordinary enemy. */
function foeShot(w: World, x: number, y: number): Shot {
  const s: Shot = { x, y, vx: 0, vy: 0, r: 5, from: 'exhaustDrone' };
  w.enemyShots.push(s);
  return s;
}
/** No extra fires on its own. */
const hold = (w: World) => {
  for (const c of CARDS) if (c.projectile) w.extraCd[c.id] = 1e9;
  return w;
};
const run = (w: World, time: number, each?: () => void) => {
  for (let t = 0; t < time; t += DT) {
    step(w, DT, idle);
    each?.();
  }
};

describe('the base attacks as extras (plan 26 §2)', () => {
  it('each hurts an enemy below the cloud, and more at level 3', () => {
    for (const id of NEW) {
      const hurt = [1, 3].map((n) => {
        const w = quiet({ [id]: n });
        const all = [-60, 0, 60].map((dx) => enemy(w, w.player.x + dx, w.player.y + 110, 24));
        run(w, 12);
        return all.reduce((s, e) => s + 1e6 - e.hp, 0);
      });
      expect(hurt[0], id).toBeGreaterThan(0);
      expect(hurt[1], id).toBeGreaterThan(hurt[0]);
    }
  });

  it('each hurts a boss', () => {
    for (const id of NEW) {
      const w = createBossWorld({ [id]: 1 }, 0);
      w.invulnerable = 1e9;
      const hp = () => bossZones(w.boss!).reduce((s, o) => s + (o.part?.hp ?? 0), w.boss!.core.hp);
      const from = hp();
      run(w, 14, () => {
        w.fireCooldown = 1e9;
        const z = bossZones(w.boss!)[0];
        if (z) Object.assign(w.player, { x: z.x, y: z.y - 130 });
        w.enemies = [];
      });
      expect(hp(), id).toBeLessThan(from);
    }
  });

  it('no cloud is offered its own attack as an extra', () => {
    const own: Partial<Record<AvatarId, CardId>> = { swirlCloud: 'swirlRing', gustCloud: 'windGust', auroraCloud: 'lightCurtain', bloodSnowCloud: 'bloodFlakes', rustCloud: 'rustShower', mammatusCloud: 'pouchPour' };
    for (const [a, id] of Object.entries(own) as [AvatarId, CardId][]) {
      const card = CARDS.find((c) => c.id === id)!;
      expect(card.requires!({}, a)).toBe(false);
      expect(card.requires!({}, 'rainCloud')).toBe(true);
    }
  });

  it('a swirl ring hurts only so many enemies', () => {
    const w = quiet({ swirlRing: 1 });
    const all = [-24, 0, 24, 40].map((dx) => enemy(w, w.player.x + dx, w.player.y + 150, 12));
    run(w, 2.5);
    expect(all.filter((e) => e.hp < 1e6)).toHaveLength(2);
  });

  it('the light curtain glows two seconds of four and hurts nothing in between', () => {
    const w = quiet({ lightCurtain: 1 });
    let on = 0;
    run(w, LIGHT_CURTAIN.cycle, () => (on += veilOn(w) ? DT : 0));
    expect(on).toBeCloseTo(2, 1);
    const e = enemy(w, w.player.x, w.player.y + 100);
    w.extra.veil.t = 2.1;
    run(w, 1.5);
    expect(e.hp).toBe(1e6);
    expect(loaded(w, 'lightCurtain')).toBeLessThan(1);
  });

  it('blood flakes fly at the nearest enemy and lay scour that wears it down', () => {
    const w = quiet({ bloodFlakes: 1 });
    const e = enemy(w, w.player.x + 100, w.player.y + 150);
    run(w, 1.5);
    expect(e.scour).toBeGreaterThan(0);
    hold(w);
    w.shots = [];
    e.scour = 5;
    const hp = e.hp;
    run(w, 2.5);
    expect(e.hp).toBeLessThan(hp);
    expect(BLOOD_FLAKES.count[0]).toBe(2);
  });

  it('a rust drop slows one shot, two at level 3, and never a boss shot', () => {
    const slowed = (n: number, shape?: Shot['shape']) => {
      const w = hold(quiet({ rustShower: n }));
      const shots = [0, 1, 2].map((i) => foeShot(w, 180, 300 + i * 12));
      if (shape) for (const s of shots) s.shape = shape;
      w.shots.push({ x: 180, y: 290, vx: 0, vy: RUST_SHOWER.speed, r: RUST_SHOWER.r, dmg: 1, pierce: 0, hit: new Set(), kind: 'rust', rust: 1, slows: RUST_SHOWER.slows[n - 1] });
      run(w, 0.3);
      return shots.filter((s) => s.slow === RUST_SLOW).length;
    };
    expect(slowed(1)).toBe(1);
    expect(slowed(3)).toBe(2);
    expect(slowed(3, 'smoke')).toBe(0);
  });

  it('the pouch waits for an enemy below before it bursts', () => {
    const w = quiet({ pouchPour: 1 });
    run(w, POUCH_POUR.fill[0] + 1);
    expect(w.extra.pouch.fill).toBe(1);
    const aside = enemy(w, w.player.x + 90, w.player.y + 200);
    run(w, 0.2);
    expect(w.extra.pouch.left).toBe(0);
    const e = enemy(w, w.player.x, w.player.y + 200);
    run(w, 1);
    expect(e.hp).toBeLessThan(1e6);
    expect(aside.hp).toBe(1e6);
    expect(w.extra.pouch.fill).toBeLessThan(1);
  });
});

describe('synergies between two extras (plan 26 §3a)', () => {
  it('form one ring: every extra has exactly two partners', () => {
    const extras = CARDS.filter((c) => c.projectile && !c.avatar).map((c) => c.id);
    expect(extras).toHaveLength(14);
    for (const id of extras) expect(Object.values(PAIR_DEFS).filter((p) => (p as CardId[]).includes(id)), id).toHaveLength(2);
    const seen = new Set<CardId>(['drizzleVeil']);
    for (let i = 0; i < 14; i++) for (const [a, b] of Object.values(PAIR_DEFS) as [CardId, CardId][]) if (seen.has(a) || seen.has(b)) seen.add(a).add(b);
    expect(seen.size).toBe(14);
  });

  it('need both extras, on every cloud, and Eisregen counts as hail', () => {
    for (const id of PAIR_IDS) {
      const [a, b] = PAIR_DEFS[id];
      expect(SYNERGIES[id]({ [a]: 1 }, 'rainCloud')).toBe(false);
      for (const avatar of ALL_AVATARS) expect(SYNERGIES[id]({ [a]: 1, [b]: 1 }, avatar)).toBe(true);
    }
    expect(SYNERGIES.hailGust({ icePellets: 1, windGust: 1 }, 'hailCloud')).toBe(true);
    expect(partnersOf('windGust', 'hailCloud').map((p) => p.card)).toEqual(['icePellets', 'snowFlurry']);
  });

  it('a cloud reaches all 14, or 12 where one extra is its own attack', () => {
    for (const a of ALL_AVATARS) expect([12, 14], a).toContain(pairsOf(a).length);
    expect(pairsOf('rainCloud')).toHaveLength(14);
    expect(recipesFor('rainCloud').filter((r) => r.left)).toHaveLength(14);
    for (const r of recipesWith('pouchPour', 'rainCloud')) expect(r.card).toBe('pouchPour');
  });

  it('the shop offers a partner more often once its extra is owned', () => {
    const count = (levels: Levels) => {
      let seed = 7;
      const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      let n = 0;
      for (let i = 0; i < 2000; i++) n += offerCards(levels, rand, 4).filter((c) => c.id === 'swirlRing').length;
      return n;
    };
    expect(count({ pouchPour: 1 })).toBeGreaterThan(1.6 * count({ snowFlurry: 1 }));
  });

  it('Shower Bolt: drizzle wets at level 1, the bolt jumps once more to a wet enemy', () => {
    // not on the rain cloud, where Thundershower has rules of its own for bolts and wet enemies
    const hits = (levels: Levels, wet: boolean) => {
      const w = hold(quiet(levels, 'swirlCloud'));
      const all = [0, 1, 2].map((i) => enemy(w, 180, 200 + i * 60));
      if (wet) for (const e of all) e.nass = 5;
      fireBolt(w, 1, 10, w.player, true);
      return all.filter((e) => e.hp < 1e6).length;
    };
    expect(hits({ heatLightning: 1, drizzleVeil: 1 }, true)).toBe(3);
    expect(hits({ heatLightning: 1, drizzleVeil: 1 }, false)).toBe(2);
    expect(hits({ heatLightning: 1 }, true)).toBe(2);
    const w = quiet({ heatLightning: 1, drizzleVeil: 1 });
    run(w, 0.2);
    expect(w.shots.filter((s) => s.kind === 'mist').every((s) => s.wet)).toBe(true);
  });

  it('Flying Sparks: the bolt puts out a slowed shot near its target, no other', () => {
    const w = hold(quiet({ heatLightning: 1, rustShower: 1 }));
    enemy(w, 180, 260);
    const slow = foeShot(w, 200, 300);
    slow.slow = RUST_SLOW;
    slow.rustT = 9;
    const fast = foeShot(w, 160, 260);
    fireBolt(w, 0, 10, w.player, true);
    expect(slow.r).toBeLessThan(0);
    expect(fast.r).toBe(5);
  });

  const hit = (levels: Levels, shot: Partial<Shot>, prep?: (e: Enemy) => void) => {
    const w = hold(quiet(levels));
    const e = enemy(w, 180, 300);
    prep?.(e);
    w.shots.push({ x: 180, y: 300, vx: 0, vy: 1, r: 5, dmg: 1, pierce: 0, hit: new Set(), ...shot });
    step(w, DT, idle);
    return { w, e };
  };

  it('Corrosion: a rust drop lays a stack', () => {
    const rust = { kind: 'rust' as const, rust: 1 };
    expect(hit({ rustShower: 1, acidShower: 1 }, rust).e.rot).toBe(1);
    expect(hit({ rustShower: 1 }, rust).e.rot ?? 0).toBe(0);
  });

  it('Splinter Hail: a stone breaks on a corroded enemy only', () => {
    const splinters = (rot: number) => hit({ hailShower: 1, acidShower: 1 }, { kind: 'hail', ext: true }, (e) => Object.assign(e, { rot, rotT: 4 })).w.shots.filter((s) => s.pellet).length;
    expect(splinters(1)).toBe(2);
    expect(splinters(0)).toBe(0);
  });

  it('Hail Gust and Driving Snow: a gust carries stones and flakes, once each', () => {
    for (const [levels, shot] of [[{ hailShower: 1, windGust: 1 }, { kind: 'hail', ext: true }], [{ snowFlurry: 1, windGust: 1 }, { kind: 'flake', life: 1 }]] as [Levels, Partial<Shot>][]) {
      const w = hold(quiet(levels));
      const s: Shot = { x: 180, y: 300, vx: 0, vy: 100, r: 4, dmg: 1, pierce: 0, hit: new Set(), ...shot };
      w.shots.push(s, { x: 180, y: 290, vx: 0, vy: 420, r: 5, dmg: 1, pierce: 0, hit: new Set(), kind: 'gust', life: 1, src: 'windGust' });
      run(w, 0.05);
      expect(s.pierce).toBe(1);
      expect(s.vy).toBeGreaterThan(130);
    }
  });

  it('Polar Snow: flakes from the light curtain chill', () => {
    const w = hold(quiet({ snowFlurry: 1, lightCurtain: 1 }));
    step(w, DT, idle);
    const r = veilRect(w);
    const s: Shot = { x: (r.x0 + r.x1) / 2, y: r.y0 + 40, vx: 0, vy: 1, r: 4, dmg: 1, pierce: 0, hit: new Set(), kind: 'flake', life: 9 };
    w.shots.push(s);
    step(w, DT, idle);
    expect(s.cold).toBe(true);
  });

  it('Sun Dog: 20 % more while the beam crosses the light curtain', () => {
    const w = quiet({ sunBehind: 1, lightCurtain: 1 });
    enemy(w, w.player.x, w.player.y + 100);
    run(w, 0.5);
    expect(sunDog(w)).toBe(PAIR.sunDog);
    w.extra.veil.t = 3;
    expect(sunDog(w)).toBe(1);
  });

  it('Rainbow Pour: a pour in the sun beam sprays coloured droplets, once', () => {
    const w = quiet({ sunBehind: 1, pouchPour: 1 });
    w.extra.pouch.fill = 1;
    enemy(w, w.player.x, w.player.y + 150, 26);
    let most = 0;
    run(w, 0.6, () => (most = Math.max(most, w.shots.filter((s) => s.src === 'pouchPour').length)));
    expect(most).toBe(PAIR.droplets);
  });

  it('Whirl Pour: the pour pulls small enemies beside it in', () => {
    const moved = (levels: Levels) => {
      const w = quiet(levels);
      w.extra.pouch.fill = 1;
      enemy(w, w.player.x, w.player.y + 150);
      const e = enemy(w, pouchRect(w, w.player).x1 + 30, w.player.y + 200, 12);
      const from = e.baseX;
      run(w, 0.6);
      return from - e.baseX;
    };
    expect(moved({ pouchPour: 1, swirlRing: 1 })).toBeGreaterThan(20);
    expect(moved({ pouchPour: 1 })).toBe(0);
  });

  it('Twin Whirl: every ring swallows one small shot', () => {
    const left = (levels: Levels) => {
      const w = quiet(levels);
      for (let i = 0; i < 3; i++) foeShot(w, w.player.x, w.player.y + 100 + i);
      run(w, 2);
      return w.enemyShots.length;
    };
    expect(left({ swirlRing: 1 })).toBe(3);
    expect(left({ swirlRing: 1, whirlwind: 1 })).toBe(2);
  });

  it('Dust Devil and Dust Storm: what the dry burst leaves behind', () => {
    const burst = (levels: Levels) => {
      const w = hold(quiet(levels));
      const e = enemy(w, 200, 310);
      w.shots.push({ x: 180, y: 300, vx: 0, vy: 0, r: 9, dmg: 1, pierce: Infinity, hit: new Set(), kind: 'dry', virga: 299 });
      step(w, DT, idle);
      const s = foeShot(w, 180, 290);
      step(w, DT, idle);
      return { scour: e.scour ?? 0, gone: s.r <= 0 };
    };
    expect(burst({ dryShower: 1 })).toEqual({ scour: 0, gone: false });
    expect(burst({ dryShower: 1, whirlwind: 1 })).toEqual({ scour: 0, gone: true });
    expect(burst({ dryShower: 1, bloodFlakes: 1 })).toEqual({ scour: PAIR.dust, gone: false });
  });

  it('Blood Rain: scour ticks faster on wet enemies', () => {
    const lost = (wet: number) => {
      const w = hold(quiet({ bloodFlakes: 1, drizzleVeil: 1 }));
      const e = enemy(w, 180, 300);
      Object.assign(e, { scour: 3, scourT: 9, nass: wet });
      run(w, 2);
      return 1e6 - e.hp;
    };
    expect(lost(9)).toBeGreaterThan(1.3 * lost(0));
  });
});
