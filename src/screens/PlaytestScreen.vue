<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { CARDS, type CardId } from '../game/cards';
import { CAMPAIGNS, CAMPAIGN_DEFS, playableAvatar, type CampaignId } from '../game/campaigns';
import { defaultPlaytest, type PlaytestOptions } from '../game/playtest';
import { ALL_AVATARS, type AvatarId } from '../game/save';
import { SECTION_COUNT } from '../game/waves';
import ScreenHeader from './ScreenHeader.vue';

const props = defineProps<{ campaign: CampaignId; avatar: AvatarId }>();
const emit = defineEmits<{ (e: 'back'): void; (e: 'start', o: { campaign: CampaignId; avatar: AvatarId; boss: boolean; options: PlaytestOptions }): void }>();
const { t } = useI18n();
const campaign = ref<CampaignId>(props.campaign);
const avatar = ref<AvatarId>(props.avatar);
const opts = reactive(defaultPlaytest());
const bossTest = ref(false);
const sections = Array.from({ length: SECTION_COUNT + 1 }, (_, i) => i + 1);
/** What really plays: the campaign may restrict the cloud (forest: rain cloud only, no rainbow at night). */
const playing = computed(() => playableAvatar(campaign.value, avatar.value));
const cards = computed(() => CARDS.filter((c) => (!c.avatar || [c.avatar].flat().includes(playing.value)) && ![c.not].flat().includes(playing.value) && !CAMPAIGN_DEFS[campaign.value].excluded.includes(c.id)));
const levelOf = (id: CardId) => opts.levels[id] ?? 0;
function setLevel(id: CardId, max: number, v: number) {
  const n = Math.max(0, Math.min(max, Math.floor(v) || 0));
  if (n === 0) delete opts.levels[id];
  else opts.levels[id] = n;
}
function go() {
  const levels = { ...opts.levels };
  for (const id of Object.keys(levels) as CardId[]) if (!cards.value.some((c) => c.id === id)) delete levels[id];
  emit('start', { campaign: campaign.value, avatar: playing.value, boss: bossTest.value, options: { ...opts, levels } });
}
</script>

<template>
  <section class="page">
    <ScreenHeader
      :title="t('playtest.title')"
      @back="emit('back')"
    />
    <p class="muted">
      {{ t('playtest.note') }}
    </p>
    <label class="field">
      {{ t('campaignTitle') }}
      <select v-model="campaign">
        <option
          v-for="c in CAMPAIGNS"
          :key="c"
          :value="c"
        >{{ t(`campaigns.${c}`) }} – {{ t(`campaignBosses.${c}`) }}</option>
      </select>
    </label>
    <label class="field">
      {{ t('avatarTitle') }}
      <select v-model="avatar">
        <option
          v-for="a in ALL_AVATARS"
          :key="a"
          :value="a"
        >{{ t(`avatars.${a}`) }} ({{ t(`specials.${a}`) }})</option>
      </select>
    </label>
    <p
      v-if="playing !== avatar"
      class="muted"
    >
      {{ t('playtest.restricted', { name: t(`avatars.${playing}`) }) }}
    </p>
    <label class="field">
      {{ t('playtest.start') }}
      <select
        v-model.number="opts.section"
        :disabled="bossTest"
      >
        <option
          v-for="n in sections"
          :key="n"
          :value="n"
        >{{ n > SECTION_COUNT ? t('boss') : t('section', { n }) }}</option>
      </select>
    </label>
    <label class="row">
      <input
        v-model="bossTest"
        type="checkbox"
      >
      {{ t('playtest.bossTest') }}
    </label>
    <label class="row">
      <input
        v-model="opts.god"
        type="checkbox"
      >
      {{ t('playtest.god') }}
    </label>
    <label class="row">
      <input
        v-model="opts.charged"
        type="checkbox"
      >
      {{ t('playtest.charged') }}
    </label>
    <h2>{{ t('playtest.cards') }}</h2>
    <ul class="plain">
      <li
        v-for="c in cards"
        :key="c.id"
        class="row"
      >
        <input
          type="number"
          min="0"
          :max="c.max"
          :value="levelOf(c.id)"
          :aria-label="t(`cards.${c.id}.name`)"
          style="width: 4rem"
          @input="setLevel(c.id, c.max, Number(($event.target as HTMLInputElement).value))"
        >
        <span>{{ t(`cards.${c.id}.name`) }} <small class="muted">/{{ c.max }}</small></span>
      </li>
    </ul>
    <button
      type="button"
      class="primary"
      @click="go"
    >
      {{ t('startRun') }}
    </button>
  </section>
</template>
