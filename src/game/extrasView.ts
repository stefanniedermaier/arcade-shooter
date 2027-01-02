import { Container, Graphics, Sprite, Texture, TilingSprite } from 'pixi.js';
import { createAuroraCurtain } from './auroraCurtain';
import { cloudScale } from './cards';
import { miniRadius, POUCH_POUR, pouchRect, SWIRL_RING, veilOn, veilRect } from './extras';
import { FIELD_H } from './field';
import { FADE, FALL, RES, rainTile, TILE_H } from './mammatusView';
import { extraFrom, lv, type World } from './sim';
import type { Sprites } from './sprites';

/**
 * How the extras of plan 26 are drawn that are no shots: the mini rings, the light curtain, and the pouch with its pour. Each is a smaller
 * version of its cloud's attack; the rings and the rim round the pour are dark on light paper, where white would vanish.
 */
const PAPER = { dark: { ring: 0xe8fbff, halo: 0xffffff }, light: { ring: 0x1f5f72, halo: 0xffffff } };
/** Size of the pouch below the cloud, against the Mammatuswolke's. */
const POUCH_SIZE = 0.62;
/** Seconds the curtain takes to come and go. */
const VEIL_FADE = 0.25;

export function createExtrasView(textures: Sprites, light: boolean, calm: boolean) {
  const back = new Container();
  const front = new Container();
  const lines = new Graphics();
  const veil = createAuroraCurtain();
  veil.mesh.blendMode = light ? 'normal' : 'add';
  const column = new TilingSprite({ texture: Texture.EMPTY, width: 1, height: 1 });
  column.anchor.set(0.5, 0);
  column.tileScale.set(1 / RES);
  const empty = new Sprite(textures.pouchEmpty?.[0]);
  const full = new Sprite(textures.pouchFull?.[0]);
  for (const s of [empty, full]) s.anchor.set(0.5);
  back.addChild(column, veil.mesh, lines);
  front.addChild(empty, full);
  const tiles = new Map<number, Texture>();
  const paper = light ? PAPER.light : PAPER.dark;
  let glow = 0;

  function update(w: World, dt: number, boil: number, alpha: number): void {
    const alive = w.status !== 'dead';
    const blown = w.over.short > 0;

    lines.clear();
    for (const r of w.extra.rings) {
      const rad = miniRadius(r.age);
      const fade = Math.max(0, Math.min(1, (SWIRL_RING.life - r.age) / 0.4));
      lines.ellipse(r.x, r.y, rad, rad * 0.8).stroke({ width: 4.5, color: paper.halo, alpha: 0.3 * fade });
      lines.ellipse(r.x, r.y, rad, rad * 0.8).stroke({ width: 2, color: paper.ring, alpha: 0.95 * fade });
      for (let i = 0; i < 3; i++) {
        const a = w.time * (calm ? 0 : 6) + (i * Math.PI * 2) / 3;
        lines.circle(r.x + Math.cos(a) * rad, r.y + Math.sin(a) * rad * 0.8, 1.9).fill({ color: paper.ring, alpha: 0.95 * fade });
      }
    }

    glow += ((alive && !blown && veilOn(w) ? 1 : 0) - glow) * Math.min(1, dt / VEIL_FADE * 2);
    veil.mesh.visible = alive && lv(w, 'lightCurtain') > 0 && glow > 0.02;
    if (veil.mesh.visible) {
      const r = veilRect(w);
      const o = extraFrom(w, 'lightCurtain');
      veil.update({ topX: o.x, topY: o.y + 8, x0: r.x0, x1: r.x1, y1: r.y1, cloudW: 40, time: calm ? 0 : w.time });
      veil.mesh.alpha = 0.6 * (light ? 1.3 : 1) * glow;
    }

    const p = w.extra.pouch;
    const own = alive && lv(w, 'pouchPour') > 0;
    empty.visible = full.visible = own;
    column.visible = own && p.left > 0;
    if (!own) return;
    const o = extraFrom(w, 'pouchPour');
    const atCloud = o === w.player;
    const k = atCloud ? cloudScale(w.player.r) : 1;
    const q = p.left > 0 ? p.left / POUCH_POUR.time : p.fill;
    empty.texture = textures.pouchEmpty[boil];
    full.texture = textures.pouchFull[boil];
    for (const s of [empty, full]) s.position.set(o.x, o.y + (atCloud ? 15 * k : 7));
    const sway = q >= 1 && !calm ? Math.sin(w.time * 4) * 0.05 : 0;
    empty.scale.set(POUCH_SIZE * k, POUCH_SIZE * k * (1 + 0.9 * q));
    empty.alpha = alpha * (1 - 0.9 * q);
    full.scale.set(POUCH_SIZE * k * (0.76 + 0.24 * q), POUCH_SIZE * k * (0.45 + 0.55 * q + sway));
    full.alpha = alpha * (q >= 1 ? 1 : 0.8 * q);
    if (!column.visible) return;
    const r = pouchRect(w);
    const width = Math.round(r.x1 - r.x0);
    let tile = tiles.get(width);
    if (!tile) tiles.set(width, (tile = rainTile(width, light)));
    if (column.texture !== tile) column.texture = tile;
    column.position.set(p.x, r.y0);
    column.setSize(width + 2 * FADE, Math.max(1, FIELD_H - r.y0));
    column.tilePosition.set(0, calm ? 0 : (w.time * FALL) % TILE_H);
    column.alpha = 0.85 * Math.min(1, p.left * 7, 0.3 + (POUCH_POUR.time - p.left) * 9);
  }

  return { back, front, update };
}
