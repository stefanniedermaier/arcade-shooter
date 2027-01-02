import { Container, Graphics, Sprite } from 'pixi.js';
import { loaded } from './extras';
import { FLOCK, tuftAlpha } from './flock';
import { cloudScale, type CardId } from './cards';
import { lv, type World } from './sim';
import type { Sprites } from './sprites';

/**
 * The Schäfchenwolke's herd (plan 26 §4): each small cloud with the shot it carries hanging below it, small and pale while the
 * extra reloads, full size when it is about to fire. Light and dark paper have an outline of their own.
 */

/** Size of a small cloud against its sprite, and how far below its middle the carried shot hangs. */
const TUFT = 0.42;
const HANGS = 13;
/** The carried shot: its sprite (on light paper) and size. What is missing here is drawn with lines; the pouch has a view of its own. */
const CARRY: Partial<Record<CardId, [string, number, string?]>> = {
  drizzleVeil: ['mist', 0.8, 'mistF'], rustShower: ['rustDrop', 0.42], acidShower: ['acidBead', 0.4], hailShower: ['hail', 0.62, 'hailI'], snowFlurry: ['flake', 0.62],
  windGust: ['gustFan', 0.55], sunBehind: ['sun', 0.24], whirlwind: ['whirl', 0.3, 'whirlDark'], dryShower: ['drop', 0.42, 'dropF'], bloodFlakes: ['bloodFlake', 0.5],
};
const INK = {
  bolt: { fill: 0xffe27a, edge: 0x6a4a00 },
  veil: [0x5cf2a8, 0xa06bff],
  ring: { line: 0x7fe3d4, edge: 0x12333a },
};

export function createFlockView(textures: Sprites, light: boolean, calm: boolean) {
  const layer = new Container();
  const lines = new Graphics();
  const carried = new Container();
  const clouds = new Container();
  layer.addChild(carried, lines, clouds);
  const looks = textures[light ? 'tuft' : 'tuftPale'];
  const shots: Sprite[] = [];
  const bodies: Sprite[] = [];
  const get = (list: Sprite[], parent: Container, i: number) => {
    if (!list[i]) {
      list[i] = new Sprite(looks[0]);
      list[i].anchor.set(0.5);
      parent.addChild(list[i]);
    }
    return list[i];
  };

  function draw(id: CardId, x: number, y: number, s: number, a: number): void {
    if (id === 'heatLightning') {
      lines.poly([2, -7, -3, 1, 1, 1, -2, 8, 5, -1, 1, -1].map((v, i) => (i % 2 ? y : x) + v * s)).fill({ color: INK.bolt.fill, alpha: a }).stroke({ width: 1, color: INK.bolt.edge, alpha: a });
    } else if (id === 'lightCurtain') {
      for (let i = -2; i <= 2; i++) lines.moveTo(x + i * 2.8 * s, y - 6 * s).lineTo(x + i * 3.2 * s, y + (i % 2 ? 5 : 8) * s).stroke({ width: 2.4 * s, color: INK.veil[i % 2 ? 1 : 0], alpha: a, cap: 'round' });
    } else if (id === 'swirlRing') {
      for (const [width, color] of [[4, INK.ring.edge], [2.2, INK.ring.line]]) lines.ellipse(x, y, 7 * s, 5 * s).stroke({ width: width * s, color, alpha: a });
    }
  }

  function update(w: World, boil: number, shown: number): void {
    lines.clear();
    const size = Math.max(0.8, cloudScale(w.player.r) * 3);
    w.tufts.forEach((t, i) => {
      const alpha = shown * tuftAlpha(w, t);
      const bob = calm ? 0 : Math.sin(w.time * 3 + i * 2) * 1.5;
      const y = t.y + bob;
      const q = loaded(w, t.id);
      const s = (0.55 + 0.45 * q) * size;
      const a = (0.4 + 0.6 * q) * alpha;
      const body = get(bodies, clouds, i);
      body.visible = true;
      body.texture = looks[boil];
      body.position.set(t.x, y);
      body.scale.set(TUFT * size);
      body.alpha = alpha;
      const carry = CARRY[t.id];
      const shot = get(shots, carried, i);
      shot.visible = !!carry;
      if (carry) {
        const look = textures[(light && carry[2]) || carry[0]];
        shot.texture = look[boil % look.length];
        shot.position.set(t.x, y + HANGS * size);
        shot.scale.set(carry[1] * s);
        shot.rotation = t.id === 'windGust' ? Math.PI : 0; // drawn pointing up
        shot.alpha = a;
      } else draw(t.id, t.x, y + HANGS * size, s, a);
      // Wollknäuel: a soft ring round each small cloud that can catch
      if (lv(w, 'ballOfWool') > 0 && t.wool <= 0) lines.circle(t.x, y, FLOCK.reach * size).stroke({ width: 1.4, color: light ? 0x3f3d50 : 0xffffff, alpha: 0.4 * alpha });
    });
    for (const list of [bodies, shots]) for (let i = w.tufts.length; i < list.length; i++) list[i].visible = false;
  }

  return { layer, update };
}
