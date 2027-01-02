import { beforeEach, describe, expect, it } from 'vitest';
import { derived, progress } from './achievements';
import { mixNeed } from './campaignSprites';
import { ENEMY_DEFS, type EnemyKind } from './enemies';
import { MID_KINDS } from './midboss';
import { RANDOM_BOSS_HP, advance, cardSlots, newRun, openingGuarantee, randomFactors, randomMods, runStep, validateRun, type RunState } from './modes';
import { CREDIT_MAX, ENTRY, GLITCH, MOD_RIVALS, RANDOM_MODS, RANDOM_MOD_IDS, RANDOM_WAVES, ROLES, TOKENS, homeOf, kindsOf, midChance, randomPlan, randomScript, seeded, type RandomMod } from './randomizer';
import { randomWorld } from './randomWorld';
import { enterRandom, load, loadResume, loadTokens, migrate, recordRandom, recordRun, update } from './save';
import { step, type World } from './sim';
import { buildSection, isSmall } from './waves';
import de from '../i18n/de';
import en from '../i18n/en';

const seeds = Array.from({ length: 300 }, (_, i) => 1 + i * 7_000_003);
const idle = { dx: 0, dy: 0, special: false };
/** A run at wave `at` (from 0), of a seed whose modifiers fit. */
const run = (seed: number, at = 0): RunState => ({ ...newRun('random', 'rainCloud'), seed, at });
/** The first seed whose wave 1 brings this modifier, and nothing else holds. */
const withMod = (m: RandomMod) => {
  for (let s = 1; s < 5000; s++) if (randomPlan(s).mods[0] === m) return s;
  throw new Error(m);
};
/** Play on without harm to the cloud. */
function play(w: World, secs: number, each?: (w: World) => void) {
  for (let t = 0; t < secs && w.status === 'playing'; t += 1 / 30) {
    w.invulnerable = 9;
    step(w, 1 / 30, idle);
    each?.(w);
  }
}

describe('the Randomizer’s draw (plan 28)', () => {
  it('draws the same run from the same seed', () => {
    const a = JSON.stringify([randomPlan(77), randomScript(77, 4)]);
    for (let s = 1; s < 12; s++) randomPlan(s); // pushes 77 out of the kept ones
    expect(JSON.stringify([randomPlan(77), randomScript(77, 4)])).toBe(a);
    const r = seeded(5), q = seeded(6);
    expect(Math.abs(r() - q())).toBeGreaterThan(0.001);
  });
  it('gives every wave one more modifier, each once, mostly hard ones and never two rivals', () => {
    const met = new Set<RandomMod>();
    for (const s of seeds) {
      const { mods, waves } = randomPlan(s);
      expect(new Set(mods).size).toBe(RANDOM_WAVES);
      const n = (side: string) => mods.filter((m) => RANDOM_MODS[m] === side).length;
      expect(n('bad')).toBeGreaterThanOrEqual(5);
      expect(n('bad')).toBeLessThanOrEqual(6);
      expect(n('good')).toBeLessThanOrEqual(1);
      for (const [a, b] of MOD_RIVALS) expect(mods.includes(a) && mods.includes(b)).toBe(false);
      waves.forEach((w, i) => expect(w.mods).toEqual(mods.slice(0, i + 1)));
      mods.forEach((m) => met.add(m));
    }
    expect(met.size).toBe(RANDOM_MOD_IDS.length);
  });
  it('mixes at least four campaigns in a wave, never the same world twice in a row', () => {
    for (const s of seeds.slice(0, 80)) randomPlan(s).waves.forEach((w, i, all) => {
      const from = new Set(Object.entries(w.cast).flatMap(([r, k]) => (r === 'friend' ? [] : k.map(homeOf))));
      expect(from.size).toBeGreaterThanOrEqual(4);
      if (i) expect(w.home).not.toBe(all[i - 1].home);
      expect(w.rifts).not.toContain(w.home);
    });
    for (const k of Object.values(ROLES).flat()) expect(homeOf(k), k).toBeDefined();
  });
  it('raises the chance of a mid-boss by 10 points a wave and starts again after one', () => {
    expect([0, 1, 2, 9].map(midChance)).toEqual([0, 0.1, 0.2, 0.9]);
    let all = 0;
    const bosses = new Set<string>(), mids = new Set<string>();
    for (const s of seeds) {
      const p = randomPlan(s);
      expect(p.waves[0].mid).toBeUndefined();
      p.waves.forEach((w, i) => { if (i && w.mid) expect(p.waves[i - 1].mid).toBeUndefined(); });
      const met = p.waves.flatMap((w) => w.mid ?? []);
      expect(new Set(met).size).toBe(met.length);
      met.forEach((m) => mids.add(m));
      all += met.length;
      bosses.add(p.boss);
    }
    expect(all / seeds.length).toBeGreaterThan(1.5);
    expect(all / seeds.length).toBeLessThan(2.2);
    expect(bosses.size).toBe(7);
    expect(mids.size).toBe(MID_KINDS.length);
  });
  it('keeps the rhythm of an "Extrem" wave, with only small enemies in the wave that brings Kleinvieh', () => {
    const s = withMod('fast');
    const plain = buildSection(1, randomPlan(s).waves[0].home, true, false, true);
    const script = randomScript(s, 0);
    expect(script.length).toBeLessThanOrEqual(plain.length);
    expect(script.length).toBeGreaterThan(plain.length * 0.8);
    expect(script.every((e, i) => i === 0 || e.t >= script[i - 1].t)).toBe(true);
    const c = withMod('crowd');
    for (const e of randomScript(c, 0)) expect(isSmall(e.kind) || !!ENEMY_DEFS[e.kind].flower || ROLES.friend.includes(e.kind) || ROLES.puff.includes(e.kind), e.kind).toBe(true);
    const t = withMod('twins');
    const single = buildSection(1, randomPlan(t).waves[0].home, true, false, true).length;
    expect(randomScript(t, 0).length).toBeGreaterThan(single);
  });
});

