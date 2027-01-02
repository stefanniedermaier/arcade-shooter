<script setup lang="ts">
/**
 * Wetterkunde (weather guide, 2026-12-10): explains every sign of the game – how a shop card is read, the card
 * pictograms (base signs and modifiers), the categories and rarities, the enemy statuses, the HUD – and lists every
 * card and synergy of an unlocked cloud.
 */
import { computed, nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { CARDS, cardsFor, recipesFor, type Category } from '../game/cards';
import ModIcon from '../game/ModIcon.vue';
import { RANDOM_MOD_IDS } from '../game/randomizer';
import { MODS as RUN_MODS } from '../game/modes';
import { BASE_GLYPH, EXTRA_SIGNS, MODS, SIGNS, baseIcon, cardIcon, glyphIcon, modIcon } from '../game/cardIcons';
import { cardTextKey } from '../game/cardText';
import CardIcon from '../game/CardIcon.vue';
import { ALL_AVATARS, loadUnlocked, type AvatarId } from '../game/save';
import ScreenHeader from './ScreenHeader.vue';
import { spriteUrl } from '../game/sprites';
import { cloudSprite } from '../game/spriteUrls';

const props = defineProps<{ avatar: AvatarId }>();
const emit = defineEmits<{ (e: 'back'): void }>();
const { t, te } = useI18n();

const CATEGORIES: Category[] = ['weapon', 'projectile', 'element', 'control', 'special', 'risk'];
const unlocked = loadUnlocked();
const cloud = ref<AvatarId>(unlocked.includes(props.avatar) ? props.avatar : 'rainCloud');
const cards = computed(() =>
  CATEGORIES.map((c) => ({ c, list: cardsFor(cloud.value).filter((d) => d.category === c) })),
);
const recipes = computed(() => recipesFor(cloud.value));
const specialIcon = computed(() => spriteUrl(cloudSprite(cloud.value, 'city')));
const categoryOf = (id: string) => CARDS.find((c) => c.id === id)!.category;
/** The HUD items; the funnel gauge only once the tornado cloud is unlocked. */
const hudItems = [...['wave', 'score', 'coins'], ...(unlocked.includes('tornadoCloud') ? ['funnel'] : []), ...(unlocked.includes('bloodSnowCloud') ? ['rage'] : []), 'special', 'pause'];

/** The statuses; Zersetzt only once the acid cloud is unlocked. */
const statuses = ['nass', 'chill', 'gust', 'ice', ...(unlocked.includes('acidCloud') ? ['rot'] : [])];
/** The quick navigation: one chip per part; the chip of the part at the top of the view is marked. */
const PARTS = ['read', 'cats', 'signs', 'extras', 'mods', 'status', 'hud', 'cards', 'syn', 'modes', 'ach'] as const;
type Part = (typeof PARTS)[number];
const page = ref<HTMLElement | null>(null);
const nav = ref<HTMLElement | null>(null);
const current = ref<Part>('read');
/** Past this scroll depth a round button brings the reader back to the top. */
const TOP_AFTER = 480;
const showTop = ref(false);
const NAV_SPACE = 64;
/** While a jump scrolls, the chosen chip stays marked. */
let pinnedUntil = 0;
watch(current, async () => {
  await nextTick();
  const n = nav.value, chip = n?.querySelector<HTMLElement>('.on');
  if (n && chip) n.scrollTo({ left: chip.offsetLeft - (n.clientWidth - chip.offsetWidth) / 2 });
});
/*
 * Desktop: the chip row can be dragged with the mouse and turned with the wheel (touch scrolls it natively). A drag
 * that moved swallows the click at its end, so it does not jump.
 */
const DRAG_SLOP = 5;
const drag = ref<{ x: number; left: number; moved: boolean } | null>(null);
let swallow = false;
function dragStart(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || e.button !== 0 || !nav.value) return;
  drag.value = { x: e.clientX, left: nav.value.scrollLeft, moved: false };
}
function dragMove(e: PointerEvent) {
  const d = drag.value;
  if (!d || !nav.value) return;
  const dx = e.clientX - d.x;
  if (!d.moved && Math.abs(dx) > DRAG_SLOP) {
    d.moved = true;
    nav.value.setPointerCapture(e.pointerId);
  }
  if (d.moved) nav.value.scrollLeft = d.left - dx;
}
function dragEnd(e: PointerEvent) {
  if (drag.value?.moved) {
    swallow = true;
    if (nav.value?.hasPointerCapture(e.pointerId)) nav.value.releasePointerCapture(e.pointerId);
  }
  drag.value = null;
}
function swallowClick(e: MouseEvent) {
  if (!swallow) return;
  swallow = false;
  e.stopPropagation();
  e.preventDefault();
}
/** A vertical wheel turn scrolls the chips sideways while there is room to scroll; at either end the page scrolls on. */
function wheel(e: WheelEvent) {
  const n = nav.value;
  if (!n || Math.abs(e.deltaX) > Math.abs(e.deltaY) || n.scrollWidth <= n.clientWidth) return;
  const max = n.scrollWidth - n.clientWidth;
  if ((e.deltaY < 0 && n.scrollLeft <= 0) || (e.deltaY > 0 && n.scrollLeft >= max - 1)) return;
  e.preventDefault();
  n.scrollLeft = Math.max(0, Math.min(max, n.scrollLeft + e.deltaY));
}

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduced';
function jump(k: Part) {
  const el = page.value?.querySelector<HTMLElement>(`#guide-${k}`);
  if (!el || !page.value) return;
  page.value.scrollTo({ top: el.offsetTop - NAV_SPACE, behavior: reduced() ? 'auto' : 'smooth' });
  current.value = k;
  pinnedUntil = performance.now() + 1200;
}
function toTop() {
  page.value?.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
  current.value = PARTS[0];
  pinnedUntil = performance.now() + 1200;
}
function track() {
  const p = page.value;
  if (p) showTop.value = p.scrollTop > TOP_AFTER;
  if (!p || performance.now() < pinnedUntil) return;
  let k: Part = PARTS[0];
  for (const id of PARTS) {
    const el = p.querySelector<HTMLElement>(`#guide-${id}`);
    if (el && el.offsetTop - NAV_SPACE - 8 <= p.scrollTop) k = id;
  }
  if (p.scrollTop + p.clientHeight >= p.scrollHeight - 4) k = PARTS[PARTS.length - 1];
  current.value = k;
}
</script>

