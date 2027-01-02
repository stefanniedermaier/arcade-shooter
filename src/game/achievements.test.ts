import { beforeEach, describe, expect, it } from 'vitest';
import { ACH_IDS, ACH_STEPS, achievementCount, ACHIEVEMENTS, achName, achTitle, CAMPAIGN_CARDS, CAMPAIGN_SYNERGIES, CLOCK_PAR, collected, currentStep, derived, evaluate, fromRun, noteSeen, progress, startCheck, stepsOf, type AchId, type RunEnd, unlockProgress } from './achievements';
import { CAMPAIGNS } from './campaigns';
import { CATALOGUE, SYNERGY_IDS } from './cards';
import { MID_KINDS } from './midboss';
import { MODS } from './modes';
import { COIN_LIFE } from './coins';
import { createBossWorld, createWorld, step } from './sim';
import { makeEnemy } from './spawn';
import { ALL_AVATARS, SAVE_KEY, emptySave, load, migrate, type AvatarId, type SaveData } from './save';
import de from '../i18n/de';
import en from '../i18n/en';

beforeEach(() => localStorage.clear());

const winAll = (d: SaveData, avatar: AvatarId, key: 'cleared' | 'clearedHard' | 'clearedExtreme' | 'clearedEasy' = 'cleared') => {
  for (const c of CAMPAIGNS) (d[key][c] ??= {})[avatar] = '2026-12-01';
};

describe('collections in the shop detail', () => {
  it('tells a card or synergy that is still missing from one that counts already', () => {
    const d = emptySave();
    expect(collected('card', CATALOGUE[0].id, d)).toMatchObject({ ach: 'cardExpert', has: false, done: 0, total: CAMPAIGN_CARDS.length });
    noteSeen({ cards: [CATALOGUE[0].id], synergies: [SYNERGY_IDS[0]] });
    expect(collected('card', CATALOGUE[0].id, load())).toMatchObject({ has: true, done: 1 });
    expect(collected('card', CATALOGUE[1].id, load())).toMatchObject({ has: false, done: 1 });
    expect(collected('synergy', SYNERGY_IDS[0], load())).toMatchObject({ ach: 'synergist', has: true, total: CAMPAIGN_SYNERGIES.length });
    expect(collected('synergy', SYNERGY_IDS[1], load())!.has).toBe(false);
  });
  it('names the larger achievement for what only the five clouds from achievements have', () => {
    const d = emptySave();
    expect(collected('card', 'concentrate', d)).toMatchObject({ ach: 'fullDeck', total: CATALOGUE.length });
    expect(collected('synergy', 'causticHail', d)).toMatchObject({ ach: 'perfectStorm', total: SYNERGY_IDS.length });
  });
  it('says nothing for Überladung cards and once the achievement is earned', () => {
    const d = emptySave();
    expect(collected('card', 'overDamage', d)).toBeNull();
    d.achievements.cardExpert = '2026-12-24';
    expect(collected('card', CATALOGUE[0].id, d)).toMatchObject({ ach: 'fullDeck', total: CATALOGUE.length });
    d.achievements.fullDeck = '2026-12-24';
    expect(collected('card', CATALOGUE[0].id, d)).toBeNull();
    expect(collected('synergy', SYNERGY_IDS[0], d)).not.toBeNull();
  });
});

