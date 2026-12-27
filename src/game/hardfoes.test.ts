import { describe, expect, it } from 'vitest';
import { CAMPAIGNS, type CampaignId } from './campaigns';
import { ENEMY_DEFS, HARD_FOES, type EnemyKind } from './enemies';
import { FIELD_H, FIELD_W, GROUND_Y } from './field';
import { AMPEL, BLOWER, BRAMBLE, DEVIL, FIREWORKS, LOCUSTS, MINECART, MOTION, RIME, SEA_MINE, SPONGE, THUMPER, TINDER, bugsLeft, ghost, mirrorAngle, quakeGap } from './hardfoes';
import { rushFactors, tourFactors } from './modes';
import { createWorld, makeEnemy, step, type Enemy, type World } from './sim';
import { SECTION_COUNT, buildSection } from './waves';

const DT = 1 / 60;
const still = { dx: 0, dy: 0 };

/** An empty wave of `campaign` on "Schwer" whose cloud does not fire; it cannot be hit unless a test says so. */
function world(campaign: CampaignId = 'city'): World {
  const w = createWorld([], {}, 0, 3, 0, 'rainCloud', campaign, 0, true);
  w.length = Infinity;
  w.fireCooldown = 1e9;
  w.invulnerable = 1e9;
  w.rand = () => 0.5;
  return w;
}
/** A hard-only enemy in place (ground objects on the ground, the rest where asked), its rise skipped. */
function put(w: World, kind: EnemyKind, x = 180, y?: number): Enemy {
  const def = ENEMY_DEFS[kind];
  const e = makeEnemy(kind, x, y ?? (def.ground ? GROUND_Y - def.r - 6 : 400));
  w.enemies.push(e);
  return e;
}
function run(w: World, secs: number, input = still, each?: () => void): void {
  for (let t = 0; t < secs - 1e-9; t += DT) {
    step(w, DT, input);
    w.fireCooldown = Math.max(w.fireCooldown, 0.5);
    each?.();
  }
}
const drop = (w: World, x: number, y: number, extra = {}) => w.shots.push({ x, y, vx: 0, vy: 400, r: 4, dmg: 10, pierce: 0, hit: new Set(), ...extra });