<template>
  <section
    ref="page"
    class="page guide-page"
    @scroll.passive="track"
  >
    <ScreenHeader
      :title="t('glossary.title')"
      @back="emit('back')"
    />
    <p>{{ t('glossary.intro') }}</p>
    <nav
      ref="nav"
      class="guide-nav"
      :class="{ dragging: drag?.moved }"
      :aria-label="t('glossary.navLabel')"
      @pointerdown="dragStart"
      @pointermove="dragMove"
      @pointerup="dragEnd"
      @pointercancel="dragEnd"
      @wheel="wheel"
      @click.capture="swallowClick"
    >
      <button
        v-for="k in PARTS"
        :key="k"
        type="button"
        :class="{ on: current === k }"
        :aria-current="current === k ? 'true' : undefined"
        @click="jump(k)"
      >
        {{ t(`glossary.nav.${k}`) }}
      </button>
    </nav>

    <section
      id="guide-read"
      class="part"
    >
      <h2>{{ t('glossary.readCard') }}</h2>
      <div class="sample">
        <div class="tile-sample rare weapon">
          <span class="band">{{ t('rarity.rare') }}</span>
          <span class="lock"><svg
            viewBox="0 0 24 24"
            aria-hidden="true"
          ><path d="M7.5 11V8a4.5 4.5 0 0 1 8.7-1.6" /><rect
            x="4.5"
            y="11"
            width="15"
            height="10"
            rx="2.5"
          /></svg></span>
          <span class="info">i</span>
          <span class="cat">{{ t('glossary.cat.weapon.name') }}</span>
          <strong>{{ t('cards.fatDrops.name') }}</strong>
          <span class="desc">{{ t('cards.fatDrops.desc') }}</span>
          <em class="synergy">★ {{ t('shop.synergy') }}</em>
          <small class="pips"><i class="on" /><i /><i /></small>
          <b class="price"><span class="coin" />25</b>
          <span class="picture"><CardIcon :markup="cardIcon('fatDrops', 'weapon', 'rainCloud')" /></span>
        </div>
        <ol class="legend">
          <li>{{ t('glossary.parts.band') }}</li>
          <li>{{ t('glossary.parts.edge') }}</li>
          <li>{{ t('glossary.parts.icon') }}</li>
          <li>{{ t('glossary.parts.pips') }}</li>
          <li>{{ t('glossary.parts.synergy') }}</li>
          <li>{{ t('glossary.parts.price') }}</li>
          <li>{{ t('glossary.parts.lock') }}</li>
          <li>{{ t('glossary.parts.info') }}</li>
        </ol>
      </div>
    </section>

    <section
      id="guide-cats"
      class="part"
    >
      <h2>{{ t('glossary.categories') }}</h2>
      <ul class="rows">
        <li
          v-for="c in CATEGORIES"
          :key="c"
        >
          <span
            class="swatch"
            :style="{ background: `var(--cat-${c})` }"
          />
          <span><b>{{ t(`glossary.cat.${c}.name`) }}</b> – {{ t(`glossary.cat.${c}.text`) }}</span>
        </li>
      </ul>
      <p class="muted">
        {{ t('glossary.rarities') }}
      </p>
    </section>

    <section
      id="guide-signs"
      class="part"
    >
      <h2>{{ t('glossary.signs') }}</h2>
      <p class="muted">
        {{ t('glossary.signsIntro') }}
      </p>
      <ul class="rows">
        <li
          v-for="a in ALL_AVATARS"
          :key="a"
        >
          <span class="ic"><CardIcon :markup="baseIcon(a)" /></span>
          <span><b>{{ t('glossary.weaponOf', { cloud: t(`avatars.${a}`) }) }}</b> – {{ t(`glossary.weapons.${BASE_GLYPH[a]}`) }}</span>
        </li>
        <li
          v-for="g in SIGNS"
          :key="g"
        >
          <span class="ic"><CardIcon :markup="glyphIcon(g, g === 'star' ? 'special' : g === 'cloud' ? 'control' : g === 'foe' ? 'element' : 'weapon')" /></span>
          <span><b>{{ t(`glossary.sign.${g}.name`) }}</b> – {{ t(`glossary.sign.${g}.text`) }}</span>
        </li>
      </ul>
    </section>

    <section
      id="guide-extras"
      class="part"
    >
      <h2>{{ t('glossary.extras') }}</h2>
      <p class="muted">
        {{ t('glossary.extrasIntro') }}
      </p>
      <ul class="rows">
        <li
          v-for="g in EXTRA_SIGNS"
          :key="g"
        >
          <span class="ic"><CardIcon :markup="glyphIcon(g, 'projectile')" /></span>
          <span><b>{{ t(`glossary.extra.${g}`) }}</b></span>
        </li>
      </ul>
    </section>

    <section
      id="guide-mods"
      class="part"
    >
      <h2>{{ t('glossary.mods') }}</h2>
      <p class="muted">
        {{ t('glossary.modsIntro') }}
      </p>
      <ul class="rows grid2">
        <li
          v-for="m in MODS"
          :key="m"
        >
          <span class="ic small"><CardIcon :markup="modIcon(m)" /></span>
          <span>{{ t(`glossary.mod.${m}`) }}</span>
        </li>
      </ul>
    </section>

    <section
      id="guide-status"
      class="part"
    >
      <h2>{{ t('glossary.statuses') }}</h2>
      <ul class="rows">
        <li
          v-for="s in statuses"
          :key="s"
        >
          <span
            class="swatch round"
            :class="s"
          />
          <span><b>{{ t(`glossary.status.${s}.name`) }}</b> – {{ t(`glossary.status.${s}.text`) }}</span>
        </li>
      </ul>
    </section>

    <section
      id="guide-hud"
      class="part"
    >
      <h2>{{ t('glossary.hud') }}</h2>
      <ul class="rows">
        <li
          v-for="h in hudItems"
          :key="h"
        >
          <span
            class="hud-ic"
            aria-hidden="true"
          >
            <span
              v-if="h === 'wave'"
              class="h-bar"
            ><span /></span>
            <span v-else-if="h === 'score'">220</span>
            <span v-else-if="h === 'coins'"><span class="coin" />16</span>
            <span
              v-else-if="h === 'funnel'"
              class="h-funnel"
            ><span /><span /><span class="drain" /></span>
            <span
              v-else-if="h === 'rage'"
              class="h-rage"
            ><span /><span /><span /></span>
            <span
              v-else-if="h === 'special'"
              class="h-special"
            ><img
              :src="specialIcon"
              alt=""
            ></span>
            <span v-else>❚❚</span>
          </span>
          <span><b>{{ t(`glossary.hudItem.${h}.name`) }}</b> – {{ t(`glossary.hudItem.${h}.text`) }}</span>
        </li>
      </ul>
    </section>

    <section
      id="guide-cards"
      class="part"
    >
      <h2>{{ t('glossary.allCards') }}</h2>
      <div
        class="clouds"
        role="radiogroup"
        :aria-label="t('chooseCloud')"
      >
        <button
          v-for="a in unlocked"
          :key="a"
          type="button"
          role="radio"
          :aria-checked="cloud === a"
          :class="{ on: cloud === a }"
          @click="cloud = a"
        >
          {{ t(`avatars.${a}`) }}
        </button>
      </div>
      <p
        v-if="unlocked.length < ALL_AVATARS.length"
        class="muted"
      >
        {{ t('glossary.moreClouds') }}
      </p>
      <p><b>{{ t('glossary.weaponOf', { cloud: t(`avatars.${cloud}`) }) }}</b> – {{ t(`glossary.weapons.${BASE_GLYPH[cloud]}`) }}</p>
      <p><b>{{ t('cloudInfo.special', { name: t(`specials.${cloud}`) }) }}</b> – {{ t(`specialText.${cloud}`) }}</p>
      <template
        v-for="g in cards"
        :key="g.c"
      >
        <h3>{{ t(`glossary.cat.${g.c}.name`) }}</h3>
        <ul class="rows">
          <li
            v-for="c in g.list"
            :key="c.id"
          >
            <span class="ic"><CardIcon :markup="cardIcon(c.id, c.category, cloud)" /></span>
            <span><b>{{ t(`cards.${c.id}.name`) }}</b> <small class="muted">{{ t(`rarity.${c.rarity}`) }} · {{ t('glossary.max', { n: c.max }) }}</small><br>{{ t(cardTextKey(te, cloud, c.id, 'more')) }}</span>
          </li>
        </ul>
      </template>
    </section>

    <section
      id="guide-syn"
      class="part"
    >
      <h2>{{ t('glossary.synergies', { cloud: t(`avatars.${cloud}`) }) }}</h2>
      <p class="muted">
        {{ t('glossary.synergiesIntro') }}
      </p>
      <ul class="rows">
        <li
          v-for="r in recipes"
          :key="r.id + r.card"
          class="recipe"
        >
          <span class="ic"><CardIcon :markup="r.left ? cardIcon(r.left, categoryOf(r.left), cloud) : baseIcon(cloud)" /></span>
          <span aria-hidden="true">+</span>
          <span class="ic"><CardIcon :markup="cardIcon(r.card, categoryOf(r.card), cloud)" /></span>
          <span><b>{{ t(`synergies.${r.id}.name`) }}</b> <small class="muted">({{ t(r.left ? `cards.${r.left}.name` : `avatars.${cloud}`) }} + {{ t(`cards.${r.card}.name`) }})</small><br>{{ t(`synergies.${r.id}.desc`) }}</span>
        </li>
      </ul>
    </section>
    <section
      id="guide-modes"
      class="part"
    >
      <h2>{{ t('glossary.runModes.title') }}</h2>
      <p>{{ t('glossary.runModes.intro') }}</p>
      <p>{{ t('glossary.runModes.tour') }}</p>
      <p>{{ t('glossary.runModes.rush') }}</p>
      <p>{{ t('glossary.runModes.rules') }}</p>
      <p>{{ t('glossary.runModes.over') }}</p>
      <p>{{ t('glossary.runModes.weather') }}</p>
      <ul class="rows">
        <li
          v-for="m in RUN_MODS"
          :key="m"
        >
          <span><b>{{ t(`mods.${m}.name`) }}</b> – {{ t(`mods.${m}.text`) }}</span>
        </li>
      </ul>
      <p>{{ t('glossary.runModes.random') }}</p>
      <p>{{ t('glossary.runModes.tokens') }}</p>
      <p>{{ t('glossary.runModes.glitches') }}</p>
      <ul class="rows">
        <li
          v-for="m in RANDOM_MOD_IDS"
          :key="m"
        >
          <ModIcon :id="m" />
          <span><b>{{ t(`random.names.${m}`) }}</b> – {{ t(`random.texts.${m}`) }}</span>
        </li>
      </ul>
      <p class="muted">
        {{ t('glossary.runModes.save') }}
      </p>
    </section>
    <section
      id="guide-ach"
      class="part"
    >
      <h2>{{ t('glossary.achievements.title') }}</h2>
      <p>{{ t('glossary.achievements.intro') }}</p>
      <p>{{ t('glossary.achievements.clouds') }}</p>
      <p class="muted">
        {{ t('glossary.achievements.when') }}
      </p>
    </section>
    <button
      type="button"
      class="to-top"
      :class="{ shown: showTop }"
      :aria-label="t('glossary.toTop')"
      :title="t('glossary.toTop')"
      :tabindex="showTop ? undefined : -1"
      :aria-hidden="showTop ? undefined : 'true'"
      @click="toTop"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
      ><path d="M12 19V6M6 11.5L12 5.5l6 6" /></svg>
    </button>
  </section>
