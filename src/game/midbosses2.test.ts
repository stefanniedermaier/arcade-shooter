import { describe, expect, it } from 'vitest';
import { CAMPAIGNS, type CampaignId } from './campaigns';
import { MID_KINDS, MID_OF, MID_SECOND, MID_THIRD, drawMid, midsOf, type MidKind } from './midboss';
import { CRANE, CROW, FOX, FUSE, KRAKEN, SNOW, WHEEL, midHurt, snowPath, wheelColour } from './midbosses2';
import { TOUR_ORDER, advance, newRun, runMid, validateRun, type RunState } from './modes';
import { activateSpecial, createMidWorld, step, type World } from './sim';
import { ALL_AVATARS } from './save';

const still = { dx: 0, dy: 0 };
const DT = 1 / 60;
/** The mid-boss in its place, the cloud beyond harm and without shots. */
function fight(campaign: CampaignId, setup?: (w: World) => void, avatar: (typeof ALL_AVATARS)[number] = 'rainCloud'): World {
  const w = createMidWorld({}, 0, 0, avatar, campaign, 0, false, false, MID_SECOND[campaign]);
  let q = 7;
  w.rand = () => (q = (q * 16807) % 2147483647) / 2147483647;
  setup?.(w);
  for (let i = 0; i < 900 && (!w.mid || w.mid.mode === 'enter'); i++) quiet(w);
  expect(w.mid?.kind).toBe(MID_SECOND[campaign]);
  expect(w.mid!.mode).not.toBe('enter');
  return w;
}
/** One step in which the cloud neither fires nor gets hit. */
function quiet(w: World): void {
  w.invulnerable = 9;
  w.fireCooldown = 9;
  w.shots = [];
  step(w, DT, still);
}
const run = (w: World, seconds: number, each?: () => boolean | void) => {
  for (let i = 0; i < seconds / DT; i++) {
    quiet(w);
    if (each?.()) return true;
  }
  return false;
};
/** `n` hits that count, spaced so the least time between two is over. */
const hits = (w: World, e: World['enemies'][number], n: number) => {
  for (let i = 0; i < n; i++) {
    e.tapAt = undefined;
    for (const a of w.mid!.arms) a.taps.tapAt = undefined;
    midHurt(w, e, 10);
  }
};
const turnTo2 = (w: World) => {
  w.mid!.e.hp = Math.round(w.mid!.maxHp * 0.5);
  quiet(w);
  expect(w.mid!.phase).toBe(2);
};

