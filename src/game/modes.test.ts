declare const process: { env: Record<string, string | undefined> };
import { beforeEach, describe, expect, it } from 'vitest';
import { CAMPAIGNS } from './campaigns';
import { CARDS, OVER, computeStats, offerCards, type Levels } from './cards';
import { MID_OF } from './midboss';
import { ENEMY_DEFS } from './enemies';
import {
  FIGHTS, MODS, RUSH_COINS, RUSH_FREE_REROLLS, RUSH_MID_HP, RUSH_MODS, RUSH_STEPS, rushReward, SMOG_H, THUNDER_TELE, TOUR_ORDER, TOUR_STAGE, WORLDS, advance, modFits, newRun, openingGuarantee, passFactors, pickMods,
  LAP_MID_HP, TOUR_FIRE, TOUR_MID_HP, overMax, roundPoints, runFactors, runStep, rushFactors, passesFinished, timeBonus, TOUR_BOSS_HP, TOUR_HP, tourFactors, tourWave, validateRun, worldsPlayed, type RunState, gather,
} from './modes';
import { emptySave, load, loadResume, migrate, recordRush, recordTour, saveResume, clearResume, SAVE_KEY } from './save';
import { OVER_PRICE, buy, keptCards, openShop, priceOf, reroll, rerollCost, rerollPrice, toggleLock } from './shop';
import { applyRun, createBossWorld, createMidWorld, createWorld, step, windNow, type Shot, type World } from './sim';
import { buildSection } from './waves';

const still = { dx: 0, dy: 0 };
const seq = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

