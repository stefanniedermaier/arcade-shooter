<script setup lang="ts">
import { Application, Container, Graphics, Sprite, TilingSprite, type Texture } from 'pixi.js';
import { BOIL_MS, boltPath, loadSprites, spriteUrl } from './sprites';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { FIELD_H, FIELD_W, GROUND_Y, fitField } from './field';
import { BASE_DROP_RADIUS, CARDS, HIT_ASPECT, SHELF_OFFSET, cloudScale, newSynergies, offerCards, takeCard, type CardDef, type CardId, type Levels } from './cards';
import { bossHealth, bossLid, bossZones, COLLAPSE_TIME, PHASE_AT } from './boss';
import { JOY_RADIUS, joystickMove, loadInputMode } from './settings';
import { unlock, type AvatarId } from './save';
import { PICK_GRACE, activateSpecial, whirlPositions, applyCard, createBossWorld, createWorld, step, type Enemy, type Input, type Shot, type Status } from './sim';
import { ENEMY_DEFS, lookOf, type EnemyKind } from './enemies';
import { SECTION_COUNT, buildSection } from './waves';

const props = defineProps<{ avatar: AvatarId; bossTest?: boolean }>();
const emit = defineEmits<{ (e: 'exit'): void }>();
const { t } = useI18n();

const host = ref<HTMLDivElement>();
const status = ref<Status>(props.bossTest ? 'cleared' : 'playing');
const kills = ref(0);
/** `?section=N` starts at section N: a test aid for playing later sections directly. */
const startSection = Math.min(Math.max(Number(new URLSearchParams(location.search).get('section')) || 1, 1), SECTION_COUNT + 1);
const section = ref(startSection);
/** `?cards=sunBehind,whirlwind:3` starts with these cards (level after the colon): a test aid. */
const startLevels: Levels = {};
for (const part of (new URLSearchParams(location.search).get('cards') ?? '').split(',')) {
  const [id, lvl] = part.split(':');
  const def = CARDS.find((c) => c.id === id);
  if (def) startLevels[def.id] = Math.min(def.max, Number(lvl) || 1);
}
const offer = ref<CardDef[]>([]);
/**
 * Boss test level: first pick cards as in a normal run (5 section picks, the last with an epic, plus 7 elite
 * picks: 2 in section 2, 2 in section 4, 3 in section 5), then fight the boss only, again and again with the same cards.
 */
const TEST_PICKS: { guarantee?: 'rare' | 'epic'; section: number }[] = [
  { section: 2 },
  { guarantee: 'rare', section: 2 }, { guarantee: 'rare', section: 2 }, { section: 3 },
  { section: 4 },
  { guarantee: 'rare', section: 4 }, { guarantee: 'rare', section: 4 }, { section: 5 },
  { guarantee: 'rare', section: 5 }, { guarantee: 'rare', section: 5 }, { guarantee: 'rare', section: 5 }, { guarantee: 'epic', section: 5 },
];
const testStep = ref(0);
let testLevels: Levels = { ...startLevels };
function testOffer() {
  const p = TEST_PICKS[testStep.value];
  offer.value = offerCards(testLevels, Math.random, 3, p.guarantee, props.avatar, p.section);
}
/** A paused world that only shows the card pick of the boss test level. */
function testPickWorld() {
  const w = createWorld([], testLevels, 0, 1, 0, props.avatar);
  w.status = 'cleared';
  return w;
}
if (props.bossTest) testOffer();
/** Boss health as a fraction, null outside the boss fight. */
const bossHp = ref<number | null>(null);
const newUnlock = ref(false);
/** Wolkenbruch charge 0 to 1 and whether it is running, for the special button. */
const charge = ref(0);
/** False with Endless Rain: the special button is hidden. */
const hasSpecial = ref(true);
/** Synergies a card of the offer would complete, for its badge (plan 02 §1). */
const synergiesFor = (card: CardDef) => newSynergies(world.levels, card.id, world.avatar);
/** Projectile cards show their projectile, as on the play field (plan 02 §6); Heat Lightning is drawn in code, so it has none. */
const CARD_PICTURES: Partial<Record<CardId, string>> = { snowFlurry: 'flake', sunBehind: 'sun', hailShower: 'hail', whirlwind: 'whirl', drizzleVeil: 'mist' };
const pictureOf = (card: CardDef) => (CARD_PICTURES[card.id] ? spriteUrl(CARD_PICTURES[card.id]!) : undefined);
/** Level pips of a card after taking it: filled up to the new level, empty up to its maximum (plan 02 §6). */
const pips = (card: CardDef) => {
  const next = (world.levels[card.id] ?? 0) + 1;
  return '●'.repeat(next) + '○'.repeat(Math.max(0, card.max - next));
};
const knob = computed(() => {
  if (!joy.value) return { x: 0, y: 0 };
  const dx = joy.value.x - joy.value.ox;
  const dy = joy.value.y - joy.value.oy;
  const k = Math.min(1, JOY_RADIUS / (Math.hypot(dx, dy) || 1));
  return { x: dx * k, y: dy * k };
});
const stormActive = ref(false);
/** Paused by the player (Escape / P / pause button) or because the window lost focus. */
const paused = ref(false);
function togglePause() {
  if (status.value === 'playing') paused.value = !paused.value;
}
/** The drawn rain drop is a bit smaller than its hit circle suggests (playtest 7: drops looked too big). */
const DROP_DRAW_SCALE = 0.6;
/** Height of the skyline sprite: from 120 above the ground line down to the bottom edge. */
const CITY_H = 230;

