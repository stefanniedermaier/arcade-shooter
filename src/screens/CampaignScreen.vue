<script setup lang="ts">
import { bossPortrait } from '../share';
import { useI18n } from 'vue-i18n';
import { CAMPAIGNS, type CampaignId } from '../game/campaigns';
import type { Difficulty } from '../game/difficulty';
import { nextTick, ref } from 'vue';
import { ALL_AVATARS, beatenOnNormal, clearedLevels, loadResume, loadRushRecords, loadTourRecords, modesUnlocked, type AvatarId } from '../game/save';
import { FIGHTS, RUN_MODES, WORLDS, rushRank, tourRank, type RunMode } from '../game/modes';
import DifficultyBadge from './DifficultyBadge.vue';
import DifficultySlider from './DifficultySlider.vue';
import { cloudSprite, spriteUrl } from '../game/spriteUrls';
import ScreenHeader from './ScreenHeader.vue';

defineProps<{ current: CampaignId }>();
const emit = defineEmits<{ (e: 'back'): void; (e: 'pick', id: CampaignId): void; (e: 'mode', m: RunMode): void; (e: 'resume', m: RunMode): void }>();
const { t } = useI18n();
const portrait = bossPortrait;
/** Which clouds have beaten each campaign and on which difficulty at most, read once when the screen opens. */
const cleared = Object.fromEntries(CAMPAIGNS.map((c) => [c, clearedLevels(c)])) as Record<CampaignId, Partial<Record<AvatarId, Difficulty>>>;
const count = (c: CampaignId) => Object.keys(cleared[c]).length;

/** The world tour and the boss rush (plans 13, 14): open once every boss has fallen on "Normal" or "Schwer". */
const open = modesUnlocked();
const beaten = beatenOnNormal();
const resume = Object.fromEntries(RUN_MODES.map((m) => [m, loadResume(m)])) as Record<RunMode, ReturnType<typeof loadResume>>;
/** The best record of any cloud, for the tile. */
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
/** Where a checkpoint stands, for its button. */
function where(m: RunMode): string {
  const r = resume[m]!;
  return m === 'tour' ? t('modes.tour.at', { n: r.at + 1, total: WORLDS, lap: r.round }) : t('modes.rush.at', { n: r.at + 1, total: FIGHTS, pass: r.round });
}
/** A new run of a mode with a checkpoint: ask first, it would overwrite it (plan 13). */
const asking = ref<RunMode | null>(null);
const askBtn = ref<HTMLButtonElement>();
function startMode(m: RunMode) {
  if (resume[m]) {
    asking.value = m;
    void nextTick(() => askBtn.value?.focus());
  } else emit('mode', m);
}
</script>

<template>
  <section class="page">
    <ScreenHeader
      :title="t('chooseCampaign')"
      @back="emit('back')"
    />
    <DifficultySlider />
    <ul class="cards">
      <li
        v-for="c in CAMPAIGNS"
        :key="c"
      >
        <button
          type="button"
          class="card"
          @click="emit('pick', c)"
        >
          <img
            class="boss"
            :src="portrait(c)"
            alt=""
            width="120"
            height="96"
            loading="lazy"
          >
          <span class="text">
            <strong>{{ t(`campaigns.${c}`) }}</strong>
            <small>{{ t('bossLabel') }}: {{ t(`campaignBosses.${c}`) }}</small>
            <small
              v-if="count(c)"
              class="count"
            >{{ t('clearedWith', { n: count(c), total: ALL_AVATARS.length }) }}<template v-if="c === current"> · {{ t('lastPlayed') }}</template></small>
            <small v-else>{{ t('notBeaten') }}<template v-if="c === current"> · {{ t('lastPlayed') }}</template></small>
          </span>
          <span
            class="cleared"
            role="img"
            :aria-label="t('clearedWith', { n: count(c), total: ALL_AVATARS.length })"
          >
            <span
              v-for="a in ALL_AVATARS"
              :key="a"
              class="cell"
              :class="{ done: cleared[c][a] }"
              :title="cleared[c][a] ? `${t(`avatars.${a}`)} · ${t(`difficulty.levels.${cleared[c][a]}`)}` : t(`avatars.${a}`)"
            >
              <img
                :src="spriteUrl(cloudSprite(a, c))"
                alt=""
                width="40"
                height="24"
              >
              <DifficultyBadge
                v-if="cleared[c][a]"
                class="mark"
                :level="cleared[c][a]!"
                :size="15"
              />
            </span>
          </span>
        </button>
      </li>
    </ul>
    <!-- the world tour and the boss rush (plans 13, 14): locked until every boss has fallen on Normal or Schwer -->
    <h2 class="modes-title">
      {{ t('modes.title') }}
    </h2>
    <ul class="cards">
      <li
        v-for="m in RUN_MODES"
        :key="m"
      >
        <button
          type="button"
          class="card mode"
          :disabled="!open"
          @click="startMode(m)"
        >
          <span class="strip">
            <img
              v-for="c in CAMPAIGNS"
              :key="c"
              :src="portrait(c)"
              alt=""
              width="40"
              height="32"
              loading="lazy"
            >
          </span>
          <span class="text">
            <strong>{{ t(`modes.${m}.title`) }}</strong>
            <small>{{ t(`modes.${m}.text`) }}</small>
            <small
              v-if="!open"
              class="count"
            >{{ t('modes.locked', { n: beaten, total: CAMPAIGNS.length }) }}</small>
            <small
              v-else
              class="count"
            >{{ record(m) }}</small>
          </span>
        </button>
        <button
          v-if="open && resume[m]"
          type="button"
          class="resume"
          @click="emit('resume', m)"
        >
          {{ t(`modes.${m}.resume`) }} · {{ where(m) }}
        </button>
      </li>
    </ul>
    <div
      v-if="asking"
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
  </section>
</template>

<style scoped>
/* each campaign with its boss: the portrait on the left, the names on the right */
.card { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 12px; padding: 8px; }
.boss { width: 120px; height: 96px; object-fit: cover; border-radius: 6px; flex: none; }
.text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.text { flex: 1; }
/* one small cloud per avatar: the ones that have beaten the boss in full colour, the rest faint */
.cleared { flex-basis: 100%; min-width: 0; display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); align-items: center; gap: 4px; }
/* the clouds share the row evenly, the same distance from both edges, and shrink before anything overflows */
.cleared .cell { position: relative; justify-self: center; width: 100%; max-width: 40px; }
.cleared img { display: block; width: 100%; height: auto; aspect-ratio: 5 / 3; object-fit: cover; filter: grayscale(1) opacity(.25); }
.count { font-weight: 600; }
.cleared .done img { filter: none; }
/* the modes: the seven worlds as a strip of their bosses, the names below */
.modes-title { margin-top: var(--sp-3); }
.mode { flex-direction: column; align-items: stretch; }
.strip { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; }
.strip img { width: 100%; height: auto; aspect-ratio: 5 / 4; object-fit: cover; border-radius: 4px; }
.mode:disabled .strip img { filter: grayscale(1) opacity(.5); }
.resume { width: 100%; margin-top: var(--sp-1); }
.modal .box { display: flex; flex-direction: column; gap: var(--sp-2); }
.modal h2 { margin: 0; font-size: 1.15rem; }
.modal p { margin: 0; }
/* the badge of the highest difficulty beaten sits on the cloud's bottom right corner */
.cleared .mark { position: absolute; right: -3px; bottom: -4px; }
</style>