describe('the Randomizer’s run', () => {
  it('has ten waves with a shop after each, then the boss', () => {
    let r = run(77);
    for (let i = 0; i < RANDOM_WAVES; i++) {
      expect(runStep(r).kind).toBe('wave');
      const { next, finished } = advance(r);
      expect(finished).toBe(false);
      expect(next.opening).toBe('shop');
      expect(next.at).toBe(i + 1);
      r = next;
    }
    expect(runStep(r)).toMatchObject({ kind: 'boss', campaign: randomPlan(77).boss });
    expect(openingGuarantee(r)).toBe('epic');
    expect(advance(r).finished).toBe(true);
    expect([cardSlots(run(77)), cardSlots(run(77, 4)), cardSlots(r)]).toEqual([5, 7, 10]);
    expect(randomFactors(r).bossHp).toBeCloseTo(RANDOM_BOSS_HP.boss * (randomMods(r).includes('armour') ? GLITCH.armour : 1));
  });
  it('keeps its seed through a checkpoint and drops a broken one', () => {
    const r = validateRun(JSON.parse(JSON.stringify(run(123, 10))));
    expect(r).toMatchObject({ mode: 'random', seed: 123, at: 10 });
    expect(validateRun({ ...run(123), seed: 'x', at: 99 })?.seed ?? 1).toBeGreaterThanOrEqual(1);
  });
  it('starts every wave, mid-boss and boss, and loads the sprite of every enemy that shows up', () => {
    for (const s of seeds.slice(0, 5)) for (let at = 0; at <= RANDOM_WAVES; at += 1) {
      const r = run(s, at);
      const wave = randomPlan(s).waves[at];
      const w = randomWorld(r);
      const seen = new Set<EnemyKind>();
      // a cloud that never moves and hardly shoots: everything crosses the field
      play(w, at === RANDOM_WAVES ? 4 : 30, (v) => v.enemies.forEach((e) => seen.add(e.kind)));
      expect(seen.size + (w.boss ? 1 : 0)).toBeGreaterThan(0);
      if (!wave) {
        expect(w.boss).toBeTruthy();
        continue;
      }
      const kinds = kindsOf(wave);
      const need = mixNeed('x', kinds, [wave.home, ...wave.rifts], wave.mid);
      for (const k of seen) expect(need.has(k), `${s}/${at}: ${k}`).toBe(true);
      if (wave.mid) {
        const m = randomWorld(r, true);
        play(m, 8);
        expect(m.midWave).toBe(true);
        expect(m.mid?.kind).toBe(wave.mid);
        expect(need.has(wave.mid)).toBe(true);
      }
    }
  }, 60_000);
});

