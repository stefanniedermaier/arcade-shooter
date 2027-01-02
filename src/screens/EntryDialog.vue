<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DieIcon from '../game/DieIcon.vue';
import { ENTRY } from '../game/randomizer';
import { enterRandom, loadA11y, loadTokens, type AvatarId } from '../game/save';
import { newRun, type RunState } from '../game/modes';

/** The Randomizer's entry (plan 28): three dice, what it costs and what is left. Paying and the run's first checkpoint are one write. */
const props = defineProps<{ avatar: AvatarId }>();
const emit = defineEmits<{ (e: 'start', run: RunState): void; (e: 'close'): void }>();
const { t } = useI18n();
const tokens = loadTokens();
const enough = tokens >= ENTRY;
const calm = loadA11y().reduceMotion || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
const dice = ref(Array.from({ length: ENTRY }, (_, i) => 5 - i * 2));
let roll = 0;
const first = ref<HTMLButtonElement>();
onMounted(() => {
  void nextTick(() => first.value?.focus());
  if (calm) return;
  let left = 9;
  roll = window.setInterval(() => {
    dice.value = dice.value.map(() => 1 + Math.floor(Math.random() * 6));
    if (--left <= 0) window.clearInterval(roll);
  }, 90);
});
onBeforeUnmount(() => window.clearInterval(roll));
function pay() {
  const run = newRun('random', props.avatar);
  if (enterRandom(run)) emit('start', run);
}
</script>

<template>
  <Teleport to="body">
    <div
      class="modal entry"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="entry-title"
      @keydown.esc="emit('close')"
      @pointerdown.stop
    >
      <div class="box">
        <div
          class="dice"
          :class="{ calm }"
          aria-hidden="true"
        >
          <DieIcon
            v-for="(pips, i) in dice"
            :key="i"
            :pips="pips"
            :size="52"
          />
        </div>
        <h2 id="entry-title">
          {{ t(enough ? 'random.entryTitle' : 'random.noTokens') }}
        </h2>
        <p>{{ enough ? t('random.entry', { n: ENTRY, left: tokens - ENTRY }) : t('random.missing', { n: ENTRY - tokens }, ENTRY - tokens) }}</p>
        <p v-if="!enough">
          {{ t('random.earn') }}
        </p>
        <button
          v-if="enough"
          ref="first"
          type="button"
          class="primary"
          @click="pay"
        >
          {{ t('random.pay') }}
        </button>
        <button
          type="button"
          @click="emit('close')"
        >
          {{ t('data.cancel') }}
        </button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.entry { z-index: 40; }
.entry .box { display: flex; flex-direction: column; gap: var(--sp-2); text-align: center; }
.entry h2, .entry p { margin: 0; }
.dice { display: flex; justify-content: center; gap: 14px; }
.dice:not(.calm) > * { animation: tumble .85s ease-out both; }
.dice > :nth-child(2) { animation-delay: .06s; }
.dice > :nth-child(3) { animation-delay: .12s; }
@keyframes tumble { from { transform: translateY(-26px) rotate(-200deg); } 70% { transform: translateY(3px) rotate(12deg); } to { transform: none; } }
</style>