</template>

<style scoped>
/* the page is its own scroll box: the sections are measured from it. No padding above, so nothing scrolls by over the
   sticky chip row; the header keeps its distance by a margin instead. */
.guide-page { position: relative; padding-top: 0; }
.guide-page > :first-child { margin-top: 4px; }
/* back to the top: kept in the flow at the very end, but taking no room, and pinned to the bottom right while scrolling */
.to-top { position: sticky; bottom: max(var(--sp-3), env(safe-area-inset-bottom)); align-self: flex-end; flex: none; z-index: 3;
  width: var(--tap); height: var(--tap); margin-top: calc(-1 * var(--tap) - var(--sp-3)); margin-right: var(--sp-1); padding: 0;
  display: flex; align-items: center; justify-content: center; border-radius: 50%; background: var(--primary); color: var(--on-primary);
  border-color: var(--primary); box-shadow: var(--shadow); opacity: 0; transform: translateY(8px); pointer-events: none;
  transition: opacity .2s, transform .2s; }
.to-top.shown { opacity: 1; transform: none; pointer-events: auto; }
.to-top svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
@media (prefers-reduced-motion: reduce) { .to-top { transition: none; } }
:root[data-motion='reduced'] .to-top { transition: none; }
.guide-nav { flex: none; position: sticky; scroll-behavior: auto; top: 0; z-index: 2; display: flex; gap: var(--sp-1); overflow-x: auto; scrollbar-width: none;
  margin: 0 -6px; padding: var(--sp-2) 6px; background: var(--bg); border-bottom: 1px solid var(--line); }
