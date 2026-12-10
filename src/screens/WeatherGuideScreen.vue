<script setup lang="ts">
/**
 * Wetterkunde (weather guide, 2026-12-10): explains every sign of the game – how a shop card is read, the card
 * pictograms (base signs and modifiers), the categories and rarities, the enemy statuses, the HUD – and lists every
 * card and synergy of an unlocked cloud.
 */
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { CARDS, synergiesOf, type Category } from '../game/cards';
import { BASE_GLYPH, EXTRA_SIGNS, MODS, SIGNS, baseIcon, cardIcon, glyphIcon, modIcon } from '../game/cardIcons';
import CardIcon from '../game/CardIcon.vue';
import IconDefs from '../game/IconDefs.vue';
import { ALL_AVATARS, loadUnlocked, type AvatarId } from '../game/save';
import ScreenHeader from './ScreenHeader.vue';
import { spriteUrl } from '../game/sprites';
import { cloudSprite } from '../game/spriteUrls';

const props = defineProps<{ avatar: AvatarId }>();
const emit = defineEmits<{ (e: 'back'): void }>();
const { t } = useI18n();

const CATEGORIES: Category[] = ['weapon', 'projectile', 'element', 'control', 'special', 'risk'];
const unlocked = loadUnlocked();
const cloud = ref<AvatarId>(unlocked.includes(props.avatar) ? props.avatar : 'rainCloud');
const cards = computed(() =>
  CATEGORIES.map((c) => ({ c, list: CARDS.filter((d) => d.category === c && (!d.avatar || [d.avatar].flat().includes(cloud.value))) })),
);
const recipes = computed(() => synergiesOf(cloud.value));
const specialIcon = computed(() => spriteUrl(cloudSprite(cloud.value, 'city')));
const categoryOf = (id: string) => CARDS.find((c) => c.id === id)!.category;
</script>

<template>
  <section class="page guide-page">
    <IconDefs />
    <ScreenHeader
      :title="t('glossary.title')"
      @back="emit('back')"
    />
    <p>{{ t('glossary.intro') }}</p>

    <h2>{{ t('glossary.readCard') }}</h2>
    <div class="sample">
      <div class="tile-sample rare weapon">
        <span class="band">{{ t('rarity.rare') }}</span>
        <span class="lock">🔓</span>
        <span class="info">i</span>
        <strong>{{ t('cards.fatDrops.name') }}</strong>
        <span class="desc">{{ t('cards.fatDrops.desc') }}</span>
        <em class="synergy">★ {{ t('shop.synergy') }}</em>
        <small>●○○</small>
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

    <h2>{{ t('glossary.statuses') }}</h2>
    <ul class="rows">
      <li
        v-for="s in ['nass', 'chill', 'gust', 'ice']"
        :key="s"
      >
        <span
          class="swatch round"
          :class="s"
        />
        <span><b>{{ t(`glossary.status.${s}.name`) }}</b> – {{ t(`glossary.status.${s}.text`) }}</span>
      </li>
    </ul>

    <h2>{{ t('glossary.hud') }}</h2>
    <ul class="rows">
      <li
        v-for="h in ['wave', 'score', 'coins', 'special', 'pause']"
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
          <span><b>{{ t(`cards.${c.id}.name`) }}</b> <small class="muted">{{ t(`rarity.${c.rarity}`) }} · {{ t('glossary.max', { n: c.max }) }}</small><br>{{ t(`cards.${c.id}.more`) }}</span>
        </li>
      </ul>
    </template>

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
        <span class="ic"><CardIcon :markup="baseIcon(cloud)" /></span>
        <span aria-hidden="true">+</span>
        <span class="ic"><CardIcon :markup="cardIcon(r.card, categoryOf(r.card), cloud)" /></span>
        <span><b>{{ t(`synergies.${r.id}.name`) }}</b> <small class="muted">({{ t(`avatars.${cloud}`) }} + {{ t(`cards.${r.card}.name`) }})</small><br>{{ t(`synergies.${r.id}.desc`) }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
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
.rows li:has(.hud-ic) { grid-template-columns: 64px minmax(0, 1fr); }
/* small copies of the HUD on its dark ground (PlayField) */
.hud-ic { box-sizing: border-box; width: 64px; height: 44px; display: flex; align-items: center; justify-content: center; border-radius: var(--r-button);
  background: var(--hud-button); color: var(--hud-ink); font-weight: bold; font-variant-numeric: tabular-nums; }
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
.tile-sample { position: relative; box-sizing: border-box; height: 176px; display: flex; flex-direction: column; gap: 3px; padding: 40px 10px 8px;
  background: var(--rare); border: 3px solid var(--band-rare); border-left: 6px solid var(--cat-weapon); border-radius: var(--r-card); overflow: hidden; font-size: var(--fs-small); }
.tile-sample .band { position: absolute; top: 0; left: 0; right: 0; height: 40px; display: flex; align-items: center; justify-content: center;
  font-weight: 700; background: var(--band-rare); color: var(--on-band-rare); }
.tile-sample .lock, .tile-sample .info { position: absolute; top: 6px; width: 26px; height: 26px; border-radius: 50%; background: var(--surface);
  display: flex; align-items: center; justify-content: center; font-size: .75rem; border: 1px solid var(--line); }
.tile-sample .lock { left: 4px; }
.tile-sample .info { right: 4px; font-style: italic; font-weight: 700; font-family: Georgia, serif; }
.tile-sample .desc { color: var(--mute); line-height: 1.25; }
.tile-sample .synergy { font-style: normal; color: var(--success); font-weight: 600; }
.tile-sample small { margin-top: auto; color: var(--mute); }
.tile-sample .price { color: var(--accent-ink); }
.tile-sample .coin { display: inline-block; width: .8em; height: .8em; margin-right: 4px; border-radius: 50%; background: var(--coin); border: 1px solid var(--coin-edge); vertical-align: -0.05em; }
.tile-sample .picture { position: absolute; right: 6px; bottom: 6px; width: 38px; height: 38px; }
@media (max-width: 380px) { .sample { grid-template-columns: 1fr; } .tile-sample { width: 170px; } }
</style>
