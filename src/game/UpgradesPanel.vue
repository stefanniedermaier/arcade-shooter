<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { CARDS, recipesFor, SYNERGIES, type CardId, type Levels } from './cards';
import { sellValue } from './shop';
import { baseIcon, cardIcon } from './cardIcons';
import { cardTextKey, type CardField } from './cardText';
import CardIcon from './CardIcon.vue';
import type { AvatarId } from './save';

/** Every upgrade the run has so far, with its level and what that level does, and the synergies they make (shop and pause, 2026-12-12). */
/** In a run (plan 16): the run's card texts; in its shop also the card places and a sell button per card. */
const props = defineProps<{ levels: Levels; avatar: AvatarId; run?: boolean; places?: { used: number; max: number } | null }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'sell', id: CardId): void }>();
const { t, te } = useI18n();
const text = (id: CardId, key: CardField) => t(cardTextKey(te, props.avatar, id, key, props.run));
const panel = ref<HTMLElement | null>(null);

const owned = computed(() =>
  CARDS.filter((c) => (props.levels[c.id] ?? 0) > 0).map((c) => {
    const lv = props.levels[c.id]!;
    const lines = text(c.id, 'levels').split(' · ');
    return { card: c, lv, line: lines[Math.min(lv, lines.length) - 1], icon: cardIcon(c.id, c.category, props.avatar), value: props.places && !c.overcharge ? sellValue(c, props.levels, props.avatar) : 0 };
  }),
);
const weaponIcon = computed(() => baseIcon(props.avatar));
/** The active synergies: base weapon + the card that completes it on this cloud, or two extras. */
const synergies = computed(() => {
  const seen = new Set<string>();
  const icon = (id: CardId) => cardIcon(id, CARDS.find((c) => c.id === id)!.category, props.avatar);
  return recipesFor(props.avatar)
    .filter((s) => SYNERGIES[s.id](props.levels, props.avatar) && (props.levels[s.card] ?? 0) > 0 && !seen.has(s.id) && seen.add(s.id))
    .map((s) => ({ id: s.id, left: s.left ? icon(s.left) : weaponIcon.value, icon: icon(s.card) }));
});

onMounted(async () => {
  await nextTick();
  panel.value?.querySelector<HTMLElement>('button')?.focus();
});
</script>

<template>
  <div
    class="upgrades"
    role="dialog"
    aria-modal="true"
    aria-labelledby="upgrades-title"
    @pointerdown.stop
    @click.self="emit('close')"
  >
    <div
      ref="panel"
      class="sheet"
    >
      <h2 id="upgrades-title">
        {{ t('upgrades.title') }}
      </h2>
      <p
        v-if="places"
        class="places"
      >
        {{ t('upgrades.places', places) }}
      </p>
      <p
        v-if="!owned.length"
        class="none"
      >
        {{ t('upgrades.none') }}
      </p>
      <ul
        v-else
        class="list"
      >
        <li
          v-for="o in owned"
          :key="o.card.id"
        >
          <span class="ic"><CardIcon :markup="o.icon" /></span>
          <div>
            <strong>{{ t(`cards.${o.card.id}.name`) }}</strong>
            <span
              v-if="o.card.overcharge"
              class="line"
            >{{ t('upgrades.overLevel', { n: o.lv }) }}</span>
            <span
              v-else
              class="pips"
              role="img"
              :aria-label="t('level', { n: o.lv, max: o.card.max })"
            ><i
              v-for="n in Math.max(o.card.max, o.lv)"
              :key="n"
              :class="{ on: n <= o.lv }"
            /></span>
            <span class="line">{{ o.line }}</span>
          </div>
          <button
            v-if="o.value"
            type="button"
            class="sell"
            :aria-label="t('upgrades.sell', { name: t(`cards.${o.card.id}.name`), n: o.value })"
            @click="emit('sell', o.card.id)"
          >
            {{ t('upgrades.sellShort', { n: o.value }) }}
          </button>
        </li>
      </ul>
      <template v-if="synergies.length">
        <h3>{{ t('upgrades.synergies') }}</h3>
        <ul class="list syn">
          <li
            v-for="s in synergies"
            :key="s.id"
          >
            <span class="recipe"><span class="r-icon"><CardIcon :markup="s.left" /></span><span aria-hidden="true">+</span><span class="r-icon"><CardIcon :markup="s.icon" /></span></span>
            <div>
              <strong>{{ t(`synergies.${s.id}.name`) }}</strong>
              <span class="line">{{ t(`synergies.${s.id}.desc`) }}</span>
            </div>
          </li>
        </ul>
      </template>
      <button
        class="primary"
        type="button"
        @click="emit('close')"
      >
        {{ t('shop.close') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.upgrades { position: absolute; inset: 0; z-index: 4; display: flex; align-items: center; justify-content: center; box-sizing: border-box;
  padding: calc(var(--sp-4) + env(safe-area-inset-top)) calc(var(--sp-4) + env(safe-area-inset-right)) calc(var(--sp-4) + env(safe-area-inset-bottom)) calc(var(--sp-4) + env(safe-area-inset-left)); background: var(--scrim); color: var(--ink); }
.sheet { box-sizing: border-box; display: flex; flex-direction: column; gap: var(--sp-2); width: min(380px, 94vw); max-height: 92%; overflow-y: auto; padding: var(--sp-3) var(--sp-4);
  background: var(--surface); border: 2px solid var(--line); border-radius: var(--r-card); box-shadow: var(--shadow); text-align: left; }
h2 { margin: 0; font-size: var(--fs-title); text-align: center; }
h3 { margin: var(--sp-1) 0 0; font-size: 1.05rem; }
.none { margin: 0; color: var(--mute); }
.list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: var(--sp-2); }
.list li { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; gap: var(--sp-2); align-items: center; padding-top: var(--sp-2); border-top: 1px solid var(--line); }
.list li:first-child { border-top: 0; padding-top: 0; }
.list.syn li { grid-template-columns: 92px minmax(0, 1fr); }
.list li > div { display: flex; flex-direction: column; gap: 2px; }
.ic { width: 44px; height: 44px; }
.recipe { display: grid; grid-template-columns: 36px auto 36px; align-items: center; gap: 2px; }
.r-icon { width: 36px; height: 36px; }
.places { margin: 0; font-size: var(--fs-small); color: var(--mute); text-align: center; }
.sell { min-height: 44px; padding: 0 var(--sp-2); font-size: var(--fs-small); white-space: nowrap; }
.line { font-size: var(--fs-small); color: var(--mute); }
.pips { display: inline-flex; gap: 4px; align-items: center; }
.pips i { box-sizing: border-box; width: 10px; height: 10px; border-radius: 50%; border: 2px solid var(--mute); }
.pips i.on { background: var(--ink); border-color: var(--ink); }
.sheet > button { margin-top: var(--sp-1); }
</style>
