<script setup lang="ts">
/**
 * The difficulty slider (owner, 2026-12-14): Einfach / Normal / Schwer / Extrem, kept on the device. It stands above the
 * campaigns and, since 2026-12-15 (owner), above the clouds too, so the level can still be changed after the campaign.
 */
import { onBeforeUnmount, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { CAMPAIGNS } from '../game/campaigns';
import { DIFFICULTIES, type Difficulty } from '../game/difficulty';
import { beatenOnHard, beatenOnNormal, extremeUnlocked, hardUnlocked, loadDifficulty, saveDifficulty } from '../game/save';
import { hatchStrip } from '../game/cardIcons';
import DifficultyBadge from './DifficultyBadge.vue';
import { TOKENS } from '../game/randomizer';
import DieIcon from '../game/DieIcon.vue';
import LockIcon from '../game/LockIcon.vue';

const { t } = useI18n();
/** The track's hatching (2026-12-16): a long strip drawn 1:1 in px, cut to the track's length; grey under, the
 * level's colour (`--c`) over the part up to the thumb. */
const STRIP_W = 900, STRIP_H = 12;
const stripBase = hatchStrip(STRIP_W, STRIP_H, 'var(--line)');
const stripFill = hatchStrip(STRIP_W, STRIP_H, 'var(--c)');
/** "Schwer" opens once every campaign's boss has been beaten on "Normal" with any cloud; the choice is kept for the next runs. */
const hardOpen = hardUnlocked();
/** "Extrem" opens the same way after "Schwer" (plan 23). */
const open: Record<Difficulty, boolean> = { easy: true, normal: true, hard: hardOpen, extreme: extremeUnlocked() };
const beaten = { hard: beatenOnNormal(), extreme: beatenOnHard() };
const difficulty = ref<Difficulty>(loadDifficulty());
/** A try for the locked "Schwer" or "Extrem" (owner, 2026-12-15): the thumb shakes, the lock turns red and the hint below lights
 * up and says what opens it, for this long (the shake plays once). */
const DENY_MS = 3000;
const denied = ref<'hard' | 'extreme' | null>(null);
let denyTimer = 0;
function deny(d: 'hard' | 'extreme') {
  window.clearTimeout(denyTimer);
  // restart the animation if it is still running (a second tap)
  denied.value = null;
  requestAnimationFrame(() => {
    denied.value = d;
    denyTimer = window.setTimeout(() => (denied.value = null), DENY_MS);
  });
}
onBeforeUnmount(() => window.clearTimeout(denyTimer));
function choose(d: Difficulty) {
  if ((d === 'hard' || d === 'extreme') && !open[d]) {
    deny(d);
    return;
  }
  difficulty.value = d;
  saveDifficulty(d);
}
/** The slider (owner, 2026-12-14): dragged onto a locked level, it springs back to the level chosen. */
function slide(e: Event) {
  const el = e.target as HTMLInputElement;
  choose(DIFFICULTIES[Number(el.value)]);
  el.value = String(DIFFICULTIES.indexOf(difficulty.value));
}
</script>

<template>
  <fieldset class="difficulty">
    <legend>{{ t('difficulty.title') }}</legend>
    <div
      class="slider"
      :class="[difficulty, { denied: !!denied }]"
      :style="{ '--at': DIFFICULTIES.indexOf(difficulty) / (DIFFICULTIES.length - 1) }"
    >
      <div
        class="track"
        aria-hidden="true"
      >
        <!-- eslint-disable vue/no-v-html -- fixed markup from cardIcons.ts -->
        <span class="bar"><svg
          :viewBox="`0 0 ${STRIP_W} ${STRIP_H}`"
          preserveAspectRatio="xMinYMid slice"
          v-html="stripBase"
        /></span>
        <span class="bar fill"><svg
          :viewBox="`0 0 ${STRIP_W} ${STRIP_H}`"
          preserveAspectRatio="xMinYMid slice"
          v-html="stripFill"
        /></span>
        <!-- eslint-enable vue/no-v-html -->
        <span
          v-for="d in DIFFICULTIES"
          :key="d"
          class="stop"
          :class="{ no: denied === d }"
          :style="{ left: `${(DIFFICULTIES.indexOf(d) / (DIFFICULTIES.length - 1)) * 100}%` }"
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
          :class="[d, { on: difficulty === d, locked: !open[d], no: denied === d }]"
          @click="choose(d)"
        >
          {{ t(`difficulty.levels.${d}`) }}
          <LockIcon
            v-if="!open[d]"
            :shut="true"
          />
        </button>
      </div>
    </div>
    <small
      v-if="TOKENS[difficulty]"
      class="tokens"
    ><DieIcon
      :pips="(TOKENS[difficulty] as 1 | 3 | 5)"
      :size="18"
    />{{ t('random.value', { n: TOKENS[difficulty] }, TOKENS[difficulty]) }}</small>
    <small
      class="muted hint"
      :class="{ denied: !!denied }"
      role="status"
    >{{ denied === 'extreme' ? t('difficulty.lockedExtreme', { n: beaten.extreme, total: CAMPAIGNS.length }) : !denied && (hardOpen || difficulty === 'easy') ? t(`difficulty.about.${difficulty}`) : t('difficulty.locked', { n: beaten.hard, total: CAMPAIGNS.length }) }}</small>
  </fieldset>
</template>

<style scoped>
/* Einfach / Normal / Schwer / Extrem above the campaigns; Schwer stays locked until every boss has fallen once on Normal, Extrem until all have on Schwer */
.difficulty { min-width: 0; margin: 0 0 var(--sp-3); padding: 0; border: 0; display: flex; flex-direction: column; gap: var(--sp-1); }
.difficulty legend { padding: 0; margin-bottom: var(--sp-1); font-weight: 600; }
/* a horizontal slider: a track with a stop per level, the thumb (the level's badge) and the names below; an invisible
   range input on top takes the pointer and the keys, so dragging, tapping and the arrow keys all work */
.slider { position: relative; --thumb: 36px; --c: var(--success); }
.slider.easy { --c: var(--band-rare); }
.slider.hard { --c: var(--danger); }
.slider.extreme { --c: var(--band-epic); }
.track { position: relative; height: var(--thumb); margin: 0 calc(var(--thumb) / 2); }
.track { --bar: 12px; }
/* the track in pencil (2026-12-16): hatched strips on paper, a graphite edge; the coloured one ends at the thumb */
.bar { position: absolute; left: 0; right: 0; top: 50%; height: var(--bar); margin-top: calc(var(--bar) / -2); overflow: hidden;
  border-radius: calc(var(--bar) / 2); background: var(--surface); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ink) 70%, transparent); }