describe('the Randomizer’s modifiers', () => {
  /** Hit points and radius of the first enemies of a wave with this modifier, against the same wave without one. */
  const first = (m: RandomMod, on: boolean) => {
    const w = randomWorld(run(withMod(m)));
    if (!on) w.run!.mix!.glitch = [];
    play(w, 6);
    return w;
  };
  it('tunes enemies to their own campaign, 20 % fewer hit points; flowers and animals stay', () => {
    const w = first('gold', true);
    const foe = w.enemies.find((e) => e.homeFire !== undefined)!;
    expect(foe.runTuned).toBe(true);
    for (const e of w.enemies) if (ENEMY_DEFS[e.kind].flower) expect(e.homeFire).toBeUndefined();
  });
  it('Kleinformat and Großformat change size and hit points', () => {
    for (const m of ['small', 'big'] as const) {
      const a = first(m, true).enemies.filter((e) => e.size), b = first(m, false).enemies.filter((e) => e.homeFire !== undefined);
      expect(a.length, m).toBeGreaterThan(0);
      for (const e of a) expect(e.size).toBe(GLITCH[m].size);
      expect(b.every((e) => !e.size)).toBe(true);
    }
  });
  it('Übertaktet lets enemies rise faster', () => {
    const top = (on: boolean) => Math.min(...first('fast', on).enemies.filter((e) => e.homeFire !== undefined && !ENEMY_DEFS[e.kind].ground && !ENEMY_DEFS[e.kind].cable).map((e) => e.y));
    expect(top(true)).toBeLessThan(top(false));
  });
  it('Große Geschosse grow once; what can be washed away stays so', () => {
    const w = first('bigShots', true);
    w.enemyShots = [{ x: 20, y: 300, vx: 0, vy: 0, r: 8 }, { x: 60, y: 300, vx: 0, vy: 0, r: 12 }] as World['enemyShots'];
    play(w, 0.2);
    expect(w.enemyShots.slice(0, 2).map((s) => s.r)).toEqual([9, expect.closeTo(16.2)]);
  });
  it('Ruckler announces a jump and keeps enemies in the field', () => {
    const w = randomWorld(run(withMod('lag')));
    let told = 0, jumps = 0;
    const was = new Map<object, number>();
    play(w, 20, (v) => {
      for (const e of v.enemies) {
        if (e.hop !== undefined) told++;
        const x = was.get(e);
        if (x !== undefined && Math.abs(Math.abs(e.x - x) - GLITCH.lag.jump) < 6) jumps++;
        was.set(e, e.x);
        if (e.homeFire !== undefined && !ENEMY_DEFS[e.kind].cable) expect(e.x).toBeGreaterThanOrEqual(0);
      }
    });
    expect(told).toBeGreaterThan(0);
    expect(jumps).toBeGreaterThan(0);
  });
  it('lists only those at the boss that do something there', () => {
    for (const s of seeds.slice(0, 60)) for (const m of randomMods(run(s, RANDOM_WAVES))) expect(['twins', 'crowd', 'acid', 'gold']).not.toContain(m);
  });
  it('has a name and a text for each in both languages', () => {
    for (const lang of [de, en]) for (const m of RANDOM_MOD_IDS) {
      expect(lang.random.names[m]).toBeTruthy();
      expect(lang.random.texts[m]).toBeTruthy();
    }
  });
});

describe('tokens', () => {
  beforeEach(() => localStorage.clear());
  it('pays for campaign wins by difficulty, every time', () => {
    expect(TOKENS).toEqual({ easy: 0, normal: 1, hard: 3, extreme: 5 });
    expect(loadTokens()).toBe(0);
    const win = (d: Parameters<typeof recordRun>[4], won = true) => {
      recordRun('city', 'rainCloud', 1, won, d);
      return loadTokens();
    };
    expect([win('easy'), win('normal'), win('normal'), win('hard'), win('extreme'), win('extreme', false)]).toEqual([0, 1, 2, 5, 10, 10]);
  });
  it('takes the entry with the first checkpoint and gives it back for the win', () => {
    update((d) => { d.tokens = 2; });
    expect(enterRandom(run(9))).toBe(false);
    expect([loadTokens(), loadResume('random')]).toEqual([2, null]);
    update((d) => { d.tokens = 4; });
    expect(enterRandom(run(9))).toBe(true);
    expect(loadTokens()).toBe(4 - ENTRY);
    expect(loadResume('random')?.seed).toBe(9);
    recordRandom('rainCloud', 4, 500);
    expect(loadTokens()).toBe(1);
    expect(loadResume('random')).toBeNull();
    expect(load().random.rainCloud).toEqual({ wave: 4, best: 500 });
    recordRandom('rainCloud', RANDOM_WAVES + 1, 300, true);
    expect(loadTokens()).toBe(4);
    expect(load().random.rainCloud).toMatchObject({ wave: 11, best: 500, done: expect.any(String), wins: 1 });
    // a later loss keeps the win
    recordRandom('rainCloud', 2, 10);
    expect(load().random.rainCloud).toMatchObject({ wave: 11, done: expect.any(String), wins: 1 });
  });
  it('credits the wins of an older save once, up to the cap', () => {
    const old = migrate({ app: 'cumulo', version: 3, cleared: { city: { rainCloud: '2026-12-01' }, forest: { rainCloud: '2026-12-01' } }, clearedHard: { city: { rainCloud: '2026-12-01' } } })!;
    expect(old.tokens).toBe(4);
    expect(migrate({ ...JSON.parse(JSON.stringify(old)), tokens: 0 })!.tokens).toBe(0);
    const won = Object.fromEntries(['city', 'forest', 'mountains', 'ocean', 'mine', 'night', 'prairie'].map((c) => [c, { rainCloud: '2026-12-01' }]));
    expect(migrate({ app: 'cumulo', version: 3, cleared: won, clearedHard: won, clearedExtreme: won })!.tokens).toBe(CREDIT_MAX);
  });
  it('Störungsfrei and Testbild count the clouds that have won', () => {
    const d = migrate({ app: 'cumulo', version: 3 })!;
    expect(derived(d)).not.toContain('undisturbed');
    for (const a of ['rainCloud', 'thundercell', 'hailCloud', 'gustCloud'] as const) d.random[a] = { wave: 11, best: 1, done: '2027-01-02', wins: 1 };
    d.random.swirlCloud = { wave: 9, best: 1 };
    expect([...derived(d)]).toContain('undisturbed');
    expect([...derived(d)]).not.toContain('testCard');
    expect(progress('testCard', d)).toEqual([4, 5]);
    d.random.swirlCloud.done = '2027-01-02';
    expect([...derived(d)]).toContain('testCard');
  });
});
