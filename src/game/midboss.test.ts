import { describe, expect, it } from 'vitest';
import { CAMPAIGNS } from './campaigns';
import { ENEMY_DEFS } from './enemies';
import { HARD, hardBossHp, type Difficulty } from './difficulty';
import { DRILL_UP, DRILL_VOLLEYS, MID_OF, MID_SECTION, arriving, drawMids, midDue, midHealth, midsOf } from './midboss';
import { FIELD_H } from './field';
import { makeEnemy } from './spawn';
import { rushFactors } from './modes';
import { MID_CALM, activateSpecial, applyRun, createMidWorld, createWorld, sectionDone, step } from './sim';
import { SECTION_COUNT } from './waves';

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
  it('come in a wave of their own after wave 3 on "Schwer", after waves 2 and 4 on "Extrem"; no ordinary wave has one', () => {
    const due = (d: Difficulty) => [1, 2, 3, 4, 5, 6].filter((n) => midDue(d, n));
    expect(due('easy')).toEqual([]);
    expect(due('normal')).toEqual([]);
    expect(due('hard')).toEqual([3]);
    expect(due('extreme')).toEqual([2, 4]);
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

  it('are two different ones on "Extrem", those never beaten first (owner, 2026-12-28)', () => {
    for (const c of CAMPAIGNS) {
      const all = midsOf(c);
      for (const r of [0, 0.4, 0.99]) {
        const m = drawMids(c, 'extreme', [], () => r);
        expect(Object.keys(m)).toEqual(['2', '4']);
        expect(m[2]).not.toBe(m[4]);
        // only one still unbeaten: it comes first, then another one
        const one = drawMids(c, 'extreme', [all[0], all[1]], () => r);
        expect(one[2]).toBe(all[2]);
        expect([all[0], all[1]]).toContain(one[4]);
      }
      expect(Object.keys(drawMids(c, 'hard'))).toEqual(['3']);
      expect(drawMids(c, 'normal')).toEqual({});
      // it counts as the wave before it, so the next wave follows
      expect(createMidWorld({}, 0, 0, 'rainCloud', c, 0, true, false, all[1], 4).section).toBe(4);
    }
  });

  it('turns the Laser Show\'s beams as fast in every pass of the rush, only the pauses between them get shorter', () => {
    const sweeps = (pass: number, hard = false) => {
      const w = createMidWorld({}, 0, 0, 'rainCloud', 'night', 0, hard);
      if (!hard) applyRun(w, rushFactors(5, pass));
      let warned = 0, burned = 0, pause = 0, turned = 0, last: number | null = null, count = 0;
      for (let t = 0; t < 40 && count < 2; t += 1 / 60) {
        w.invulnerable = Infinity;
        step(w, 1 / 60, still);
        const m = w.mid;
        if (!m) continue;
        m.e.hp = m.maxHp;
        const beam = w.midFx.find((f) => f.sweep);
        if (!beam) {
          if (last !== null) count++;
          last = null;
          if (count === 1) pause += 1 / 60;
        } else if (count === 0 && beam.live <= 0) warned += 1 / 60;
        else if (beam.live > 0) {
          if (count === 0) {
            burned += 1 / 60;
            if (last !== null) turned += Math.abs(m.angle - last);
          }
          last = m.angle;
        }
      }
      return { warned, burned, pause, speed: turned / burned };
    };
    const first = sweeps(1);
    // easier since 2026-12-26 (owner): 1.8 s of warning, 0.75 rad/s, and "Schwer" does not speed them up either
    expect(first.speed).toBeCloseTo(0.75, 1);
    expect(first.warned).toBeCloseTo(1.8, 1);
    for (const s of [sweeps(2), sweeps(3), sweeps(6), sweeps(1, true)]) {
      expect(s.speed).toBeCloseTo(first.speed, 2);
      expect(Math.abs(s.warned - first.warned)).toBeLessThan(0.05);
      expect(Math.abs(s.burned - first.burned)).toBeLessThan(0.05);
      expect(s.pause).toBeLessThan(first.pause - 0.1);
    }
  });

  it('arrives after a moment of calm', () => {
    const w = createMidWorld({}, 0, 0, 'rainCloud', 'city', 0, true);
    for (let t = 0; t < MID_CALM - 0.1; t += 1 / 60) step(w, 1 / 60, still);
    expect(w.midState).toBe('pending');
    for (let t = 0; t < 0.2; t += 1 / 60) step(w, 1 / 60, still);
    expect(w.midState).toBe('active');
  });

  // a tester, 2026-12-25: the gust cloud's special blew the beetle queen out of the field for good, the run was stuck
  it('cannot be pushed out of the field by gusts, funnels or rings', () => {
    const pushers = [['gustCloud', {}], ['tornadoCloud', { wetness: 1 }], ['swirlCloud', { chilled: 1 }]] as const;
    for (const c of CAMPAIGNS) for (const [avatar, levels] of pushers) {
      const w = createMidWorld(levels, 0, 0, avatar, c, 0, true);
      let up = 0, storms = 0;
      for (let i = 0; i < 60 * 24; i++) {
        w.invulnerable = Infinity;
        const m = w.mid?.e;
        if (m) m.hp = 1e7;
        if (i > 60 * 10 && w.special.active <= 0 && storms < 2) {
          w.special.charge = 1;
          activateSpecial(w);
          storms++;
        }
        const to = m ? { x: m.x, y: Math.min(330, m.y - 110) } : w.player;
        const go = (d: number) => Math.max(-4, Math.min(4, d));
        step(w, 1 / 60, { dx: go(to.x - w.player.x), dy: go(to.y - w.player.y) });
        // the drill is underground for a moment by itself, so not every moment counts
        if (i > 60 * 14 && m && m.y + m.r < FIELD_H) up++;
      }
      expect(storms, `${c} ${avatar}`).toBeGreaterThan(0);
      expect(up / (60 * 10), `${c} ${avatar}`).toBeGreaterThan(0.6);
    }
  });

  // owner, 2026-12-20: with Eisschlot a mid-boss in the funnel froze again the moment it thawed and never acted
  it('is not frozen for good by the ice funnel, and a stun does not stop it on its way in', () => {
    for (const c of CAMPAIGNS) {
      const w = createMidWorld({ chilled: 1 }, 0, 0, 'tornadoCloud', c, 0, true);
      let frozen = 0;
      for (let i = 0; i < 60 * 20; i++) {
        w.invulnerable = Infinity;
        const m = w.mid?.e;
        if (m) {
          m.hp = 1e7;
          w.player.x = m.x;
          w.player.y = Math.min(330, m.y - 110);
        }
        w.twister.stage = 3;
        w.twister.still = 99;
        step(w, 1 / 60, still);
        if ((m?.stun ?? 0) > 0) frozen++;
      }
      expect(frozen, c).toBe(0);
      const s = ready(c, true);
      for (let i = 0; i < 60 * 15 && (!s.mid || arriving(s.mid)); i++) {
        if (s.mid) s.mid.e.stun = 1;
        step(s, 1 / 60, still);
      }
      expect(arriving(s.mid!), c).toBe(false);
    }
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
      expect(h.mid!.maxHp).toBe(Math.round(ENEMY_DEFS[MID_OF[c]].hp * hardBossHp(c)));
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

  it('ends its wave as soon as it is beaten, whatever else is on the field (owner, 2026-12-26)', () => {
    for (const c of CAMPAIGNS) {
      const w = ready(c);
      step(w, 1 / 60, still);
      const m = w.mid!;
      for (let i = 0; i < 60 * 12 && (arriving(m) || m.under); i++) step(w, 1 / 60, still);
      // others that would stay for long, two of them and a shot right on the cloud; no grace any more
      w.enemies.push(makeEnemy('smogPuff', 100, 500), makeEnemy('blastCharge', 60, 400), makeEnemy('grill', w.player.x, w.player.y), makeEnemy('barkBeetle', w.player.x, w.player.y));
      w.enemyShots.push({ x: w.player.x, y: w.player.y, vx: 0, vy: 0, r: 4 });
      w.invulnerable = 0;
      m.e.hp = 0;
      let t = 0;
      for (; t < 10 && w.status === 'playing'; t += 1 / 60) {
        step(w, 1 / 60, still);
        if (t > 0.1) expect(w.enemies.length + w.enemyShots.length, c).toBe(0);
      }
      expect(w.status, c).toBe('cleared');
      expect(w.midBeaten, c).toBe(MID_OF[c]);
      // only the coins still fly to the cloud
      expect(t, c).toBeLessThan(3);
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

  it('lets the drill fire three volleys before it sinks (owner, 2026-12-26: it vanished too soon)', () => {
    for (const hard of [false, true]) {
      const w = ready('mine', hard);
      const m = () => w.mid!;
      step(w, 1 / 60, still);
      while (m().mode !== 'up') step(w, 1 / 60, still);
      w.fireCooldown = 1e9;
      const bits = new Set<object>();
      let up = 0;
      for (; m().mode === 'up'; up += 1 / 60) {
        step(w, 1 / 60, still);
        for (const s of w.enemyShots) if (s.shape === 'spike') bits.add(s);
      }
      expect(DRILL_VOLLEYS).toBe(3);
      expect(bits.size).toBe(3 * DRILL_VOLLEYS);
      // on "Schwer" its whole clock runs faster
      expect(up).toBeCloseTo(DRILL_UP / (hard ? HARD.bossPace : 1), 1);
    }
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
