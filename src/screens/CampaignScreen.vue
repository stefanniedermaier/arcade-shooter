<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { bossPortrait } from '../share';
import { useI18n } from 'vue-i18n';
import { CAMPAIGNS, type CampaignId } from '../game/campaigns';
import { DIFFICULTIES, type Difficulty } from '../game/difficulty';
import { ALL_AVATARS, beatenOnNormal, clearedLevels, hardUnlocked, loadDifficulty, saveDifficulty, type AvatarId } from '../game/save';
import DifficultyBadge from './DifficultyBadge.vue';
import LockIcon from '../game/LockIcon.vue';
import { cloudSprite, spriteUrl } from '../game/spriteUrls';
import ScreenHeader from './ScreenHeader.vue';

defineProps<{ current: CampaignId }>();
const emit = defineEmits<{ (e: 'back'): void; (e: 'pick', id: CampaignId): void }>();
const { t } = useI18n();
const portrait = bossPortrait;
/** Which clouds have beaten each campaign and on which difficulty at most, read once when the screen opens. */
const cleared = Object.fromEntries(CAMPAIGNS.map((c) => [c, clearedLevels(c)])) as Record<CampaignId, Partial<Record<AvatarId, Difficulty>>>;
const count = (c: CampaignId) => Object.keys(cleared[c]).length;
/** "Schwer" opens once every campaign's boss has been beaten on "Normal" with any cloud; the choice is kept for the next runs. */
const hardOpen = hardUnlocked();
const beaten = beatenOnNormal();
const difficulty = ref<Difficulty>(loadDifficulty());
/** A try for the locked "Schwer" (owner, 2026-12-15): the thumb shakes, the lock turns red and the hint below lights
 * up and says what opens it, for this long (the shake plays once). */
const DENY_MS = 3000;
const denied = ref(false);
let denyTimer = 0;
function deny() {
  window.clearTimeout(denyTimer);
  // restart the animation if it is still running (a second tap)
  denied.value = false;
  requestAnimationFrame(() => {
    denied.value = true;
    denyTimer = window.setTimeout(() => (denied.value = false), DENY_MS);
  });
}
onBeforeUnmount(() => window.clearTimeout(denyTimer));
function choose(d: Difficulty) {
  if (d === 'hard' && !hardOpen) {
    deny();
    return;
  }
  difficulty.value = d;
  saveDifficulty(d);
}
/** The slider (owner, 2026-12-14): dragged onto a locked "Schwer", it springs back to the level chosen. */
function slide(e: Event) {
  const el = e.target as HTMLInputElement;
  choose(DIFFICULTIES[Number(el.value)]);
  el.value = String(DIFFICULTIES.indexOf(difficulty.value));
}
</script>

<template>
  <section class="page">
    <ScreenHeader
      :title="t('chooseCampaign')"
      @back="emit('back')"
    />
    <fieldset class="difficulty">
      <legend>{{ t('difficulty.title') }}</legend>
      <div
        class="slider"
        :class="[difficulty, { denied }]"
        :style="{ '--at': DIFFICULTIES.indexOf(difficulty) / (DIFFICULTIES.length - 1) }"
      >
        <div
          class="track"
          aria-hidden="true"
        >
          <span class="fill" />
          <span
            v-for="d in DIFFICULTIES"
            :key="d"
            class="stop"
            :class="d"
          />
          <span class="thumb">
            <DifficultyBadge
              :level="difficulty"
              :size="30"
            />
          </span>
        </div>
        <input
          type="range"
          min="0"
          :max="DIFFICULTIES.length - 1"
          step="1"
          :value="DIFFICULTIES.indexOf(difficulty)"
          :aria-label="t('difficulty.title')"
          :aria-valuetext="t(`difficulty.levels.${difficulty}`)"
          @input="slide"
        >
        <div
          class="names"
          aria-hidden="true"
        >
          <button
            v-for="d in DIFFICULTIES"
            :key="d"
            type="button"
            tabindex="-1"
            :class="[d, { on: difficulty === d, locked: d === 'hard' && !hardOpen }]"
            @click="choose(d)"
          >
            {{ t(`difficulty.levels.${d}`) }}
            <LockIcon
              v-if="d === 'hard' && !hardOpen"
              :shut="true"
            />
          </button>
        </div>
      </div>
      <small
        class="muted hint"
        :class="{ denied }"
        role="status"
      >{{ hardOpen || (difficulty === 'easy' && !denied) ? t(`difficulty.about.${difficulty}`) : t('difficulty.locked', { n: beaten, total: CAMPAIGNS.length }) }}</small>
    </fieldset>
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
/* the badge of the highest difficulty beaten sits on the cloud's bottom right corner */
.cleared .mark { position: absolute; right: -3px; bottom: -4px; }
/* Einfach / Normal / Schwer above the campaigns; Schwer stays locked until every boss has fallen once on Normal */
.difficulty { margin: 0 0 var(--sp-3); padding: 0; border: 0; display: flex; flex-direction: column; gap: var(--sp-1); }
.difficulty legend { padding: 0; margin-bottom: var(--sp-1); font-weight: 600; }
/* a horizontal slider: a track with a stop per level, the thumb (the level's badge) and the names below; an invisible
   range input on top takes the pointer and the keys, so dragging, tapping and the arrow keys all work */