describe('world tour and boss rush: the run (plans 13, 14)', () => {
  it('tours the seven worlds in the campaigns\' order; a stage is waves 2 and 4, the mid-boss, wave 5 and the boss', () => {
    expect(TOUR_ORDER).toEqual(CAMPAIGNS);
    expect(TOUR_STAGE.map((s) => `${s.kind}${s.section}`)).toEqual(['wave2', 'wave4', 'mid3', 'wave5', 'boss6']);
    expect([0, 1, 2, 3, 4].map(tourWave)).toEqual([1, 2, 0, 3, 0]);
  });

  it('rushes the seven mid-bosses first, then the seven bosses, each in its world', () => {
    expect(RUSH_STEPS).toHaveLength(FIGHTS);
    expect(RUSH_STEPS.slice(0, 7).every((s) => s.kind === 'mid')).toBe(true);
    expect(RUSH_STEPS.slice(7).every((s) => s.kind === 'boss')).toBe(true);
    expect(RUSH_STEPS.map((s) => s.campaign)).toEqual([...CAMPAIGNS, ...CAMPAIGNS]);
  });

  it('starts the tour with wave A of the City, the rush in the shop with 120 coins', () => {
    const t = newRun('tour', 'rainCloud');
    expect(runStep(t)).toEqual({ kind: 'wave', campaign: 'city', section: 2 });
    expect(t.opening).toBe('none');
    const r = newRun('rush', 'thundercell');
    expect(runStep(r)).toEqual({ kind: 'mid', campaign: 'city', section: 3 });
    expect(r.opening).toBe('shop');
    expect(r.coins).toBe(RUSH_COINS.start);
    expect(r.coins).toBe(120);
    // an old checkpoint that still opens with the draft opens with the shop
    expect(validateRun({ ...JSON.parse(JSON.stringify(r)), opening: 'draft' })!.opening).toBe('shop');
  });

  // owner, 2026-12-25: a fight has no shop of its own, and its win wrote an empty list over the locked cards
  it('keeps the locked cards through fights and worlds, also from a saved run', () => {
    const ctx = { avatar: 'rainCloud' as const, campaign: 'city' as const, section: 4, random: seq(5), run: true };
    for (const mode of ['rush', 'tour'] as const) {
      let run = newRun(mode, 'rainCloud');
      const shop = toggleLock(toggleLock(openShop({}, run.kept, ctx), 1), 3);
      run.kept = keptCards(shop);
      for (let fight = 0; fight < 3; fight++) {
        saveResume(run);
        run = loadResume(mode)!;
        const w = createWorld([], run.levels, 0, 2);
        w.coins = 50 + fight;
        gather(run, w);
        expect(run.coins).toBe(50 + fight);
        run = advance(run).next;
        const next = openShop(run.levels, run.kept, ctx);
        expect(next.locked).toEqual([false, true, false, true]);
        expect([next.offers[1]?.id, next.offers[3]?.id]).toEqual([shop.offers[1]!.id, shop.offers[3]!.id]);
      }
    }
  });

  it('moves on world by world; after the last a new lap (with weather) or pass starts, keeping the build', () => {
    let t: RunState = { ...newRun('tour', 'rainCloud'), levels: { heavyRain: 2 }, coins: 33 };
    for (let k = 0; k < WORLDS - 1; k++) {
      const a = advance(t);
      expect(a.finished).toBe(false);
      expect(a.next.at).toBe(k + 1);
      expect(a.next.opening).toBe('shop');
      expect(a.next.mods).toEqual([]);
      t = a.next;
    }
    const end = advance(t, [], seq(3));
    expect(end.finished).toBe(true);
    expect(end.next).toMatchObject({ round: 2, at: 0, step: 0, levels: { heavyRain: 2 }, coins: 33 });
    expect(end.next.mods).toHaveLength(1);
    const r = advance({ ...newRun('rush', 'rainCloud'), at: FIGHTS - 1, time: 900 });
    expect(r.finished).toBe(true);
    expect(r.next).toMatchObject({ round: 2, at: 0, time: 0, coins: RUSH_COINS.start });
  });

  it('tunes the tour gently along lap 1 and goes on from there in later laps (plan 16)', () => {
    expect(tourFactors(0, 1)).toMatchObject({ hp: 1, bossHp: 1, fire: 1, extras: false, points: 1 });
    expect([0, 1, 2, 3, 4, 5, 6].map((k) => tourFactors(k, 1).hp)).toEqual(TOUR_HP);
    expect([0, 1, 2, 3, 4, 5, 6].map((k) => tourFactors(k, 1).bossHp)).toEqual(TOUR_BOSS_HP);
    expect([0, 1, 2, 3, 4, 5, 6].map((k) => tourFactors(k, 1).fire)).toEqual(TOUR_FIRE);
    // each world of lap 1 is at least as hard as the one before (owner, 2026-12-27)
    for (const [a, b] of [1, 2, 3, 4, 5, 6].map((k) => [tourFactors(k - 1, 1), tourFactors(k, 1)])) {
      expect(b.hp).toBeGreaterThan(a.hp);
      expect(b.fire).toBeLessThanOrEqual(a.fire);
    }
    // mid-bosses take more on top; only their wave does
    expect(tourFactors(5, 1, [], true).bossHp).toBeCloseTo(TOUR_BOSS_HP[5] * TOUR_MID_HP[5]);
    expect(tourFactors(0, 2, [], true).bossHp).toBeCloseTo(tourFactors(0, 2).bossHp * LAP_MID_HP);
    const r = { ...newRun('tour', 'rainCloud'), at: 5 };
    const steps = [0, 1, 2, 3, 4].map((step) => ({ kind: runStep({ ...r, step }).kind, hp: runFactors({ ...r, step }).bossHp }));
    for (const s of steps) expect(s.hp).toBeCloseTo(TOUR_BOSS_HP[5] * (s.kind === 'mid' ? TOUR_MID_HP[5] : 1));
    const lap2 = tourFactors(0, 2);
    const end = TOUR_HP[6];
    expect(lap2.hp).toBeCloseTo(end * 1.25);
    expect(lap2.bossHp).toBeCloseTo(TOUR_BOSS_HP[6] * 1.15);
    expect(tourFactors(6, 2).hp).toBeCloseTo(end * 1.24 * 1.25);
    expect(tourFactors(0, 3).hp).toBeCloseTo(end * 1.25 ** 2);
    expect(lap2.fire).toBeCloseTo(TOUR_FIRE[6] * 0.9);
    expect([1, 2, 3].map((round) => overMax({ mode: 'tour', round }))).toEqual([5, 10, 15]);
    expect(overMax({ mode: 'rush', round: 3 })).toBe(5);
    expect(lap2.extras).toBe(true);
    expect(lap2.points).toBe(1.5);
    expect(tourFactors(0, 9).fire).toBe(0.6);
    expect([1, 2, 3, 4].map(roundPoints)).toEqual([1, 1.5, 2, 2.5]);
  });

  it('makes every pass of the rush harder as the plan\'s table says, and fights grow within each half', () => {
    expect(passFactors(1)).toEqual({ hp: 1, pace: 1, shotSpeed: 1, minionHp: 1 });
    expect(passFactors(2)).toEqual({ hp: 1.5, pace: 1.2, shotSpeed: 1.1, minionHp: 1 });
    expect(passFactors(3)).toEqual({ hp: 2.25, pace: 1.35, shotSpeed: 1.1, minionHp: 2 });
    expect(passFactors(4).hp).toBeCloseTo(3.375);
    expect(passFactors(4).pace).toBeCloseTo(1.45);
    expect(passFactors(9).pace).toBe(1.6);
    expect(rushFactors(0, 1).bossHp).toBe(0.8);
    expect(rushFactors(6, 1).bossHp).toBeCloseTo(0.8 * 1.3);
    expect(rushFactors(7, 1).bossHp).toBe(0.8);
    expect(rushFactors(13, 2).bossHp).toBeCloseTo(0.8 * 1.95);
    // from pass 2 on the mid-bosses meet a finished build: tougher on top; the bosses met it in pass 1 already
    expect(rushFactors(0, 2).bossHp).toBeCloseTo(0.8 * 1.5 * RUSH_MID_HP);
    expect(rushFactors(6, 3).bossHp).toBeCloseTo(0.8 * 1.3 * 2.25 * RUSH_MID_HP);
    expect(rushFactors(7, 2).bossHp).toBeCloseTo(0.8 * 1.5);
  });

  it('gives a time bonus below the par time only, times the pass', () => {
    expect(timeBonus('mid', 100, 1)).toBe(0);
    expect(timeBonus('mid', 35, 1)).toBe(200);
    expect(timeBonus('mid', 35, 2)).toBe(300);
    expect(timeBonus('boss', 200, 1)).toBe(0);
  });

  it('opens the world change\'s shop with an epic card; the rush with a rare from fight 7, an epic after a pass', () => {
    expect(openingGuarantee({ ...newRun('tour', 'rainCloud'), at: 3 })).toBe('epic');
    expect(openingGuarantee(newRun('rush', 'rainCloud'))).toBe('rare');
    expect(openingGuarantee({ ...newRun('rush', 'rainCloud'), at: 1 })).toBeUndefined();
    expect(openingGuarantee({ ...newRun('rush', 'rainCloud'), at: 6 })).toBe('rare');
    expect(openingGuarantee({ ...newRun('rush', 'rainCloud'), at: 0, round: 2 })).toBe('epic');
    expect(worldsPlayed({ ...newRun('tour', 'rainCloud'), at: 3, round: 2 })).toBe(10);
  });

  it('draws weather that fits the world: none in lap 1, one in lap 2, two from lap 3', () => {
    expect(pickMods('city', 1)).toEqual([]);
    for (const c of CAMPAIGNS) {
      for (let s = 1; s < 40; s++) {
        const two = pickMods(c, 3, seq(s));
        expect(two).toHaveLength(2);
        expect(new Set(two).size).toBe(2);
        for (const m of two) expect(modFits(m, c)).toBe(true);
      }
    }
    expect(modFits('foehn', 'mine')).toBe(false);
    expect(modFits('thunder', 'forest')).toBe(false);
    expect(MODS).toHaveLength(8);
  });

  it('keeps a checkpoint only as a valid run', () => {
    const r = { ...newRun('tour', 'hailCloud'), at: 4, step: 2, round: 2, levels: { heavyRain: 9, nope: 3 } as Levels, kept: ['fatDrops', 'bogus', null], mods: ['fog', 'x'] };
    const v = validateRun(JSON.parse(JSON.stringify(r)))!;
    expect(v).toMatchObject({ mode: 'tour', avatar: 'hailCloud', at: 4, step: 2, round: 2, levels: { heavyRain: 3 }, kept: ['fatDrops', null, null], mods: ['fog'] });
    expect(validateRun({ mode: 'endless', avatar: 'rainCloud' })).toBeNull();
    expect(validateRun({ mode: 'rush', avatar: 'nobody' })).toBeNull();
    expect(validateRun({ mode: 'rush', avatar: 'rainCloud', at: 99 })!.at).toBe(FIGHTS - 1);
  });
});

