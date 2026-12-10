<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { playableAvatar, type CampaignId } from '../game/campaigns';
import { ALL_AVATARS, clearedWith, highscores, loadUnlocked, type AvatarId } from '../game/save';
import ScreenHeader from './ScreenHeader.vue';
import { cloudSprite, spriteUrl } from '../game/spriteUrls';

const props = defineProps<{ campaign: CampaignId; avatar: AvatarId }>();
const emit = defineEmits<{ (e: 'back'): void; (e: 'pick', id: AvatarId): void }>();
const { t } = useI18n();
const unlocked = loadUnlocked();
const cleared = clearedWith(props.campaign);
const chosen = computed(() => playableAvatar(props.campaign, props.avatar));
/** A tap on a cloud starts the run at once; each card shows that cloud's best score in this campaign. */
const best = (id: AvatarId) => highscores(props.campaign, id)[0]?.points ?? 0;

/** The line under a cloud: its special, or how it is unlocked. */
const note = (id: AvatarId): string => (unlocked.includes(id) ? t(`specials.${id}`) : t(`locked.${id}`));
</script>

<template>
  <section class="page">
    <ScreenHeader
      :title="t('chooseCloud')"
      :sub="`${t(`campaigns.${campaign}`)} · ${t(`campaignBosses.${campaign}`)}`"
      @back="emit('back')"
    />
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
          :class="{ selected: chosen === a }"
          :disabled="!unlocked.includes(a)"
          :aria-pressed="chosen === a"
          @click="emit('pick', a)"
        >
          <img
            class="pic"
            :src="spriteUrl(cloudSprite(a, campaign))"
            alt=""
            width="128"
            height="76"
          >
          <strong>{{ t(`avatars.${a}`) }}<template v-if="cleared.includes(a)"><span
            class="done"
            aria-hidden="true"
            :title="t('clearedHere')"
          > ✓</span><span class="sr-only">{{ t('clearedHere') }}</span></template></strong>
          <small>{{ note(a) }}</small>
          <small
            v-if="best(a) > 0"
            class="best"
          >{{ t('bestScore', { n: best(a) }) }}</small>
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
/* every cloud with its picture; a locked one is shown as a dark silhouette */
.card { align-items: center; text-align: center; }
.pic { width: 128px; max-width: 100%; height: 76px; object-fit: cover; }
.card:disabled .pic { filter: brightness(0) opacity(.45); }
.done { color: var(--success); }
.best { font-weight: 600; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