.slider { position: relative; --thumb: 36px; --c: var(--success); }
.slider.easy { --c: var(--band-rare); }
.slider.hard { --c: var(--danger); }
.track { position: relative; height: var(--thumb); margin: 0 calc(var(--thumb) / 2); }
.track::before, .fill { content: ''; position: absolute; left: 0; top: 50%; height: 8px; margin-top: -4px; border-radius: 4px; }
.track::before { right: 0; background: var(--line); }
.fill { width: calc(var(--at) * 100%); background: var(--c); transition: width .2s ease, background-color .2s; }
.stop { position: absolute; top: 50%; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; background: var(--line); }
.stop.easy { left: 0; }
.stop.normal { left: 50%; }
.stop.hard { left: 100%; }
.thumb { position: absolute; top: 50%; left: calc(var(--at) * 100%); width: var(--thumb); height: var(--thumb);
  margin: calc(var(--thumb) / -2) 0 0 calc(var(--thumb) / -2); display: flex; align-items: center; justify-content: center;
  border-radius: 50%; background: var(--surface); box-shadow: var(--shadow); transition: left .2s ease; }
.slider input { position: absolute; inset: 0 0 auto; width: 100%; height: var(--thumb); margin: 0; opacity: 0; cursor: pointer; appearance: none; -webkit-appearance: none; }
.slider input::-webkit-slider-thumb { -webkit-appearance: none; width: var(--thumb); height: var(--thumb); }
.slider input::-moz-range-thumb { width: var(--thumb); height: var(--thumb); border: 0; }
.slider:has(input:focus-visible) .thumb { outline: 3px solid var(--focus); outline-offset: 2px; }
.names { display: grid; grid-template-columns: repeat(3, 1fr); margin-top: 2px; }
.names button { min-height: 32px; padding: 2px 4px; border: 0; background: none; box-shadow: none; color: var(--mute);
  display: flex; align-items: center; gap: 4px; font-weight: 600; }
.names button:nth-child(1) { justify-content: flex-start; }
.names button:nth-child(2) { justify-content: center; }
.names button:nth-child(3) { justify-content: flex-end; }
.names button.on { color: var(--ink); }
.names button.locked { opacity: .55; cursor: not-allowed; }
/* a try for the locked "Schwer": the thumb shakes towards it and back, the lock and the hint turn red */
.slider.denied .thumb { animation: deny .45s ease; }
.slider.denied .names button.locked { opacity: 1; color: var(--danger); }
.slider.denied .names button.locked :deep(svg) { animation: lock-pop .45s ease; }
.slider.denied .stop.hard { background: var(--danger); }
.hint { transition: color .2s; }
.hint.denied { color: var(--danger); font-weight: 600; }
@keyframes deny { 0%, 100% { translate: 0; } 20% { translate: 7px; } 40% { translate: -6px; } 60% { translate: 4px; } 80% { translate: -2px; } }
@keyframes lock-pop { 0%, 100% { scale: 1; } 30% { scale: 1.35; rotate: -12deg; } 60% { rotate: 10deg; } }
@media (prefers-reduced-motion: reduce) { .fill, .thumb { transition: none; } .slider.denied .thumb, .slider.denied .names button.locked :deep(svg) { animation: none; } }
</style>