describe('records and checkpoints in the save (save version 2)', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
      key: (i: number) => [...store.keys()][i] ?? null,
      get length() { return store.size; },
    } as Storage;
  });

  it('migrates a version-1 save with empty records', () => {
    const d = migrate({ app: 'cumulo', version: 1, cleared: { city: { rainCloud: '2026-12-01' } } })!;
    expect(d.tour).toEqual({});
    expect(d.rush).toEqual({});
    expect(d.resume).toEqual({});
    expect(emptySave().version).toBe(3);
  });

  it('keeps the furthest point and the best points per cloud, and the first full pass', () => {
    recordTour('rainCloud', { lap: 1, world: 3, wave: 2 }, 5000);
    recordTour('rainCloud', { lap: 1, world: 2, wave: 3 }, 9000);
    expect(load().tour.rainCloud).toEqual({ lap: 1, world: 3, wave: 2, best: 9000 });
    recordTour('rainCloud', { lap: 1, world: 7, wave: 4 }, 30000, true, false);
    expect(load().tour.rainCloud?.done).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(load().totals.runs).toBe(2);
    recordRush('thundercell', { pass: 1, fight: 14 }, 40000, 1500, true, false);
    recordRush('thundercell', { pass: 2, fight: 3 }, 20000, 1300);
    expect(load().rush.thundercell).toMatchObject({ pass: 2, fight: 3, best: 40000, fastest: 1300 });
  });

  it('counts the finished passes, also when the run stops after pass 2, and reads records without a count', () => {
    recordRush('hailCloud', { pass: 1, fight: 14 }, 100);
    expect(load().rush.hailCloud?.passes).toBeUndefined();
    recordRush('hailCloud', { pass: 1, fight: 14 }, 100, 1500, true, false);
    expect(load().rush.hailCloud?.passes).toBe(1);
    recordRush('hailCloud', { pass: 2, fight: 14 }, 200);
    expect(load().rush.hailCloud?.passes).toBe(1);
    recordRush('hailCloud', { pass: 2, fight: 14 }, 200, undefined, true, false);
    recordRush('hailCloud', { pass: 1, fight: 3 }, 50);
    expect(load().rush.hailCloud).toMatchObject({ pass: 2, fight: 14, passes: 2, fastest: 1500 });
    expect(passesFinished({ pass: 2, fight: 6, best: 1, done: '2026-12-20' })).toBe(1);
    expect(passesFinished({ pass: 1, fight: 14, best: 1 })).toBe(0);
  });

  it('stores one checkpoint per mode and survives a reload', () => {
    saveResume({ ...newRun('rush', 'rainCloud'), at: 5, levels: { fatDrops: 2 } });
    expect(loadResume('rush')).toMatchObject({ at: 5, levels: { fatDrops: 2 } });
    expect(loadResume('tour')).toBeNull();
    expect(JSON.parse(store.get(SAVE_KEY)!).resume.rush.at).toBe(5);
    clearResume('rush');
    expect(loadResume('rush')).toBeNull();
  });
});

