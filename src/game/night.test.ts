import { describe, expect, it } from 'vitest';
import { CARDS, offerCards } from './cards';
import { CAMPAIGNS, CAMPAIGN_DEFS, playableAvatar } from './campaigns';
import { CONSTELLATIONS, CONSTELLATION_CHARGE } from './night';
import { SEEN_GRACE, SPOT_TIME, activateSpecial, aimPoint, beams, createBossWorld, createWorld, SHINE_BONUS, SHINE_TIME, curtainRect, curtainZones, inBeam, step, type World } from './sim';
import { bossBeams, bossZones, damageBoss } from './boss';
import { BREAK_HP, HANG, SPARK_GAP, SPARK_LIFE, STARS_PER_STAGE, WING_Y, ZONE_HP, lightPart, screenLocked } from './lighteater';
import { ENEMY_DEFS } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import { loadUnlocked, unlock } from './save';
import { makeEnemy } from './spawn';
import { SECTION_COUNT, SECTION_LENGTHS, SPAWN_STOP, buildSection } from './waves';
import en from '../i18n/en';
import de from '../i18n/de';

const idle = { dx: 0, dy: 0 };

/** A night world without spawns where the cloud does not fire on its own and cannot be hit. */
function quiet(avatar: 'rainCloud' | 'auroraCloud' = 'rainCloud', section = 1, levels = {}): World {
  const w = createWorld([], levels, 0, section, 0, avatar, 'night');
  w.fireCooldown = 99;
  w.extraCd = { heatLightning: 99, snowFlurry: 99, hailShower: 99, drizzleVeil: 99 };
  w.rand = () => 0.99;
  w.length = Infinity;
  w.invulnerable = 999;
  return w;
}
const run = (w: World, secs: number) => {
  for (let t = 0; t < secs - 1e-9; t += 0.05) step(w, 0.05, idle);
};
const lamp = (x: number, y: number) => {
  const e = makeEnemy('skyBeamer', x, y);
  e.age = 0;
  e.phase = 0;
  return e;
};

describe('the night campaign rules (plan 08 §4)', () => {
  it('offers Sonne im Rücken too (every card everywhere since 2026-12-20), lets every cloud play, unlocks the aurora cloud', () => {
    expect(CAMPAIGNS).toContain('night');
    const def = CAMPAIGN_DEFS.night;
    expect(playableAvatar('night', 'rainbowCloud')).toBe('rainbowCloud');
    expect(playableAvatar('night', 'thundercell')).toBe('thundercell');
    expect(def.unlocks).toBe('auroraCloud');
    expect(unlock('auroraCloud')).toBe(true);
    expect(loadUnlocked()).toContain('auroraCloud');
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) for (const c of offerCards({}, Math.random, 3, undefined, 'rainCloud', 3)) seen.add(c.id);
    expect(seen.has('sunBehind')).toBe(true);
  });
});

describe('searchlights and the spotting meter (plan 08 §3)', () => {
  it('turns the cloud red over 0.8 s in a beam, then it is seen; leaving keeps it seen for 0.5 s and fades back', () => {
    const w = quiet();
    // a searchlight straight below the cloud pointing up (no sweep: age 0 and phase 0)
    const l = lamp(w.player.x, w.player.y + 300);
    l.fireCd = 99;
    w.enemies.push(l);
    // hold the lamp still: no sweep, no drift
    const hold = () => { l.age = 0; l.x = w.player.x; l.y = w.player.y + 300; };
    const run = (ww: World, secs: number) => { for (let t = 0; t < secs - 1e-9; t += 0.05) { hold(); step(ww, 0.05, idle); } };
    expect(beams(w)).toHaveLength(1);
    expect(inBeam(beams(w)[0], w.player.x, w.player.y)).toBe(true);
    run(w, SPOT_TIME / 2);
    expect(w.spot).toBeGreaterThan(0.3);
    expect(w.spot).toBeLessThan(1);
    expect(w.seen).toBe(false);
    run(w, SPOT_TIME);
    expect(w.spot).toBe(1);
    expect(w.seen).toBe(true);
    // out of the beam
    w.enemies.length = 0;
    const free = (secs: number) => { for (let t = 0; t < secs - 1e-9; t += 0.05) step(w, 0.05, idle); };
    free(SEEN_GRACE / 2);
    expect(w.seen).toBe(true);
    free(SEEN_GRACE);
    expect(w.seen).toBe(false);
    free(SPOT_TIME);
    expect(w.spot).toBe(0);
  });

  it('aims at the cloud only when seen, else at the last seen place, else straight up', () => {
    const w = quiet();
    const shooter = { x: 100, y: 300 };
    expect(aimPoint(w, shooter)).toEqual({ x: 100, y: 100 });
    w.seen = true;
    expect(aimPoint(w, shooter)).toBe(w.player);
    w.seen = false;
    w.lastSeen = { x: 50, y: 60 };
    expect(aimPoint(w, shooter)).toEqual({ x: 50, y: 60 });
    // other campaigns always aim at the cloud
    expect(aimPoint(createWorld([], {}, 0, 1, 0, 'rainCloud', 'city'), shooter)).toBeTruthy();
  });
});

