import { describe, expect, it } from 'vitest';
import { CARDS, SPECIAL_BASE_DURATION, SYNERGIES, SYNERGY_IDS, computeStats, isPair, newSynergies, synergiesOf, synergyRecipes, type Levels } from './cards';
import { ALL_AVATARS, type AvatarId } from './save';
import { FIELD_H } from './field';
import { createWorld, step, twinFoot, type Enemy, type World } from './sim';
import de from '../i18n/de';
import en from '../i18n/en';

const idle = { dx: 0, dy: 0 };

function quiet(levels: Levels, avatar: AvatarId): World {
  const w = createWorld([], levels, 0, 1, 0, avatar);
  w.fireCooldown = 99;
  w.extraCd = { heatLightning: 99, snowFlurry: 99, hailShower: 99, drizzleVeil: 99 };
  w.rand = () => 0.99;
  w.invulnerable = 99;
  w.length = Infinity;
  return w;
}

function enemy(x: number, y: number, hp = 1000, r = 17): Enemy {
  return { kind: 'smogPuff', x, y, baseX: x, hp, r, age: 0, phase: 0, fireCd: 99, stun: 0 };
}

describe('synergies: base weapon + one card (2026-12-10)', () => {
  it('every cloud but the Schäfchenwolke has five, one of them with a risk card, and their cards are offered to it', () => {
    // the Schäfchenwolke has no base weapon: its synergies are the ring of extras (plan 26 §4)
    expect(synergiesOf('flockCloud')).toEqual([]);
    for (const a of ALL_AVATARS.filter((c) => c !== 'flockCloud')) {
      const own = synergiesOf(a);
      expect(own).toHaveLength(5);
      expect(own.filter(({ card }) => CARDS.find((c) => c.id === card)!.category === 'risk')).toHaveLength(1);
      for (const { card } of own) {
        const def = CARDS.find((c) => c.id === card)!;
        expect(!def.avatar || [def.avatar].flat().includes(a)).toBe(true);
      }
    }
    expect(SYNERGY_IDS.filter((id) => !isPair(id))).toHaveLength(63);
    expect(SYNERGY_IDS).toHaveLength(77);
    expect(SYNERGY_IDS.flatMap((id) => synergyRecipes(id))).toHaveLength(65);
  });

  it('needs the base weapon: the same card on another cloud completes nothing', () => {
    expect(SYNERGIES.halo({ chilled: 1 }, 'rainbowCloud')).toBe(true);
    expect(SYNERGIES.halo({ chilled: 1 }, 'rainCloud')).toBe(false);
    expect(newSynergies({}, 'chilled', 'rainCloud')).toEqual(['freezingRain']);
    expect(newSynergies({}, 'drizzleVeil', 'thundercell')).toEqual(['thundershower']);
  });

  it('no two synergies share a name', () => {
    for (const lang of [de, en]) expect(new Set(SYNERGY_IDS.map((id) => lang.synergies[id].name)).size).toBe(SYNERGY_IDS.length);
  });

  it('every synergy has a name and an explanation in both languages', () => {
    for (const id of SYNERGY_IDS) {
      expect(de.synergies[id].name).toBeTruthy();
      expect(de.synergies[id].desc).toBeTruthy();
      expect(en.synergies[id].name).toBeTruthy();
      expect(en.synergies[id].desc).toBeTruthy();
    }
  });

  it('Freezing Rain: a drop wets before it chills, so the enemy freezes', () => {
    const w = quiet({ chilled: 1 }, 'rainCloud');
    const e = enemy(180, 300);
    w.enemies.push(e);
    w.shots.push({ x: 180, y: 300, vx: 0, vy: 0, r: 5, dmg: 10, pierce: 0, hit: new Set(), wet: true });
    step(w, 0.001, idle);
    expect(e.stun).toBe(1);
  });

  it('the rain cloud with Heat Lightning fires wetting drops (Thundershower)', () => {
    const w = quiet({ heatLightning: 1 }, 'rainCloud');
    w.fireCooldown = 0;
    step(w, 0.001, idle);
    expect(w.shots.every((s) => s.wet)).toBe(true);
  });

  it('Battery Acid: the bolt jumps to a corroded enemy first and keeps its damage there', () => {
    const w = quiet({ acidShower: 1 }, 'thundercell');
    w.extraCd.acidShower = 99;
    const a = enemy(180, 200);
    const clean = enemy(210, 200);
    const corroded = enemy(180, 290);
    corroded.rot = 1;
    corroded.rotT = 4;
    w.enemies.push(a, clean, corroded);
    w.fireCooldown = 0;
    step(w, 0.001, idle);
    expect(1000 - corroded.hp).toBeGreaterThan(1000 - clean.hp);
  });

  it('Haboob: the burst of the dry shower blows enemy shots away and pushes small enemies back', () => {
    const run = (avatar: AvatarId) => {
      const w = quiet({ dryShower: 1 }, avatar);
      w.extraCd.dryShower = 99;
      const small = enemy(200, 320, 1000, 10);
      w.enemies.push(small);
      w.enemyShots.push({ x: 150, y: 300, vx: 0, vy: 0, r: 4 });
      w.shots.push({ x: 180, y: 300, vx: 0, vy: 0, r: 9, dmg: 1, pierce: Infinity, hit: new Set(), kind: 'dry', virga: 299 });
      step(w, 0.001, idle);
      return { pushed: small.y > 340, shots: w.enemyShots.length, hurt: small.hp < 1000 };
    };
    expect(run('gustCloud')).toEqual({ pushed: true, shots: 0, hurt: true });
    expect(run('rainCloud')).toEqual({ pushed: false, shots: 1, hurt: true });
  });

  it('Caustic Hail: a hailstone bursts on a corroded enemy and corrodes its neighbour', () => {
    const run = (rot: number) => {
      const w = quiet({ hailShower: 1 }, 'acidCloud');
      const e = enemy(180, 300);
      const next = enemy(220, 300);
      Object.assign(e, { rot, rotT: 4 });
      w.enemies.push(e, next);
      w.shots.push({ x: 180, y: 290, vx: 0, vy: 0, r: 5, dmg: 5, pierce: 0, hit: new Set(), kind: 'hail' });
      step(w, 0.001, idle);
      return { rot: next.rot ?? 0, hurt: next.hp < 1000 };
    };
    expect(run(1)).toEqual({ rot: 1, hurt: true });
    expect(run(0)).toEqual({ rot: 0, hurt: false });
  });

  it('Evening Glow: enemy shots in the sun beam fly slower, those outside do not', () => {
    const w = quiet({ sunBehind: 1 }, 'rustCloud');
    w.enemyShots.push({ x: w.player.x, y: w.player.y + 120, vx: 0, vy: 0, r: 4 }, { x: w.player.x + 100, y: w.player.y + 120, vx: 0, vy: 0, r: 4 });
    step(w, 0.001, idle);
    expect(w.enemyShots[0].slow).toBeLessThan(1);
    expect(w.enemyShots[1].slow).toBeUndefined();
  });

  it('Halo: the beam hits chilled enemies harder', () => {
    const lost = (chill: boolean) => {
      const w = quiet({ chilled: 1 }, 'rainbowCloud');
      const e = enemy(twinFoot(w, 1).x, 300); // below the right foot of the rainbow
      if (chill) e.chill = 2;
      w.enemies.push(e);
      w.fireCooldown = 0;
      step(w, 0.001, idle);
      return 1000 - e.hp;
    };
    expect(lost(true)).toBeGreaterThan(lost(false));
  });

  it('Double Rainbow: the sun beam reaches the whole field', () => {
    const w = quiet({ sunBehind: 1 }, 'rainbowCloud');
    step(w, 0.001, idle);
    expect(w.beam!.len).toBe(FIELD_H);
    const r = quiet({ sunBehind: 1 }, 'rainCloud');
    step(r, 0.001, idle);
    expect(r.beam!.len).toBeLessThan(FIELD_H);
  });

  it('Hail Gale: a hailstone knocks a small enemy into the next one, both are hurt', () => {
    const w = quiet({ gusts: 1 }, 'hailCloud');
    const small = enemy(180, 300, 1000, 10);
    const behind = enemy(180, 330, 1000, 17);
    w.enemies.push(small, behind);
    w.shots.push({ x: 180, y: 300, vx: 0, vy: 0, r: 5, dmg: 22, pierce: 0, hit: new Set(), kind: 'hail' });
    step(w, 0.001, idle);
    expect(small.gale).toBe(true);
    step(w, 0.001, idle);
    expect(small.gale).toBe(false);
    expect(behind.hp).toBeLessThan(1000);
  });

  it('Gust Roller: the gusts pierce one enemy more', () => {
    const w = quiet({ whirlwind: 1 }, 'gustCloud');
    w.fireCooldown = 0;
    step(w, 0.001, idle);
    expect(w.shots.filter((s) => s.kind === 'gust').every((s) => s.pierce === 1)).toBe(true);
  });
});