describe('cards in the modes', () => {
  it('lets every card work in every world (no sleeping cards since 2026-12-20)', () => {
    const levels: Levels = { heatLightning: 2, fatDrops: 1, sunBehind: 1 };
    for (const c of CAMPAIGNS) expect(createWorld([], levels, 0, 2, 0, 'rainCloud', c).stats, c).toEqual(computeStats(levels, 2));
  });

  it('offers Überladung (tour and rush) once fewer cards are left than places to fill; it stacks and gets dearer', () => {
    const all: Levels = {};
    for (const c of CARDS) if (!c.overcharge) all[c.id] = c.max;
    expect(offerCards(all, seq(1), 3, undefined, 'rainCloud', 5)).toEqual([]);
    // with Dauertief there is no special, so only Wucht and Takt; Glanz is no longer offered (plan 16)
    const over = offerCards(all, seq(1), 3, 'epic', 'rainCloud', 5, [], true);
    expect(over.map((c) => c.id).sort()).toEqual(['overDamage', 'overRate']);
    expect(over.every((c) => c.overcharge)).toBe(true);
    expect(offerCards({}, seq(1), 3, undefined, 'rainCloud', 5, [], true).some((c) => c.overcharge)).toBe(false);
    const card = CARDS.find((c) => c.id === 'overDamage')!;
    expect(priceOf(card)).toBe(OVER_PRICE);
    expect(priceOf(card, { overDamage: 2 })).toBe(Math.round(OVER_PRICE * 1.25 ** 2));
    const base = computeStats({}, 2);
    const up = computeStats({ overDamage: 3, overRate: 2, overCharge: 1, overCoins: 4 }, 2);
    expect(up.damage / base.damage).toBeCloseTo((1 + OVER.damage) ** 3);
    expect(base.fireInterval / up.fireInterval).toBeCloseTo((1 + OVER.rate) ** 2);
    expect(up.chargeRate).toBeCloseTo(1 + OVER.charge);
    expect(up.coinValue).toBeCloseTo((1 + OVER.coins) ** 4);
    const shop = openShop(all, [], { avatar: 'rainCloud', campaign: 'city', section: 5, overcharge: true, random: seq(2) });
    const i = shop.offers.findIndex((c) => !!c);
    const bought = buy(shop, i, all, 500, { avatar: 'rainCloud', campaign: 'city', section: 5, overcharge: true })!;
    expect(bought.coins).toBe(500 - OVER_PRICE);
    expect(bought.levels[shop.offers[i]!.id]).toBe(1);
    // two ordinary cards left: they are offered, and Überladung fills the other places
    const almost: Levels = { ...all };
    const left = CARDS.filter((c) => !c.overcharge && !c.avatar && !c.projectile && !c.requires).slice(0, 2);
    for (const c of left) almost[c.id] = c.max - 1;
    const mixed = offerCards(almost, seq(3), 4, undefined, 'rainCloud', 5, [], true);
    expect(mixed).toHaveLength(4);
    expect(left.every((c) => mixed.includes(c))).toBe(true);
    expect(mixed.filter((c) => c.overcharge)).toHaveLength(2);
    expect(offerCards(almost, seq(3), 4, undefined, 'rainCloud', 5)).toHaveLength(2);
  });

  it('rush balance (owner, 2026-12-20): rewards shrink per pass, weather from pass 2, the funnel deals less to bosses', () => {
    expect([1, 2, 3, 4].map((p) => rushReward('boss', p))).toEqual([60, 45, 30, 30]);
    expect([1, 2, 3].map((p) => rushReward('mid', p))).toEqual([30, 23, 15]);
    expect(RUSH_MODS).not.toContain('acid');
    expect(RUSH_MODS).not.toContain('gold');
    const r = newRun('rush', 'tornadoCloud');
    expect(advance(r, [], seq(1)).next.mods).toEqual([]);
    const pass2 = advance({ ...r, at: FIGHTS - 1 }, [], seq(1)).next;
    expect(pass2.round).toBe(2);
    expect(pass2.mods).toHaveLength(1);
    const pass3 = advance({ ...r, round: 3, at: 2 }, [], seq(5)).next;
    expect(pass3.mods).toHaveLength(2);
    expect(pass3.mods.every((m) => RUSH_MODS.includes(m) && modFits(m, RUSH_STEPS[3].campaign))).toBe(true);
    expect(rushFactors(3, 3, pass3.mods).mods).toEqual(pass3.mods);
  });

  it('makes the tour\'s rerolls a coin dearer per world', () => {
    const ctx = { avatar: 'rainCloud' as const, campaign: 'city' as const, section: 2, rerollExtra: 3 };
    const shop = openShop({}, [], ctx);
    expect(reroll(shop, {}, 10, ctx)).toBeNull();
    expect(reroll(shop, {}, 11, ctx)!.coins).toBe(0);
  });

  it('gives the rush\'s first shop two free rerolls, then the usual fee from its start', () => {
    const ctx = { avatar: 'rainCloud' as const, campaign: 'city' as const, section: 3, freeRerolls: RUSH_FREE_REROLLS };
    expect(RUSH_FREE_REROLLS).toBe(2);
    let shop = openShop({}, [], ctx);
    for (let k = 0; k < RUSH_FREE_REROLLS; k++) {
      expect(rerollPrice(shop.rerolls, ctx)).toBe(0);
      const r = reroll(shop, {}, 0, ctx)!;
      expect(r.coins).toBe(0);
      shop = r.shop;
    }
    expect(rerollPrice(shop.rerolls, ctx)).toBe(rerollCost(0));
    expect(reroll(shop, {}, rerollCost(0) - 1, ctx)).toBeNull();
  });
});

