<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { CARDS, type CardId } from '../game/cards';
import { CAMPAIGNS, playableAvatar, type CampaignId } from '../game/campaigns';
import { defaultPlaytest, type PlaytestOptions } from '../game/playtest';
import { ALL_AVATARS, type AvatarId } from '../game/save';
import { SECTION_COUNT } from '../game/waves';
import { FIGHTS, MODS, RANDOM_STEPS, RUSH_STEPS, TOUR_ORDER, TOUR_STAGE, newRun, pickMods, type ModId, type RunMode, type RunState } from '../game/modes';
import { midsOf, type MidKind } from '../game/midboss';
import { RANDOM_WAVES, SEED_MAX, newSeed } from '../game/randomizer';
import ScreenHeader from './ScreenHeader.vue';

const props = defineProps<{ campaign: CampaignId; avatar: AvatarId }>();
const emit = defineEmits<{ (e: 'back'): void; (e: 'start', o: { campaign: CampaignId; avatar: AvatarId; boss: boolean; options: PlaytestOptions; run?: RunState }): void }>();
/** The world tour or the boss rush (plans 13, 14): a start world or fight and a start lap or pass. */
const mode = ref<'campaign' | RunMode>('campaign');
const startAt = ref(0);
const startRound = ref(1);
const fights = Array.from({ length: FIGHTS }, (_, i) => i);
/** The Randomizer's start wave and its draw (0: a new one each time). */
const seed = ref(0);
watch(mode, () => { startAt.value = 0; });
const { t } = useI18n();
const campaign = ref<CampaignId>(props.campaign);
const avatar = ref<AvatarId>(props.avatar);
const opts = reactive(defaultPlaytest());
/** The mid-bosses to choose from: the campaign's three (a run goes through all worlds: every one). */
const mids = computed<MidKind[]>(() => (mode.value === 'campaign' ? midsOf(campaign.value) : TOUR_ORDER.flatMap(midsOf)));
watch(mids, (list) => { if (opts.mid && !list.includes(opts.mid)) opts.mid = undefined; });
const bossTest = ref(false);
const sections = Array.from({ length: SECTION_COUNT + 1 }, (_, i) => i + 1);
/** What really plays (every cloud may play every campaign since 2026-12-09). */
const playing = computed(() => playableAvatar(campaign.value, avatar.value));
const cards = computed(() => CARDS.filter((c) => !c.overcharge && (!c.avatar || [c.avatar].flat().includes(playing.value))));
const levelOf = (id: CardId) => opts.levels[id] ?? 0;
function setLevel(id: CardId, max: number, v: number) {
  const n = Math.max(0, Math.min(max, Math.floor(v) || 0));
  if (n === 0) delete opts.levels[id];
  else opts.levels[id] = n;
}
function go() {
  const levels = { ...opts.levels };
  for (const id of Object.keys(levels) as CardId[]) if (!cards.value.some((c) => c.id === id)) delete levels[id];
  if (mode.value !== 'campaign') {
    const r = newRun(mode.value, avatar.value);
    const run: RunState = { ...r, at: startAt.value, round: startRound.value, levels: { ...opts.levels }, opening: 'none' };
    if (mode.value === 'random') {
      run.seed = Math.min(SEED_MAX, Math.floor(seed.value)) || newSeed();
      run.round = 1;
      emit('start', { campaign: campaign.value, avatar: avatar.value, boss: false, options: { ...opts, levels: { ...opts.levels } }, run });
      return;
    }
    if (opts.mid) run.mids = run.mids.map((k, i) => (midsOf(TOUR_ORDER[i]).includes(opts.mid!) ? opts.mid! : k));
    // `?mods=fog,thunder` sets the world's or fight's weather (test aid)
    const forced = (new URLSearchParams(location.search).get('mods') ?? '').split(',').filter((m): m is ModId => MODS.includes(m as ModId));
    run.mods = forced.length ? forced : mode.value === 'tour' ? pickMods(TOUR_ORDER[run.at], run.round) : pickMods(RUSH_STEPS[run.at].campaign, run.round, Math.random, true);
    if (mode.value === 'tour') {
      // "Start at" picks the step of the stage: wave 2, 4, the mid-boss (3), wave 5 or the boss
      run.step = Math.max(0, TOUR_STAGE.findIndex((st) => st.section === opts.section));
    }
    emit('start', { campaign: campaign.value, avatar: avatar.value, boss: false, options: { ...opts, levels: { ...opts.levels } }, run });
    return;
  }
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
    <label class="field">
      {{ t('mid.title') }}
      <select v-model="opts.mid">
        <option :value="undefined">{{ t('playtest.midDrawn') }}</option>
        <option
          v-for="k in mids"
          :key="k"
          :value="k"
        >{{ t(`mid.names.${k}`) }}</option>
      </select>
    </label>
    <label class="field">
      {{ t('playtest.mode') }}
      <select v-model="mode">
        <option value="campaign">{{ t('playtest.campaignMode') }}</option>
        <option value="tour">{{ t('modes.tour.title') }}</option>
        <option value="rush">{{ t('modes.rush.title') }}</option>
        <option value="random">{{ t('modes.random.title') }}</option>
      </select>
    </label>
    <template v-if="mode !== 'campaign'">
      <label class="field">
        {{ mode === 'tour' ? t('playtest.startWorld') : mode === 'random' ? t('playtest.startWave') : t('playtest.startFight') }}
        <select v-model.number="startAt">
          <template v-if="mode === 'tour'">
            <option
              v-for="(c, i) in TOUR_ORDER"
              :key="c"
              :value="i"
            >{{ i + 1 }} – {{ t(`campaigns.${c}`) }}</option>
          </template>
          <template v-else-if="mode === 'random'">
            <option
              v-for="n in RANDOM_STEPS"
              :key="n"
              :value="n - 1"
            >{{ n > RANDOM_WAVES ? t('boss') : n }}</option>
          </template>
          <template v-else>
            <option
              v-for="i in fights"
              :key="i"
              :value="i"
            >{{ i + 1 }} – {{ RUSH_STEPS[i].kind === 'mid' ? midsOf(RUSH_STEPS[i].campaign).map((k) => t(`mid.names.${k}`)).join(' / ') : t(`campaignBosses.${RUSH_STEPS[i].campaign}`) }}</option>
          </template>
        </select>
      </label>
      <label
        v-if="mode === 'random'"
        class="field"
      >
        {{ t('playtest.seed') }}
        <input
          v-model.number="seed"
          type="number"
          min="0"
        >
      </label>
      <label
        v-else
        class="field"
      >
        {{ mode === 'tour' ? t('playtest.startLap') : t('playtest.startPass') }}
        <input
          v-model.number="startRound"
          type="number"
          min="1"
          max="9"
        >
      </label>
    </template>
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
