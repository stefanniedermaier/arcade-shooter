<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { BASE_GLYPH } from '../game/cardIcons';
import { achName, unlockProgress } from '../game/achievements';
import type { CampaignId } from '../game/campaigns';
import { type RunMode } from '../game/modes';
import { clock, randomRecordText, rushRecordText, tourRecordText } from './runRecord';
import { ALL_AVATARS, clearedLevels, loadRandomRecords, loadRushRecords, loadTourRecords, loadUnlocked, type AvatarId } from '../game/save';
import DifficultyBadge from './DifficultyBadge.vue';
import LockIcon from '../game/LockIcon.vue';
import DifficultySlider from './DifficultySlider.vue';
import ScreenHeader from './ScreenHeader.vue';
import { cloudSprite, spriteUrl } from '../game/spriteUrls';

/** `mode`: the cloud for a run of the world tour or the boss rush (plans 13, 14): one difficulty of its own, no slider. */
const props = defineProps<{ campaign: CampaignId; avatar: AvatarId; mode?: RunMode }>();
const emit = defineEmits<{ (e: 'back'): void; (e: 'pick', id: AvatarId): void }>();
const { t, locale } = useI18n();
const unlocked = loadUnlocked();
/** A tap on a cloud starts the run at once; a badge shows the highest difficulty it has beaten this campaign on. */
const cleared = props.mode ? {} : clearedLevels(props.campaign);
/** In a mode: each cloud's record (plans 13, 14), the furthest point and the best points. */
const tour = loadTourRecords();
const rush = loadRushRecords();
const random = props.mode === 'random' ? loadRandomRecords() : {};
function record(a: AvatarId): string[] {
  const q = random[a];
  if (q) return [randomRecordText(t, q, locale.value), t('records.points', { n: q.best })];
  const r = props.mode === 'tour' ? tour[a] : props.mode === 'rush' ? rush[a] : undefined;
  if (!r) return [];
  const lines = ['lap' in r ? tourRecordText(t, r) : rushRecordText(t, r), t('records.points', { n: r.best })];
  if ('pass' in r && r.fastest) lines.push(t('records.fastest', { time: clock(r.fastest) }));
  return lines;
}

/**
 * A locked new cloud (plan 17): both ways with their progress – the key achievement and the count – the nearer one
 * marked.
 */
function ways(id: AvatarId): { text: string; near: boolean }[] | null {
  const p = unlockProgress(id);
  if (!p) return null;
  const key = p.keyProgress ? p.keyProgress[0] / p.keyProgress[1] : 0;
  const count = p.count[0] / p.count[1];
  return [
    { text: `${achName(t, p.key)}${p.keyProgress ? `: ${p.keyProgress[0]}/${p.keyProgress[1]}` : ''}`, near: key >= count },
    { text: t('ach.countWay', { n: p.count[0], total: p.count[1] }), near: count > key },
  ];
}
/** The line under a cloud: its special, or how it is unlocked. */
const note = (id: AvatarId): string => (unlocked.includes(id) ? t(`specials.${id}`) : t(`locked.${id}`));

/** The info button on each cloud (also on a locked one): its weapon, its special and how it is unlocked. */
const info = ref<AvatarId | null>(null);
const closeBtn = ref<HTMLButtonElement>();
let opener: HTMLElement | null = null;
/** The weapon lines of the Weather Guide start in lower case (they follow a dash there). */
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
function openInfo(id: AvatarId, ev: Event) {
  opener = ev.currentTarget as HTMLElement;
  info.value = id;
  void nextTick(() => closeBtn.value?.focus());
}
function closeInfo() {
  info.value = null;
  void nextTick(() => opener?.focus());
}
</script>