describe('hard-only enemies (plan 15)', () => {
  it('come only on "Schwer": A from wave 2, B from wave 4, and in the world tour from its second lap, never in the rush', () => {
    for (const c of CAMPAIGNS) {
      const [a, b] = HARD_FOES[c];
      for (let n = 1; n <= SECTION_COUNT; n++) {
        expect(buildSection(n, c).some((s) => ENEMY_DEFS[s.kind].hard), `${c} ${n}`).toBe(false);
        const kinds = buildSection(n, c, true).filter((s) => ENEMY_DEFS[s.kind].hard).map((s) => s.kind);
        expect(kinds.filter((k) => k === a).length, `${c} ${n}`).toBe(n === 1 ? 0 : n === 5 ? 2 : 1);
        expect(kinds.filter((k) => k === b).length, `${c} ${n}`).toBe(n >= 4 ? 1 : 0);
      }
    }
    // the tour: from world 4 of lap 1 on (owner, 2026-12-27)
    expect(tourFactors(2, 1).extras).toBe(false);
    expect(tourFactors(3, 1).extras).toBe(true);
    expect(tourFactors(0, 2).extras).toBe(true);
    expect(rushFactors(3, 2).extras).toBe(false);
  });

  it('drop no coins and are never pushed by the cloud\'s weapons', () => {
    for (const k of Object.keys(ENEMY_DEFS) as EnemyKind[]) if (ENEMY_DEFS[k].hard) expect(ENEMY_DEFS[k].elite, k).toBeFalsy();
    const w = world('mine');
    const box = put(w, 'minecart', 130, 440);
    w.special.active = 5;
    w.avatar = 'gustCloud';
    run(w, 1);
    expect(box.y).toBeCloseTo(440);
    expect(w.coinDrops).toHaveLength(0);
  });

  it('every wave with them still ends: what stays (ground objects, mines, the switch box) leaves on its own', () => {
    for (const c of CAMPAIGNS) {
      const w = createWorld(buildSection(5, c, true), {}, 0, 5, 0, 'rainCloud', c, 0, true);
      w.invulnerable = 1e9;
      w.fireCooldown = 1e9;
      const seen = new Set<EnemyKind>();
      // without a shot fired the yeti's frozen crowd takes about 125 s to drift out
      for (let i = 0; i < 150 / DT && w.status === 'playing'; i++) {
        step(w, DT, still);
        w.fireCooldown = 1e9;
        for (const e of w.enemies) if (ENEMY_DEFS[e.kind].hard) seen.add(e.kind);
      }
      expect(w.status, c).toBe('cleared');
      expect([...seen].sort(), c).toEqual(expect.arrayContaining([...HARD_FOES[c]].sort()));
    }
  // plays every wave with a hard-only enemy to its end: about 4 s alone, more on a busy runner than the default 5 s
  }, 30000);

  it('smog light: red stops every enemy shot, green lets them fly on 20 % faster', () => {
    const w = world('city');
    put(w, 'smogAmpel', 90);
    w.enemyShots.push({ x: 300, y: 300, vx: 0, vy: -50, r: 4 });
    run(w, AMPEL.green + AMPEL.amber + 0.1);
    expect(w.foes.light).toBe('red');
    const y = w.enemyShots[0].y;
    run(w, 1);
    expect(w.enemyShots[0].y).toBe(y);
    run(w, AMPEL.red);
    expect(w.foes.light).toBe('green');
    expect(w.enemyShots[0].vy).toBeCloseTo(-50 * AMPEL.boost);
  });

  it('leaf blower: aims its cone at the cloud, then blows it away along the cone', () => {
    const w = world('city');
    put(w, 'leafBlower', 180, BLOWER.y + 2);
    w.player.y = 200;
    run(w, 0.2 + BLOWER.at[0] + 0.5);
    expect(w.player.y).toBe(200);
    run(w, BLOWER.aim);
    expect(w.player.y).toBeLessThan(200 - BLOWER.push * 0.4);
  });

  it('bramble: a vine grows towards the cloud, swallows drops, hits the cloud; the root gone, it withers', () => {
    const w = world('forest');
    const root = put(w, 'bramble', 120);
    w.player.x = 200;
    w.player.y = 100;
    run(w, BRAMBLE.first + BRAMBLE.tele + 3);
    const v = w.foes.vines[0];
    expect(v.grown).toBeCloseTo(v.len);
    const tip = v.pts[v.pts.length - 1];
    expect(tip[1]).toBeCloseTo(BRAMBLE.top);
    expect(tip[0]).toBeCloseTo(200);
    const mid = v.pts[10];
    drop(w, mid[0], mid[1] - 3);
    step(w, DT, still);
    expect(w.shots).toHaveLength(0);
    // the cloud flies into it
    w.invulnerable = 0;
    w.player.x = tip[0];
    w.player.y = tip[1] + 2;
    step(w, DT, still);
    expect(w.status).toBe('dead');
    const w2 = world('forest');
    const r2 = put(w2, 'bramble', 120);
    run(w2, BRAMBLE.first + BRAMBLE.tele + 1);
    expect(w2.foes.vines).toHaveLength(1);
    r2.hp = 0;
    run(w2, BRAMBLE.wither + 0.1);
    expect(w2.foes.vines).toHaveLength(0);
    expect(root.hp).toBeGreaterThan(0);
  });

  it('tinder fungus: sets the nearest bud on fire, which shoots flames until three hits douse it', () => {
    const w = world('forest');
    put(w, 'tinder', 120, 500);
    const bud = put(w, 'bud', 200, 450);
    run(w, TINDER.first + TINDER.tele + 0.1, still, () => { bud.y = 450; });
    expect(bud.burn).toBeTruthy();
    const shots = w.enemyShots.length;
    run(w, 1.2, still, () => { bud.y = 450; });
    expect(w.enemyShots.length).toBeGreaterThan(shots);
    const hp = bud.hp;
    for (let i = 0; i < TINDER.douse; i++) {
      drop(w, bud.x, bud.y - bud.r - 2);
      step(w, DT, still);
      bud.y = 450;
    }
    expect(bud.burn).toBeUndefined();
    expect(bud.hp).toBe(hp);
  });

  it('ice mirror: a drop on the mirror face comes back as a shot, the back and hail take damage', () => {
    const w = world('mountains');
    const m = put(w, 'iceMirror', 180, 400);
    // turn the face straight up
    m.phase = -Math.PI / 2;
    m.age = 0;
    const hp = m.hp;
    drop(w, m.x, m.y - m.r - 3);
    step(w, DT, still);
    expect(m.hp).toBe(hp);
    expect(w.enemyShots.some((s) => s.from === 'iceMirror' && s.vy < 0)).toBe(true);
    drop(w, m.x, m.y - m.r - 3, { kind: 'hail' });
    step(w, DT, still);
    expect(m.hp).toBeLessThan(hp);
    expect(Math.abs(mirrorAngle(m) + Math.PI / 2)).toBeLessThan(0.1);
  });

  it('rime ghost: leaves frost on which the cloud glides; gone, the frost thaws', () => {
    const w = world('mountains');
    const g = put(w, 'rime', 180, 300);
    run(w, 1);
    expect(w.foes.frost.length).toBeGreaterThan(3);
    const p = w.foes.frost[w.foes.frost.length - 1];
    w.player.x = p.x;
    w.player.y = p.y;
    step(w, DT, still);
    expect(w.foes.ice).toBe(true);
    // a hard move to the right: on frost the cloud only gets going slowly
    const x0 = w.player.x;
    step(w, DT, { dx: 3, dy: 0 });
    expect(w.player.x - x0).toBeLessThan(3 * w.stats.move);
    g.hp = 0;
    run(w, RIME.thaw + 0.1);
    expect(w.foes.frost).toHaveLength(0);
  });

  it('sponge: drops fill it and it grows; full, it bursts into a ring of one shot per two drops (not a kill)', () => {
    const w = world('ocean');
    const s = put(w, 'sponge', 180, SPONGE.y);
    s.hp = 1e6;
    const score = w.score;
    for (let i = 0; i < SPONGE.full; i++) {
      drop(w, s.x, s.y - s.r - 3);
      step(w, DT, still);
    }
    step(w, DT, still);
    expect(s.hp).toBe(0);
    expect(w.enemyShots.filter((e) => e.from === 'sponge')).toHaveLength(SPONGE.full / 2);
    expect(w.score).toBe(score);
    expect(w.kills).toBe(0);
  });

  it('sea mine: the cloud coming close sets it off after a blink; the oil slick swallows drops', () => {
    const w = world('ocean');
    const m = put(w, 'seaMine', 180, 320);
    w.player.y = 80;
    run(w, 2);
    expect(m.hp).toBeGreaterThan(0);
    w.player.y = 320 - SEA_MINE.reach + 10;
    run(w, SEA_MINE.blink - 0.1);
    expect(m.hp).toBeGreaterThan(0);
    run(w, 0.2);
    expect(m.hp).toBe(0);
    expect(w.enemyShots.filter((s) => s.from === 'seaMine')).toHaveLength(SEA_MINE.shots);
    expect(w.foes.oil).toHaveLength(1);
    drop(w, 180, 316);
    step(w, DT, still);
    expect(w.shots).toHaveLength(0);
  });

  it('thumper: a quake ring with a gap crosses the field; it hits the cloud only outside the gap', () => {
    const hit = (atGap: boolean) => {
      const w = world('mine');
      const t = put(w, 'thumper', 180);
      run(w, THUMPER.first + THUMPER.tele + 0.05);
      expect(w.foes.quakes).toHaveLength(1);
      const q = w.foes.quakes[0];
      const a = atGap ? q.gap : q.gap + Math.PI / 3;
      const d = 300;
      w.player.x = t.x + Math.cos(a) * d;
      w.player.y = t.y + Math.sin(a) * d;
      w.invulnerable = 0;
      run(w, d / THUMPER.speed + 0.2, still, () => { w.player.x = t.x + Math.cos(a) * d; w.player.y = t.y + Math.sin(a) * d; });
      return w.status === 'dead';
    };
    expect(hit(false)).toBe(true);
    expect(hit(true)).toBe(false);
  });

  it('thumper: the gap opens inside the field at the cloud\'s height, at least 100 px wide, and changes sides', () => {
    for (const tx of [40, 180, 320]) {
      for (const cy of [80, 200, 320]) {
        const sides = [0, 1].map((n) => {
          const { gap, half } = quakeGap(tx, 500, cy, n);
          // where the gap's edges cross the cloud's height
          const at = (a: number) => tx + ((cy - 500) / Math.sin(a)) * Math.cos(a);
          const [l, r] = [at(gap - half), at(gap + half)].sort((p, q) => p - q);
          expect(l).toBeGreaterThan(40);
          expect(r).toBeLessThan(FIELD_W - 40);
          expect(r - l).toBeGreaterThan(100);
          return (l + r) / 2;
        });
        expect(sides[0]).toBeLessThan(FIELD_W / 2);
        expect(sides[1]).toBeGreaterThan(FIELD_W / 2);
      }
    }
  });

  it('minecart: a branch lights up, the cart races along it; the switch box gone, the rails go too', () => {
    const w = world('mine');
    const box = put(w, 'minecart', 130, 440);
    step(w, DT, still);
    expect(w.foes.rails).toBeTruthy();
    run(w, MINECART.first + MINECART.tele + 0.1);
    expect(w.foes.rails!.cart).toBeTruthy();
    box.hp = 0;
    run(w, 0.5);
    expect(w.foes.rails).toBeNull();
  });

  it('fireworks: marks the cloud\'s height, three rockets burst there into sparks flying sideways', () => {
    const w = world('night');
    put(w, 'fireworks', 180);
    w.player.y = 150;
    run(w, FIREWORKS.first + FIREWORKS.tele + 0.05);
    expect(w.enemies.filter((e) => e.kind === 'rocket')).toHaveLength(3);
    run(w, 2);
    const sparks = w.enemyShots.filter((s) => s.from === 'rocket');
    expect(sparks.length).toBeGreaterThan(0);
    expect(sparks.every((s) => Math.abs(s.vy) < 1e-6 && Math.abs(s.y - 150) < 1)).toBe(true);
  });

  it('motion lamp: flying fast in its cone switches it on, everyone sees the cloud and it fires a line', () => {
    const lit = (fast: boolean) => {
      const w = world('night');
      const l = put(w, 'motionLamp', 180);
      w.player.x = 150;
      w.player.y = 200;
      let dir = 1;
      run(w, 0.6, still, () => {
        if (w.player.x > 200) dir = -1;
        if (w.player.x < 160) dir = 1;
      });
      for (let i = 0; i < 0.6 / DT; i++) {
        if (w.player.x > 200) dir = -1;
        if (w.player.x < 160) dir = 1;
        step(w, DT, { dx: (dir * (fast ? 200 : 60) * DT) / w.stats.move, dy: 0 });
      }
      run(w, MOTION.delay + 0.3);
      return { seen: l.foe!.ph !== 'idle', shots: w.enemyShots.filter((s) => s.from === 'motionLamp').length };
    };
    expect(lit(true)).toEqual({ seen: true, shots: MOTION.shots });
    expect(lit(false)).toEqual({ seen: false, shots: 0 });
  });

  it('locusts: head for where the cloud was 1.2 s ago and get fewer with every hit', () => {
    const w = world('prairie');
    const s = put(w, 'locusts', 180, 500);
    w.player.x = 60;
    w.player.y = 100;
    run(w, 0.5);
    w.player.x = 300;
    run(w, 0.5);
    expect(ghost(w).x).toBe(60);
    expect(bugsLeft(s)).toBe(LOCUSTS.bugs);
    s.hp = s.foe!.hp0! / 2;
    expect(bugsLeft(s)).toBe(8);
  });

  it('dust devil: catches enemy shots, spins them round and flings them at the cloud', () => {
    const w = world('prairie');
    const d = put(w, 'dustDevil', 180, DEVIL.y);
    step(w, DT, still);
    for (let i = 0; i < 3; i++) w.enemyShots.push({ x: d.x + 20, y: d.y + i * 5, vx: 0, vy: -1, r: 4 });
    step(w, DT, still);
    expect(w.enemyShots.filter((s) => s.hold === d)).toHaveLength(3);
    run(w, DEVIL.hold + DEVIL.glow + 0.1);
    const out = w.enemyShots.filter((s) => !s.hold);
    expect(out).toHaveLength(3);
    // all fly towards the cloud (up the field)
    expect(out.every((s) => s.vy < 0)).toBe(true);
    expect(FIELD_H).toBeGreaterThan(0);
  });
});

describe('hard-only enemies in the texts (plan 15)', () => {
  it('the loading screen names them on "Schwer", the guide in a section of their own', async () => {
    const { sectionKinds, campaignRoster } = await import('./tips');
    for (const c of CAMPAIGNS) {
      expect(sectionKinds(c, 4).some((k) => ENEMY_DEFS[k].hard)).toBe(false);
      expect(sectionKinds(c, 4, true)).toEqual(expect.arrayContaining(HARD_FOES[c]));
      expect(sectionKinds(c, 5, true)).not.toContain('rocket');
      expect(campaignRoster(c).hard).toEqual(HARD_FOES[c]);
      expect(campaignRoster(c).foes.some((k) => ENEMY_DEFS[k].hard)).toBe(false);
    }
  });
});
