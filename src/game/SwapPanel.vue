<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { SYNERGIES, SYNERGY_IDS, type CardDef, type CardId, type Levels } from './cards';
import { sellValue } from './shop';
import { cardIcon } from './cardIcons';
import CardIcon from './CardIcon.vue';
import type { AvatarId } from './save';

/** A swap card of the run modes' shop (plan 16; owner, 2026-12-27): which card of the build goes for the new one. */
const props = defineProps<{ card: CardDef; price: number; choices: CardDef[]; levels: Levels; avatar: AvatarId }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'swap', id: CardId): void }>();
const { t } = useI18n();
const panel = ref<HTMLElement | null>(null);
/** The active synergies that end with a card. */
const synergiesOf = (id: CardId) => SYNERGY_IDS.filter((s) => SYNERGIES[s](props.levels, props.avatar) && !SYNERGIES[s]({ ...props.levels, [id]: 0 }, props.avatar));

onMounted(async () => {
  await nextTick();
  panel.value?.querySelector<HTMLElement>('button')?.focus();
});
</script>

<template>
  <div
    class="swap"
    role="dialog"
    aria-modal="true"
    aria-labelledby="swap-title"
    @pointerdown.stop
    @click.self="emit('close')"
  >
    <div
      ref="panel"
      class="sheet"
    >
      <h2 id="swap-title">
        {{ t('swap.title', { name: t(`cards.${card.id}.name`) }) }}
      </h2>
      <p class="hint">
        {{ t('swap.hint', { n: price }) }}
      </p>
      <ul class="list">
        <li
          v-for="c in choices"
          :key="c.id"
        >
          <span class="ic"><CardIcon :markup="cardIcon(c.id, c.category, avatar)" /></span>
          <div>
            <strong>{{ t(`cards.${c.id}.name`) }}</strong>
            <span class="line">{{ t('level', { n: levels[c.id] ?? 0, max: c.max }) }}</span>
            <span
              v-for="s in synergiesOf(c.id)"
              :key="s"
              class="line"
            >{{ t('swap.synergy', { name: t(`synergies.${s}.name`) }) }}</span>
          </div>
          <button
            type="button"
            class="give"
            :aria-label="t('swap.give', { name: t(`cards.${c.id}.name`), n: sellValue(c, levels, avatar) })"
            @click="emit('swap', c.id)"
          >
            <span>{{ t('swap.giveShort') }}</span><span>+{{ sellValue(c, levels, avatar) }}</span>
          </button>
        </li>
      </ul>
      <button
        type="button"
        @click="emit('close')"
      >
        {{ t('swap.cancel') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.swap { position: absolute; inset: 0; z-index: 4; display: flex; align-items: center; justify-content: center; box-sizing: border-box;
  padding: calc(var(--sp-4) + env(safe-area-inset-top)) calc(var(--sp-4) + env(safe-area-inset-right)) calc(var(--sp-4) + env(safe-area-inset-bottom)) calc(var(--sp-4) + env(safe-area-inset-left)); background: var(--scrim); color: var(--ink); }
.sheet { box-sizing: border-box; display: flex; flex-direction: column; gap: var(--sp-2); width: min(380px, 94vw); max-height: 100%; overflow-y: auto; padding: var(--sp-3) var(--sp-4);
  background: var(--surface); border: 2px solid var(--line); border-radius: var(--r-card); box-shadow: var(--shadow); text-align: left; }
h2 { margin: 0; font-size: var(--fs-title); text-align: center; overflow-wrap: anywhere; }
.hint { margin: 0; font-size: var(--fs-small); color: var(--mute); text-align: center; }
.list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: var(--sp-2); }
.list li { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; gap: var(--sp-2); align-items: center; padding-top: var(--sp-2); border-top: 1px solid var(--line); }
.list li > div { display: flex; flex-direction: column; gap: 2px; }
.ic { width: 44px; height: 44px; }
.line { font-size: var(--fs-small); color: var(--mute); }
.give { min-height: 44px; padding: 0 var(--sp-2); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0; font-size: var(--fs-small); line-height: 1.25; white-space: nowrap; }
strong { overflow-wrap: anywhere; hyphens: auto; }
</style>
