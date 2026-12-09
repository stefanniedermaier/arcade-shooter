<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { CAMPAIGNS, type CampaignId } from '../game/campaigns';
import { loadBest } from '../game/save';
import ScreenHeader from './ScreenHeader.vue';

defineProps<{ current: CampaignId }>();
const emit = defineEmits<{ (e: 'back'): void; (e: 'pick', id: CampaignId): void }>();
const { t } = useI18n();
/** The bosses' portraits, taken from the game by `npm run boss-portraits`. */
const PORTRAITS = import.meta.glob('../assets/bosses/*.jpg', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const portrait = (c: CampaignId) => PORTRAITS[`../assets/bosses/${c}.jpg`];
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
          </span>
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
/* each campaign with its boss: the portrait on the left, the names on the right */
.card { flex-direction: row; align-items: center; gap: 12px; padding: 8px 12px 8px 8px; }
.boss { width: 120px; height: 96px; object-fit: cover; border-radius: 6px; flex: none; }
.text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
</style>