const KEY_SPEED = 260;
let app: Application | undefined;
let destroyed = false;
let world = props.bossTest ? testPickWorld() : startSection > SECTION_COUNT ? createBossWorld(startLevels, 0, 0, props.avatar) : createWorld(buildSection(startSection), startLevels, 0, startSection, 0, props.avatar);
// `?bossHp=0.5` starts the boss with that share of its hit points (test aid, to reach phases 2 and 3)
const startBossHp = Number(new URLSearchParams(location.search).get('bossHp'));
if (world.boss && startBossHp > 0 && startBossHp < 1) {
  world.boss.core.hp = world.boss.core.maxHp * startBossHp;
  // at or below phase 3, skip the drones of phase 2
  if (startBossHp <= PHASE_AT[1]) Object.assign(world.boss, { phase: 2, pipesOut: true });
}
let scale = 1;

// ---- input: relative touchpad drag; arrows / WASD on desktop. The cloud fires all the time.
const inputMode = loadInputMode();
/** Joystick: where the finger went down and where it is now (client pixels), for drawing and movement. */
const joy = ref<{ ox: number; oy: number; x: number; y: number } | null>(null);
let pointerId: number | null = null;
let lastX = 0;
let lastY = 0;
let pendingDx = 0;
let pendingDy = 0;
const keys = new Set<string>();

const MOVE_KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0],
  ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1],
};

function onPointerDown(e: PointerEvent) {
  if (pointerId !== null || paused.value) return;
  pointerId = e.pointerId;
  lastX = e.clientX;
  lastY = e.clientY;
  if (inputMode === 'joystick') joy.value = { ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
  host.value?.setPointerCapture(e.pointerId);
}
function onPointerMove(e: PointerEvent) {
  if (e.pointerId !== pointerId) return;
  if (joy.value) {
    joy.value = { ...joy.value, x: e.clientX, y: e.clientY };
    return;
  }
  pendingDx += (e.clientX - lastX) / scale;
  pendingDy += (e.clientY - lastY) / scale;
  lastX = e.clientX;
  lastY = e.clientY;
}
function onPointerEnd(e: PointerEvent) {
  if (e.pointerId === pointerId) {
    pointerId = null;
    joy.value = null;
  }
}
function onKeyDown(e: KeyboardEvent) {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'Escape' || k === 'p') {
    togglePause();
    e.preventDefault();
  } else if (paused.value) {
    return;
  } else if (k === ' ') {
    activateSpecial(world);
    e.preventDefault();
  } else if (k in MOVE_KEYS) {
    keys.add(k);
    e.preventDefault();
  }
}
function onKeyUp(e: KeyboardEvent) {
  keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
}

function onBlur() {
  if (status.value === 'playing') paused.value = true;
  keys.clear();
  pointerId = null;
  joy.value = null;
}

function readInput(dt: number): Input {
  let dx = pendingDx;
  let dy = pendingDy;
  pendingDx = pendingDy = 0;
  if (paused.value) return { dx: 0, dy: 0 };
  if (joy.value) {
    const m = joystickMove(joy.value.x - joy.value.ox, joy.value.y - joy.value.oy, dt);
    dx += m.dx;
    dy += m.dy;
  }
  for (const k of keys) {
    dx += MOVE_KEYS[k][0] * KEY_SPEED * dt;
    dy += MOVE_KEYS[k][1] * KEY_SPEED * dt;
  }
  return { dx, dy };
}

function restart() {
  if (props.bossTest) {
    // the boss test level repeats the boss with the chosen cards
    world = createBossWorld(testLevels, 0, 0, props.avatar);
    status.value = 'playing';
    paused.value = false;
    kills.value = 0;
    section.value = world.section;
    bossHp.value = null;
    charge.value = 0;
    return;
  }
  world = createWorld(buildSection(1), startLevels, 0, 1, 0, props.avatar);
  status.value = 'playing';
  paused.value = false;
  kills.value = 0;
  section.value = 1;
  offer.value = [];
  bossHp.value = null;
  newUnlock.value = false;
  charge.value = 0;
}