.guide-nav::-webkit-scrollbar { display: none; }
/* with a mouse: a grab hand and a thin scrollbar show that the row moves */
@media (hover: hover) and (pointer: fine) {
  .guide-nav { cursor: grab; scrollbar-width: thin; scrollbar-color: var(--line) transparent; padding-bottom: var(--sp-1); }
  .guide-nav::-webkit-scrollbar { display: block; height: 6px; }
  .guide-nav::-webkit-scrollbar-thumb { background: var(--line); border-radius: 3px; }
  .guide-nav button { cursor: pointer; }
  .guide-nav.dragging, .guide-nav.dragging button { cursor: grabbing; user-select: none; }
}
.guide-nav button { flex: none; min-height: 36px; padding: var(--sp-1) var(--sp-3); font-size: var(--fs-small); border-radius: 999px; background: var(--surface); }
.guide-nav button.on { background: var(--primary); color: var(--on-primary); border-color: var(--primary); }
/* every part is a card of its own, with its title on a band */
.part { flex: none; display: flex; flex-direction: column; gap: var(--sp-3); background: var(--surface); border: 1px solid var(--line);
  border-radius: var(--r-card); box-shadow: var(--shadow); padding: 0 var(--sp-4) var(--sp-4); overflow: hidden; scroll-margin-top: 64px; }