describe('the second mid-bosses (owner, 2026-12-26; plan 12)', () => {
  it('gives every campaign three different ones: those never beaten come first, then all by chance', () => {
    expect(new Set(MID_KINDS).size).toBe(21);
    for (const c of CAMPAIGNS) {
      const all = [MID_OF[c], MID_SECOND[c], MID_THIRD[c]];
      expect(midsOf(c)).toEqual(all);
      expect([0.1, 0.5, 0.99].map((r) => drawMid(c, [], () => r))).toEqual(all);
      expect([0.1, 0.99].map((r) => drawMid(c, [all[1]], () => r))).toEqual([all[0], all[2]]);
      expect([0.1, 0.99].map((r) => drawMid(c, [all[0], all[2]], () => r))).toEqual([all[1], all[1]]);
      expect([0.1, 0.5, 0.99].map((r) => drawMid(c, all, () => r))).toEqual(all);
      // a run does not show one twice, even if the one left was beaten before
      expect(drawMid(c, [all[2]], () => 0.5, [all[0], all[1]])).toBe(all[2]);
    }
  });

  it('shows all twenty-one in three rounds of a run, never one twice in a row, and keeps the draw for the whole round', () => {
    for (const mode of ['tour', 'rush'] as const) {
      let r: RunState = newRun(mode, 'rainCloud');
      const seen = new Set<MidKind>();
      for (let k = 0; k < 120 && r.round < 7; k++) {
        for (const c of TOUR_ORDER) seen.add(runMid(r, c));
        const { next, finished } = advance(r, ['vice', 'jamBus']);
        if (finished && r.round % 3 === 0) {
          expect(seen.size).toBe(21);
          seen.clear();
        }
        if (finished) expect(next.mids.some((m, i) => m === r.mids[i])).toBe(false);
        else expect(next.mids).toEqual(r.mids);
        // a run that is saved and continued goes on the same way
        r = validateRun(JSON.parse(JSON.stringify(next)))!;
      }
      expect(r.round).toBe(7);
    }
  });

  it('keeps the draw in the checkpoint; a run saved before 0.13.0 keeps the first mid-bosses', () => {
    const r = newRun('tour', 'rainCloud', [], () => 0.5);
    expect(r.mids).toEqual(TOUR_ORDER.map((c) => MID_SECOND[c]));
    expect(validateRun(JSON.parse(JSON.stringify(r)))!.mids).toEqual(r.mids);
    const old: Partial<RunState> = { ...r };
    delete old.mids;
    expect(validateRun(old)!.mids).toEqual(TOUR_ORDER.map((c) => MID_OF[c]));
    // nonsense, or another world's mid-boss, falls back to the first
    expect(validateRun({ ...r, mids: ['scarecrow', 5] })!.mids).toEqual(TOUR_ORDER.map((c) => MID_OF[c]));
  });

  it('runs both phases of each on every difficulty without breaking, and never leaves numbers that are none', () => {
    for (const c of CAMPAIGNS) for (const hard of [false, true]) {
      const w = createMidWorld({}, 0, 0, 'rainCloud', c, 0, hard, false, MID_SECOND[c]);
      const check = () => {
        for (const o of [...w.enemies, ...w.enemyShots]) if (!Number.isFinite(o.x) || !Number.isFinite(o.y)) throw new Error(`${c}: ${JSON.stringify(o)}`);
      };
      run(w, 22, check);
      expect(w.mid, c).not.toBeNull();
      turnTo2(w);
      run(w, 22, check);
      w.mid!.e.hp = 0;
      run(w, 8);
      expect(w.midState, c).toBe('done');
      expect(w.enemies, c).toHaveLength(0);
    }
  });

  it('can be beaten by every cloud', () => {
    for (const c of CAMPAIGNS) for (const avatar of ALL_AVATARS) {
      // the Schäfchenwolke starts with two extras (plan 26 §4)
      const w = createMidWorld({ ...(avatar === 'flockCloud' ? { heatLightning: 1, hailShower: 1 } : {}), heavyRain: 3, fatDrops: 3 }, 0, 0, avatar, c, 0, false, false, MID_SECOND[c]);
      let t = 0;
      let dir = 1;
      for (; t < 200 && w.status === 'playing' && w.midState !== 'done'; t += DT) {
        w.invulnerable = 9;
        // its special is its only attack (plan 24)
        if (avatar === 'mammatusCloud') activateSpecial(w);
        const e = w.mid?.e;
        let tx = e?.x ?? 180;
        // ahead of the scarecrow: to and fro across the middle
        if (w.mid?.kind === 'scarecrow') {
          if (w.player.x > 215) dir = -1;
          if (w.player.x < 145) dir = 1;
          tx = w.player.x + dir * 40;
        }
        const near = ['auroraCloud', 'gustCloud', 'tornadoCloud'].includes(avatar) ? 150 : 330;
        const ty = Math.max(60, Math.min(420, (e?.y ?? 440) - near));
        const v = 200 * DT;
        step(w, DT, { dx: Math.max(-v, Math.min(v, tx - w.player.x)), dy: Math.max(-v, Math.min(v, ty - w.player.y)) });
      }
      expect(w.midState, `${c} ${avatar}`).toBe('done');
    }
  }, 60000);

  it('City: hits brake the ball until it crashes on the crane', () => {
    const w = fight('city');
    const m = w.mid!;
    const ball = m.parts[0];
    hits(w, ball, 1);
    // hits in the same moment count once
    midHurt(w, ball, 10);
    expect(ball.taps).toBe(CRANE.brake - 1);
    const hp = m.e.hp;
    hits(w, ball, CRANE.brake);
    quiet(w);
    expect(m.mode).toBe('down');
    expect(hp - m.e.hp).toBe(Math.round(m.maxHp * CRANE.crash));
    w.enemyShots = [];
    run(w, 1);
    expect(w.enemyShots).toHaveLength(0);
    const spin = m.spin;
    run(w, 2);
    expect(m.mode).toBe('idle');
    expect(m.spin).toBe(-spin);
  });

  it('City: the hammer throw is announced and stays in the field', () => {
    const w = fight('city');
    turnTo2(w);
    const m = w.mid!;
    let warned = 0;
    let thrown = false;
    run(w, 12, () => {
      if (m.mode === 'wind') warned += DT;
      if (m.mode === 'throw') {
        thrown = true;
        expect(warned).toBeGreaterThan(CRANE.wind * 0.9);
      }
      expect(w.enemies).toContain(m.parts[0]);
    });
    expect(thrown).toBe(true);
  });

  it('Forest: the fox is hit through its stump, twice as hard in the air; an empty stump spits sparks', () => {
    const w = fight('forest');
    const m = w.mid!;
    expect(w.enemies).not.toContain(m.e);
    const hp = m.e.hp;
    expect(midHurt(w, m.parts[m.slot], 10)).toBe(0);
    expect(m.e.hp).toBe(hp - 10);
    w.enemyShots = [];
    midHurt(w, m.parts[(m.slot + 1) % 3], 10);
    expect(m.e.hp).toBe(hp - 10);
    expect(w.enemyShots).toHaveLength(3);
    run(w, 5, () => m.mode === 'jump');
    expect(w.enemies).toContain(m.e);
    expect(midHurt(w, m.e, 10)).toBe(20);
  });

  it('Forest: phantoms go to the other stumps, and every third jump sets all stumps ablaze after a warning', () => {
    const w = fight('forest');
    turnTo2(w);
    const m = w.mid!;
    let fires = 0;
    run(w, 14, () => {
      if (m.mode === 'jump') {
        expect(new Set([m.slot, ...m.ghosts.map((g) => g.to)]).size).toBe(3);
        expect(new Set([m.from, ...m.ghosts.map((g) => g.from)]).size).toBe(3);
      }
      const f = w.midFx.filter((o) => o.look === 'fire' && o.tele > FOX.warn - 0.03);
      if (f.length) {
        expect(f.map((o) => o.x0)).toEqual(FOX.stumps);
        fires++;
      }
    });
    expect(fires).toBeGreaterThan(0);
  });

  it('Forest: an empty stump puffs at most every 1.8 s, and the fox sits long enough to aim (owner, 2026-12-27)', () => {
    const w = fight('forest');
    const m = w.mid!;
    const empty = m.parts[(m.slot + 1) % 3];
    let puffs = 0;
    for (let t = 0; t < 5; t += DT) {
      w.time += DT;
      w.enemyShots = [];
      midHurt(w, empty, 10);
      if (w.enemyShots.length) puffs++;
    }
    expect(puffs).toBe(3);
    let sat = 0;
    let longest = 0;
    run(w, 12, () => {
      sat = m.mode === 'sit' ? sat + DT : 0;
      longest = Math.max(longest, sat);
    });
    expect(longest).toBeGreaterThan(FOX.sit[0] - 0.1);
  });

  it('Mountains: the ball shrinks and speeds up with its hit points and follows its marked way', () => {
    const w = fight('mountains');
    const m = w.mid!;
    quiet(w);
    const big = m.e.r;
    const speed = () => {
      const { x, y } = m.e;
      quiet(w);
      return Math.hypot(m.e.x - x, m.e.y - y);
    };
    const slow = speed();
    const way = snowPath(m.e.x, m.e.y, m.vx, m.vy, m.e.r)[1];
    let near = 999;
    run(w, 6, () => {
      near = Math.min(near, Math.hypot(m.e.x - way.x, m.e.y - way.y));
    });
    expect(near).toBeLessThan(6);
    m.e.hp = Math.round(m.maxHp * 0.55);
    quiet(w);
    expect(m.e.r).toBeLessThan(big * 0.75);
    expect(speed()).toBeGreaterThan(slow * 1.3);
  });

  it('Mountains: two balls share their hit points; a snowdrift gives some back, a washed one does not', () => {
    const w = fight('mountains');
    turnTo2(w);
    const m = w.mid!;
    const twin = m.parts.find((p) => p.kind === 'sootTwin')!;
    m.e.hp = Math.round(m.maxHp * 0.3);
    const hp = m.e.hp;
    midHurt(w, twin, 10);
    expect(m.e.hp).toBe(hp - 10);
    expect(twin.x).toBeCloseTo(360 - m.e.x, 0);
    run(w, 25, () => m.e.hp > hp);
    expect(m.e.hp).toBeGreaterThanOrEqual(hp - 10 + Math.round(m.maxHp * SNOW.regrow) - 1);
    // never above half: it does not go back to phase 1
    m.e.hp = Math.round(m.maxHp * 0.49);
    run(w, 40);
    expect(m.e.hp).toBeLessThanOrEqual(m.maxHp / 2);
    // without drifts it gets nothing
    m.e.hp = 500;
    run(w, 15, () => {
      for (const p of m.parts) if (p.kind === 'snowDrift') p.hp = 0;
    });
    expect(m.e.hp).toBe(500);
  });

  it('Ocean: an arm is announced, reaches in, and pulls back for a price when hit', () => {
    const w = fight('ocean');
    const m = w.mid!;
    let warn = 0;
    run(w, 9, () => {
      if (m.arms[0]?.state === 'warn') warn += DT;
      return m.arms[0]?.state === 'hold';
    });
    expect(warn).toBeGreaterThan(KRAKEN.warn * 0.95);
    const arm = m.arms[0];
    // it leaves room on the other side
    const reach = arm.links.map((l) => (arm.side < 0 ? l.x + l.r : 360 - l.x + l.r));
    expect(Math.max(...reach)).toBeGreaterThan(180);
    expect(Math.max(...reach)).toBeLessThan(230);
    const hp = m.e.hp;
    hits(w, arm.links[2], KRAKEN.taps);
    expect(arm.state).toBe('out');
    expect(hp - m.e.hp).toBe(Math.round(m.maxHp * KRAKEN.cost));
    run(w, 1);
    expect(w.enemies.some((e) => arm.links.includes(e))).toBe(false);
  });

  it('Ocean: raining on an ink blot washes it away sooner', () => {
    const w = fight('ocean');
    turnTo2(w);
    const m = w.mid!;
    const life = (x: number) => {
      m.blots = [{ x, y: 300, r: 50, life: 1 }];
      const b = m.blots[0];
      m.cd[2] = 99;
      run(w, 1);
      return b.life;
    };
    w.player.x = 180;
    w.player.y = 100;
    expect(life(180)).toBeLessThan(life(300) - 0.3);
  });

  it('Mine: once the first charge has gone off, three hits send the spark back, and the charge goes off at the truck', () => {
    const w = fight('mine');
    const m = w.mid!;
    expect(run(w, 12, () => m.fuses.length === 1 && m.fuses[0].at > 60)).toBe(true);
    const f = m.fuses[0];
    expect(f.charges).toHaveLength(3);
    // the iron ring: before the first charge no number of hits does anything
    hits(w, f.spark, 9);
    expect(f.back).toBe(false);
    expect(run(w, 6, () => f.charges[0].gone)).toBe(true);
    const hp = m.e.hp;
    hits(w, f.spark, FUSE.taps);
    expect(f.back).toBe(true);
    run(w, 2);
    expect(hp - m.e.hp).toBe(Math.round(m.maxHp * FUSE.cost));
    expect(m.fuses).not.toContain(f);
  });

  it('Mine: left alone, the charges go off one after another, inside the circle that was shown', () => {
    const w = fight('mine');
    const m = w.mid!;
    run(w, 12, () => m.fuses.length === 1);
    const spots = m.fuses[0].charges.map((c) => ({ x: c.x, y: c.y }));
    const blasts: { x: number; y: number; w: number }[] = [];
    run(w, 14, () => {
      for (const f of w.midFx) if (f.look === 'blast' && f.live > 0.345) blasts.push({ x: f.x0, y: f.y0, w: f.w });
      return blasts.length >= 3;
    });
    expect(blasts.slice(0, 3).map(({ x, y }) => ({ x, y }))).toEqual(spots);
    expect(blasts.every((b) => b.w === FUSE.blast)).toBe(true);
    turnTo2(w);
    expect(run(w, 12, () => m.fuses.length === 2)).toBe(true);
  });

  it('Night: a gondola put out is silent and no target for a while, and lights a star', () => {
    const w = fight('night');
    const m = w.mid!;
    for (const c of m.parts) hits(w, c, WHEEL.taps);
    expect(m.stars).toBe(8);
    w.enemyShots = [];
    m.cd[0] = 99;
    run(w, 3);
    expect(w.enemies).toEqual([m.e]);
    expect(w.enemyShots).toHaveLength(0);
    run(w, WHEEL.dark);
    expect(m.parts.every((c) => w.enemies.includes(c))).toBe(true);
  });

  it('Night: in the second phase only the shown colour fires, and the wheel turns back and forth', () => {
    const w = fight('night');
    turnTo2(w);
    const m = w.mid!;
    const spins = new Set<number>();
    run(w, 12, () => {
      m.cd[0] = 99;
      spins.add(m.spin);
      w.enemyShots = w.enemyShots.filter((s) => {
        const car = m.parts.reduce((a, b) => (Math.hypot(b.x - s.x, b.y - s.y) < Math.hypot(a.x - s.x, a.y - s.y) ? b : a));
        expect(car.look).toBe(wheelColour(m));
        return false;
      });
    });
    expect(spins.size).toBe(2);
  });

  it('Prairie: it mirrors the cloud, and in the second phase now and then stands still while crows dive up marked lanes', () => {
    const w = fight('prairie');
    const m = w.mid!;
    w.player.x = 60;
    run(w, 2);
    expect(m.e.x).toBeCloseTo(300, 0);
    w.player.x = 300;
    run(w, 2);
    expect(m.e.x).toBeCloseTo(60, 0);
    turnTo2(w);
    let dives = 0, stood = 0;
    run(w, 13, () => {
      const x = m.e.x;
      w.player.x = 180 + 120 * Math.sin(w.time * 1.1);
      quiet(w);
      if (m.e.x === x) stood += DT;
      if (m.parts.some((p) => p.kind === 'strawCrow' && p.loose)) dives++;
    });
    expect(dives).toBeGreaterThan(0);
    expect(stood).toBeGreaterThan(CROW.still * 0.8);
  });

  it('counts the kill when its own trap brings it down', () => {
    const w = fight('mine');
    const m = w.mid!;
    const kills = w.kills, score = w.score;
    m.e.hp = 5;
    m.phase = 2;
    run(w, 12, () => m.fuses.some((f) => f.laid >= 1));
    m.fuses[0].back = true;
    m.fuses[0].at = 1;
    run(w, 6);
    expect(w.midState).toBe('done');
    expect(w.midBeaten).toBeDefined();
    expect(w.kills).toBe(kills + 1);
    expect(w.score - score).toBe(1500);
  });
});