/** A pick after an elite resumes the section; a pick after a section starts the next one. */
function pickCard(id: CardId) {
  if (props.bossTest) {
    testLevels = takeCard(testLevels, id);
    if (++testStep.value < TEST_PICKS.length) {
      world = testPickWorld();
      testOffer();
      return;
    }
    offer.value = [];
    restart();
    world.invulnerable = PICK_GRACE;
    return;
  }
  if (world.status === 'pick') {
    applyCard(world, id);
  } else if (world.section >= SECTION_COUNT) {
    // after section 5: the epic pick, then the boss
    world = createBossWorld(takeCard(world.levels, id), world.kills, world.special.charge, world.avatar);
    section.value = world.section;
  } else {
    world = createWorld(buildSection(world.section + 1), takeCard(world.levels, id), world.kills, world.section + 1, world.special.charge, world.avatar);
    section.value = world.section;
  }
  // a short grace after every pick (applyCard sets it too for elite picks; new sections need it here)
  world.invulnerable = PICK_GRACE;
  offer.value = [];
  status.value = world.status;
}

/** Thundercell's inner flicker: shown until `until`, next one at `next` (game seconds). */
const flicker = { until: 0, next: 0, seed: 1 };

/** Hatching variant (0 or 1) currently shown; swaps every BOIL_MS. */
let boil = 0;

class Pool<T> {
  private sprites: Sprite[] = [];
  /** `pick` chooses the texture list for an item (several looks per kind); each list has one texture per hatching variant. */
  constructor(private readonly layer: Container, private readonly pick: (item: T) => Texture[]) {}

  sync(items: T[], place: (s: Sprite, item: T) => void): void {
    while (this.sprites.length < items.length) {
      const s = new Sprite();
      s.anchor.set(0.5);
      this.layer.addChild(s);
      this.sprites.push(s);
    }
    this.sprites.forEach((s, i) => {
      s.visible = i < items.length;
      if (s.visible) {
        const list = this.pick(items[i]);
        s.texture = list[boil % list.length];
        place(s, items[i]);
      }
    });
  }
}

/** Height of the rain layer under the cloud, in field units at cloud scale 1. */
const SHELF_H = 20;

/**
 * Outline of the flat rain layer: the union of overlapping circles, so the top is a row of puffs and
 * the underside a flatter, gently bumped line. 120 × 20 units; the sprite is stretched to the drop front.
 */
function cloudOutline(): number[] {
  // [centre x, centre y, radius]: big puffs in the middle, smaller towards the ends
  const puffs: [number, number, number][] = [
    [9, 12, 7], [22, 10, 9], [38, 9, 10], [53, 8, 11], [68, 8, 11], [83, 9, 10], [98, 10, 9], [111, 12, 7],
  ];
  const top: number[] = [];
  const bottom: number[] = [];
  for (let x = 2; x <= 118; x += 1) {
    let t = Infinity;
    let b = -Infinity;
    for (const [cx, cy, r] of puffs) {
      const d = r * r - (x - cx) * (x - cx);
      if (d < 0) continue;
      const h = Math.sqrt(d);
      t = Math.min(t, cy - h);
      // the underside is squashed so the layer stays flat
      b = Math.max(b, cy + h * 0.55);
    }
    if (t === Infinity) continue;
    top.push(x, t);
    bottom.unshift(x, Math.min(b, 19));
  }
  return [...top, ...bottom];
}

function polyline(g: Graphics, pts: [number, number][]): void {
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
}