describe('constellations and moths (plan 08 §3)', () => {
  it('has five stars per section; a marked lamp lights one, five finish the constellation (+15 % charge)', () => {
    expect(CONSTELLATIONS).toHaveLength(SECTION_COUNT);
    for (const c of CONSTELLATIONS) expect(c).toHaveLength(5);
    const w = quiet();
    expect(w.stars).toHaveLength(5);
    for (let i = 0; i < 5; i++) {
      const e = makeEnemy('adDrone', 100, 200);
      e.star = true;
      e.hp = 0.0001;
      w.enemies.push(e);
      w.shots.push({ x: 100, y: 200, vx: 0, vy: 0, r: 6, dmg: 100, pierce: 0, hit: new Set<object>() });
      step(w, 0.016, idle);
    }
    expect(w.stars.every((s) => s.lit)).toBe(true);
    expect(w.constellations).toBe(1);
    expect(w.special.charge).toBeGreaterThanOrEqual(CONSTELLATION_CHARGE - 1e-9);
  });

  it('lets a mirror ball light three stars at once; a moth lights none', () => {
    expect(ENEMY_DEFS.mirrorBall.stars).toBe(3);
    expect(ENEMY_DEFS.moth.lamp).toBeFalsy();
    expect(ENEMY_DEFS.moth.moth).toBe(true);
  });

  it('frees a moth when its lamp goes out and lets shots pass through it', () => {
    const w = quiet();
    const host = makeEnemy('adDrone', 180, 200);
    host.fireCd = 99;
    const moth = makeEnemy('moth', 190, 200);
    moth.host = host;
    host.hp = 1e6;
    w.enemies.push(host, moth);
    run(w, 0.05);
    w.shots.push({ x: moth.x, y: moth.y, vx: 0, vy: 0, r: 6, dmg: 100, pierce: 0, hit: new Set<object>() });
    run(w, 0.1);
    expect(moth.hp).toBe(ENEMY_DEFS.moth.hp);
    host.hp = 0;
    const score = w.score;
    run(w, 3);
    expect(w.score).toBeGreaterThan(score);
  });
});

describe('the enemies and sections (plan 08 §5, §6)', () => {
  it('defines the roster with lamps and ember-only shots', () => {
    for (const k of ['showDrone', 'skyLantern', 'adDrone', 'flashCamera', 'skyBeamer', 'mirrorBall'] as const) expect(ENEMY_DEFS[k].lamp).toBe(true);
    expect(ENEMY_DEFS.flashCamera.telegraph).toBeCloseTo(0.8);
    expect(ENEMY_DEFS.skyBeamer.beam).toBeTruthy();
  });

  it('builds five sections with five marked lamps each and introduces enemies in order', () => {
    for (let n = 1; n <= SECTION_COUNT; n++) {
      const s = buildSection(n, 'night');
      expect(s.length).toBeGreaterThan(20);
      expect(s.filter((x) => x.star)).toHaveLength(5);
      for (const x of s) expect(x.t).toBeLessThan(SECTION_LENGTHS[n - 1] - SPAWN_STOP);
    }
    const kinds = (n: number) => new Set(buildSection(n, 'night').map((x) => x.kind));
    expect(kinds(1).has('flashCamera')).toBe(false);
    expect(kinds(1).has('skyBeamer')).toBe(false);
    expect(kinds(1).has('mirrorBall')).toBe(false);
    expect(kinds(2).has('flashCamera')).toBe(true);
    expect(kinds(2).has('skyBeamer')).toBe(true);
    expect(buildSection(2, 'night').filter((x) => x.kind === 'mirrorBall')).toHaveLength(1);
    expect(buildSection(4, 'night').filter((x) => x.kind === 'mirrorBall')).toHaveLength(2);
  });
});