.part > h2 { margin: 0 calc(-1 * var(--sp-4)); padding: var(--sp-2) var(--sp-4); background: var(--raised); border-bottom: 1px solid var(--line); }
.part + .part { margin-top: var(--sp-3); }
.guide-page h3 { font-size: 1rem; margin: var(--sp-2) 0 0; }
.rows { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--sp-2); }
.rows li { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: var(--sp-3); align-items: center; }
.rows.grid2 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.rows li.recipe { grid-template-columns: 40px auto 40px minmax(0, 1fr); gap: var(--sp-1); }
.recipe > span:nth-child(4) { margin-left: var(--sp-2); }
.ic { width: 44px; height: 44px; }
.recipe .ic { width: 40px; height: 40px; }
.ic.small { width: 34px; height: 34px; }
.swatch { width: 36px; height: 20px; border-radius: 4px; border: 1px solid var(--line); justify-self: center; }
.swatch.round { width: 26px; height: 26px; border-radius: 50%; }
/* the tints of the play field (PlayField: wet blue, ice white, gusted grey) */
.swatch.nass { background: var(--status-wet); }
.swatch.chill { background: var(--status-chill); }
.swatch.gust { background: var(--status-gust); }
.swatch.ice { background: var(--status-chill); box-shadow: inset 0 0 0 4px var(--status-wet); }
.swatch.rot { background: transparent; box-shadow: inset 0 0 0 1px var(--status-rot-edge), inset 0 0 0 4px var(--status-rot), inset 0 0 0 5px var(--status-rot-edge); }
.rows li:has(.hud-ic) { grid-template-columns: 64px minmax(0, 1fr); }
/* small copies of the HUD on its dark ground (PlayField) */
.hud-ic { box-sizing: border-box; width: 64px; height: 44px; display: flex; align-items: center; justify-content: center; border-radius: var(--r-button);
  background: var(--hud-button); color: var(--hud-ink); font-weight: bold; font-variant-numeric: tabular-nums; }
