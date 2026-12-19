<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { nextTick, ref } from 'vue';
import { CAMPAIGNS } from '../game/campaigns';
import { beatenOnNormal, loadResume, loadRushRecords, loadTourRecords, modesUnlocked } from '../game/save';
import { FIGHTS, RUN_MODES, WORLDS, rushRank, tourRank, type RunMode } from '../game/modes';

/**
 * The world tour and the boss rush on the start page (plans 13, 14): a button each, with the best record or the lock,
 * a button to continue a checkpoint, and the question before a new run overwrites one.
 */
const emit = defineEmits<{ (e: 'mode', m: RunMode): void; (e: 'resume', m: RunMode): void }>();
const { t } = useI18n();

/** Open once every boss has fallen on "Normal" or "Schwer"; read once when the start page shows. */
const open = modesUnlocked();
const beaten = beatenOnNormal();
const resume = Object.fromEntries(RUN_MODES.map((m) => [m, loadResume(m)])) as Record<RunMode, ReturnType<typeof loadResume>>;

/** The best record of any cloud. */
function record(m: RunMode): string {
  if (m === 'tour') {
    const list = Object.values(loadTourRecords());
    if (list.some((r) => r?.done)) return t('modes.tour.doneRecord');
    const best = list.sort((a, b) => tourRank(b!) - tourRank(a!))[0];
    return best ? t('modes.tour.record', { n: best.world, total: WORLDS, lap: best.lap }) : t('modes.noRecord');
  }
  const list = Object.values(loadRushRecords());
  const best = list.sort((a, b) => rushRank(b!) - rushRank(a!))[0];
  if (list.some((r) => r?.done)) return t('modes.rush.doneRecord', { pass: best!.pass });
  return best ? t('modes.rush.record', { n: best.fight, total: FIGHTS, pass: best.pass }) : t('modes.noRecord');
}
/** Where a checkpoint stands. */
function where(m: RunMode): string {
  const r = resume[m]!;
  return m === 'tour' ? t('modes.tour.at', { n: r.at + 1, total: WORLDS, lap: r.round }) : t('modes.rush.at', { n: r.at + 1, total: FIGHTS, pass: r.round });
}
const asking = ref<RunMode | null>(null);
const askBtn = ref<HTMLButtonElement>();
function start(m: RunMode) {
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
        v-for="m in RUN_MODES"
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
    <template v-for="m in RUN_MODES">
      <button
        v-if="open && resume[m]"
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
.resume { font-size: var(--fs-small); padding: 8px 12px; }
.hint { margin: 0; font-size: var(--fs-small); color: var(--mute); text-align: center; }
.modal .box { display: flex; flex-direction: column; gap: var(--sp-2); }
.modal h2 { margin: 0; font-size: 1.15rem; }
.modal p { margin: 0; }
</style>
