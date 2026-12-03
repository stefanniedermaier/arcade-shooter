<script setup lang="ts">
import { Application, Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { FIELD_H, FIELD_W, fitField } from './field';
import { cloudScale, offerCards, takeCard, type CardDef, type CardId } from './cards';
import { bossHealth, CHIMNEY_R } from './boss';
import { JOY_RADIUS, joystickMove, loadInputMode } from './settings';
import { unlock, type AvatarId } from './save';
import { activateSpecial, applyCard, createBossWorld, createWorld, step, type Input, type Status } from './sim';
import { ENEMY_DEFS, type EnemyKind } from './enemies';
import { SECTION_COUNT, buildSection } from './waves';

const props = defineProps<{ avatar: AvatarId }>();
const emit = defineEmits<{ (e: 'exit'): void }>();
const { t } = useI18n();

const host = ref<HTMLDivElement>();
const status = ref<Status>('playing');
const kills = ref(0);
/** `?section=N` starts at section N: a test aid for playing later sections directly. */
const startSection = Math.min(Math.max(Number(new URLSearchParams(location.search).get('section')) || 1, 1), SECTION_COUNT + 1);
const section = ref(startSection);
const offer = ref<CardDef[]>([]);
/** Boss health as a fraction, null outside the boss fight. */
const bossHp = ref<number | null>(null);
const newUnlock = ref(false);
/** Wolkenbruch charge 0 to 1 and whether it is running, for the special button. */
const charge = ref(0);
const knob = computed(() => {
  if (!joy.value) return { x: 0, y: 0 };
  const dx = joy.value.x - joy.value.ox;
  const dy = joy.value.y - joy.value.oy;
  const k = Math.min(1, JOY_RADIUS / (Math.hypot(dx, dy) || 1));
  return { x: dx * k, y: dy * k };
});
const stormActive = ref(false);

const KEY_SPEED = 260;
let app: Application | undefined;
let destroyed = false;
let world = startSection > SECTION_COUNT ? createBossWorld({}, 0, 0, props.avatar) : createWorld(buildSection(startSection), {}, 0, startSection, 0, props.avatar);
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
  if (pointerId !== null) return;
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
  if (k === ' ') {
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
  keys.clear();
  pointerId = null;
  joy.value = null;
}

function readInput(dt: number): Input {
  let dx = pendingDx;
  let dy = pendingDy;
  pendingDx = pendingDy = 0;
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
  world = createWorld(buildSection(1), {}, 0, 1, 0, props.avatar);
  status.value = 'playing';
  kills.value = 0;
  section.value = 1;
  offer.value = [];
  bossHp.value = null;
  newUnlock.value = false;
  charge.value = 0;
}

/** A pick after an elite resumes the section; a pick after a section starts the next one. */
function pickCard(id: CardId) {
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
  offer.value = [];
  status.value = world.status;
}

// ---- rendering: simple placeholder textures, one sprite pool per entity kind
function makeTextures(a: Application) {
  const tex = (g: Graphics): Texture => a.renderer.generateTexture({ target: g, resolution: 2, antialias: true });

  const cloud = new Graphics();
  for (const [x, y, r] of [[26, 30, 16], [44, 22, 20], [64, 28, 17], [78, 34, 11], [48, 36, 18]]) cloud.circle(x, y, r);
  cloud.fill('#8f9bc4');
  for (let i = 0; i < 26; i++) cloud.moveTo(12 + i * 3, 46).lineTo(26 + i * 3, 18);
  cloud.stroke({ color: '#283264', width: 1, alpha: 0.55 });

  const drop = new Graphics().moveTo(6, 0).bezierCurveTo(11, 8, 11, 15, 6, 15).bezierCurveTo(1, 15, 1, 8, 6, 0).fill('#bfe4ff');

  const puff = new Graphics();
  for (const [x, y, r] of [[14, 26, 12], [28, 20, 15], [42, 28, 11], [28, 34, 14]]) puff.circle(x, y, r);
  puff.fill('#4b3a34');
  puff.rect(18, 24, 7, 2).rect(31, 24, 7, 2).fill('#ff7a2a');

  const flake = new Graphics().poly([9, 0, 18, 9, 9, 18, 0, 9]).fill('#3a3a4a').circle(9, 9, 2.5).fill('#ff7a2a');

  const drone = new Graphics().roundRect(0, 6, 30, 14, 5).fill('#3d3a46').rect(6, 0, 4, 8).rect(20, 0, 4, 8).fill('#2b2933');
  drone.rect(7, 11, 5, 2).rect(18, 11, 5, 2).fill('#ff7a2a');

  const ember = new Graphics().poly([6, 0, 12, 6, 6, 12, 0, 6]).fill('#ffb25a');
  ember.circle(6, 6, 7).fill({ color: '#ff7828', alpha: 0.35 });

  const slits = (g: Graphics, x: number, y: number, gap: number) => g.rect(x, y, 5, 2).rect(x + gap, y, 5, 2).fill('#ff7a2a');

  const bag = new Graphics().poly([4, 6, 14, 0, 24, 5, 28, 18, 22, 30, 12, 28, 3, 22]).fill({ color: '#d8dde8', alpha: 0.8 });
  bag.moveTo(14, 0).lineTo(14, 10).moveTo(8, 12).lineTo(20, 24).stroke({ color: '#9aa3b8', width: 1, alpha: 0.7 });
  slits(bag, 7, 14, 9);

  const bottle = new Graphics().roundRect(0, 8, 22, 30, 7).fill({ color: '#8fc4d8', alpha: 0.9 }).rect(6, 0, 10, 9).fill('#e0584a');
  slits(bottle, 4, 20, 9);

  const stack = new Graphics().rect(0, 10, 40, 42).fill('#5a4a44').rect(-3, 0, 46, 12).fill('#3a2f2c');
  slits(stack, 11, 26, 14);

  const oil = new Graphics().circle(22, 20, 18).fill('#1c1a22').poly([12, 32, 32, 32, 22, 50]).fill('#1c1a22');
  slits(oil, 10, 18, 14);

  const chimney = new Graphics().rect(0, 6, 46, 46).fill('#5a4a44').rect(-3, 0, 52, 12).fill('#3a2f2c');
  slits(chimney, 12, 26, 17);
  const stump = new Graphics().rect(0, 0, 46, 14).fill('#2a2320');
  const base = new Graphics().rect(0, 0, FIELD_W, 100).fill('#2f2724');
  for (let i = 0; i < 7; i++) base.rect(20 + i * 48, 30, 18, 10);
  base.fill('#ff7a2a');

  return {
    chimney: tex(chimney), stump: tex(stump), base: tex(base),
    cloud: tex(cloud), drop: tex(drop), ember: tex(ember),
    smogPuff: tex(puff), sootFlake: tex(flake), exhaustDrone: tex(drone),
    plasticBag: tex(bag), plasticBottle: tex(bottle), smokestack: tex(stack), oilDrop: tex(oil),
  };
}

class Pool {
  private sprites: Sprite[] = [];
  constructor(private readonly layer: Container, private readonly texture: Texture) {}

  sync<T>(items: T[], place: (s: Sprite, item: T) => void): void {
    while (this.sprites.length < items.length) {
      const s = new Sprite(this.texture);
      s.anchor.set(0.5);
      this.layer.addChild(s);
      this.sprites.push(s);
    }
    this.sprites.forEach((s, i) => {
      s.visible = i < items.length;
      if (s.visible) place(s, items[i]);
    });
  }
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

  const textures = makeTextures(app);
  const world3 = new Container();
  const sky = new Graphics().rect(0, 0, FIELD_W, FIELD_H).fill('#2a2350');
  const smog = new Graphics().rect(0, FIELD_H * 0.55, FIELD_W, FIELD_H * 0.45).fill({ color: '#4a3328', alpha: 0.6 });
  const bossLayer = new Container();
  const enemyLayer = new Container();
  const shotLayer = new Container();
  const arcLayer = new Graphics();
  const cloudSprite = new Sprite(textures.cloud);
  cloudSprite.anchor.set(0.5);
  const clip = new Graphics().rect(0, 0, FIELD_W, FIELD_H).fill('#fff');
  world3.mask = clip;
  world3.addChild(clip, sky, smog, bossLayer, enemyLayer, shotLayer, arcLayer, cloudSprite);
  app.stage.addChild(world3);

  const bossBase = new Sprite(textures.base);
  bossBase.position.set(0, FIELD_H - 100);
  const chimneySprites = [0, 1, 2].map(() => {
    const sp = new Sprite(textures.chimney);
    sp.anchor.set(0.5);
    return sp;
  });
  const bossSmog = new Graphics().rect(0, 0, FIELD_W, FIELD_H).fill({ color: '#1a1410', alpha: 0.4 });
  bossSmog.visible = false;
  bossLayer.addChild(bossBase, ...chimneySprites, bossSmog);
  bossLayer.visible = false;
  const kinds = Object.keys(ENEMY_DEFS) as EnemyKind[];
  const enemyPools = new Map(kinds.map((k) => [k, new Pool(enemyLayer, textures[k])]));
  const embers = new Pool(shotLayer, textures.ember);
  const drops = new Pool(shotLayer, textures.drop);

  const layout = () => {
    const fit = fitField(app!.screen.width, app!.screen.height);
    scale = fit.scale;
    world3.scale.set(fit.scale);
    world3.position.set(fit.x, fit.y);
  };
  app.renderer.on('resize', layout);
  layout();

  app.ticker.add((ticker) => {
    const dt = Math.min(ticker.deltaMS / 1000, 0.05);
    step(world, dt, readInput(dt));
    if (world.status !== status.value) {
      status.value = world.status;
      if (world.status === 'pick') offer.value = offerCards(world.levels, Math.random, 3, 'rare', world.avatar);
      if (world.status === 'cleared') {
        offer.value = offerCards(world.levels, Math.random, 3, world.section >= SECTION_COUNT ? 'epic' : undefined, world.avatar);
      }
      if (world.status === 'won') newUnlock.value = unlock('thundercell');
    }
    if (world.kills !== kills.value) kills.value = world.kills;
    const c = Math.round(world.special.charge * 100) / 100;
    if (c !== charge.value) charge.value = c;
    const on = world.special.active > 0;
    if (on !== stormActive.value) stormActive.value = on;

    arcLayer.clear();
    for (const arc of world.arcs) {
      // jagged bolt: every segment is broken into a few offset points
      arcLayer.moveTo(arc.pts[0][0], arc.pts[0][1]);
      for (let i = 1; i < arc.pts.length; i++) {
        const [x0, y0] = arc.pts[i - 1];
        const [x1, y1] = arc.pts[i];
        const n = 5;
        for (let k = 1; k < n; k++) arcLayer.lineTo(x0 + ((x1 - x0) * k) / n + (Math.random() - 0.5) * 14, y0 + ((y1 - y0) * k) / n + (Math.random() - 0.5) * 14);
        arcLayer.lineTo(x1, y1);
      }
    }
    arcLayer.stroke({ color: '#bfe4ff', width: 2.5 });
    cloudSprite.tint = world.avatar === 'thundercell' ? 0xb8a8e8 : 0xffffff;
    cloudSprite.position.set(world.player.x, world.player.y);
    cloudSprite.alpha = world.status === 'dead' ? 0.35 : 1;
    cloudSprite.scale.set(cloudScale(world.player.r));
    const boss = world.boss;
    bossLayer.visible = !!boss;
    const hp = boss ? bossHealth(boss) : null;
    if (hp !== bossHp.value) bossHp.value = hp;
    if (boss) {
      boss.chimneys.forEach((c, i) => {
        const sp = chimneySprites[i];
        sp.position.set(c.x, c.y + (c.hp > 0 ? 0 : CHIMNEY_R - 7));
        sp.texture = c.hp > 0 ? textures.chimney : textures.stump;
        const g = Math.round(150 + 105 * Math.max(0, c.hp / c.maxHp));
        sp.tint = (255 << 16) | (g << 8) | g;
      });
      bossSmog.visible = boss.phase >= 2;
    }
    for (const k of kinds) enemyPools.get(k)!.sync(world.enemies.filter((e) => e.kind === k), (sp, e) => sp.position.set(e.x, e.y));
    embers.sync(world.enemyShots, (s, sh) => s.position.set(sh.x, sh.y));
    drops.sync(world.shots, (s, sh) => {
      s.position.set(sh.x, sh.y);
      s.scale.set(sh.r / 3);
      s.rotation = Math.atan2(-sh.vx, sh.vy);
    });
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
      v-if="status === 'playing'"
      class="special"
      :class="{ ready: charge >= 1, active: stormActive }"
      type="button"
      :disabled="charge < 1"
      :style="{ '--charge': `${Math.round(charge * 100)}%` }"
      @pointerdown.stop
      @click="activateSpecial(world)"
    >
      {{ t(`specials.${props.avatar}`) }}
    </button>
    <div
      v-if="bossHp !== null"
      class="bossbar"
    >
      <div
        class="bossbar-fill"
        :style="{ width: `${Math.round(bossHp * 100)}%` }"
      />
    </div>
    <div
      v-if="status === 'dead'"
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
      <h2>{{ status === 'pick' ? t('elitePick') : section >= SECTION_COUNT ? t('bossAhead') : t('sectionCleared') }}</h2>
      <p>{{ t('pickCard') }}</p>
      <button
        v-for="card in offer"
        :key="card.id"
        class="card"
        :class="[card.category, card.rarity]"
        type="button"
        @click="pickCard(card.id)"
      >
        <strong>{{ t(`cards.${card.id}.name`) }}</strong>
        <span>{{ t(`cards.${card.id}.desc`) }}</span>
        <small>{{ t(`rarity.${card.rarity}`) }} · {{ t('level', { n: (world.levels[card.id] ?? 0) + 1, max: card.max }) }}</small>
      </button>
    </div>
  </div>
</template>

<style scoped>
.playfield { position: absolute; inset: 0; touch-action: none; user-select: none; }
.playfield :deep(canvas) { display: block; }
.hud { position: absolute; top: 8px; left: 12px; z-index: 1; pointer-events: none; font-weight: bold; }
.overlay { position: absolute; inset: 0; z-index: 2; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 12px; background: rgba(8, 8, 20, .7); }
.overlay h2, .overlay p { margin: 0; }
.bossbar { position: absolute; top: 34px; left: 12px; right: 12px; height: 8px; z-index: 1; background: rgba(0,0,0,.5); border-radius: 4px; pointer-events: none; }
.bossbar-fill { height: 100%; background: #e0584a; border-radius: 4px; }
.card { display: flex; flex-direction: column; gap: 4px; width: min(300px, 86vw); text-align: left; background: #1d2447;
  border-width: 2px; }
.card span { opacity: .9; }
.card small { opacity: .65; }
.card.weapon { border-color: #4a8be0; }
.joy { position: absolute; z-index: 1; width: 112px; height: 112px; margin: -56px 0 0 -56px; border-radius: 50%;
  border: 2px solid rgba(191, 228, 255, .5); background: rgba(191, 228, 255, .08); pointer-events: none; }
.joy-knob { position: absolute; left: 36px; top: 36px; width: 40px; height: 40px; border-radius: 50%; background: rgba(191, 228, 255, .6); }
.special { position: absolute; right: 12px; bottom: 16px; z-index: 1; min-width: 96px; min-height: 56px;
  background: linear-gradient(to top, #3a6fb0 var(--charge), #26305a var(--charge)); opacity: .85; }
.special.ready { border-color: #bfe4ff; box-shadow: 0 0 12px #5aa8ff; opacity: 1; }
.special.active { background: #5aa8ff; }
.card.special { border-color: #d8c050; }
.card.control { border-color: #58b98a; }
.card.risk { border-color: #e0584a; }
.card.rare { background: #2a2a58; }
.card.epic { background: #4a2a58; }
</style>