describe('the Light Eater (plan 08 §7)', () => {
  it('has two wings and a screen of equal HP; the screen is protected until both wings are dark', () => {
    const w = createBossWorld({}, 0, 0, 'rainCloud', 'night');
    const b = w.boss!;
    expect(b.kind).toBe('lighteater');
    expect(b.core.maxHp).toBe(3 * ZONE_HP);
    expect(screenLocked(b)).toBe(true);
    const zones = bossZones(b);
    expect(zones.some((z) => z.part === lightPart(b, 'wingL'))).toBe(true);
    expect(bossBeams(b)).toHaveLength(2);
    damageBoss(b, { x: 0, y: 0, r: 1, part: lightPart(b, 'wingL') }, ZONE_HP);
    expect(bossBeams(b)).toHaveLength(1);
    expect(screenLocked(b)).toBe(true);
    damageBoss(b, { x: 0, y: 0, r: 1, part: lightPart(b, 'wingR') }, ZONE_HP);
    expect(screenLocked(b)).toBe(false);
    damageBoss(b, { x: 0, y: 0, r: 1, part: lightPart(b, 'screen') }, ZONE_HP);
    expect(b.core.hp).toBeLessThanOrEqual(0);
    expect(bossBeams(b)).toHaveLength(0);
  });

  it('an arm breaks at half its hit points: no beam, the box hangs lower, it stays a target and sprays sparks', () => {
    const w = createBossWorld({}, 0, 0, 'rainCloud', 'night');
    w.invulnerable = 999;
    w.fireCooldown = 99;
    const b = w.boss!;
    const arm = lightPart(b, 'wingL');
    const lit = w.lit;
    damageBoss(b, { x: 0, y: 0, r: 1, part: arm }, ZONE_HP - BREAK_HP);
    step(w, 0.05, idle);
    expect(bossBeams(b)).toHaveLength(1);
    expect(arm.y).toBe(WING_Y + HANG.dy);
    expect(bossZones(b).some((z) => z.part === arm)).toBe(true);
    expect(w.lit).toBe(lit + STARS_PER_STAGE);
    expect(b.phase).toBe(0);
    // within one spark gap a fan of sparks rises from the torn cable, slows down and falls back
    w.enemyShots = [];
    for (let t = 0; t < SPARK_GAP + 0.1; t += 0.05) step(w, 0.05, idle);
    const sparks = w.enemyShots.filter((s) => s.shape === 'spark');
    expect(sparks.length).toBeGreaterThan(0);
    const s0 = sparks[0];
    const vy = s0.vy;
    step(w, 0.2, idle);
    expect(s0.vy).toBeGreaterThan(vy);
    for (let t = 0; t < SPARK_LIFE + 0.2; t += 0.1) step(w, 0.1, idle);
    expect(w.enemyShots.includes(s0)).toBe(false);
  });

  it('phase 2 once both arms are broken, phase 3 once both have fallen; the screen fires in every phase', () => {
    const w = createBossWorld({}, 0, 0, 'rainCloud', 'night');
    w.invulnerable = 999;
    w.fireCooldown = 99;
    const b = w.boss!;
    const lit = w.lit;
    const screenFires = () => {
      let seen = false;
      for (let t = 0; t < 5; t += 0.05) {
        step(w, 0.05, idle);
        if (b.lite!.preview) seen = true;
      }
      return seen;
    };
    expect(screenFires()).toBe(true);
    for (const id of ['wingL', 'wingR'] as const) damageBoss(b, { x: 0, y: 0, r: 1, part: lightPart(b, id) }, ZONE_HP - BREAK_HP);
    step(w, 0.05, idle);
    expect(b.phase).toBe(1);
    expect(screenLocked(b)).toBe(true);
    expect(screenFires()).toBe(true);
    for (const id of ['wingL', 'wingR'] as const) damageBoss(b, { x: 0, y: 0, r: 1, part: lightPart(b, id) }, BREAK_HP);
    step(w, 0.05, idle);
    expect(b.phase).toBe(2);
    expect(screenLocked(b)).toBe(false);
    expect(w.lit).toBe(lit + 4 * STARS_PER_STAGE);
    // the torn cables take turns shooting three sparks at the cloud (owner, 2026-12-28)
    w.enemyShots = [];
    expect(screenFires()).toBe(true);
    const sparks = w.enemyShots.filter((s) => s.shape === 'spark');
    expect(sparks.length).toBeGreaterThanOrEqual(3);
    const sides = new Set<number>();
    for (let t = 0; t < 7; t += 0.05) {
      const side = b.lite!.cable.side;
      step(w, 0.05, idle);
      if (b.lite!.cable.side !== side) sides.add(side);
    }
    expect(sides.size).toBe(2);
  });

  it('announces its attacks on the screen before they come', () => {
    const w = createBossWorld({}, 0, 0, 'rainCloud', 'night');
    w.invulnerable = 999;
    w.fireCooldown = 99;
    let seen = false;
    for (let t = 0; t < 12; t += 0.05) {
      step(w, 0.05, idle);
      if (w.boss!.lite!.preview) seen = true;
    }
    expect(seen).toBe(true);
  });
});

