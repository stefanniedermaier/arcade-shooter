<script setup lang="ts">
import { bossPortrait } from '../share';
import { useI18n } from 'vue-i18n';
import { CAMPAIGNS, type CampaignId } from '../game/campaigns';
import type { Difficulty } from '../game/difficulty';
import { ALL_AVATARS, clearedLevels, type AvatarId } from '../game/save';
import DifficultyBadge from './DifficultyBadge.vue';
import DifficultySlider from './DifficultySlider.vue';
import { cloudSprite, spriteUrl } from '../game/spriteUrls';
import ScreenHeader from './ScreenHeader.vue';

defineProps<{ current: CampaignId }>();
const emit = defineEmits<{ (e: 'back'): void; (e: 'pick', id: CampaignId): void }>();
const { t } = useI18n();
const portrait = bossPortrait;
/** Which clouds have beaten each campaign and on which difficulty at most, read once when the screen opens. */
const cleared = Object.fromEntries(CAMPAIGNS.map((c) => [c, clearedLevels(c)])) as Record<CampaignId, Partial<Record<AvatarId, Difficulty>>>;
const count = (c: CampaignId) => Object.keys(cleared[c]).length;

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
</style>
