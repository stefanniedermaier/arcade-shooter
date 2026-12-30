import { describe, expect, it } from 'vitest';
import { cardTextKey } from './cardText';
import { SYNERGY_IDS, cardsFor, startCharge, type Levels } from './cards';
import { FIELD_W } from './field';
import { newRun, validateRun } from './modes';
import { segments } from './pouchRing';
import { defaultControls, emptySave, migrate } from './save';
import { GRAZE_FILL, KILL_FILL, KILL_FILL_MAX, POUCH_FILL, POUR_TIME, POUR_WIDTH, activateSpecial, createBossWorld, createWorld, maxCharge, pourReady, pourRect, step, type Enemy, type Shot, type World } from './sim';
import { makeEnemy } from './spawn';
import de from '../i18n/de';
import en from '../i18n/en';

const DT = 1 / 60;
const still = { dx: 0, dy: 0 };
function world(levels: Levels = {}, charge = 0): World {
  const w = createWorld([], levels, 0, 1, charge, 'mammatusCloud', 'city');
  w.length = Infinity;
  w.invulnerable = 1e9;
  w.rand = () => 0.5;
  w.player.x = 180;
  w.player.y = 110;
  return w;
}
function foe(w: World, x: number, y: number, hp = 1e6, kind: Enemy['kind'] = 'oilDrop'): Enemy {
  const e = makeEnemy(kind, x, y);
  e.hp = hp;
  e.fireCd = 1e9;
  w.enemies.push(e);
  return e;
}
const run = (w: World, secs: number, each?: () => void) => {
  for (let t = 0; t < secs - 1e-6; t += DT) {
    step(w, DT, still);
    each?.();
  }
};
const shot = (w: World, x: number, y: number, more: Partial<Shot> = {}): Shot => {
  const s = { x, y, vx: 0, vy: 0, r: 5, from: 'oilDrop', ...more } as Shot;
  w.enemyShots.push(s);
  return s;
};

