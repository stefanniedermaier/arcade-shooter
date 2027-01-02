<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { partnersOf, START_PICKS, type CardDef, type CardId } from './cards';
import { cardIcon } from './cardIcons';
import { cardTextKey } from './cardText';
import CardIcon from './CardIcon.vue';
import MenuIcon from './MenuIcon.vue';

/** The Schäfchenwolke's start (plan 26 §4): two of four extras for free, before the first wave, in every mode. */
const props = defineProps<{ offer: CardDef[]; run?: boolean }>();
const emit = defineEmits<{ (e: 'pick', ids: CardId[]): void }>();
const { t, te } = useI18n();
const chosen = ref<CardId[]>([]);
const left = computed(() => START_PICKS - chosen.value.length);
/** A third choice takes the place of the older one. */
function toggle(id: CardId) {
  chosen.value = chosen.value.includes(id) ? chosen.value.filter((c) => c !== id) : [...chosen.value, id].slice(-START_PICKS);
}
/** The synergy two offered extras make. */
const pair = computed(() => (chosen.value.length === START_PICKS ? partnersOf(chosen.value[0], 'flockCloud').find((p) => p.card === chosen.value[1])?.id : undefined));
const text = (id: CardId) => t(cardTextKey(te, 'flockCloud', id, 'desc', props.run));
</script>

<template>
  <div
    class="overlay herd"
    role="dialog"
    aria-modal="true"
    aria-labelledby="herd-title"
    @pointerdown.stop
  >
    <div class="sheet">
      <h2 id="herd-title">
        {{ t('flockPick.title') }}
      </h2>
      <p>
        {{ run ? `${t('flockPick.text')} ${t('flockPick.run')}` : t('flockPick.text') }}
      </p>
      <div class="choices">
        <button
          v-for="card in offer"
          :key="card.id"
          type="button"
          class="choice"
          :aria-pressed="chosen.includes(card.id)"
          @click="toggle(card.id)"
        >
          <span class="icon"><CardIcon :markup="cardIcon(card.id, card.category, 'flockCloud')" /></span>
          <strong>{{ t(`cards.${card.id}.name`) }}</strong>
          <span class="desc">{{ text(card.id) }}</span>
        </button>
      </div>
      <p
        class="pair"
        aria-live="polite"
      >
        {{ pair ? `★ ${t('completesSynergy', { name: t(`synergies.${pair}.name`) })}` : '' }}
      </p>
      <button
        class="primary"
        type="button"
        :disabled="left > 0"
        @click="emit('pick', chosen)"
      >
        <MenuIcon name="next" />
        {{ left > 0 ? t('flockPick.left', { n: left }) : t('flockPick.go') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.herd { overflow-y: auto; }
.sheet { box-sizing: border-box; width: min(420px, 100%); margin: auto; padding: var(--sp-3); display: flex; flex-direction: column; align-items: center; gap: var(--sp-2); text-align: center; }
h2, p { margin: 0; }
.choices { width: 100%; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sp-2); }
.choice { box-sizing: border-box; height: 100%; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 4px; padding: var(--sp-2); background: var(--surface); color: var(--ink); border: 3px solid var(--line); border-radius: var(--r-card, 14px); }
.choice[aria-pressed='true'] { border-color: var(--accent-ink); box-shadow: 0 0 0 2px var(--accent-ink); }
.icon { width: 52px; height: 52px; }
.choice strong { max-width: 100%; overflow-wrap: anywhere; hyphens: auto; line-height: 1.2; }
.desc { font-size: var(--fs-small); line-height: 1.3; color: var(--mute); }
.pair { min-height: 1.4em; font-size: var(--fs-small); font-weight: 600; color: var(--success); }
.primary { width: min(300px, 100%); }
/* a phone held sideways: the four in one row */
@media (max-height: 480px) and (min-width: 560px) {
  .sheet { width: min(760px, 100%); }
  .choices { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
</style>