describe('the new cards (2026-12-10)', () => {
  it('belong to one cloud each, and the merged cards have their new levels', () => {
    const own = (id: string) => CARDS.find((c) => c.id === id)!;
    expect(own('lightningRod').avatar).toBe('thundercell');
    expect(own('glare').avatar).toBe('rainbowCloud');
    expect(own('catchRing').avatar).toBe('swirlCloud');
    expect(own('stormLow').avatar).toBe('gustCloud');
    expect(own('lightVeil').avatar).toBe('auroraCloud');
    expect(own('spray').max).toBe(3);
    expect(own('downpour').max).toBe(2);
    expect(own('broadFront').avatar).toBe('hailCloud');
    expect(computeStats({ downpour: 1 }).puddles).toBe(false);
    expect(computeStats({ downpour: 2 }).puddles).toBe(true);
    expect(computeStats({ downpour: 2 }).specialDuration).toBe(SPECIAL_BASE_DURATION * 1.5);
    expect(computeStats({ stormLow: 1 }).specialDuration).toBeCloseTo(SPECIAL_BASE_DURATION * 1.3);
  });

  it('Lightning Rod: the bolt destroys an enemy shot near its first target', () => {
    const w = quiet({ lightningRod: 1 }, 'thundercell');
    w.enemies.push(enemy(180, 300));
    w.enemyShots.push({ x: 200, y: 300, vx: 0, vy: 0, r: 5 }, { x: 20, y: 600, vx: 0, vy: 0, r: 5 });
    w.fireCooldown = 0;
    step(w, 0.001, idle);
    expect(w.enemyShots).toHaveLength(1);
  });

  it('Lightning Rod: at most one shot per cooldown, however fast the bolts come', () => {
    const w = quiet({ lightningRod: 1 }, 'thundercell');
    w.enemies.push(enemy(180, 300));
    for (let i = 0; i < 6; i++) w.enemyShots.push({ x: 190 + i, y: 300, vx: 0, vy: 0, r: 5 });
    w.fireCooldown = 0;
    step(w, 0.001, idle);
    expect(w.enemyShots).toHaveLength(5);
    // more bolts inside the cooldown take no further shot
    for (let i = 0; i < 3; i++) {
      w.fireCooldown = 0;
      step(w, 0.001, idle);
    }
    expect(w.enemyShots).toHaveLength(5);
    w.rodCd = 0;
    w.fireCooldown = 0;
    step(w, 0.001, idle);
    expect(w.enemyShots).toHaveLength(4);
  });

  it('Glare: an enemy hit by the beam aims badly', () => {
    const w = quiet({ glare: 1 }, 'rainbowCloud');
    const e = enemy(twinFoot(w, 1).x, 300);
    w.enemies.push(e);
    w.fireCooldown = 0;
    step(w, 0.001, idle);
    expect(e.gust).toBeGreaterThan(0);
  });

  it('Catch Ring: a ring catches small enemy shots', () => {
    const w = quiet({ catchRing: 1 }, 'swirlCloud');
    w.rings.push({ x: 180, y: 300, age: 1 });
    w.enemyShots.push({ x: 185, y: 300, vx: 0, vy: 0, r: 5 });
    step(w, 0.001, idle);
    expect(w.enemyShots).toHaveLength(0);
  });

  it('Catch Ring: the tank holds one shot at level 1, two at level 2, and refills', () => {
    const w = quiet({ catchRing: 1 }, 'swirlCloud');
    w.rings.push({ x: 180, y: 300, age: 1 });
    for (let i = 0; i < 3; i++) w.enemyShots.push({ x: 182 + i, y: 300, vx: 0, vy: 0, r: 5 });
    step(w, 0.001, idle);
    expect(w.enemyShots).toHaveLength(2);
    const w2 = quiet({ catchRing: 2 }, 'swirlCloud');
    w2.rings.push({ x: 180, y: 300, age: 1 });
    for (let i = 0; i < 3; i++) w2.enemyShots.push({ x: 182 + i, y: 300, vx: 0, vy: 0, r: 5 });
    step(w2, 0.001, idle);
    expect(w2.enemyShots).toHaveLength(1);
    expect(w2.catchTank).toBeLessThan(1);
  });

  it('Light Veil: an enemy that left the curtain keeps taking damage for a moment', () => {
    const w = quiet({ lightVeil: 1 }, 'auroraCloud');
    const e = enemy(20, 600);
    e.veil = 1;
    w.enemies.push(e);
    w.curtainTick = 0;
    step(w, 0.001, idle);
    expect(e.inCurtain).toBe(false);
    expect(e.hp).toBeLessThan(1000);
  });
});