onMounted(async () => {
  const created = new Application();
  await created.init({
    resizeTo: host.value,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
    antialias: false,
    background: '#0b0a14',
    preference: 'webgl',
  });
  if (destroyed) {
    created.destroy(true);
    return;
  }
  app = created;
  host.value!.appendChild(app.canvas);

  // rasterise the sprite SVGs at the size they will be shown (screen scale times pixel ratio)
  const fit0 = fitField(created.screen.width, created.screen.height);
  const textures = await loadSprites(Math.min(3, Math.max(1, (window.devicePixelRatio || 1) * fit0.scale)));
  if (destroyed) return;
  const world3 = new Container();
  const sky = new Sprite(textures.bgClean[0]);
  // the smog on top thins out during a section, so the indigo underneath takes over (visual only)
  const smog = new Sprite(textures.bgSmog[0]);
  const city = new Sprite(textures.bgCity[0]);
  city.position.set(0, GROUND_Y - 120);
  // the skyline sprite reaches down to the bottom edge of the field
  const bossLayer = new Container();
  const enemyLayer = new Container();
  const shotLayer = new Container();
  const sunSprite = new Sprite(textures.sun[0]);
  sunSprite.anchor.set(0.5);
  sunSprite.visible = false;
  const beamLayer = new Graphics();
  const arcLayer = new Graphics();
  /** Lightning flickering inside the thundercell, drawn over the cloud. */
  const flickerLayer = new Graphics();
  // control zone: darkened lowest fifth with a dashed upper edge (plan 01 §4); airborne enemies stay visible through it
  const zoneTop = FIELD_H * 0.806;
  const zone = new Graphics().rect(0, zoneTop, FIELD_W, FIELD_H - zoneTop).fill({ color: 0x0a090c, alpha: 0.5 });
  for (let x = 0; x < FIELD_W; x += 12) zone.moveTo(x, zoneTop).lineTo(x + 6, zoneTop);
  zone.stroke({ width: 1.5, color: 0xffffff, alpha: 0.33 });
  // flat, translucent rain layer under the cloud (drawn once, stretched to the drop front's width)
  const shelfOutline = cloudOutline();
  const shelfShape = new Graphics().poly(shelfOutline).fill({ color: '#c9d2f0', alpha: 0.3 });
  shelfShape.poly(shelfOutline).stroke({ color: '#e6ebff', width: 1, alpha: 0.25, join: 'round' });
  const shelfSprite = new Sprite(created.renderer.generateTexture({ target: shelfShape, resolution: 3 }));
  shelfSprite.anchor.set(0.5);
  const cloudSprite = new Sprite(textures.cloud[0]);
  cloudSprite.anchor.set(0.5);
  const clip = new Graphics().rect(0, 0, FIELD_W, FIELD_H).fill('#fff');
  world3.mask = clip;
  world3.addChild(clip, sky, smog, city, bossLayer, enemyLayer, shotLayer, beamLayer, zone, arcLayer, shelfSprite, sunSprite, cloudSprite, flickerLayer);
  // `?hitboxes=1` outlines every collision circle, to check them against the drawings
  const debug = new URLSearchParams(location.search).has('hitboxes') ? new Graphics() : null;
  if (debug) world3.addChild(debug);
  // Tablets and desktop: decorated side margins – the dusk sky and skyline continue, dimmed, outside
  // the play field, with a soft pencil line at its edges (plan 01 §4)
  const margin = new Container();
  const marginSky = new Sprite(textures.bgClean[0]);
  const marginCity = new TilingSprite({ texture: textures.bgCity[0] });
  const marginShade = new Graphics();
  const edges = new Graphics();
  margin.addChild(marginSky, marginCity, marginShade);
  app.stage.addChild(margin, world3, edges);

  // the Factory Stack: the sprites use the sketch's coordinates (x 200 = the stack's centre, y + 340 = field y)
  const towerSprite = new Sprite(textures.stackTower[0]);
  const pipeSprites = [new Sprite(textures.stackPipeL[0]), new Sprite(textures.stackPipeR[0])];
  // phase 3: the glow spreads over the whole stack
  const meltGlow = new Graphics().poly([150 - 200, 300 + 340, 164 - 200, 92 + 340, 236 - 200, 92 + 340, 250 - 200, 300 + 340]).fill({ color: 0xff6a1a });
  meltGlow.blendMode = 'add';
  meltGlow.visible = false;
  // phase 2: the lid on the opening
  const lidSprite = new Sprite(textures.stackLid[0]);
  bossLayer.addChild(...pipeSprites, towerSprite, meltGlow, lidSprite);
  const kinds = Object.keys(ENEMY_DEFS) as EnemyKind[];
  // bags and bottles come in three looks, picked from the spawn position
  const look = (k: EnemyKind, e: { baseX: number }) => (k === 'plasticBag' || k === 'plasticBottle' ? textures[`${k}${lookOf(e)}`] : textures[k]);
  const enemyPools = new Map(kinds.map((k) => [k, new Pool<Enemy>(enemyLayer, (e) => look(k, e))]));
  const embers = new Pool<Shot>(shotLayer, (sh) => (sh.cap ? textures.cap : textures.soot));
  const drops = new Pool<Shot>(shotLayer, (sh) => (sh.kind ? textures[sh.kind === 'hail' ? 'hail' : sh.kind === 'flake' ? 'flake' : 'mist'] : textures.drop));
  const whirls = new Pool<[number, number]>(shotLayer, () => textures.whirl);

  const layout = () => {
    const fit = fitField(app!.screen.width, app!.screen.height);
    scale = fit.scale;
    world3.scale.set(fit.scale);
    world3.position.set(fit.x, fit.y);
    const sw = app!.screen.width;
    const sh = app!.screen.height;
    margin.visible = fit.x > 1;
    edges.clear();
    if (!margin.visible) return;
    // the sky covers the whole screen at the field's scale, the skyline repeats along the bottom
    const cover = Math.max(sw / FIELD_W, sh / FIELD_H);
    marginSky.scale.set(cover * (FIELD_W / marginSky.texture.width));
    marginSky.position.set((sw - marginSky.width) / 2, (sh - marginSky.height) / 2);
    // tiles line up with the skyline inside the field
    marginCity.tileScale.set(fit.scale);
    marginCity.tilePosition.set(fit.x, 0);
    marginCity.width = sw;
    marginCity.height = CITY_H * fit.scale;
    marginCity.position.set(0, fit.y + (GROUND_Y - 120) * fit.scale);
    marginShade.clear().rect(0, 0, sw, sh).fill({ color: 0x0b0a14, alpha: 0.6 });
    marginShade.rect(0, fit.y + GROUND_Y * fit.scale, sw, sh).fill({ color: 0x17151c, alpha: 1 });
    for (const x of [fit.x, fit.x + FIELD_W * fit.scale]) {
      edges.moveTo(x, fit.y).lineTo(x, fit.y + FIELD_H * fit.scale);
    }
    edges.stroke({ width: 2, color: 0xe6ebff, alpha: 0.25 });
  };
  app.renderer.on('resize', layout);
  layout();

  app.ticker.add((ticker) => {
    if (paused.value) return;
    const dt = Math.min(ticker.deltaMS / 1000, 0.05);
    step(world, dt, readInput(dt));
    if (world.status !== status.value) {
      status.value = world.status;
      if (world.status === 'pick') offer.value = offerCards(world.levels, Math.random, 3, 'rare', world.avatar, world.section);
      if (world.status === 'cleared') {
        offer.value = offerCards(world.levels, Math.random, 3, world.section >= SECTION_COUNT ? 'epic' : undefined, world.avatar, world.section + 1);
      }
      if (world.status === 'won' && !props.bossTest) newUnlock.value = unlock('thundercell');
    }
    if (world.kills !== kills.value) kills.value = world.kills;
    const c = Math.round(world.special.charge * 100) / 100;
    if (c !== charge.value) charge.value = c;
    if ((world.stats.specialCharges > 0) !== hasSpecial.value) hasSpecial.value = world.stats.specialCharges > 0;
    const on = world.special.active > 0;
    if (on !== stormActive.value) stormActive.value = on;

    arcLayer.clear();
    const bolts = world.arcs.map((arc) => boltPath(arc.pts, arc.seed));
    for (const [width, color, alpha] of [[7, 0xffcf3a, 0.3], [2.8, 0xffd84a, 1]] as const) {
      for (const b of bolts) polyline(arcLayer, b.main);
      arcLayer.stroke({ width, color, alpha, join: 'round', cap: 'round' });
    }
    for (const b of bolts) for (const seg of [...b.branches, ...b.spark]) polyline(arcLayer, seg);
    arcLayer.stroke({ width: 1.3, color: 0xffe27a, alpha: 0.85, cap: 'round' });
    for (const b of bolts) polyline(arcLayer, b.main);
    arcLayer.stroke({ width: 1.1, color: 0xfffbe6, join: 'round', cap: 'round' });
    // inside the thundercell, lightning flickers at irregular intervals (plan 01 §3)
    flickerLayer.clear();
    if (world.avatar === 'thundercell' && world.status !== 'dead') {
      if (world.time >= flicker.next) {
        flicker.until = world.time + 0.07 + Math.random() * 0.06;
        flicker.next = world.time + 0.35 + Math.random() * 1.4;
        flicker.seed = Math.floor(Math.random() * 1e6);
      }
      if (world.time < flicker.until) {
        const k = cloudScale(world.player.r);
        const { x, y } = world.player;
        const sx = (flicker.seed % 2 ? 1 : -1) * 14 * k;
        const inner = boltPath([[x - sx, y - 12 * k], [x + sx * 0.3, y + 2 * k], [x + sx, y + 10 * k]], flicker.seed);
        polyline(flickerLayer, inner.main);
        flickerLayer.stroke({ width: 1.6, color: 0xffe27a, alpha: 0.9, join: 'round', cap: 'round' });
      }
    }
    boil = Math.floor(performance.now() / BOIL_MS) % 2;
    cloudSprite.texture = textures[world.avatar === 'thundercell' ? 'thundercell' : 'cloud'][boil];
    // the smog thins out over the whole run, and is thin during the boss fight (visual only, plan 03 §5)
    // ...and clears completely while the defeated Factory Stack collapses
    smog.alpha = world.boss ? 0.35 * (1 - Math.min(1, (world.boss.down ?? 0) / COLLAPSE_TIME)) : 1 - 0.65 * Math.min(1, (world.section - 1 + world.time / world.length) / SECTION_COUNT);
    cloudSprite.position.set(world.player.x, world.player.y);
    // pulses softly while it cannot be hit
    cloudSprite.alpha = world.status === 'dead' ? 0.35 : world.invulnerable > 0 ? 0.6 + 0.25 * Math.cos(world.time * 9) : 1;
    cloudSprite.scale.set(cloudScale(world.player.r));
    // flat, translucent rain layer under the cloud; wider than the cloud and growing with the drop front
    shelfSprite.position.set(world.player.x, world.player.y + SHELF_OFFSET * cloudScale(world.player.r));
    shelfSprite.width = world.stats.shelfWidth;
    shelfSprite.height = SHELF_H * cloudScale(world.player.r);
    shelfSprite.alpha = world.status === 'dead' ? 0.15 : 1;
    const boss = world.boss;
    bossLayer.visible = !!boss;
    const hp = boss ? bossHealth(boss) : null;
    if (hp !== bossHp.value) bossHp.value = hp;
    if (boss) {
      towerSprite.texture = textures.stackTower[boil];
      towerSprite.position.set(boss.x - 80, 20 + 340);
      pipeSprites[0].texture = textures.stackPipeL[boil];
      pipeSprites[0].position.set(boss.x - 150, 85 + 340);
      pipeSprites[1].texture = textures.stackPipeR[boil];
      pipeSprites[1].position.set(boss.x + 30, 85 + 340);
      // in phase 2 the pipes break off and fly on as drones (enemies of their own)
      for (const p of pipeSprites) p.visible = !boss.pipesOut;
      lidSprite.visible = boss.phase === 1 && boss.down === undefined;
      lidSprite.texture = textures.stackLid[boil];
      lidSprite.position.set(boss.x - 60, 40 + 340);
      const melt = boss.phase >= 2 && boss.down === undefined;
      meltGlow.visible = melt;
      meltGlow.x = boss.x;
      meltGlow.alpha = 0.22 + 0.1 * Math.sin(world.time * 6);
      towerSprite.tint = melt ? 0xffc9a0 : 0xffffff;
      // collapse: the stack shakes, sinks and fades
      const k = Math.min(1, (boss.down ?? 0) / COLLAPSE_TIME);
      bossLayer.position.set(boss.down === undefined ? 0 : Math.sin(world.time * 40) * 3 * (1 - k), k * k * 70);
      bossLayer.alpha = 1 - 0.85 * k;
    }
    if (debug) {
      debug.clear();
      const ring = (x: number, y: number, r: number) => debug.circle(x, y, Math.abs(r)).stroke({ color: '#ff3030', width: 1 });
      debug.ellipse(world.player.x, world.player.y, world.player.r, world.player.r * HIT_ASPECT).stroke({ color: '#ff3030', width: 1 });
      for (const e of world.enemies) ring(e.x, e.y, e.r);
      for (const sh of world.shots) ring(sh.x, sh.y, sh.r);
      for (const sh of world.enemyShots) ring(sh.x, sh.y, sh.r);
      for (const z of world.boss ? bossZones(world.boss) : []) ring(z.x, z.y, z.r);
      const lid = world.boss ? bossLid(world.boss) : null;
      if (lid) debug.circle(lid.x, lid.y, lid.r).stroke({ color: '#a0a0ff', width: 1 });
    }
    for (const k of kinds) enemyPools.get(k)!.sync(world.enemies.filter((e) => e.kind === k), (sp, e) => {
      sp.position.set(e.x, e.y);
      // statuses show as a coloured tint: ice white, wet blue, gusted grey (plan 02 §3)
      sp.tint = (e.chill ?? 0) > 0 ? 0xdff2ff : (e.nass ?? 0) > 0 ? 0x86b8ff : (e.gust ?? 0) > 0 ? 0xb4b4bc : 0xffffff;
    });
    embers.sync(world.enemyShots, (s, sh) => s.position.set(sh.x, sh.y));
    drops.sync(world.shots, (s, sh) => {
      s.position.set(sh.x, sh.y);
      s.scale.set(sh.kind ? 1 : (DROP_DRAW_SCALE * sh.r) / BASE_DROP_RADIUS);
      s.rotation = sh.kind === 'flake' ? world.time * 2 + sh.x : Math.atan2(-sh.vx, sh.vy);
      s.alpha = sh.color === undefined ? 1 : 0; // Sunshower droplets are drawn as coloured dots below
    });
    whirls.sync(whirlPositions(world), (s, p) => {
      s.position.set(p[0], p[1]);
      s.rotation = Math.sin(world.time * 6) * 0.15;
    });
    // Sun Behind: the sun peeks out at the cloud's edge, the rainbow beam sweeps below
    sunSprite.visible = !!world.beam;
    sunSprite.position.set(world.player.x + 22 * cloudScale(world.player.r), world.player.y - 16 * cloudScale(world.player.r));
    sunSprite.texture = textures.sun[boil];
    sunSprite.scale.set(cloudScale(world.player.r));
    beamLayer.clear();
    if (world.beam) {
      const { angle, len } = world.beam;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const colors = [0xe0524a, 0xe8963a, 0xe8cf48, 0x5fb46a, 0x4a8fd8, 0x7a62d0];
      // the beam fades out smoothly along its length instead of ending abruptly
      const SEGS = 14;
      colors.forEach((c, i) => {
        const o = (i - 2.5) * 2.6;
        const ox = -dy * o;
        const oy = 6 + dx * o;
        for (let k = 0; k < SEGS; k++) {
          const t0 = k / SEGS;
          const t1 = (k + 1) / SEGS;
          const fade = 1 - (t0 + t1) / 2;
          beamLayer.moveTo(world.player.x + dx * len * t0 + ox, world.player.y + dy * len * t0 + oy).lineTo(world.player.x + dx * len * t1 + ox, world.player.y + dy * len * t1 + oy);
          beamLayer.stroke({ width: 2.8, color: c, alpha: 0.8 * fade * fade, cap: 'butt' });
        }
      });
    }
    // Sunshower droplets: small dots in their rainbow colour with a soft halo
    for (const sh of world.shots) {
      if (sh.color === undefined || sh.r <= 0) continue;
      beamLayer.circle(sh.x, sh.y, 4.5).fill({ color: sh.color, alpha: 0.3 });
      beamLayer.circle(sh.x, sh.y, 2.2).fill({ color: sh.color, alpha: 1 });
    }
    // Heat Storm: an ember ring grows and fades where an enemy exploded
    for (const b of world.blasts) {
      const k = 1 - b.life / 0.3;
      beamLayer.circle(b.x, b.y, b.r * (0.5 + 0.5 * k)).fill({ color: 0xff7a2a, alpha: 0.25 * (1 - k) });
      beamLayer.circle(b.x, b.y, b.r * (0.5 + 0.5 * k)).stroke({ width: 2, color: 0xffb060, alpha: 0.8 * (1 - k) });
    }
  });
});

