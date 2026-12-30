import { describe, expect, it } from 'vitest';
import type { AvatarId } from './save';
import { CLOSE_CALL, type Levels } from './cards';
import {
  activateSpecial, CLOUD_BANK, createWorld, hurt, LOW_PRESSURE, PROMINENCE, step, steadyBurst, STEADY_RAIN,
  type Enemy, type Shot, type World,
} from './sim';

const idle = { dx: 0, dy: 0 };
const DT = 1 / 60;

function quiet(levels: Levels, avatar: AvatarId): World {
  const w = createWorld([], levels, 0, 1, 0, avatar);
  w.fireCooldown = 1e9;
  w.rand = () => 0.99;
  w.invulnerable = 1e9;
  w.length = Infinity;
  return w;
}
function enemy(w: World, x: number, y: number, hp = 1e6, r = 17): Enemy {
  const e: Enemy = { kind: 'smogPuff', x, y, baseX: x, hp, r, age: 0, phase: 0, fireCd: 1e9, stun: 1e9 };
  w.enemies.push(e);
  return e;
}
function foeShot(w: World, x: number, y: number): Shot {
  const s: Shot = { x, y, vx: 0, vy: 0, r: 5, from: 'exhaustDrone' };
  w.enemyShots.push(s);
  return s;
}
const run = (w: World, time: number, each?: () => void) => {
  for (let t = 0; t < time; t += DT) {
    step(w, DT, idle);
    each?.();
  }
};
/** A shot of the player that hits at once. */
const shoot = (w: World, e: Enemy, shot: Partial<Shot>): Shot => {
  const s: Shot = { x: e.x, y: e.y, vx: 0, vy: 1, r: 5, dmg: 10, pierce: 0, hit: new Set(), ...shot };
  w.shots.push(s);
  step(w, DT, idle);
  return s;
};
/** A shot that just misses the cloud. */
const miss = (w: World) => foeShot(w, w.player.x + w.player.r + CLOSE_CALL.reach, w.player.y);