.bar svg { display: block; width: 100%; height: 100%; }
/* the coloured part on paper tinted with its colour, so it stands out from the grey part (contrast, 2026-12-16) */
.bar.fill { right: auto; width: calc(var(--at) * 100%); min-width: var(--bar); transition: width .2s ease;
  background: color-mix(in srgb, var(--c) 35%, var(--surface)); }
.stop { position: absolute; top: 50%; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; background: var(--surface);
  box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--ink) 75%, transparent); }
.thumb { position: absolute; top: 50%; left: calc(var(--at) * 100%); width: var(--thumb); height: var(--thumb);
  margin: calc(var(--thumb) / -2) 0 0 calc(var(--thumb) / -2); display: flex; align-items: center; justify-content: center;
  border-radius: 50%; background: var(--surface); box-shadow: var(--shadow); transition: left .2s ease; }
.slider input { position: absolute; inset: 0 0 auto; width: 100%; height: var(--thumb); margin: 0; opacity: 0; cursor: pointer; appearance: none; -webkit-appearance: none; }
.slider input::-webkit-slider-thumb { -webkit-appearance: none; width: var(--thumb); height: var(--thumb); }
.slider input::-moz-range-thumb { width: var(--thumb); height: var(--thumb); border: 0; }
.slider:has(input:focus-visible) .thumb { outline: 3px solid var(--focus); outline-offset: 2px; }
.names { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); margin-top: 2px; }
.names button { min-height: 32px; padding: 2px 4px; border: 0; background: none; box-shadow: none; color: var(--mute);
  display: flex; align-items: center; gap: 4px; font-weight: 600; }
.names button:nth-child(1) { justify-content: flex-start; }
.names button:nth-child(2), .names button:nth-child(3) { justify-content: center; }
.names button:nth-child(4) { justify-content: flex-end; }
/* four names, two of them with a lock, fit a phone of 320 px */
@media (max-width: 430px) { .names button { padding: 2px 0; gap: 3px; font-size: .875rem; } }
@media (max-width: 340px) { .names button { font-size: .8125rem; } .names button :deep(svg) { width: 11px; height: 11px; } }
.names button.on { color: var(--ink); }
.names button.locked { opacity: .55; cursor: not-allowed; }
/* a try for a locked level: the thumb shakes towards it and back, the lock and the hint turn red */
.slider.denied .thumb { animation: deny .45s ease; }
.names button.locked.no { opacity: 1; color: var(--danger); }
.names button.no :deep(svg) { animation: lock-pop .45s ease; }
.stop.no { background: var(--danger); box-shadow: none; }
/* what a win on this level pays for the Randomizer */
.tokens { display: flex; align-items: center; gap: 6px; font-weight: 600; }
.hint { transition: color .2s; }
.hint.denied { color: var(--danger); font-weight: 600; }
@keyframes deny { 0%, 100% { translate: 0; } 20% { translate: 7px; } 40% { translate: -6px; } 60% { translate: 4px; } 80% { translate: -2px; } }
@keyframes lock-pop { 0%, 100% { scale: 1; } 30% { scale: 1.35; rotate: -12deg; } 60% { rotate: 10deg; } }
@media (prefers-reduced-motion: reduce) { .bar.fill, .thumb { transition: none; } .slider.denied .thumb, .names button.no :deep(svg) { animation: none; } }
</style>