onBeforeUnmount(() => {
  destroyed = true;
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('blur', onBlur);
  app?.destroy(true, { children: true });
  app = undefined;
});

window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);
// Keys released while the window is not focused would otherwise stay "held" and keep moving the cloud.
window.addEventListener('blur', onBlur);
</script>

<template>
  <div
    ref="host"
    class="playfield"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerEnd"
    @pointercancel="onPointerEnd"
  >
    <div class="hud">
      {{ section > SECTION_COUNT ? t('boss') : t('section', { n: section }) }} · {{ t('kills', { n: kills }) }}
    </div>
    <div
      v-if="joy"
      class="joy"
      :style="{ left: `${joy.ox}px`, top: `${joy.oy}px` }"
    >
      <div
        class="joy-knob"
        :style="{ transform: `translate(${knob.x}px, ${knob.y}px)` }"
      />
    </div>
    <button
      v-if="status === 'playing' && !paused"
      class="pause"
      type="button"
      :aria-label="t('pause')"
      @pointerdown.stop
      @click="togglePause"
    >
      ❚❚
    </button>
    <button
      v-if="status === 'playing' && !paused && hasSpecial"
      class="special-btn"
      :class="{ ready: charge >= 1, active: stormActive }"
      type="button"
      :disabled="charge < 1"
      :style="{ '--charge': `${Math.round(Math.min(1, charge) * 100)}%` }"
      @pointerdown.stop
      @click="activateSpecial(world)"
    >
      {{ t(`specials.${props.avatar}`) }}
      <span
        v-if="charge >= 2"
        class="charges"
      >×2</span>
    </button>
    <div
      v-if="bossHp !== null"
      class="bossbar"
    >
      <div
        class="bossbar-fill"
        :style="{ width: `${Math.round(bossHp * 100)}%` }"
      />
      <!-- marks where phases 2 and 3 start -->
      <div
        v-for="at in PHASE_AT"
        :key="at"
        class="bossbar-mark"
        :style="{ left: `${at * 100}%` }"
      />
    </div>
    <div
      v-if="paused && status === 'playing'"
      class="overlay"
      @pointerdown.stop
    >
      <h2>{{ t('paused') }}</h2>
      <button
        class="primary"
        type="button"
        @click="paused = false"
      >
        {{ t('resume') }}
      </button>
      <button
        type="button"
        @click="emit('exit')"
      >
        {{ t('back') }}
      </button>
    </div>
    <div
      v-else-if="status === 'dead'"
      class="overlay"
      @pointerdown.stop
    >
      <h2>{{ t('runEnded') }}</h2>
      <p>{{ t('kills', { n: kills }) }}</p>
      <button
        class="primary"
        type="button"
        @click="restart"
      >
        {{ t('retry') }}
      </button>
      <button
        type="button"
        @click="emit('exit')"
      >
        {{ t('back') }}
      </button>
    </div>
    <div
      v-else-if="status === 'won'"
      class="overlay"
      @pointerdown.stop
    >
      <h2>{{ t('bossDefeated') }}</h2>
      <p v-if="newUnlock">
        {{ t('thundercellUnlocked') }}
      </p>
      <p>{{ t('kills', { n: kills }) }}</p>
      <button
        class="primary"
        type="button"
        @click="restart"
      >
        {{ t('retry') }}
      </button>
      <button
        type="button"
        @click="emit('exit')"
      >
        {{ t('back') }}
      </button>
    </div>
    <div
      v-else-if="status === 'cleared' || status === 'pick'"
      class="overlay"
      @pointerdown.stop
    >
      <h2 v-if="props.bossTest">
        {{ t('bossTestPick', { n: testStep + 1, total: TEST_PICKS.length }) }}
      </h2>
      <h2 v-else>
        {{ status === 'pick' ? t('elitePick') : section >= SECTION_COUNT ? t('bossAhead') : t('sectionCleared') }}
      </h2>
      <p>{{ t('pickCard') }}</p>
      <button
        v-for="card in offer"
        :key="card.id"
        class="card"
        :class="[card.category, card.rarity]"
        type="button"
        @click="pickCard(card.id)"
      >
        <img
          v-if="pictureOf(card)"
          class="picture"
          :src="pictureOf(card)"
          alt=""
        >
        <strong>{{ t(`cards.${card.id}.name`) }}</strong>
        <span>{{ t(`cards.${card.id}.desc`) }}</span>
        <em
          v-for="s in synergiesFor(card)"
          :key="s"
          class="synergy"
        >{{ t('completesSynergy', { name: t(`synergies.${s}`) }) }}</em>
        <small><span
          class="pips"
          :aria-label="t('level', { n: (world.levels[card.id] ?? 0) + 1, max: card.max })"
        >{{ pips(card) }}</span> {{ t(`rarity.${card.rarity}`) }}</small>
      </button>
    </div>
  </div>
