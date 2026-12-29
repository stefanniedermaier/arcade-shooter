import { describe, expect, it } from 'vitest';
import { CAMPAIGNS, type CampaignId } from './campaigns';
import { FIELD_W } from './field';
import { MID_THIRD } from './midboss';
import { midHurt } from './midbosses2';
import { CRAB, HORN, SEED, SNAKE, SPIDER, TOWER, VICE, bellAt, cageY, cellAt, echoFrom, slotAngles, strands, thirdHits } from './midbosses3';
import { createMidWorld, step, type World } from './sim';

const still = { dx: 0, dy: 0 };
const DT = 1 / 60;
/** One step in which the cloud neither fires nor gets hit. */
function quiet(w: World, input = still): void {
  w.invulnerable = 9;
  w.fireCooldown = 9;
  w.shots = [];
  step(w, DT, input);
}
/** The mid-boss in its place, the cloud beyond harm and without shots. */
function fight(campaign: CampaignId, hard = false): World {
  const w = createMidWorld({}, 0, 0, 'rainCloud', campaign, 0, hard, false, MID_THIRD[campaign]);
  let q = 7;
  w.rand = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900 && (!w.mid || w.mid.mode === 'enter'); i++) quiet(w);
  expect(w.mid?.kind).toBe(MID_THIRD[campaign]);
  expect(w.mid!.mode).not.toBe('enter');
  return w;
}
const run = (w: World, seconds: number, each?: () => boolean | void) => {
  for (let i = 0; i < seconds / DT; i++) {
    quiet(w);
    if (each?.()) return true;
  }
  return false;
};
/** `n` hits that count, spaced so the least time between two is over. */
const hits = (w: World, e: World['enemies'][number], n: number, dealt = 0.01) => {
  for (let i = 0; i < n; i++) {
    w.time += 1;
    const took = midHurt(w, e, dealt);
    e.hp -= took;
  }
};
const turnTo2 = (w: World) => {
  w.mid!.e.hp = Math.round(w.mid!.maxHp * 0.5);
  quiet(w);
  expect(w.mid!.phase).toBe(2);
};
const part = (w: World, kind: string) => w.mid!.parts.filter((p) => p.kind === kind && p.hp > 0);