<template>
  <section class="page">
    <ScreenHeader
      :title="t('chooseCloud')"
      :sub="mode ? t(`modes.${mode}.title`) : `${t(`campaigns.${campaign}`)} · ${t(`campaignBosses.${campaign}`)}`"
      @back="emit('back')"
    />
    <DifficultySlider v-if="!mode" />
    <p class="muted">
      {{ t('cloudStartHint') }}
    </p>
    <ul class="cards two">
      <li
        v-for="a in ALL_AVATARS"
        :key="a"
      >
        <button
          type="button"
          class="card"
          :disabled="!unlocked.includes(a)"
          @click="emit('pick', a)"
        >
          <img
            class="pic"
            :src="spriteUrl(cloudSprite(a, campaign))"
            alt=""
            width="128"
            height="76"
          >
          <span
            v-if="cleared[a]"
            class="won"
            :title="t(`difficulty.cleared.${cleared[a]}`)"
          ><DifficultyBadge
            :level="cleared[a]!"
            :size="37"
          /></span>
          <span
            v-if="random[a]?.done"
            class="won beaten"
            aria-hidden="true"
          ><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
          <strong class="name">{{ t(`avatars.${a}`) }}<span
            v-if="cleared[a]"
            class="sr-only"
          >{{ t(`difficulty.cleared.${cleared[a]}`) }}</span></strong>
          <small v-if="unlocked.includes(a) || !ways(a)">{{ note(a) }}</small>
          <small
            v-for="w in unlocked.includes(a) ? [] : ways(a) ?? []"
            v-else
            :key="w.text"
            class="way"
            :class="{ near: w.near }"
          ><LockIcon
            class="lock"
            :shut="true"
          /> {{ w.text }}</small>
          <small
            v-for="line in record(a)"
            :key="line"
            class="record"
          >{{ line }}</small>
        </button>
        <button
          type="button"
          class="info"
          :aria-label="t('cloudInfo.details', { cloud: t(`avatars.${a}`) })"
          :title="t('cloudInfo.details', { cloud: t(`avatars.${a}`) })"
          @click="openInfo(a, $event)"
        >
          i
        </button>
      </li>
    </ul>
    <div
      v-if="info"
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-info-title"
      @keydown.esc="closeInfo"
      @pointerdown.self="closeInfo"
    >
      <div class="box sheet">
        <img
          class="big"
          :class="{ locked: !unlocked.includes(info) }"
          :src="spriteUrl(cloudSprite(info, campaign))"
          alt=""
          width="160"
          height="96"
        >
        <h2 id="cloud-info-title">
          {{ t(`avatars.${info}`) }}
        </h2>
        <p
          v-if="cleared[info]"
          class="done"
        >
          <DifficultyBadge :level="cleared[info]!" />
          {{ t(`difficulty.clearedInfo.${cleared[info]}`) }}
        </p>
        <h3>{{ t('cloudInfo.weapon') }}</h3>
        <p>{{ upper(t(`glossary.weapons.${BASE_GLYPH[info]}`)) }}</p>
        <h3>{{ t('cloudInfo.special', { name: t(`specials.${info}`) }) }}</h3>
        <p>{{ t(`specialText.${info}`) }}</p>
        <template v-if="!unlocked.includes(info)">
          <h3>{{ t('cloudInfo.unlock') }}</h3>
          <p>{{ t(`locked.${info}`) }}</p>
        </template>
        <button
          ref="closeBtn"
          class="primary"
          type="button"
          @click="closeInfo"
        >
          {{ t('cloudInfo.close') }}
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* every cloud with its picture; a locked one is shown as a dark silhouette */
.cards > li { position: relative; }
.card { align-items: center; text-align: center; padding-inline: 6px; }
/* the info button in the card's top right corner, as on the shop tiles */
.info { position: absolute; top: 6px; right: 6px; z-index: 1; min-height: 0; width: 32px; height: 32px; padding: 0; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; font-size: .85rem; font-weight: 700; font-style: italic; font-family: Georgia, serif;
  color: var(--ink); background: var(--surface); border: 2px solid var(--ink); }
.info::after { content: ''; position: absolute; inset: -6px; }
.modal { z-index: 20; }
.sheet { display: flex; flex-direction: column; gap: var(--sp-2); padding: var(--sp-4); max-height: min(85vh, 40rem); overflow-y: auto; text-align: left;
  border: 1px solid var(--line); border-radius: var(--r-card); box-shadow: var(--shadow); }
.sheet .big { align-self: center; width: 160px; height: 96px; object-fit: contain; }
.sheet .big.locked { filter: brightness(0) opacity(.45); }
.sheet h2 { margin: 0; text-align: center; }
.sheet h3 { margin: var(--sp-2) 0 0; font-size: 1rem; }
.sheet p { margin: 0; }
.sheet .primary { margin-top: var(--sp-2); }
/* one-word names (Regenbogenwolke) stay inside the tile on narrow phones */
.name { font-size: clamp(.8rem, 4vw, 1rem); max-width: 100%; overflow-wrap: anywhere; }
.pic { width: 128px; max-width: 100%; height: 76px; object-fit: cover; }
.card:disabled .pic { filter: brightness(0) opacity(.45); }
.done { color: var(--success); }
.way { display: inline-flex; align-items: center; gap: 4px; opacity: .8; }
.way.near { opacity: 1; font-weight: 700; color: var(--accent-ink); }
.way .lock { width: 12px; height: 12px; }
/* the badge of the highest difficulty beaten sits in the top left corner, opposite the info button, so long names keep clear of the edge;
   as big as the info button and as far from the corner: the badge draws its circle in 21 of its 24 units, so 37 px make a 32 px circle 6 px from the edges. Not called "badge": the scoped class would land on the badge component too */
.won { position: absolute; top: 3.7px; left: 3.7px; display: flex; }
/* the Randomizer: a check on the clouds that have beaten it */
.won.beaten { top: 6px; left: 6px; width: 32px; height: 32px; border-radius: 50%; align-items: center; justify-content: center; background: var(--die); }
.won.beaten svg { width: 22px; height: 22px; fill: none; stroke: var(--die-ink); stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; }
p.done { display: flex; align-items: center; gap: 6px; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