.h-rage { display: flex; align-items: center; gap: 2px; }
.h-rage span { display: block; width: 14px; height: 8px; border-radius: 3px; background: var(--hud-boss); }
.h-rage span:nth-child(3) { background: linear-gradient(90deg, var(--hud-boss) 40%, var(--hud-shade) 40%); }
.h-funnel { display: flex; align-items: center; gap: 2px; }
.h-funnel span { display: block; height: 8px; border-radius: 3px; background: var(--hud-fill); }
.h-funnel span:nth-child(1) { width: 12px; }
.h-funnel span:nth-child(2) { width: 15px; }
.h-funnel span:nth-child(3) { width: 18px; background: linear-gradient(90deg, var(--hud-active) 45%, var(--hud-shade) 45%); }
.h-bar { width: 44px; height: 8px; border-radius: 4px; background: var(--hud-shade); }
.h-bar span { display: block; width: 60%; height: 100%; border-radius: 4px; background: var(--hud-fill); }
.h-special { width: 38px; height: 38px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  background: conic-gradient(var(--hud-active) 70%, var(--hud-ring) 70%); }
.h-special img { width: 30px; height: 30px; object-fit: contain; }
.coin { display: inline-block; width: .8em; height: .8em; margin-right: 4px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, var(--coin-hi) 0 18%, var(--coin) 22%); border: 1px solid var(--coin-edge); vertical-align: -0.05em; }
.clouds { display: flex; flex-wrap: wrap; gap: var(--sp-2); }
.clouds button { padding: var(--sp-2) var(--sp-3); min-height: 0; }
.clouds button.on { background: var(--primary); color: var(--on-primary); border-color: var(--primary); }
.sample { display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: var(--sp-3); align-items: start; }
.legend { margin: 0; padding-left: 1.2em; font-size: var(--fs-small); display: flex; flex-direction: column; gap: 2px; }
/* a copy of a shop tile, not a button */
.tile-sample { position: relative; box-sizing: border-box; height: 200px; display: flex; flex-direction: column; gap: 3px; padding: 42px 10px 8px;
  background: var(--rare); border: 3px solid var(--band-rare); border-left-width: 6px; border-radius: var(--r-card); overflow: hidden; font-size: var(--fs-small); }