</template>

<style scoped>
.playfield { position: absolute; inset: 0; touch-action: none; user-select: none; }
.playfield :deep(canvas) { display: block; }
.pause { position: absolute; top: 4px; right: 8px; z-index: 1; min-width: 44px; min-height: 40px; padding: 0 10px; opacity: .8; }
.hud { position: absolute; top: 8px; left: 12px; z-index: 1; pointer-events: none; font-weight: bold; }
.overlay { position: absolute; inset: 0; z-index: 2; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 12px; background: rgba(8, 8, 20, .7); }
.overlay h2, .overlay p { margin: 0; }
.bossbar { position: absolute; top: 34px; left: 12px; right: 12px; height: 8px; z-index: 1; background: rgba(0,0,0,.5); border-radius: 4px; pointer-events: none; }
.bossbar-fill { height: 100%; background: #e0584a; border-radius: 4px; }
.bossbar-mark { position: absolute; top: -2px; bottom: -2px; width: 2px; margin-left: -1px; background: rgba(255,255,255,.55); }
.card { display: flex; flex-direction: column; gap: 4px; width: min(300px, 86vw); text-align: left; background: #1d2447;
  border-width: 2px; }
.card span { opacity: .9; }
.card small { opacity: .65; }
.card.weapon { border-color: #4a8be0; }
.joy { position: absolute; z-index: 1; width: 112px; height: 112px; margin: -56px 0 0 -56px; border-radius: 50%;
  border: 2px solid rgba(191, 228, 255, .5); background: rgba(191, 228, 255, .08); pointer-events: none; }
.joy-knob { position: absolute; left: 36px; top: 36px; width: 40px; height: 40px; border-radius: 50%; background: rgba(191, 228, 255, .6); }
.special-btn { position: absolute; right: 12px; bottom: 16px; z-index: 1; min-width: 96px; min-height: 56px;
  background: linear-gradient(to top, #3a6fb0 var(--charge), #26305a var(--charge)); opacity: .85; }
.special-btn.ready { border-color: #bfe4ff; box-shadow: 0 0 12px #5aa8ff; opacity: 1; }
.special-btn.active { background: #5aa8ff; }
.card.projectile { border-color: #4ac8e0; }
.card.element { border-color: #a070e0; }
.card.special { border-color: #d8c050; }
.card.control { border-color: #58b98a; }
.card.risk { border-color: #e0584a; }
.card.rare { background: #2a2a58; outline: 1px solid rgba(255, 255, 255, .35); outline-offset: -6px; }
.card.epic { background: #4a2a58; box-shadow: 0 0 14px rgba(224, 160, 255, .7); }
.card .synergy { font-style: normal; font-size: .85em; color: #ffe27a; }
.card .pips { letter-spacing: 2px; }
.card { position: relative; }
.card:has(.picture) { padding-right: 60px; }
.card .picture { position: absolute; right: 10px; top: 50%; width: 40px; height: 40px; transform: translateY(-50%); pointer-events: none; }
.special-btn .charges { position: absolute; top: 2px; right: 6px; font-size: .75em; font-weight: bold; }
</style>