describe('synergies with a risk card (plan 25 §5)', () => {
  it('Steady Rain: a cloudburst for one second in twelve, only with the card', () => {
    const share = (levels: Levels) => {
      const w = quiet(levels, 'rainCloud');
      let on = 0;
      run(w, STEADY_RAIN.every, () => (on += steadyBurst(w) ? DT : 0));
      return on;
    };
    expect(share({ endlessRain: 1 })).toBeCloseTo(STEADY_RAIN.time, 1);
    expect(share({})).toBe(0);
  });

  const blast = (avatar: AvatarId, levels: Levels, dx: number, shot?: Partial<Shot>) => {
    const w = quiet(levels, avatar);
    const e = enemy(w, 180, 300, 1);
    const next = enemy(w, 180 + dx, 300);
    if (shot) shoot(w, e, shot);
    else {
      hurt(w, e, 10, false, false);
      step(w, DT, idle);
    }
    return { w, next, lost: 1e6 - next.hp };
  };

  it('Heat Thunder: an explosion throws a spark beyond its own reach', () => {
    expect(blast('thundercell', { heatStorm: 1 }, 76).lost).toBeGreaterThan(0);
    expect(blast('rainCloud', { heatStorm: 1 }, 76).lost).toBe(0);
  });

  it('Acid Vapour: an explosion corrodes what it hits', () => {
    expect(blast('acidCloud', { heatStorm: 1 }, 65).next.rot).toBeGreaterThan(blast('acidCloud', {}, 65).next.rot ?? 0);
  });

  it('Thermite: only a coloured drop makes the explosion larger', () => {
    const lost = (rust: number) => blast('rustCloud', { heatStorm: 1 }, 90, { rust }).lost;
    expect(lost(2)).toBeGreaterThan(0);
    expect(lost(0)).toBe(0);
  });

  it('Play of Colours: a near miss sends a light that reaches the nearest enemy', () => {
    const lost = (avatar: AvatarId) => {
      const w = quiet({ closeCall: 1 }, avatar);
      const e = enemy(w, 320, 500);
      miss(w);
      let light = false;
      run(w, 1.4, () => (light ||= w.shots.some((s) => s.src === 'colourPlay')));
      return light && e.hp < 1e6;
    };
    expect(lost('rainbowCloud')).toBe(true);
    expect(lost('rainCloud')).toBe(false);
  });

  it('Rockfall: a stone passes one enemy more, but only nearby and only once', () => {
    const passes = (dy: number) => {
      const w = quiet({ lowPass: 1 }, 'hailCloud');
      return shoot(w, enemy(w, w.player.x, w.player.y + dy), { kind: 'hail' });
    };
    expect(passes(80).r).toBeGreaterThan(0);
    expect(passes(80).pierce).toBe(0);
    expect(passes(450).r).toBeLessThan(0);
  });

  it('Suction Spout: the waterspout swallows small shots, not a boss\'s', () => {
    const w = quiet({ overvoltage: 1 }, 'swirlCloud');
    w.special.charge = 1;
    activateSpecial(w);
    const small = foeShot(w, w.player.x, w.player.y + 200);
    const boss = foeShot(w, w.player.x + 10, w.player.y + 200);
    delete boss.from;
    step(w, DT, idle);
    expect([small.r, boss.r]).toEqual([-1, 5]);
  });

  it('Ground Gust: who is hit nearby aims badly for a second', () => {
    const wild = (dy: number) => {
      const w = quiet({ lowPass: 1 }, 'gustCloud');
      const e = enemy(w, w.player.x, w.player.y + dy);
      shoot(w, e, { kind: 'gust', life: 1 });
      return (e.wildTill ?? 0) > w.time;
    };
    expect(wild(80)).toBe(true);
    expect(wild(450)).toBe(false);
  });

  it('Prominence: a special fired soon after it filled lasts longer', () => {
    const time = (full: number) => {
      const w = quiet({ overvoltage: 1 }, 'auroraCloud');
      w.special.charge = 1;
      w.over.full = full;
      activateSpecial(w);
      return w.special.active / w.stats.specialDuration;
    };
    expect(time(1)).toBeCloseTo(PROMINENCE.longer);
    expect(time(3)).toBe(1);
  });

  it('Fire Storm: a kill inside the funnel holds its stage on the move', () => {
    const stage = (kill: boolean) => {
      const w = quiet({ heatStorm: 1 }, 'tornadoCloud');
      Object.assign(w.twister, { stage: 2, speed: 1e3 });
      if (kill) hurt(w, enemy(w, w.player.x, w.player.y + 60, 1), 10, false, false);
      for (let t = 0; t < 0.9; t += DT) step(w, DT, { dx: Math.floor(t * 4) % 2 ? 6 : -6, dy: 0 });
      return w.twister.stage;
    };
    expect(stage(false)).toBeLessThan(2);
    expect(stage(true)).toBe(2);
  });

  it('Blood Rush: rage stays while near misses count', () => {
    const rage = (n: number) => {
      const w = quiet({ closeCall: 1 }, 'bloodSnowCloud');
      Object.assign(w, { rage: 50, rageIdle: 99 });
      Object.assign(w.close, { n, left: 9 });
      run(w, 1);
      return w.rage;
    };
    expect(rage(2)).toBe(50);
    expect(rage(0)).toBeLessThan(50);
  });

  it('Cloud Bank: enemies in the cold air load their shots more slowly', () => {
    const loaded = (levels: Levels) => {
      const w = quiet(levels, 'virgaCloud');
      const e = enemy(w, 180, 300);
      Object.assign(e, { kind: 'exhaustDrone', fireCd: 100, stun: 0 });
      w.colds.push({ x: 180, y: 300, w: 360, life: 9, max: 9 });
      run(w, 1, () => (e.y = 300));
      return 100 - e.fireCd;
    };
    expect(loaded({ stormFront: 1 }) / loaded({})).toBeCloseTo(CLOUD_BANK, 1);
  });

  it('Low Pressure: near misses lengthen the pour, up to a limit', () => {
    const w = quiet({ closeCall: 1 }, 'mammatusCloud');
    w.special.charge = 2;
    activateSpecial(w);
    const from = w.special.active;
    for (let i = 0; i < 9; i++) miss(w);
    step(w, DT, idle);
    expect(w.special.active + DT - from).toBeCloseTo(LOW_PRESSURE.most);
  });
});