.tile-sample .band { position: absolute; top: 0; left: 0; right: 0; height: 40px; display: flex; align-items: center; justify-content: center;
  font-weight: 700; background: var(--band-rare); color: var(--on-band-rare); }
.tile-sample .lock, .tile-sample .info { position: absolute; top: 6px; width: 26px; height: 26px; border-radius: 50%; background: var(--surface);
  display: flex; align-items: center; justify-content: center; font-size: .75rem; border: 1px solid var(--line); }
.tile-sample .lock { left: 10px; display: flex; align-items: center; justify-content: center; }
.tile-sample .lock svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.tile-sample .cat { display: flex; align-items: center; gap: 5px; font-size: .7rem; font-weight: 600; letter-spacing: .03em; text-transform: uppercase; color: var(--mute); }
.tile-sample .cat::before { content: ''; width: 9px; height: 9px; border-radius: 2px; background: var(--cat-weapon); }
.pips { display: flex; gap: 4px; }
.pips i { box-sizing: border-box; width: 10px; height: 10px; border-radius: 50%; border: 2px solid var(--mute); }
.pips i.on { background: var(--ink); border-color: var(--ink); }
.tile-sample .info { right: 4px; font-style: italic; font-weight: 700; font-family: Georgia, serif; }
.tile-sample .desc { color: var(--mute); line-height: 1.25; }
.tile-sample .synergy { font-style: normal; color: var(--success); font-weight: 600; }
.tile-sample small { margin-top: auto; color: var(--mute); }
.tile-sample .price { color: var(--accent-ink); }
.tile-sample .coin { display: inline-block; width: .8em; height: .8em; margin-right: 4px; border-radius: 50%; background: var(--coin); border: 1px solid var(--coin-edge); vertical-align: -0.05em; }
.tile-sample .picture { position: absolute; right: 6px; bottom: 6px; width: 38px; height: 38px; }
@media (max-width: 380px) { .sample { grid-template-columns: 1fr; } .tile-sample { width: 170px; } }
</style>
