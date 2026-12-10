<script setup lang="ts">
import { bossPortrait } from '../share';
import { useI18n } from 'vue-i18n';
import { CAMPAIGNS, type CampaignId } from '../game/campaigns';
import { ALL_AVATARS, clearedWith, loadBest } from '../game/save';
import { cloudSprite, spriteUrl } from '../game/spriteUrls';
import ScreenHeader from './ScreenHeader.vue';

defineProps<{ current: CampaignId }>();
const emit = defineEmits<{ (e: 'back'): void; (e: 'pick', id: CampaignId): void }>();
const { t } = useI18n();
const portrait = bossPortrait;
/** Which clouds have beaten each campaign, read once when the screen opens. */
const cleared = Object.fromEntries(CAMPAIGNS.map((c) => [c, clearedWith(c)])) as Record<CampaignId, string[]>;
</script>

<template>
  <section class="page">
    <ScreenHeader
      :title="t('chooseCampaign')"
      @back="emit('back')"
    />
    <ul class="cards">
      <li
        v-for="c in CAMPAIGNS"
        :key="c"
      >
        <button
          type="button"
          class="card"
          :class="{ selected: c === current }"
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
            <small>{{ loadBest(c) > 0 ? t('bestScore', { n: loadBest(c) }) : t('noRunsYet') }}<template v-if="c === current"> · {{ t('lastPlayed') }}</template></small>
            <small
              v-if="cleared[c].length"
              class="count"
            >{{ t('clearedWith', { n: cleared[c].length, total: ALL_AVATARS.length }) }}</small>
          </span>
          <span
            class="cleared"
            role="img"
            :aria-label="t('clearedWith', { n: cleared[c].length, total: ALL_AVATARS.length })"
          >
            <img
              v-for="a in ALL_AVATARS"
              :key="a"
              :class="{ done: cleared[c].includes(a) }"
              :src="spriteUrl(cloudSprite(a, c))"
              :title="t(`avatars.${a}`)"
              alt=""
              width="40"
              height="24"
            >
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
.cleared { flex-basis: 100%; min-width: 0; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); align-items: center; gap: 4px; }
/* the clouds share the row evenly, the same distance from both edges, and shrink before anything overflows */
.cleared img { justify-self: center; width: 100%; max-width: 40px; height: auto; aspect-ratio: 5 / 3; object-fit: cover; filter: grayscale(1) opacity(.25); }
.count { font-weight: 600; }
.cleared img.done { filter: none; }
</style>
