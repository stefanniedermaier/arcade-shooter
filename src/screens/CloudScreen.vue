<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { CAMPAIGN_DEFS, playableAvatar, type CampaignId } from '../game/campaigns';
import { ALL_AVATARS, highscores, loadUnlocked, type AvatarId } from '../game/save';
import ScreenHeader from './ScreenHeader.vue';

const props = defineProps<{ campaign: CampaignId; avatar: AvatarId }>();
const emit = defineEmits<{ (e: 'back'): void; (e: 'pick', id: AvatarId): void; (e: 'start'): void }>();
const { t } = useI18n();
const unlocked = loadUnlocked();
const allowed = (id: AvatarId) => CAMPAIGN_DEFS[props.campaign].avatars.includes(id);
const chosen = computed(() => playableAvatar(props.campaign, props.avatar));
const best = computed(() => highscores(props.campaign, chosen.value)[0]?.points ?? 0);

/** The line under a cloud: its special, or why it cannot be chosen (locked, or not allowed in this campaign). */
function note(id: AvatarId): string {
  if (!unlocked.includes(id)) return t(`locked.${id}`);
  if (!allowed(id)) return props.campaign === 'night' && id === 'rainbowCloud' ? t('noRainbowNight') : props.campaign === 'ocean' ? t('noLightningSea') : id === 'thundercell' ? t('noLightning') : t('rainCloudOnly');
  return t(`specials.${id}`);
}
</script>

<template>
  <section class="page">
    <ScreenHeader
      :title="t('chooseCloud')"
      :sub="`${t(`campaigns.${campaign}`)} · ${t(`campaignBosses.${campaign}`)}`"
      @back="emit('back')"
    />
    <ul class="cards two">
      <li
        v-for="a in ALL_AVATARS"
        :key="a"
      >
        <button
          type="button"
          class="card"
          :class="{ selected: chosen === a }"
          :disabled="!unlocked.includes(a) || !allowed(a)"
          :aria-pressed="chosen === a"
          @click="emit('pick', a)"
        >
          <strong>{{ t(`avatars.${a}`) }}</strong>
          <small>{{ note(a) }}</small>
        </button>
      </li>
    </ul>
    <p class="muted">
      {{ best > 0 ? t('bestHere', { n: best }) : t('noRunsYet') }}
    </p>
    <button
      type="button"
      class="primary"
      @click="emit('start')"
    >
      {{ t('startRun') }}
    </button>
  </section>
</template>
