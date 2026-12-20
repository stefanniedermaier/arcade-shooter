import { describe, expect, it } from 'vitest';
import { CAMPAIGNS } from './campaigns';
import { ENEMY_DEFS } from './enemies';
import { HARD } from './difficulty';
import { MID_OF, MID_SECTION, arriving, midDue, midHealth } from './midboss';
import { MID_CALM, createMidWorld, createWorld, sectionDone, step } from './sim';
import { SECTION_COUNT } from './waves';
import { FIELD_H } from './field';

const still = { dx: 0, dy: 0 };
/** The mid-boss wave past its moment of calm: the mid-boss comes in the next step. */
const ready = (campaign: (typeof CAMPAIGNS)[number], hard = false) => {
  const w = createMidWorld({}, 0, 0, 'rainCloud', campaign, 0, hard);
  w.time = w.length;
  w.invulnerable = Infinity;
  return w;
};

/** Mid-bosses between waves 3 and 4 (owner, 2026-12-19; plan 12). */
describe('mid-bosses', () => {
  it('come in a wave of their own after wave 3, only on "Schwer"; no ordinary wave has one', () => {
    expect(midDue(true)).toBe(true);
    expect(midDue(false)).toBe(false);
    for (const c of CAMPAIGNS) {
      const w = createMidWorld({}, 0, 0, 'rainCloud', c, 0, true);
      expect(w.midWave).toBe(true);
      expect(w.section).toBe(MID_SECTION);
      expect(w.script).toEqual([]);
      expect(w.midState).toBe('pending');
      for (let n = 1; n <= SECTION_COUNT; n++) for (const hard of [false, true]) {
        const o = createWorld([], {}, 0, n, 0, 'rainCloud', c, 0, hard);
        expect(o.midState).toBe('none');
        expect(o.midWave).toBe(false);
      }
    }
  });

  it('arrives after a moment of calm', () => {
    const w = createMidWorld({}, 0, 0, 'rainCloud', 'city', 0, true);
    for (let t = 0; t < MID_CALM - 0.1; t += 1 / 60) step(w, 1 / 60, still);
    expect(w.midState).toBe('pending');
    for (let t = 0; t < 0.2; t += 1 / 60) step(w, 1 / 60, still);
    expect(w.midState).toBe('active');
  });

  it('gives every campaign its own mid-boss', () => {
    expect(new Set(Object.values(MID_OF)).size).toBe(CAMPAIGNS.length);
    for (const c of CAMPAIGNS) expect(MID_OF[c]).toBeTruthy();
  });

  it('holds its wave open until it is beaten, and on "Schwer" it is tougher like a boss', () => {
    for (const c of CAMPAIGNS) {
      const w = ready(c);
      expect(sectionDone(w)).toBe(false);
      step(w, 1 / 60, still);
      expect(w.midState).toBe('active');
      expect(midHealth(w)).toBe(1);
      expect(w.mid!.maxHp).toBe(ENEMY_DEFS[MID_OF[c]].hp);
      expect(ready(c, true).midState).toBe('pending');
      const h = ready(c, true);
      step(h, 1 / 60, still);
      expect(h.mid!.maxHp).toBe(Math.round(ENEMY_DEFS[MID_OF[c]].hp * HARD.bossHp));
    }
  });

  it('runs every attack of both phases without breaking, and drops its coins when beaten', () => {
    for (const c of CAMPAIGNS) {
      for (const hard of [false, true]) {
        const w = ready(c, hard);
        w.rand = (() => {
          let s = 7;
          return () => ((s = (s * 16807) % 2147483647) / 2147483647);
        })();
        step(w, 1 / 60, still);
        const m = w.mid!;
        let shots = 0, fx = 0, minions = 0;
        for (let i = 0; i < 60 * 25; i++) {
          step(w, 1 / 60, still);
          shots = Math.max(shots, w.enemyShots.length);
          fx = Math.max(fx, w.midFx.length);
          minions = Math.max(minions, w.enemies.filter((e) => !e.mid && !e.part).length);
          w.enemyShots = [];
        }
        expect(w.status, c).toBe('playing');
        expect(shots + fx + minions, c).toBeGreaterThan(0);
        // into the second phase: buoys gone, half its health gone
        for (const p of m.parts) if (m.kind === 'ghostNet') p.hp = 0;
        m.e.hp = Math.floor(m.maxHp * 0.45);
        for (let i = 0; i < 60 * 25; i++) {
          step(w, 1 / 60, still);
          w.enemyShots = [];
        }
        expect(m.phase, c).toBe(2);
        expect(w.status, c).toBe('playing');
        // beaten: the wave can end and a pile of coins drops
        const before = w.coinDrops.length;
        m.e.hp = 0;
        step(w, 1 / 60, still);
        expect(w.midState, c).toBe('done');
        expect(w.coinDrops.length, c).toBeGreaterThan(before);
        for (let i = 0; i < 60 * 20 && !sectionDone(w); i++) {
          for (const e of w.enemies) e.hp = 0;
          w.enemyShots = [];
          step(w, 1 / 60, still);
        }
        expect(sectionDone(w), c).toBe(true);
      }
    }
  });

  it('bounces hits off its armour: the jam cars, the net while a buoy holds it', () => {
    const w = ready('ocean');
    step(w, 1 / 60, still);
    for (let i = 0; i < 200; i++) step(w, 1 / 60, still);
    const net = w.mid!.e;
    const hp = net.hp;
    // a drop straight into the net
    w.shots.push({ x: net.x, y: net.y + 4, vx: 0, vy: 0, r: 4, dmg: 50 });
    step(w, 1 / 60, still);
    expect(net.hp).toBe(hp);
  });
  it('cannot be hurt until it has reached its starting place (owner, 2026-12-20)', () => {
    for (const c of CAMPAIGNS) {
      const w = ready(c);
      step(w, 1 / 60, still);
      const m = w.mid!;
      expect(arriving(m) || m.under, c).toBe(true);
      const hp = m.e.hp;
      if (w.enemies.includes(m.e)) {
        w.shots.push({ x: m.e.x, y: m.e.y, vx: 0, vy: 0, r: 4, dmg: 50 });
        step(w, 1 / 60, still);
        expect(m.e.hp, c).toBe(hp);
      }
      for (let i = 0; i < 60 * 12 && arriving(m); i++) step(w, 1 / 60, still);
      expect(arriving(m), c).toBe(false);
    }
  });

  it('keeps the bark beetle queen on her way: neither Orkan nor a stun on the way in holds her (owner\'s report)', () => {
    const arrive = (w: ReturnType<typeof ready>) => {
      step(w, 1 / 60, still);
      for (let i = 0; i < 60 * 12 && arriving(w.mid!); i++) {
        w.mid!.e.stun = 1; // stunned again and again while she rises
        step(w, 1 / 60, still);
      }
      return w.mid!;
    };
    // a stun does not stop her from reaching her place
    const w = ready('forest');
    const m = arrive(w);
    expect(arriving(m)).toBe(false);
    m.e.stun = 0;
    // Orkan does not push her down
    const g = createMidWorld({}, 0, 0, 'gustCloud', 'forest', 0, false);
    g.time = g.length;
    g.invulnerable = Infinity;
    const q = arrive(g);
    q.e.stun = 0;
    const y = q.e.y;
    g.special.active = 3;
    for (let i = 0; i < 60; i++) step(g, 1 / 60, still);
    expect(q.e.y).toBeLessThanOrEqual(y + 1);
    // pushed below her place anyway, she climbs back to it
    q.e.y = FIELD_H + 30;
    g.special.active = 0;
    for (let i = 0; i < 60 * 5; i++) step(g, 1 / 60, still);
    expect(q.e.y).toBeLessThan(FIELD_H - q.e.r);
  });

  it('lets the tornado\'s full funnel neither blow the queen away (Water Funnel) nor freeze her for good (Ice Funnel)', () => {
    const w = createMidWorld({ wetness: 1, chilled: 1 }, 0, 0, 'tornadoCloud', 'forest', 0, false);
    w.time = w.length;
    w.invulnerable = Infinity;
    step(w, 1 / 60, still);
    const m = w.mid!;
    for (let i = 0; i < 60 * 12 && arriving(m); i++) step(w, 1 / 60, still);
    const home = m.e.y;
    // phase 2 at once, the cloud right above her with the funnel full grown
    m.e.hp = Math.round(m.maxHp * 0.4);
    let dived = false, lowest = 0;
    for (let i = 0; i < 60 * 10; i++) {
      w.player.x = m.e.x;
      w.twister.stage = 3;
      w.twister.still = 99;
      m.e.hp = Math.max(m.e.hp, Math.round(m.maxHp * 0.4));
      step(w, 1 / 60, still);
      dived ||= m.mode === 'dive';
      lowest = Math.max(lowest, m.e.y);
    }
    expect(m.phase).toBe(2);
    expect(dived).toBe(true);
    expect(lowest).toBeLessThan(home + 30);
  });

  it('shows no constellation in the night\'s mid-boss wave', () => {
    expect(createMidWorld({}, 0, 0, 'rainCloud', 'night').stars).toEqual([]);
  });

  it('flings the queen\'s resin almost to the top edge', () => {
    const w = ready('forest');
    w.player.x = 180;
    w.player.y = 100;
    let top = Infinity;
    for (let i = 0; i < 60 * 12; i++) {
      step(w, 1 / 60, still);
      for (const s of w.enemyShots) if (s.grav) top = Math.min(top, s.y);
    }
    expect(top).toBeLessThan(80);
  });

  it('keeps the drill digging and surfacing in phase 2 (it used to stand still)', () => {
    const w = ready('mine');
    step(w, 1 / 60, still);
    const m = w.mid!;
    for (let i = 0; i < 60 * 6 && m.mode !== 'up'; i++) step(w, 1 / 60, still);
    expect(m.mode).toBe('up');
    m.e.hp = Math.floor(m.maxHp * 0.45);
    step(w, 1 / 60, still);
    expect(m.phase).toBe(2);
    const seen = new Set<string>();
    let surfaced = 0;
    let wasUnder = false;
    for (let i = 0; i < 60 * 15; i++) {
      step(w, 1 / 60, still);
      w.enemyShots = [];
      seen.add(m.mode);
      if (wasUnder && !m.under) surfaced++;
      wasUnder = m.under;
    }
    expect(seen.has('idle') && seen.size === 1).toBe(false);
    expect(surfaced).toBeGreaterThanOrEqual(2);
  });
});
