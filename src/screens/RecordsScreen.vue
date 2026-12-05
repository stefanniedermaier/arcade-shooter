<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { CAMPAIGNS, CAMPAIGN_DEFS, type CampaignId } from '../game/campaigns';
import { ALL_AVATARS, highscores, load, type AvatarId } from '../game/save';
import ScreenHeader from './ScreenHeader.vue';

defineEmits<{ (e: 'back'): void }>();
const { t, n: fmt } = useI18n();
const data = load();
const campaign = ref<CampaignId>(data.selected.campaign);
const avatar = ref<AvatarId>('rainCloud');
const list = computed(() => highscores(campaign.value, avatar.value));
const open = ref(-1);
const tabs = computed(() => ALL_AVATARS.filter((a) => CAMPAIGN_DEFS[campaign.value].avatars.includes(a) && (a === 'rainCloud' || a in data.unlocked)));
const pickCampaign = () => { if (!tabs.value.includes(avatar.value)) avatar.value = 'rainCloud'; open.value = -1; };
const bossOf = (a: AvatarId) => CAMPAIGNS.find((c) => CAMPAIGN_DEFS[c].unlocks === a);
const cardNames = (ids: string[]) => ids.map((id) => t(`cards.${id}.name`)).join(', ');
</script>

<template>
  <section class="page">
    <ScreenHeader
      :title="t('recordsPage.title')"
      @back="$emit('back')"
    />
    <label class="field">
      {{ t('campaignTitle') }}
      <select
        v-model="campaign"
        @change="pickCampaign"
      >
        <option
          v-for="c in CAMPAIGNS"
          :key="c"
          :value="c"
        >{{ t(`campaigns.${c}`) }}</option>
      </select>
    </label>
    <div
      class="tabs"
      role="tablist"
    >
      <button
        v-for="a in tabs"
        :key="a"
        type="button"
        role="tab"
        :aria-selected="avatar === a"
        :class="{ selected: avatar === a }"
        @click="avatar = a; open = -1"
      >
        {{ t(`avatars.${a}`) }}
      </button>
    </div>
    <p
      v-if="!list.length"
      class="muted"
    >
      {{ t('recordsPage.empty') }}
    </p>
    <table
      v-else
      class="table"
    >
      <thead>
        <tr>
          <th>{{ t('recordsPage.rank') }}</th><th>{{ t('recordsPage.points') }}</th><th>{{ t('recordsPage.reached') }}</th><th>{{ t('recordsPage.date') }}</th>
        </tr>
      </thead>
      <tbody>
        <template
          v-for="(e, i) in list"
          :key="i"
        >
          <tr
            tabindex="0"
            @click="open = open === i ? -1 : i"
            @keydown.enter="open = open === i ? -1 : i"
          >
            <td>{{ i + 1 }}</td>
            <td>{{ fmt(e.points) }}</td>
            <td>{{ e.reached === 'boss' ? t('recordsPage.boss') : t('recordsPage.section', { n: e.reached }) }}</td>
            <td>{{ e.date }}</td>
          </tr>
          <tr
            v-if="open === i && e.cards.length"
            class="detail"
          >
            <td colspan="4">
              {{ t('recordsPage.cards', { list: cardNames(e.cards) }) }}
            </td>
          </tr>
        </template>
      </tbody>
    </table>
    <h2>{{ t('recordsPage.clouds') }}</h2>
    <ul class="plain">
      <li
        v-for="a in ALL_AVATARS"
        :key="a"
      >
        <strong>{{ t(`avatars.${a}`) }}</strong> –
        <template v-if="a === 'rainCloud'">
          {{ t('recordsPage.fromStart') }}
        </template>
        <template v-else-if="a in data.unlocked">
          {{ t('recordsPage.unlockedBy', { boss: t(`campaignBosses.${bossOf(a)!}`), date: data.unlocked[a] }) }}
        </template>
        <template v-else>
          {{ t(`locked.${a}`) }}
        </template>
      </li>
    </ul>
    <p class="muted">
      {{ t('recordsPage.totals', { runs: data.totals.runs, bosses: data.totals.bossesDefeated, points: fmt(data.totals.points) }) }}
    </p>
  </section>
</template>
