<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { nextTick, ref } from 'vue';
import { CAMPAIGNS } from '../game/campaigns';
import { beatenOnNormal, loadRandomRecords, loadResume, loadRushRecords, loadSelected, loadTokens, loadTourRecords, modesUnlocked } from '../game/save';
import DieIcon from '../game/DieIcon.vue';
import EntryDialog from './EntryDialog.vue';
import { ENTRY, RANDOM_WAVES } from '../game/randomizer';
import { FIGHTS, RUN_MODES, WORLDS, type RunMode } from '../game/modes';
import { bestRandom, bestRush, bestTour, randomRecordText, rushRecordText, tourRecordText } from './runRecord';

/**
 * The world tour and the boss rush on the start page (plans 13, 14): a button each, with the best record or the lock,
 * a button to continue a checkpoint, and the question before a new run overwrites one.
 */
const emit = defineEmits<{ (e: 'mode', m: RunMode): void; (e: 'resume', m: RunMode): void }>();
const { t, locale } = useI18n();
/** The Randomizer needs no campaign, only tokens (plan 28): shown from the first one, entered with three. */
const tokens = loadTokens();
const short = ref(false);
const avatar = loadSelected();
const bestRun = bestRandom(loadRandomRecords());

/** Open once every boss has fallen on "Normal" or "Schwer"; read once when the start page shows. */
const open = modesUnlocked();
const beaten = beatenOnNormal();
const resume = Object.fromEntries(RUN_MODES.map((m) => [m, loadResume(m)])) as Record<RunMode, ReturnType<typeof loadResume>>;

/** The best record of any cloud. */
function record(m: RunMode): string {
  if (m === 'tour') {
    const best = bestTour(loadTourRecords());
    return best ? tourRecordText(t, best) : t('modes.noRecord');
  }
  const best = bestRush(loadRushRecords());
  return best ? rushRecordText(t, best) : t('modes.noRecord');
}
/** Where a checkpoint stands. */
function where(m: RunMode): string {
  const r = resume[m]!;
  if (m === 'random') return r.at >= RANDOM_WAVES ? t('modes.random.atBoss') : t('modes.random.at', { n: r.at + 1, total: RANDOM_WAVES });
  return m === 'tour' ? t('modes.tour.at', { n: r.at + 1, total: WORLDS, lap: r.round }) : t('modes.rush.at', { n: r.at + 1, total: FIGHTS, pass: r.round });
}
const asking = ref<RunMode | null>(null);
const askBtn = ref<HTMLButtonElement>();
function start(m: RunMode) {
  if (m === 'random' && tokens < ENTRY) {
    short.value = true;
    return;
  }
  if (resume[m]) {
    asking.value = m;
    void nextTick(() => askBtn.value?.focus());
  } else emit('mode', m);
}
</script>

<template>
  <div class="modes">
    <div class="mode-row">
      <button
        v-for="m in (['tour', 'rush'] as const)"
        :key="m"
        type="button"
        class="mode"
        :disabled="!open"
        @click="start(m)"
      >
        <strong>{{ t(`modes.${m}.title`) }}</strong>
        <small>{{ open ? record(m) : t('modes.lockedShort', { n: beaten, total: CAMPAIGNS.length }) }}</small>
      </button>
    </div>
    <p
      v-if="!open"
      class="hint"
    >
      {{ t('modes.lockedHint') }}
    </p>
    <button
      type="button"
      class="mode random"
      :disabled="tokens === 0"
      @click="start('random')"
    >
      <strong>{{ t('modes.random.title') }}</strong>
      <small class="purse"><DieIcon :size="20" /><span aria-hidden="true">{{ tokens }}</span><span class="sr-only">{{ t('random.tokens', { n: tokens }) }}</span>
        · {{ t('random.price', { n: ENTRY }) }}</small>
      <small v-if="tokens === 0">{{ t('random.locked') }}</small>
      <small v-else-if="tokens < ENTRY">{{ t('random.missing', { n: ENTRY - tokens }, ENTRY - tokens) }}</small>
      <small v-else-if="bestRun">{{ randomRecordText(t, bestRun, locale) }}</small>
    </button>
    <EntryDialog
      v-if="short"
      :avatar="avatar"
      @close="short = false"
    />
    <template v-for="m in RUN_MODES">
      <button
        v-if="(open || m === 'random') && resume[m]"
        :key="m"
        type="button"
        class="resume"
        @click="emit('resume', m)"
      >
        {{ t(`modes.${m}.resume`) }} · {{ where(m) }}
      </button>
    </template>
    <Teleport
      v-if="asking"
      to="body"
    >
      <div
        class="modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="overwrite-title"
      >
        <div class="box">
          <h2 id="overwrite-title">
            {{ t('modes.overwriteTitle') }}
          </h2>
          <p>{{ t('modes.overwrite', { at: where(asking) }) }}</p>
          <div class="two-buttons">
            <button
              ref="askBtn"
              type="button"
              class="primary"
              @click="emit('resume', asking!); asking = null"
            >
              {{ t(`modes.${asking}.resume`) }}
            </button>
            <button
              type="button"
              @click="emit('mode', asking!); asking = null"
            >
              {{ t('modes.startNew') }}
            </button>
          </div>
          <button
            type="button"
            @click="asking = null"
          >
            {{ t('data.cancel') }}
          </button>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.modes { display: flex; flex-direction: column; gap: var(--sp-2); }
.mode-row { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-2); }
.mode { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 10px 8px; }
.mode strong { font-size: 1.05rem; }
.mode small { font-size: var(--fs-small); color: var(--mute); text-align: center; }
.mode.random { flex-direction: row; flex-wrap: wrap; justify-content: center; column-gap: 12px; }
.purse { display: inline-flex; align-items: center; gap: 4px; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.resume { font-size: var(--fs-small); padding: 8px 12px; }
.hint { margin: 0; font-size: var(--fs-small); color: var(--mute); text-align: center; }
.modal .box { display: flex; flex-direction: column; gap: var(--sp-2); }
.modal .box button { padding-inline: var(--sp-3); }
.modal h2 { margin: 0; font-size: 1.15rem; }
.modal p { margin: 0; }
</style>