describe('achievements (plan 17)', () => {
  it('lists 47 achievements with names and texts in both languages', () => {
    expect(ACHIEVEMENTS).toHaveLength(47);
    expect(new Set(ACH_IDS).size).toBe(47);
    for (const lang of [de, en]) {
      for (const id of ACH_IDS) {
        if (id.startsWith('master.')) continue;
        expect(lang.ach.names[id as keyof typeof lang.ach.names], id).toBeTruthy();
        expect(lang.ach.texts[id as keyof typeof lang.ach.texts], id).toBeTruthy();
      }
    }
    expect(ACHIEVEMENTS.filter((a) => a.key).map((a) => a.key)).toEqual(['acidCloud', 'rustCloud', 'virgaCloud', 'bloodSnowCloud', 'mammatusCloud', 'flockCloud']);
  });

  it('puts the collections that build on each other together as steps; each step still counts one towards the clouds', () => {
    expect(ACH_STEPS.flat().every((id) => ACH_IDS.includes(id))).toBe(true);
    // one entry in the overview per achievement, whatever its steps
    expect(ACH_IDS.filter((id) => stepsOf(id)[0] === id)).toHaveLength(43);
    expect(stepsOf('fullDeck')).toEqual(['cardExpert', 'fullDeck']);
    expect(stepsOf('hardBoiled')).toEqual(['hardBoiled', 'extremeAll']);
    expect(stepsOf('blitz')).toEqual(['blitz']);
    const d = emptySave();
    expect(currentStep('allMids', d)).toBe('allMids');
    d.seen.mids = MID_KINDS.slice(0, 14);
    expect(evaluate(d).earned).toEqual(['allMids']);
    expect(achievementCount(d)).toEqual({ done: 1, total: 47 });
    expect(currentStep('allMids', d)).toBe('afterStorm');
    d.seen.mids = [...MID_KINDS];
    // eleven steps and achievements so far; the second step is the twelfth and opens the first cloud
    for (const id of ACH_IDS.filter((i) => i !== 'afterStorm' && i !== 'inTheBlood' && !d.achievements[i]).slice(0, 10)) d.achievements[id] = '2026-12-01';
    expect(evaluate(d)).toMatchObject({ earned: ['afterStorm'], clouds: expect.arrayContaining(['bloodSnowCloud']) });
    expect(currentStep('allMids', d)).toBe('afterStorm');
  });

  it('names a step by its achievement', () => {
    const t = (key: string, v?: Record<string, unknown>) => {
      const text = key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], de) as string;
      return text.replace(/\{(\w+)\}/g, (_, k: string) => String(v?.[k]));
    };
    expect(achName(t, 'fullDeck')).toBe('Kartenkenner, Stufe 2');
    expect(achTitle(t, 'fullDeck')).toBe('Kartenkenner');
    expect(achName(t, 'blitz')).toBe('Blitzsieg');
  });

  it('derives the campaign achievements from the save, Easy counting only for its own', () => {
    const d = emptySave();
    expect(derived(d)).toEqual([]);
    d.clearedEasy.city = { rainCloud: '2026-12-01' };
    expect(derived(d)).toEqual(['gentle']);
    d.cleared.city = { rainCloud: '2026-12-01' };
    expect(derived(d)).toContain('firstLight');
    expect(derived(d)).not.toContain('sevenLands');
    winAll(d, 'rainCloud');
    expect(derived(d)).toEqual(expect.arrayContaining(['sevenLands', 'master.rainCloud']));
    winAll(d, 'thundercell', 'clearedHard');
    expect(derived(d)).toEqual(expect.arrayContaining(['firstHard', 'hardBoiled']));
    // the second step asks for "Extrem" (plan 23)
    expect(derived(d)).not.toContain('extremeAll');
    winAll(d, 'thundercell', 'clearedExtreme');
    expect(derived(d)).toContain('extremeAll');
    expect(progress('cloudVariety', d)).toEqual([1, 8]);
  });

  it('derives the tour and rush achievements from the records', () => {
    const d = emptySave();
    d.tour.rainCloud = { lap: 1, world: 4, wave: 1, best: 10 };
    expect(derived(d)).toEqual(['halfWorld']);
    d.tour.rainCloud = { lap: 1, world: 7, wave: 4, best: 10, done: '2026-12-01' };
    expect(derived(d)).toEqual(expect.arrayContaining(['halfWorld', 'onTheRoad']));
    expect(derived(d)).not.toContain('secondLap');
    d.tour.thundercell = { lap: 3, world: 1, wave: 1, best: 10 };
    expect(derived(d)).toContain('secondLap');

    d.rush.rainCloud = { pass: 1, fight: 8, best: 10 };
    expect(derived(d)).toContain('halftime');
    expect(progress('inTheBlood', d)).toEqual([7, 14]);
    d.rush.rainCloud = { pass: 2, fight: 1, best: 10, fastest: CLOCK_PAR + 1, done: '2026-12-01' };
    expect(derived(d)).toContain('inTheBlood');
    expect(derived(d)).not.toContain('againstClock');
    d.rush.rainCloud.fastest = CLOCK_PAR;
    expect(derived(d)).toContain('againstClock');
    expect(CLOCK_PAR).toBe(18 * 60 + 5);
    // pass 2 counts as soon as it is finished, not only once pass 3 is reached (0.12.2)
    d.rush.rainCloud = { pass: 2, fight: 14, best: 10, done: '2026-12-01', passes: 1 };
    expect(derived(d)).not.toContain('secondPass');
    d.rush.rainCloud.passes = 2;
    expect(derived(d)).toContain('secondPass');
  });

  it('earns the skill achievements from a run end', () => {
    const base = { mode: 'campaign' as const, avatar: 'rainCloud' as AvatarId, difficulty: 'normal' as const };
    expect(fromRun({ ...base, bossWon: true, bossTime: 59, specialUsed: true, cardsBought: 8 })).toEqual(['blitz']);
    expect(fromRun({ ...base, difficulty: 'easy', bossWon: true, bossTime: 30, specialUsed: true, cardsBought: 8 })).toEqual([]);
    expect(fromRun({ ...base, bossWon: true, bossTime: 90, specialUsed: false, cardsBought: 3 })).toEqual(['noSpecial', 'thrifty']);
    expect(fromRun({ ...base, bossWon: true, bossTime: 90, specialUsed: false, levels: { endlessRain: 1 }, cardsBought: 9 })).toEqual([]);
    expect(fromRun({ ...base, rock: true, synergies: 3, coins: 300 })).toEqual(['rock', 'trio', 'coinMountain']);
    expect(fromRun({ ...base, mode: 'tour', lapDone: 1, places: 6 })).toEqual(['travelLight']);
    const whole = { ...base, bossWon: true, bossTime: 90, specialUsed: true, cardsBought: 9, fullCampaign: true };
    expect(fromRun({ ...whole, lostCoins: 0, missed: 0 })).toEqual(['everyCoin', 'cleanSweep']);
    expect(fromRun({ ...whole, lostCoins: 1, missed: 0 })).toEqual(['cleanSweep']);
    expect(fromRun({ ...whole, lostCoins: 0, missed: 2 })).toEqual(['everyCoin']);
    expect(fromRun({ ...whole, fullCampaign: false, lostCoins: 0, missed: 0 })).toEqual([]);
    expect(fromRun({ ...whole, difficulty: 'easy', lostCoins: 0, missed: 0 })).toEqual([]);
    expect(fromRun({ ...whole, bossWon: false, lostCoins: 0, missed: 0 })).toEqual([]);
    expect(fromRun({ ...base, mode: 'tour', lapDone: 1, places: 7 })).toEqual([]);
  });

  it('counts the collections from what was seen', () => {
    const d = emptySave();
    d.seen.cards = CATALOGUE.map((c) => c.id);
    d.seen.synergies = [...SYNERGY_IDS];
    d.seen.mods = [...MODS];
    d.seen.guide = ['read', 'cats', 'signs', 'extras', 'mods', 'status', 'hud', 'cards', 'syn', 'modes', 'ach'];
    // Wetterkundler is gone (0.11.1): the guide sections earn nothing
    expect(derived(d)).toEqual(['cardExpert', 'fullDeck', 'synergist', 'perfectStorm', 'weatherproof']);
  });

  it('Kartenkenner and Synergetiker need only the rain cloud and the campaign clouds', () => {
    expect(CAMPAIGN_CARDS).toHaveLength(60);
    expect(CAMPAIGN_SYNERGIES).toHaveLength(30);
    const d = emptySave();
    d.seen.cards = [...CAMPAIGN_CARDS];
    d.seen.synergies = [...CAMPAIGN_SYNERGIES];
    expect(derived(d)).toEqual(['cardExpert', 'synergist']);
    expect(progress('fullDeck', d)).toEqual([60, 94]);
    // cards of the other clouds do not make up for a missing one
    d.seen.cards = [...CAMPAIGN_CARDS.slice(1), 'concentrate'];
    expect(progress('cardExpert', d)).toEqual([59, 60]);
    expect(derived(d)).toEqual(['synergist']);
  });

  it('unlocks a new cloud by its key or by the count (route C)', () => {
    const d = emptySave();
    d.rush.rainCloud = { pass: 1, fight: 14, best: 1, done: '2026-12-01' };
    const r = evaluate(d, undefined, '2026-12-22');
    expect(r.earned).toEqual(expect.arrayContaining(['halftime', 'inTheBlood']));
    expect(r.clouds).toEqual(['bloodSnowCloud']);
    expect(d.unlocked.bloodSnowCloud).toBe('2026-12-22');
    expect(evaluate(d).earned).toEqual([]);

    const e = emptySave();
    const ids = ACH_IDS.filter((id) => !['onTheRoad', 'hardBoiled', 'inTheBlood', 'rustProof'].includes(id)).slice(0, 20);
    for (const id of ids) e.achievements[id] = '2026-12-01';
    expect(evaluate(e).clouds).toEqual(['bloodSnowCloud', 'virgaCloud']);
    expect(unlockProgress('acidCloud', e)?.count).toEqual([20, 24]);
  });

  it('Rostschutz: three campaigns won with the acid cloud unlock the rust cloud', () => {
    const d = emptySave();
    for (const c of CAMPAIGNS.slice(0, 2)) d.cleared[c] = { acidCloud: '2026-12-01' };
    expect(evaluate(d).clouds).toEqual([]);
    expect(unlockProgress('rustCloud', d)).toMatchObject({ key: 'rustProof', keyProgress: [2, 3] });
    d.cleared[CAMPAIGNS[2]] = { acidCloud: '2026-12-01' };
    const r = evaluate(d);
    expect(r.earned).toEqual(['rustProof']);
    expect(r.clouds).toEqual(['rustCloud']);
  });

  it('Ohne Spezial or 36 achievements unlock the mammatus cloud (plan 24)', () => {
    const d = emptySave();
    const r = evaluate(d, { mode: 'campaign', bossWon: true, specialUsed: false, levels: {}, avatar: 'rainCloud' } as RunEnd);
    expect(r.earned).toContain('noSpecial');
    expect(r.clouds).toEqual(['mammatusCloud']);
    const e = emptySave();
    for (const id of ACH_IDS.filter((i) => i !== 'noSpecial').slice(0, 36)) e.achievements[id] = '2026-12-01';
    expect(evaluate(e).clouds).toContain('mammatusCloud');
  });

  it('evaluates an older save once and keeps the number to tell', () => {
    const old = { app: 'cumulo', version: 2, cleared: { city: { rainCloud: '2026-12-01' } }, clearedEasy: { forest: { thundercell: '2026-12-02' } } };
    localStorage.setItem(SAVE_KEY, JSON.stringify(old));
    expect(load().achNotice).toBe(-1);
    expect(startCheck()).toBe(2);
    expect(load().achievements).toEqual({ firstLight: expect.any(String), gentle: expect.any(String) });
    expect(startCheck()).toBe(2);
    expect(achievementCount()).toEqual({ done: 2, total: 47 });
  });

  it('keeps achievements and seen lists through the save check, dropping unknown entries', () => {
    const d = migrate({ app: 'cumulo', version: 3, achievements: { firstLight: '2026-12-01', 'bad key!': 'x' }, achNotice: 0, seen: { cards: ['heavyRain', 'nope'], synergies: [], mods: ['fog', 'x'], guide: ['read', 'BAD'] } })!;
    expect(d.achievements).toEqual({ firstLight: '2026-12-01' });
    expect(d.seen).toEqual({ cards: ['heavyRain'], synergies: [], mods: ['fog'], mids: [], guide: ['read'] });
  });

  it('notes what was seen in the save', () => {
    noteSeen({ cards: ['heavyRain'], mods: ['fog'] });
    noteSeen({ cards: ['heavyRain', 'fatDrops'] });
    expect(load().seen).toEqual({ cards: ['heavyRain', 'fatDrops'], synergies: [], mods: ['fog'], mids: [], guide: [] });
  });

  it('Zwischen den Fronten: any 14 mid-bosses, each counted once; Ruhe nach dem Sturm: all 21', () => {
    noteSeen({ mids: ['jamBus'] });
    noteSeen({ mids: ['jamBus', 'emberFox'] });
    expect(load().seen.mids).toEqual(['jamBus', 'emberFox']);
    expect(progress('allMids', load())).toEqual([2, 14]);
    noteSeen({ mids: MID_KINDS.slice(0, 13) });
    expect(derived(load())).not.toContain('allMids');
    // any 14: whoever earned it when there were 14 keeps it, and later ones count too
    noteSeen({ mids: MID_KINDS.slice(16, 18) });
    expect(progress('allMids', load())).toEqual([14, 14]);
    expect(progress('afterStorm', load())).toEqual([15, 21]);
    expect(evaluate(load()).earned).toEqual(['allMids']);
    noteSeen({ mids: MID_KINDS });
    expect(progress('afterStorm', load())).toEqual([21, 21]);
    expect(derived(load())).toEqual(['allMids', 'afterStorm']);
  });

  it('Zwischen den Fronten: a save from before 0.13.0 counts the first mid-bosses it proves beaten', () => {
    const mids = (x: object) => migrate({ app: 'cumulo', version: 3, achievements: {}, seen: { cards: [] }, ...x })!.seen.mids;
    const first = MID_KINDS.slice(0, 7);
    expect(mids({})).toEqual([]);
    expect(mids({ rush: { rainCloud: { pass: 1, fight: 4, best: 1 } } })).toEqual(first.slice(0, 3));
    expect(mids({ rush: { rainCloud: { pass: 1, fight: 12, best: 1 } } })).toEqual(first);
    expect(mids({ tour: { rainCloud: { lap: 1, world: 3, wave: 1, best: 1 } } })).toEqual(first.slice(0, 2));
    expect(mids({ tour: { rainCloud: { lap: 2, world: 1, wave: 1, best: 1 } } })).toEqual(first);
    // a win on Schwer from before the mid-bosses proves nothing
    expect(mids({ clearedHard: { city: { rainCloud: '2026-12-15' }, night: { rainCloud: '2026-12-22' } } })).toEqual(['laserRig']);
    // since 0.13.0 the list itself counts: a record no longer tells which of the two it was
    expect(mids({ seen: { mids: ['emberFox', 'nope'] }, rush: { rainCloud: { pass: 1, fight: 12, best: 1 } } })).toEqual(['emberFox']);
  });

  it('has a mastery per cloud', () => {
    expect(ACH_IDS.filter((id) => id.startsWith('master.'))).toEqual(ALL_AVATARS.map((a) => `master.${a}` as AchId));
  });
});