describe('the third mid-bosses (owner, 2026-12-26; plan 12)', () => {
  it('run both phases on every difficulty without numbers that are none, and end their wave', () => {
    for (const c of CAMPAIGNS) for (const hard of [false, true]) {
      const w = fight(c, hard);
      const check = () => {
        for (const o of [...w.enemies, ...w.enemyShots]) if (!Number.isFinite(o.x) || !Number.isFinite(o.y)) throw new Error(`${c}: not a number`);
        w.player.x = 180 + 150 * Math.sin(w.time * 0.7);
        w.player.y = 150 + 90 * Math.sin(w.time * 0.43);
      };
      run(w, 15, check);
      turnTo2(w);
      run(w, 20, check);
      w.mid!.e.hp = 0;
      run(w, 3);
      expect(w.midBeaten, c).toBe(MID_THIRD[c]);
      expect(w.status, c).toBe('cleared');
    }
  });

  it('City: whoever stands still in the middle gets hit in phase 1 (owner, 2026-12-27)', () => {
    const w = fight('city');
    w.player.x = FIELD_W / 2;
    w.player.y = 110;
    expect(run(w, 8, () => w.mid!.phase === 1 && w.enemyShots.some((s) => Math.hypot(s.x - w.player.x, s.y - w.player.y) < s.r + w.player.r * 0.6))).toBe(true);
  });

  it('City: the jaws take room but always leave 45 % of the width, push the cloud, and give way to hits on a bright nut', () => {
    const w = fight('city');
    const m = w.mid!;
    w.player.x = 14;
    run(w, 25, () => {
      const [l, r] = m.x.jaws;
      expect(FIELD_W - l.k - r.k).toBeGreaterThanOrEqual(FIELD_W * 0.45);
      expect(w.player.x).toBeGreaterThan(l.k);
    });
    expect(m.x.jaws[0].k).toBeCloseTo(VICE.most, 0);
    expect(m.x.jaws[0].loaded).toBe(true);
    const hp = m.e.hp;
    hits(w, m.parts[0], Math.ceil((VICE.most - VICE.open) / VICE.push));
    expect(hp - m.e.hp).toBe(Math.round(m.maxHp * VICE.cost));
    // open: the nut is dull and does nothing until the jaw has come in again
    hits(w, m.parts[0], 5);
    expect(hp - m.e.hp).toBe(Math.round(m.maxHp * VICE.cost));
  });

  it('City: the bolts of the second phase are marked a second ahead and leave one height free', () => {
    const w = fight('city');
    turnTo2(w);
    const m = w.mid!;
    let volleys = 0;
    run(w, 14, () => {
      const rows = m.x.jaws.flatMap((j) => j.bolts);
      if (rows.length < 3) return;
      volleys++;
      const ys = [20, ...rows, VICE.bottom].sort((a, b) => a - b);
      expect(Math.max(...ys.slice(1).map((y, i) => y - ys[i]))).toBeGreaterThanOrEqual(VICE.row * 2 - 1);
      expect(w.midFx.filter((f) => f.harmless && f.look === 'line').length).toBeGreaterThanOrEqual(rows.length);
    });
    expect(volleys).toBeGreaterThan(0);
  });

  it('Forest: the row she plucks leaves the gap that was shown, away from the cloud but within reach', () => {
    for (const x of [30, 100, 180, 260, 330]) {
      const w = fight('forest');
      const m = w.mid!;
      w.player.x = x;
      expect(run(w, 8, () => m.mode === 'pluck')).toBe(true);
      const { gap } = m.x;
      expect(Math.abs(gap - x)).toBeGreaterThan(SPIDER.gap + w.player.r);
      expect(Math.abs(gap - x)).toBeLessThanOrEqual(120);
      w.enemyShots = [];
      expect(run(w, 2, () => m.mode === 'sit')).toBe(true);
      const row = w.enemyShots.filter((s) => s.vx === 0 || Math.abs(s.vx) < 1e-6);
      expect(row.length).toBeGreaterThanOrEqual(SPIDER.slots - 5);
      // the cloud fits through the gap, and is hit where it was
      expect(Math.min(...row.map((s) => Math.abs(s.x - gap) - s.r))).toBeGreaterThan(w.player.r + 6);
      expect(Math.min(...row.map((s) => Math.abs(s.x - x) - s.r))).toBeLessThan(w.player.r);
    }
  });

  it('Forest: the knot is a target only after the first pluck; torn, she falls and takes double damage on her back', () => {
    const w = fight('forest');
    const m = w.mid!;
    expect(run(w, 6, () => m.mode === 'pluck')).toBe(true);
    expect(part(w, 'spiderThread')).toHaveLength(0);
    expect(run(w, 3, () => m.mode === 'sit')).toBe(true);
    const [knot] = part(w, 'spiderThread');
    // far from her: the cloud has to choose
    expect(Math.abs(knot.x - m.e.x)).toBeGreaterThan(100);
    const hp = m.e.hp;
    // however fast the cloud fires, a knock counts once per `tap` seconds
    for (let i = 0; i < 20; i++) midHurt(w, knot, 0.01);
    expect(m.x.on!.hit.taps).toBe(SPIDER.taps - 1);
    hits(w, knot, SPIDER.taps - 1);
    expect(knot.hp).toBeLessThanOrEqual(0);
    expect(run(w, 3, () => m.mode === 'back')).toBe(true);
    expect(hp - m.e.hp).toBeGreaterThanOrEqual(Math.round(m.maxHp * SPIDER.fall));
    expect(midHurt(w, m.e, 10)).toBe(20);
    expect(run(w, 5, () => m.mode === 'sit')).toBe(true);
    expect(midHurt(w, m.e, 10)).toBe(10);
  });

  it('Forest: after three plucks she takes a new thread with its knot on the other side', () => {
    const w = fight('forest');
    const m = w.mid!;
    expect(run(w, 6, () => m.mode === 'sit')).toBe(true);
    const first = m.x.on!, side = m.spin;
    expect(run(w, 16, () => m.x.on !== first)).toBe(true);
    expect(m.spin).toBe(-side);
    expect(m.x.threads).toHaveLength(1);
    expect(first.beads.every((b) => b.hp <= 0)).toBe(true);
  });

  it('Forest: she climbs the line that was shown; shaken off she falls, else she lets herself down', () => {
    for (const shake of [true, false]) {
      const w = fight('forest');
      turnTo2(w);
      const m = w.mid!;
      expect(run(w, 8, () => m.mode === 'cast')).toBe(true);
      const shown = { ...m.x.line! };
      expect(shown.x1).toBeCloseTo(w.player.x);
      w.player.x = 320;
      let t = 0;
      expect(run(w, 4, () => {
        if (m.mode === 'cast') t += DT;
        return m.mode === 'hang';
      })).toBe(true);
      expect(t).toBeGreaterThan(SPIDER.cast * 0.9);
      const k = (m.e.y - shown.y0) / (shown.y1 - shown.y0);
      expect(m.e.x).toBeCloseTo(shown.x0 + (shown.x1 - shown.x0) * k, 0);
      const hp = m.e.hp;
      if (shake) hits(w, m.e, SPIDER.shakes);
      const modes = new Set<string>();
      run(w, 5, () => {
        modes.add(m.mode);
        return m.mode === 'walk';
      });
      expect(modes.has('back')).toBe(shake);
      expect(hp - m.e.hp > m.maxHp * SPIDER.fall * 0.9).toBe(shake);
      expect(m.x.line).toBeNull();
    }
  });

  it('Forest: the end of phase 1 only drops her, without free seconds on her back', () => {
    const w = fight('forest');
    turnTo2(w);
    const hp = w.mid!.e.hp;
    let back = false;
    run(w, 1.6, () => {
      back ||= w.mid!.mode === 'back';
    });
    expect(back).toBe(false);
    expect(w.mid!.e.hp).toBe(hp);
  });

  it('Forest: the web has a slit wide enough to pass, its strands hurt, and knots shot away open it', () => {
    const w = fight('forest');
    turnTo2(w);
    const m = w.mid!;
    expect(run(w, 40, () => !!m.x.web && m.x.web.k >= 1)).toBe(true);
    expect(m.mode).toBe('walk');
    expect(Math.abs(m.x.web!.x + m.x.web!.slit - w.player.x)).toBeGreaterThan(60);
    const web = m.x.web!;
    for (const [a, b] of strands(web)) expect((a.dx - web.slit) * (b.dx - web.slit)).toBeGreaterThan(0);
    for (const n of web.knots) expect(Math.abs(n.dx - web.slit)).toBeGreaterThanOrEqual(SPIDER.slit);
    // through the slit nothing touches the cloud, from above the web to below it
    const clear = (x: number) => {
      w.enemyShots = [];
      w.midFx = [];
      m.cd = [9, 9, 9];
      let hit = false;
      for (let y = web.y - 190; y < web.y + 190; y += 6) {
        w.player.x = x;
        w.player.y = y;
        w.invulnerable = 0;
        w.fireCooldown = 9;
        const at = web.y;
        step(w, 1e-6, still);
        web.y = at;
        if (w.status !== 'playing') {
          hit = true;
          w.status = 'playing';
        }
      }
      return !hit;
    };
    m.e.x = m.e.baseX = 330;
    expect(clear(web.x + web.slit)).toBe(true);
    expect(clear(web.x + web.slit + (web.slit > 0 ? -75 : 75))).toBe(false);
    const before = strands(web).length;
    hits(w, web.knots[0].e, SPIDER.knot);
    expect(web.knots[0].e.hp).toBeLessThanOrEqual(0);
    expect(strands(web).length).toBeLessThan(before);
  });

  it('Mountains: every blast has its echo, mirrored, however often the bell is hit', () => {
    const w = fight('mountains');
    const m = w.mid!;
    let echoes = 0;
    for (let blast = 1; blast <= 4; blast++) {
      expect(run(w, 6, () => {
        hits(w, m.parts[0], 1);
        return m.count === blast;
      })).toBe(true);
      echoes += m.x.echoes.length;
    }
    expect(echoes).toBe(4);
    const o = m.x.echoes[0], wall = echoFrom(o);
    expect(HORN.walls).toContain(wall.y);
    w.enemyShots = [];
    m.cd[0] = 99;
    expect(run(w, 4, () => m.x.echoes.length === 0)).toBe(true);
    const back = w.enemyShots.filter((s) => Math.hypot(s.x - wall.x, s.y - wall.y) < 12);
    expect(back).toHaveLength(o.slots.length);
    const want = slotAngles(o.a, o.slots, true).map((v) => Math.cos(v)).sort();
    back.map((s) => s.vx / Math.hypot(s.vx, s.vy)).sort().forEach((v, i) => expect(v).toBeCloseTo(want[i], 5));
    expect(m.x.waves).toHaveLength(1);
  });

  it('Mountains: the sound wave hits who stands still, and misses who leaves its line in time', () => {
    for (const leave of [false, true]) {
      const w = fight('mountains');
      const m = w.mid!;
      w.player.x = 180;
      w.player.y = 100;
      expect(run(w, 6, () => m.x.waves.length > 0)).toBe(true);
      // the line stood still before the wave left, so moving away now is in time
      if (leave) w.player.y = 160;
      m.cd[0] = 99;
      let hit = false;
      run(w, 3, () => {
        w.enemyShots = [];
        hit ||= thirdHits(w, (x, y, r) => Math.hypot(x - w.player.x, y - w.player.y) < r + w.player.r);
      });
      expect(hit).toBe(!leave);
    }
  });

  it('Mountains: the wave lured into the bell chokes the horn; its brass protects it otherwise', () => {
    for (const lure of [true, false]) {
      const w = fight('mountains');
      const m = w.mid!;
      const b = bellAt(m);
      expect(midHurt(w, m.e, 100)).toBeCloseTo(100 * HORN.through);
      expect(run(w, 6, () => {
        const o = m.x.echoes[0];
        if (o) {
          // half way between the wall and the bell, or up at the top
          const f = echoFrom(o);
          w.player.x = lure ? (f.x + b.x) / 2 : 120;
          w.player.y = lure ? (f.y + b.y) / 2 : 60;
        }
        return !!o && o.t < HORN.lock;
      })).toBe(true);
      expect(m.x.echoes[0].hit).toBe(lure);
      m.cd[0] = 99;
      const hp = m.e.hp;
      expect(run(w, 5, () => m.mode === 'stun')).toBe(lure);
      expect(hp - m.e.hp).toBe(lure ? Math.round(m.maxHp * HORN.choke) : 0);
      if (!lure) continue;
      expect(midHurt(w, m.e, 100)).toBe(200);
      // silent meanwhile, then it blows again
      const n = m.count;
      m.cd[0] = 0;
      expect(run(w, HORN.stun - 0.2, () => m.count > n)).toBe(false);
      expect(run(w, 3, () => m.count > n)).toBe(true);
    }
  });

  it('Mountains: the line does not turn green for a wave that would reach a horn still stunned', () => {
    const w = fight('mountains');
    const m = w.mid!;
    expect(run(w, 6, () => m.x.echoes.length > 0 && m.x.echoes[0].t < HORN.show)).toBe(true);
    const f = echoFrom(m.x.echoes[0]), b = bellAt(m);
    w.player.x = (f.x + b.x) / 2;
    w.player.y = (f.y + b.y) / 2;
    quiet(w);
    expect(m.x.echoes[0].hit).toBe(true);
    m.mode = 'stun';
    m.modeT = 9;
    quiet(w);
    expect(m.x.echoes[0].hit).toBe(false);
  });

  it('Mountains: in the second phase, too, only the right wall answers, once per blast (owner, 2026-12-28)', () => {
    const w = fight('mountains');
    turnTo2(w);
    const m = w.mid!;
    for (let blast = 0; blast < 4; blast++) {
      const n = m.count;
      expect(run(w, 6, () => m.count > n)).toBe(true);
      expect(m.x.echoes).toHaveLength(1);
      expect(echoFrom(m.x.echoes[0]).x).toBeGreaterThan(300);
    }
  });

  it('Mountains: every third blast of the second phase sends an avalanche down four marked lanes of six', () => {
    const w = fight('mountains');
    turnTo2(w);
    const lanes = () => w.midFx.filter((f) => f.snow);
    expect(run(w, 16, () => lanes().length > 0)).toBe(true);
    const xs = lanes().map((f) => f.x0);
    expect(new Set(xs).size).toBe(4);
    w.enemyShots = [];
    expect(run(w, 2, () => w.enemyShots.some((s) => s.vy > 100 && s.y < 40))).toBe(true);
    for (const s of w.enemyShots.filter((o) => o.vy > 100 && o.y < 40)) expect(Math.min(...xs.map((x) => Math.abs(x - s.x)))).toBeLessThan(10);
  });

  it('Ocean: the can takes most of a hit; broken, the crab runs for a house, and without one keeps running', () => {
    const w = fight('ocean');
    const m = w.mid!;
    run(w, 2);
    expect(midHurt(w, m.e, 10)).toBeCloseTo(10 * CRAB.through);
    hits(w, m.e, CRAB.can);
    expect(m.x.shell).toBeLessThanOrEqual(0);
    expect(midHurt(w, m.e, 10)).toBe(20);
    // its houses shot away: nothing to move into
    for (const h of part(w, 'crabHouse')) h.hp = 0;
    m.cd[1] = 99;
    run(w, 4);
    expect(m.x.shell).toBeLessThanOrEqual(0);
    m.cd[1] = 0;
    expect(run(w, 8, () => m.x.shell > 0)).toBe(true);
    expect([0, 1]).toContain(m.x.house);
    turnTo2(w);
    expect(m.x.house).toBe(2);
    expect(run(w, 8, () => w.midFx.some((f) => f.look === 'oil' && f.tele > CRAB.film[0] - 0.05))).toBe(true);
  });

  it('Ocean: however fast the cloud fires, a can holds at least 1.6 s and the barrel 2.8 s (0.13.2)', () => {
    const w = fight('ocean');
    const m = w.mid!;
    run(w, 2);
    const holds = () => {
      const t0 = w.time;
      for (let i = 0; i < 600 && m.x.shell > 0; i++) {
        midHurt(w, m.e, 0.01);
        w.time += 1 / 60;
      }
      return w.time - t0;
    };
    m.x.shell = CRAB.can;
    m.e.tapAt = undefined;
    expect(holds()).toBeGreaterThan(CRAB.tap * (CRAB.can - 1) - 0.05);
    m.x.shell = CRAB.barrel;
    m.e.tapAt = undefined;
    expect(holds()).toBeGreaterThan(2.75);
  });

  it('Mine: a cage that is hit sinks, the other rises; at the stop the tower takes damage and stands still', () => {
    const w = fight('mine');
    const m = w.mid!;
    m.x.tilt = 0;
    const [l, r] = m.parts;
    hits(w, l, 4);
    quiet(w);
    expect(l.y).toBeGreaterThan(TOWER.mid);
    expect(r.y).toBeLessThan(TOWER.mid);
    expect(l.y).toBeCloseTo(cageY(m.x.tilt, -1));
    const hp = m.e.hp;
    hits(w, l, 14);
    quiet(w);
    expect(hp - m.e.hp).toBe(Math.round(m.maxHp * TOWER.cost));
    expect(m.mode).toBe('stun');
    w.enemyShots = [];
    run(w, TOWER.stun * 0.8);
    expect(w.enemyShots).toHaveLength(0);
  });

  it('Night: the snake keeps to its marked cells, grows by lamps, and bites itself only near the cloud or boxed in', () => {
    const w = fight('night');
    const m = w.mid!;
    let head = { ...m.x.cells[0] }, plan = [...m.x.plan];
    let steps = 0;
    run(w, 12, () => {
      const now = m.x.cells[0];
      if (now.c !== head.c || now.r !== head.r) {
        expect(now).toEqual(plan[0]);
        steps++;
      }
      head = { ...now };
      plan = [...m.x.plan];
    });
    expect(steps).toBeGreaterThan(20);
    // a lamp right on its way
    const len = m.x.len;
    m.cd[1] = 0;
    quiet(w);
    const [lampPart] = part(w, 'snakeLamp');
    Object.assign(lampPart, cellAt(m.x.plan[0]));
    run(w, 1, () => m.x.len > len);
    expect(m.x.len).toBe(Math.min(SNAKE.most, len + 2));
    // lured into its own body
    m.x.cells = [[4, 4], [4, 5], [5, 5], [5, 4], [5, 3], [4, 3], [3, 3]].map(([c, r]) => ({ c, r }));
    m.x.plan = [{ c: 5, r: 4 }, { c: 6, r: 4 }];
    m.x.len = 7;
    m.mode = 'idle';
    const hp = m.e.hp;
    expect(run(w, 1, () => m.mode === 'dizzy')).toBe(true);
    expect(hp - m.e.hp).toBe(Math.round(m.maxHp * SNAKE.cost));
    expect(m.x.len).toBe(SNAKE.after);
  });

  it('Night: the snake holds its fire close to the cloud, and in phase 2 it can still be lured (owner, 2026-12-29)', () => {
    const w = fight('night');
    const m = w.mid!;
    const at = (y: number) => {
      m.mode = 'idle';
      m.x.cells = [[4, 4], [4, 5], [5, 5], [5, 4], [5, 3], [4, 3], [3, 3]].map(([c, r]) => ({ c, r }));
      m.x.plan = [];
      m.x.go = 0;
      m.cd = [0, 9, 9];
      w.enemyShots = [];
      const head = cellAt({ c: 4, r: 4 });
      Object.assign(w.player, { x: head.x, y: head.y - y });
      step(w, 1 / 60, { dx: 0, dy: 0 });
      return w.enemyShots.length;
    };
    expect(at(SNAKE.hold - 10)).toBe(0);
    expect(at(SNAKE.hold + 10)).toBe(3);
    // the pause of its links no longer keeps it careful: the way through its body is the short one to the cloud
    m.phase = 2;
    m.x.wary = 0;
    const target = cellAt({ c: 6, r: 4 });
    const lured = () => {
      m.mode = 'idle';
      m.x.cells = [[4, 4], [3, 4], [3, 3], [4, 3], [5, 3], [5, 4], [5, 5]].map(([c, r]) => ({ c, r }));
      m.x.len = 7;
      m.x.plan = [{ c: 4, r: 4 }];
      m.x.go = 0.999;
      m.cd = [9, 9, 9];
      for (const l of part(w, 'snakeLamp')) l.hp = 0;
      Object.assign(w.player, target);
      step(w, 1 / 60, { dx: 0, dy: 0 });
      return m.x.plan[0];
    };
    expect(lured()).toEqual({ c: 5, r: 4 });
    m.x.wary = SNAKE.wary;
    expect(lured()).not.toEqual({ c: 5, r: 4 });
  });

  it('Night: a lamp put out feeds nobody and lights a star', () => {
    const w = fight('night');
    const m = w.mid!;
    expect(run(w, 6, () => part(w, 'snakeLamp').length > 0)).toBe(true);
    const [l] = part(w, 'snakeLamp');
    hits(w, l, SNAKE.taps);
    expect(l.hp).toBeLessThanOrEqual(0);
    expect(m.stars).toBe(1);
  });

  it('Prairie: a watered seed grows into a flower that catches enemy shots, a dry one into a thistle', () => {
    const w = fight('prairie');
    const m = w.mid!;
    expect(run(w, 5, () => part(w, 'seedling').length > 0)).toBe(true);
    hits(w, part(w, 'seedling')[0], SEED.taps);
    expect(m.x.blooms).toHaveLength(1);
    const b = m.x.blooms[0];
    run(w, SEED.grow + 0.1);
    w.enemyShots = [{ x: b.x, y: b.y + 40, vx: 0, vy: -120, r: 5 }, { x: b.x > 180 ? 20 : 340, y: b.y + 40, vx: 0, vy: -120, r: 5 }];
    m.cd[0] = 9;
    for (const t of part(w, 'thistle')) t.fireCd = 9;
    run(w, 0.4);
    expect(w.enemyShots).toHaveLength(1);
    expect(run(w, 8, () => part(w, 'thistle').length > 0)).toBe(true);
  });

  it('Prairie: weedkiller falls only inside the strip that was marked, and flowers in it wilt', () => {
    const w = fight('prairie');
    turnTo2(w);
    const m = w.mid!;
    expect(run(w, 8, () => !!m.x.spray)).toBe(true);
    const x = m.x.spray!.x;
    m.x.blooms = [{ x, y: 340, grow: 1, t: 6, wilt: false }];
    let drops = 0;
    run(w, SEED.warn + SEED.spray, () => {
      for (const s of w.enemyShots) if (s.poison) {
        drops++;
        expect(Math.abs(s.x - x)).toBeLessThan(SEED.strip);
      }
    });
    expect(drops).toBeGreaterThan(0);
    expect(m.x.blooms.filter((b) => b.x === x && !b.wilt)).toHaveLength(0);
  });
});