describe('the aurora cloud (plan 08 §8)', () => {
  it('hurts enemies inside its curtain on a rhythm and not outside', () => {
    const w = quiet('auroraCloud');
    w.player.x = 180;
    w.player.y = 100;
    w.curtain = { x: 180, y: 100 };
    const r = curtainRect(w);
    expect(r.x1 - r.x0).toBeGreaterThan(30);
    const inside = makeEnemy('skyLantern', 180, r.y0 + 60);
    const outside = makeEnemy('skyLantern', 20, r.y0 + 60);
    inside.fireCd = outside.fireCd = 99;
    w.enemies.push(inside, outside);
    const hp = inside.hp;
    run(w, 0.6);
    expect(inside.hp).toBeLessThan(hp);
    expect(outside.hp).toBe(hp);
  });

  it('shines brighter on a target the longer it stays inside, and fades as slowly outside', () => {
    const w = quiet('auroraCloud');
    w.rand = () => 0.5;
    const e = makeEnemy('skyLantern', 180, 0);
    e.fireCd = 1e9;
    w.enemies.push(e);
    /** Damage over a second with the target held inside or outside the curtain. */
    const second = (inside: boolean) => {
      e.hp = 1e6;
      for (let t = 0; t < 60; t++) {
        w.curtain = { x: w.player.x, y: w.player.y };
        e.x = e.baseX = inside ? w.player.x : w.player.x + 150;
        e.y = curtainRect(w).y0 + 60;
        step(w, 1 / 60, idle);
      }
      return 1e6 - e.hp;
    };
    const first = second(true);
    second(true);
    expect(e.shine).toBeCloseTo(SHINE_TIME);
    const full = second(true);
    expect(e.shine).toBe(SHINE_TIME);
    expect(full / first).toBeGreaterThan(1.1);
    expect(full / first).toBeLessThan(1 + SHINE_BONUS);
    expect(second(false)).toBe(0);
    expect(e.shine).toBeCloseTo(SHINE_TIME - 1);
    second(false);
    expect(e.shine).toBeCloseTo(0);
  });

  it('gathers on the boss as one target, and only while a part is inside', () => {
    const w = createBossWorld({}, 0, 0, 'auroraCloud', 'night');
    w.invulnerable = 999;
    for (let t = 0; t < 12; t += 0.05) step(w, 0.05, idle);
    const hold = (over: boolean, s: number) => {
      for (let t = 0; t < s; t += 0.05) {
        // right over the first part, or up at the top, out of reach
        const z = bossZones(w.boss!)[0];
        w.player.x = w.curtain.x = z.x;
        w.player.y = w.curtain.y = over ? z.y - 120 : 40;
        w.enemies = [];
        step(w, 0.05, idle);
      }
    };
    hold(false, 3);
    expect(curtainZones(w)).toHaveLength(0);
    expect(w.bossShine).toBe(0);
    hold(true, 3);
    expect(curtainZones(w).length).toBeGreaterThan(0);
    expect(w.bossShine).toBe(SHINE_TIME);
  });

  it('widens and reaches the bottom with the Solar Storm', () => {
    const w = quiet('auroraCloud');
    const base = curtainRect(w);
    w.special.charge = 1;
    expect(activateSpecial(w)).toBe(true);
    const storm = curtainRect(w);
    expect(storm.x1 - storm.x0).toBeGreaterThan((base.x1 - base.x0) * 1.5);
    expect(storm.y1).toBe(FIELD_H);
  });

  it('gets its cards: Korona widens, Magnetsturm lengthens', () => {
    const base = curtainRect(quiet('auroraCloud'));
    const corona = curtainRect(quiet('auroraCloud', 1, { corona: 1 }));
    const magnet = curtainRect(quiet('auroraCloud', 1, { magnetStorm: 1 }));
    expect(corona.x1 - corona.x0).toBeCloseTo((base.x1 - base.x0) * 1.2, 0);
    expect(magnet.y1 - magnet.y0).toBeCloseTo((base.y1 - base.y0) * 1.3, 0);
    const ids = CARDS.filter((c) => c.avatar === 'auroraCloud').map((c) => c.id);
    expect(ids).toEqual(expect.arrayContaining(['corona', 'stardust', 'magnetStorm']));
    expect(FIELD_W).toBeGreaterThan(0);
  });
});

describe('texts', () => {
  it('has German and English texts for everything new', () => {
    for (const t of [en, de]) {
      expect(t.auroraCloudUnlocked).toBeTruthy();
      expect(t.avatars.auroraCloud).toBeTruthy();
      expect(t.specials.auroraCloud).toBeTruthy();
      expect(t.locked.auroraCloud).toBeTruthy();
      expect(t.campaigns.night).toBeTruthy();
      expect(t.campaignBosses.night).toBeTruthy();
      for (const c of ['corona', 'stardust', 'magnetStorm'] as const) expect(t.cards[c].name).toBeTruthy();
    }
    expect(de.campaignBosses.night).toBe('Der Lichtfresser');
  });
});