describe('Kein Taler verloren, Reine Luft: what the simulation counts', () => {
  const still = { dx: 0, dy: 0 };
  const quiet = () => {
    const w = createWorld([], {}, 0, 1, 0, 'rainCloud', 'city');
    w.invulnerable = 99;
    w.length = Infinity;
    w.fireCooldown = 99;
    return w;
  };
  it('counts an enemy of the waves that leaves the field without a kill, not a killed one or a flower', () => {
    const w = quiet();
    const away = makeEnemy('smogPuff', 100, -60);
    const killed = makeEnemy('smogPuff', 200, 300);
    killed.hp = 0;
    killed.end = 'kill';
    const flower = makeEnemy('bud', 300, -60);
    w.enemies.push(away, killed, flower);
    step(w, 1 / 60, still);
    expect(w.missed).toBe(1);
    const b = createBossWorld({}, 0, 0, 'rainCloud', 'city');
    b.invulnerable = 99;
    b.enemies.push(makeEnemy('smogPuff', 100, -60));
    step(b, 1 / 60, still);
    expect(b.missed).toBe(0);
  });
  it('counts a coin that fades uncaught, not one that is caught', () => {
    const w = quiet();
    w.coinDrops.push({ x: 10, y: 600, vx: 0, vy: 0, value: 1, age: COIN_LIFE + 1 }, { x: 10, y: 600, vx: 0, vy: 0, value: 1, age: COIN_LIFE + 1, caught: true });
    step(w, 1 / 60, still);
    expect(w.lostCoins).toBe(1);
  });
});
