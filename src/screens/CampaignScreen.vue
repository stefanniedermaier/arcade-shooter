<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { CAMPAIGNS, type CampaignId } from '../game/campaigns';
import { loadBest } from '../game/save';
import ScreenHeader from './ScreenHeader.vue';

defineProps<{ current: CampaignId }>();
const emit = defineEmits<{ (e: 'back'): void; (e: 'pick', id: CampaignId): void }>();
const { t } = useI18n();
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
          <strong>{{ t(`campaigns.${c}`) }}</strong>
          <small>{{ t(`campaignBosses.${c}`) }}</small>
          <small>{{ loadBest(c) > 0 ? t('bestScore', { n: loadBest(c) }) : t('noRunsYet') }}<template v-if="c === current"> · {{ t('lastPlayed') }}</template></small>
        </button>
      </li>
    </ul>
  </section>
</template>