describe('Mammatuswolke (plan 24)', () => {
  it('never fires on its own, not even its extra projectiles', () => {
    const w = world({ heatLightning: 3, drizzleVeil: 2 });
    const e = foe(w, 180, 300);
    run(w, 5, () => { e.y = 300; });
    expect(e.hp).toBe(1e6);
    expect(w.shots).toHaveLength(0);
  });

  it('fills three pouches in 3 s each, a fourth with Zweite Zelle; Hochdruck and Schwüle fill faster', () => {
    const w = world();
    run(w, POUCH_FILL);
    expect(w.special.charge).toBeCloseTo(1, 1);
    run(w, 9);
    expect(w.special.charge).toBe(3);
    expect(maxCharge(world({ secondCell: 1 }))).toBe(4);
    const fast = world({ heavyRain: 1, humidAir: 1 });
    run(fast, POUCH_FILL);
    expect(fast.special.charge).toBeCloseTo(1.2 * 1.15, 1);
  });

  it('starts a run with one full pouch, every other cloud with none', () => {
    expect(startCharge('mammatusCloud')).toBe(1);
    expect(startCharge('rainCloud')).toBe(0);
    const r = newRun('tour', 'mammatusCloud');
    expect(r.charge).toBe(1);
    // the save check keeps up to four pouches
    expect(validateRun({ ...r, charge: 4 })?.charge).toBe(4);
  });

  it('empties every full pouch at once and keeps the rest; more pouches rain wider, longer and harder', () => {
    let last = 0;
    for (const n of [1, 2, 3]) {
      const w = world({}, Math.min(3, n + (n < 3 ? 0.4 : 0)));
      const e = foe(w, 180, 300);
      expect(activateSpecial(w)).toBe(true);
      expect(w.special.active).toBe(POUR_TIME[n - 1]);
      expect(w.special.charge).toBeCloseTo(n < 3 ? 0.4 : 0);
      const r = pourRect(w);
      expect(r.x1 - r.x0).toBe(POUR_WIDTH[n - 1]);
      run(w, POUR_TIME[n - 1], () => { e.y = 300; });
      const dealt = 1e6 - e.hp;
      expect(dealt).toBeGreaterThan(last * 1.5);
      last = dealt;
    }
  });

  it('does not start without a full pouch', () => {
    const w = world({}, 0.9);
    expect(activateSpecial(w)).toBe(false);
  });

  it('hits what stands in the column, follows the cloud and leaves the rest alone', () => {
    const w = world({}, 1);
    const inside = foe(w, 180, 300);
    const outside = foe(w, 300, 300);
    activateSpecial(w);
    run(w, 0.5, () => { inside.y = outside.y = 300; });
    expect(inside.hp).toBeLessThan(1e6);
    expect(outside.hp).toBe(1e6);
    w.player.x = 300;
    run(w, 0.2, () => { inside.y = outside.y = 300; });
    expect(outside.hp).toBeLessThan(1e6);
  });

  it('a near miss fills the pouches once per shot, more with Sog', () => {
    for (const [lv, k] of [[0, 1], [2, 2]] as const) {
      const w = world({ suction: lv });
      const s = shot(w, 180 + w.player.r + 20, 110);
      const before = w.special.charge;
      step(w, DT, still);
      expect(w.special.charge - before).toBeCloseTo(GRAZE_FILL * k + DT / POUCH_FILL, 3);
      const after = w.special.charge;
      step(w, DT, still);
      expect(w.special.charge - after).toBeCloseTo(DT / POUCH_FILL, 4);
      expect(s.grazed).toBe(true);
      expect(w.hitFx.filter((f) => f.kind === 'graze')).toHaveLength(1);
    }
  });

  it('Aufladung: kills fill at most half a pouch per attack', () => {
    const w = world({ staticBuildup: 2 }, 3);
    for (let i = 0; i < 8; i++) foe(w, 150 + i * 8, 300, 1);
    activateSpecial(w);
    run(w, 0.3);
    expect(2 * KILL_FILL * 8).toBeGreaterThan(KILL_FILL_MAX);
    expect(w.special.charge).toBeCloseTo(KILL_FILL_MAX);
  });

  it('extra projectiles fire while it rains', () => {
    const w = world({ hailShower: 1 }, 3);
    foe(w, 180, 500);
    activateSpecial(w);
    let seen = 0;
    run(w, 1, () => { seen = Math.max(seen, w.shots.length); });
    expect(seen).toBeGreaterThan(0);
  });

  it('Auswaschen takes small shots of ordinary enemies, never a boss’s, and only from three pouches on', () => {
    const at = (n: number) => {
      const w = world({ washout: 1 }, n);
      const small = shot(w, 180, 300);
      const boss = shot(w, 190, 300, { from: undefined });
      activateSpecial(w);
      step(w, DT, still);
      return [w.enemyShots.includes(small), w.enemyShots.includes(boss)];
    };
    expect(at(2)).toEqual([true, true]);
    expect(at(3)).toEqual([false, true]);
  });

  it('a boss counts as one target', () => {
    const w = createBossWorld({}, 0, 3, 'mammatusCloud', 'city');
    w.invulnerable = 1e9;
    for (let t = 0; t < 12; t += DT) { step(w, DT, still); w.special.charge = 3; }
    const hp = () => JSON.stringify(w.boss);
    const before = hp();
    activateSpecial(w);
    run(w, 1);
    expect(hp()).not.toBe(before);
  });

  it('the synergies: Eissäcke freezes from three pouches, Sturzflut washes wet enemies down, Fallwinde blows them aside', () => {
    const ice = world({ chilled: 1 }, 3);
    const frozen = foe(ice, 180, 300, 1e6, 'sootFlake');
    activateSpecial(ice);
    step(ice, DT, still);
    expect(frozen.stun).toBeGreaterThan(0.5);

    const y = (levels: Levels) => {
      const w = world(levels, 3);
      const e = foe(w, 180, 300, 1e6, 'sootFlake');
      activateSpecial(w);
      run(w, 0.6);
      return e.y;
    };
    expect(y({ wetness: 1 })).toBeGreaterThan(y({}) + 15);

    const wind = world({ gusts: 1 }, 1);
    const beside = foe(wind, 180 + POUR_WIDTH[0] / 2 + 30, 300, 1e6, 'sootFlake');
    const x = beside.baseX;
    activateSpecial(wind);
    run(wind, 0.4);
    expect(beside.baseX).toBeGreaterThan(x + 10);
    expect(beside.baseX).toBeLessThanOrEqual(FIELD_W);
  });

  it('the option to burst on its own waits for enough pouches and an enemy below', () => {
    const w = world({}, 1);
    expect(pourReady(w, 1)).toBe(false);
    foe(w, 180, 300);
    expect(pourReady(w, 1)).toBe(true);
    expect(pourReady(w, 2)).toBe(false);
    expect(pourReady(w, 0)).toBe(false);
    expect(defaultControls().autoPour).toBe(0);
  });

  it('keeps the option in the save; an older save has it off', () => {
    const save = (controls: object) => migrate({ ...emptySave(), app: 'cumulo', settings: { ...emptySave().settings, controls } })!.settings.controls.autoPour;
    expect(save({ leftHanded: false, haptics: true })).toBe(0);
    expect(save({ leftHanded: false, haptics: true, autoPour: 2 })).toBe(2);
    expect(save({ leftHanded: false, haptics: true, autoPour: 99 })).toBe(3);
  });

  it('Dauertief is never offered: it would take its only attack', () => {
    const offered = (a: 'mammatusCloud' | 'rainCloud') => cardsFor(a).some((c) => c.id === 'endlessRain');
    expect(offered('mammatusCloud')).toBe(false);
    expect(offered('rainCloud')).toBe(true);
    expect(SYNERGY_IDS).toEqual(expect.arrayContaining(['flashFlood', 'icePouches', 'discharge', 'fallWinds']));
  });

  it('the button shows one segment per pouch', () => {
    const s = segments(1.5, 3);
    expect(s.match(/--hud-active/g)).toHaveLength(1);
    expect(s.match(/--hud-pouch/g)).toHaveLength(1);
    expect(s).toContain('--hud-ring');
    expect(segments(4, 4).match(/--hud-active/g)).toHaveLength(4);
  });
});

describe('card texts per cloud', () => {
  const has = (lang: object) => (key: string) => key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], lang) !== undefined;
  it('takes the cloud’s own wording first, in a run the run’s', () => {
    for (const lang of [de, en]) {
      expect(cardTextKey(has(lang), 'mammatusCloud', 'heavyRain', 'desc')).toBe('cloudCards.mammatusCloud.heavyRain.desc');
      expect(cardTextKey(has(lang), 'mammatusCloud', 'heavyRain', 'desc', true)).toBe('cloudCards.mammatusCloud.run.heavyRain.desc');
      expect(cardTextKey(has(lang), 'mammatusCloud', 'heavyRain', 'more', true)).toBe('cloudCards.mammatusCloud.heavyRain.more');
      expect(cardTextKey(has(lang), 'mammatusCloud', 'downdraft', 'desc', true)).toBe('runCards.downdraft.desc');
      expect(cardTextKey(has(lang), 'rainCloud', 'heavyRain', 'desc')).toBe('cards.heavyRain.desc');
      expect(cardTextKey(has(lang), 'rainCloud', 'heavyRain', 'desc', true)).toBe('runCards.heavyRain.desc');
    }
  });
});