describe('a run\'s worlds in the simulation', () => {
  /** An invulnerable cloud that follows the mid-boss (or the boss's core) and lets its rain do the work. */
  function fight(w: World, secs: number): number {
    w.invulnerable = Infinity;
    for (let t = 0; t < secs; t += 1 / 60) {
      const target = w.mid?.e ?? w.enemies.find((e) => e.hp > 0);
      const dx = target ? Math.max(-4, Math.min(4, target.x - w.player.x)) : 0;
      step(w, 1 / 60, { dx, dy: 0 });
      if (w.status !== 'playing' || w.midState === 'done') return w.time;
    }
    return Infinity;
  }

  it('scales enemy hit points and fire by the run on top of the section', () => {
    const plain = createWorld(buildSection(2, 'city'), {}, 0, 2, 0, 'rainCloud', 'city');
    const run = applyRun(createWorld(buildSection(2, 'city'), {}, 0, 2, 0, 'rainCloud', 'city'), tourFactors(6, 2));
    expect(run.tune.hp).toBeCloseTo(plain.tune.hp * tourFactors(6, 2).hp);
    expect(run.tune.fire).toBeCloseTo(plain.tune.fire * tourFactors(6, 2).fire);
    const extras = buildSection(2, 'city', true).length;
    expect(extras).toBeGreaterThan(plain.script.length);
  });

  it('gives a mid-boss the run\'s hit points; in the rush its coins come as the reward, not as drops', () => {
    const w = applyRun(createMidWorld({}, 0, 0, 'rainCloud', 'ocean'), rushFactors(3, 2));
    w.time = w.length;
    w.invulnerable = Infinity;
    step(w, 1 / 60, still);
    expect(w.mid!.maxHp).toBe(Math.round(ENEMY_DEFS[MID_OF.ocean].hp * rushFactors(3, 2).bossHp));
    w.mid!.e.hp = 0;
    step(w, 1 / 60, still);
    expect(w.midState).toBe('done');
    expect(w.coinDrops).toHaveLength(0);
  });

  it('lets a bot with a typical start build beat every mid-boss of pass 1 in time', () => {
    const start: Levels = { heavyRain: 1, fatDrops: 1, compact: 1 };
    const times: number[] = [];
    for (let n = 0; n < 7; n++) {
      const w = applyRun(createMidWorld(start, 0, 0, 'rainCloud', RUSH_STEPS[n].campaign), rushFactors(n, 1));
      w.rand = seq(n + 5);
      times.push(fight(w, 150));
    }
    if (process.env.RUSH) console.log('mid-boss times', times.map((t) => t.toFixed(1)).join(' '));
    for (const t of times) expect(t).toBeLessThan(150);
  });

  it('counts points more in later laps and passes', () => {
    const one = buildSection(2, 'city').slice(0, 1);
    const plain = createWorld(one, {}, 0, 2, 0, 'rainCloud', 'city');
    const lap3 = applyRun(createWorld(one, {}, 0, 2, 0, 'rainCloud', 'city'), { ...tourFactors(0, 3), hp: 1 });
    for (const w of [plain, lap3]) {
      w.rand = seq(9);
      fight(w, 20);
    }
    expect(plain.score).toBeGreaterThan(0);
    expect(lap3.score).toBe(2 * plain.score);
  });

  it('runs a boss of the run with its pace and hit points', () => {
    const w = applyRun(createBossWorld({}, 0, 0, 'rainCloud', 'city'), rushFactors(7, 3));
    expect(w.run!.pace).toBe(1.35);
    expect(w.run!.bossHp).toBeCloseTo(0.8 * 2.25);
    w.invulnerable = Infinity;
    for (let t = 0; t < 2; t += 1 / 60) step(w, 1 / 60, still);
    expect(w.status).toBe('playing');
  });

  it('weather: Föhnsturm blows in the City, Kältewelle slows time, Goldregen makes coins worth more but short-lived', () => {
    const foehn = applyRun(createWorld([], {}, 0, 2, 0, 'rainCloud', 'city'), { ...tourFactors(0, 2), mods: ['foehn'] });
    foehn.invulnerable = Infinity;
    foehn.length = Infinity;
    let blew = false;
    for (let t = 0; t < 30 && !blew; t += 1 / 30) {
      step(foehn, 1 / 30, still);
      blew = windNow(foehn) !== 0;
    }
    expect(blew).toBe(true);
    const cold = applyRun(createWorld([], {}, 0, 2, 0, 'rainCloud', 'city'), { ...tourFactors(0, 2), mods: ['cold'] });
    cold.length = Infinity;
    step(cold, 0.02, still);
    expect(cold.time).toBeCloseTo(0.017);
    const gold = applyRun(createWorld([], {}, 0, 2, 0, 'rainCloud', 'city'), { ...tourFactors(0, 2), mods: ['gold'] });
    gold.length = Infinity;
    gold.coinDrops.push({ x: gold.player.x, y: gold.player.y, vx: 0, vy: 0, value: 2, age: 0 });
    step(gold, 1 / 60, still);
    expect(gold.coins).toBe(3);
    gold.coinDrops.push({ x: 10, y: 600, vx: 0, vy: 0, value: 1, age: 4.99 });
    step(gold, 1 / 60, still);
    expect(gold.coinDrops).toHaveLength(0);
  });

  it('weather: the smog band halves the damage of drops that pass it; the thunder front strikes where it warned', () => {
    const smog = applyRun(createWorld([], {}, 0, 2, 0, 'rainCloud', 'city'), { ...tourFactors(0, 2), mods: ['smog'] });
    smog.length = Infinity;
    smog.invulnerable = Infinity;
    smog.smog = { y: 200, cd: 99 };
    const drop: Shot = { x: 100, y: 199, vx: 0, vy: 10, r: 4, dmg: 10, pierce: 0, hit: new Set<object>() };
    smog.shots.push(drop);
    step(smog, 0.2, still);
    expect(drop.smog).toBe(true);
    expect(drop.dmg).toBe(5);
    expect(smog.smog.y! + SMOG_H).toBeGreaterThan(200);
    const storm = applyRun(createWorld([], {}, 0, 2, 0, 'rainCloud', 'city'), { ...tourFactors(0, 2), mods: ['thunder'] });
    storm.length = Infinity;
    storm.strikeCd = 0.01;
    step(storm, 0.02, still);
    expect(storm.strike).toBeTruthy();
    const x = storm.strike!.x;
    storm.strike!.x = storm.player.x;
    for (let t = 0; t < THUNDER_TELE + 0.1; t += 1 / 60) step(storm, 1 / 60, still);
    expect(storm.status).toBe('dead');
    expect(x).toBeGreaterThan(0);
  });

  it('weather: Sauerregen sends every elite twice', () => {
    const script = buildSection(4, 'city');
    const elites = script.filter((s) => ENEMY_DEFS[s.kind].elite).length;
    const w = applyRun(createWorld(script, {}, 0, 4, 0, 'rainCloud', 'city'), { ...tourFactors(0, 2), mods: ['acid'] });
    expect(w.script.filter((s) => ENEMY_DEFS[s.kind].elite).length).toBe(2 * elites);
  });
});
