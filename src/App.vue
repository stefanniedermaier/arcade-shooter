<script setup lang="ts">
import { applyUpdate, canInstall, dismissInstall, install, installDismissed, needsIosHint, updateReady } from './pwa';
import type { PlaytestOptions } from './game/playtest';
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { playableAvatar, type CampaignId } from './game/campaigns';
import { loadCampaign, loadSelected, loadUnlocked, saveCampaign, saveSelected, load, type AvatarId } from './game/save';
import { loadInputMode, type InputMode } from './game/settings';
/** The renderer (PixiJS) is loaded only when a run starts, so the start screen paints first (plan 09 §1.2). */
const PlayField = defineAsyncComponent({
  loader: () => import('./game/PlayField.vue'),
  // the renderer's code could not be loaded (offline, an old cache): show it instead of an endless loading screen
  onError: (err) => {
    failure.value = err.message || String(err);
  },
});
import AboutScreen from './screens/AboutScreen.vue';
import CampaignScreen from './screens/CampaignScreen.vue';
import CloudScreen from './screens/CloudScreen.vue';
import DataScreen from './screens/DataScreen.vue';
import LegalScreen from './screens/LegalScreen.vue';
import RecordsScreen from './screens/RecordsScreen.vue';
import PlaytestScreen from './screens/PlaytestScreen.vue';
import { share } from './share';
import SettingsScreen from './screens/SettingsScreen.vue';
import LoadingScreen from './screens/LoadingScreen.vue';

type Screen = 'start' | 'playtest' | 'campaign' | 'cloud' | 'records' | 'settings' | 'data' | 'about' | 'a11y' | 'imprint' | 'privacy' | 'licences';
/** Where "back" (and the browser's back button) leads from each sub-screen (plan 09 §1.1). */
const PARENT: Record<Screen, Screen> = { start: 'start', playtest: 'start', campaign: 'start', cloud: 'campaign', records: 'start', settings: 'start', data: 'settings', about: 'start', a11y: 'about', imprint: 'about', privacy: 'about', licences: 'about' };

const { t, locale } = useI18n();
const screen = ref<Screen>('start');
const playing = ref(false);
/** Boss test level: pick cards first, then fight only the boss. Playtest builds show it without URL parameters (plan 09 §13). */
const bossTest = ref(false);
/** Options of a playtest run (debug only); null for a normal run. */
const playtest = ref<PlaytestOptions | null>(null);
/** The playtest panel is on in every build until the release candidate (set `VITE_PLAYTEST=off` at build time to hide it); `?debug=1` always shows it. */
const debug = import.meta.env.VITE_PLAYTEST !== 'off' || new URLSearchParams(location.search).has('debug');
const inputMode = ref<InputMode>(loadInputMode());
const unlocked = ref(loadUnlocked());
const avatar = ref<AvatarId>(loadSelected());
const campaign = ref<CampaignId>(loadCampaign());
const best = ref(0);
const refreshSummary = () => {
  const d = load();
  best.value = Math.max(0, ...Object.values(d.highscores).flatMap((per) => Object.values(per ?? {}).map((l) => l?.[0]?.points ?? 0)));
  unlocked.value = loadUnlocked();
  avatar.value = loadSelected();
  campaign.value = loadCampaign();
};
refreshSummary();
const legalKind = computed(() => screen.value as 'a11y' | 'imprint' | 'privacy' | 'licences');
/** Shown in the start page's footer. */
const version = __APP_VERSION__;
/** Sharing the game from the start page: a picture card with the app icon (src/share.ts). */
const sharing = ref(false);
const shareNote = ref('');
async function shareGame() {
  sharing.value = true;
  const result = await share(t('share.start'), { headline: t('share.startHeadline'), lines: [t('share.startLine')], picture: '/icon-512.png' }, 'cumulo.png');
  shareNote.value = result === 'copied' ? t('share.copied') : '';
  sharing.value = false;
}
const playing_avatar = computed(() => playableAvatar(campaign.value, avatar.value));

// the page language follows the UI language (WCAG 3.1.1)
watch(locale, (l) => { document.documentElement.lang = l; }, { immediate: true });

function go(s: Screen) {
  screen.value = s;
  if (s !== 'start') history.pushState({ s }, '');
}
function back() {
  if (history.state?.s) history.back();
  else screen.value = PARENT[screen.value];
}
const onPop = () => { screen.value = PARENT[screen.value]; };
onMounted(() => window.addEventListener('popstate', onPop));
onBeforeUnmount(() => window.removeEventListener('popstate', onPop));

function pickCampaign(id: CampaignId) {
  campaign.value = id;
  saveCampaign(id);
  go('cloud');
}
function pickCloud(id: AvatarId) {
  avatar.value = id;
  saveSelected(id);
}
/** Loading screen at the start of a run (null once the player started it): how far the sprites are, and whether all is ready. */
const loader = ref<{ progress: number; ready: boolean } | null>(null);
/** Why the play field could not start (renderer, sprites, GPU); shown with a reload instead of a stuck loading screen. */
const failure = ref<string | null>(null);
function reload() {
  location.reload();
}
/** The section the run starts in, for the loading screen's tip (past the last one: the boss). */
const startSection = computed(() => playtest.value?.section ?? (bossTest.value ? 6 : Number(new URLSearchParams(location.search).get('section')) || 1));
function startPlaytest(o: { campaign: CampaignId; avatar: AvatarId; boss: boolean; options: PlaytestOptions }) {
  campaign.value = o.campaign;
  avatar.value = o.avatar;
  playtest.value = o.options;
  bossTest.value = o.boss;
  loader.value = { progress: 0, ready: false };
  playing.value = true;
}
function startRun(test = false) {
  playtest.value = null;
  bossTest.value = test;
  loader.value = { progress: 0, ready: false };
  playing.value = true;
}
function exit() {
  failure.value = null;
  playing.value = false;
  loader.value = null;
  screen.value = 'start';
  refreshSummary();
}
</script>

<template>
  <main class="screen">
    <PlayField
      v-if="playing"
      :key="inputMode"
      :avatar="avatar"
      :campaign="campaign"
      :boss-test="bossTest"
      :playtest="playtest ?? undefined"
      :hold="!!loader"
      @progress="(p: number) => loader && (loader.progress = p)"
      @ready="loader && (loader.ready = true)"
      @failed="(reason: string) => (failure = reason)"
      @exit="exit"
    />
    <div
      v-if="playing && failure"
      class="start-failed"
      role="alertdialog"
      aria-labelledby="start-failed-title"
      @pointerdown.stop
    >
      <h2 id="start-failed-title">
        {{ t('startFailed.title') }}
      </h2>
      <p>{{ t('startFailed.text') }}</p>
      <p class="reason">
        {{ failure }}
      </p>
      <button
        class="primary"
        type="button"
        @click="reload"
      >
        {{ t('startFailed.reload') }}
      </button>
      <button
        type="button"
        @click="exit"
      >
        {{ t('startFailed.back') }}
      </button>
    </div>
    <LoadingScreen
      v-else-if="playing && loader"
      :campaign="campaign"
      :avatar="playing_avatar"
      :section="startSection"
      :progress="loader.progress"
      :ready="loader.ready"
      @start="loader = null"
    />
    <template v-if="!playing">
      <div
        v-if="screen === 'start'"
        class="start"
      >
        <h1>{{ t('title') }}</h1>
        <p class="subtitle">
          {{ t('subtitle') }}
        </p>
        <p class="controls">
          {{ t('tagline') }}
        </p>
        <button
          class="primary"
          type="button"
          @click="go('campaign')"
        >
          {{ t('play') }}
        </button>
        <button
          type="button"
          @click="go('records')"
        >
          {{ t('records') }}
        </button>
        <button
          type="button"
          @click="go('settings')"
        >
          {{ t('settings') }}
        </button>
        <button
          type="button"
          @click="go('about')"
        >
          {{ t('about') }}
        </button>
        <button
          type="button"
          :disabled="sharing"
          @click="shareGame"
        >
          {{ t('share.button') }}
        </button>
        <p
          v-if="shareNote"
          class="share-note"
          role="status"
        >
          {{ shareNote }}
        </p>
        <button
          v-if="debug"
          type="button"
          @click="go('playtest')"
        >
          {{ t('playtest.open') }}
        </button>
        <!-- install offer (plan 09 §4.3): Chromium's install prompt, on iOS the "Add to Home Screen" hint -->
        <section
          v-if="(canInstall || needsIosHint()) && !installDismissed"
          class="install"
          aria-labelledby="install-title"
        >
          <strong id="install-title">{{ t('installBox.title') }}</strong>
          <p>{{ canInstall ? t('installBox.text') : t('aboutPage.iosHint') }}</p>
          <div class="install-actions">
            <button
              v-if="canInstall"
              class="primary"
              type="button"
              @click="install"
            >
              {{ t('aboutPage.install') }}
            </button>
            <button
              type="button"
              @click="dismissInstall"
            >
              {{ t('installBox.later') }}
            </button>
          </div>
        </section>
        <div
          v-if="updateReady"
          class="toast"
          role="status"
        >
          {{ t('newVersion') }}
          <button
            type="button"
            @click="applyUpdate"
          >
            {{ t('reload') }}
          </button>
        </div>
        <footer class="foot">
          <a
            href="#imprint"
            @click.prevent="go('imprint')"
          >{{ t('imprint') }}</a> ·
          <a
            href="#privacy"
            @click.prevent="go('privacy')"
          >{{ t('privacy') }}</a> ·
          <a :href="locale === 'de' ? '/de/guide/' : '/guide/'">{{ t('guideLink') }}</a> ·
          <span class="version">v{{ version }}</span>
        </footer>
      </div>
      <CampaignScreen
        v-else-if="screen === 'campaign'"
        :current="campaign"
        @back="back"
        @pick="pickCampaign"
      />
      <CloudScreen
        v-else-if="screen === 'cloud'"
        :campaign="campaign"
        :avatar="playing_avatar"
        @back="back"
        @pick="pickCloud"
        @start="startRun(false)"
      />
      <PlaytestScreen
        v-else-if="screen === 'playtest'"
        :campaign="campaign"
        :avatar="avatar"
        @back="back"
        @start="startPlaytest"
      />
      <RecordsScreen
        v-else-if="screen === 'records'"
        @back="back"
      />
      <SettingsScreen
        v-else-if="screen === 'settings'"
        @back="back"
        @open="go"
        @input="inputMode = $event"
      />
      <DataScreen
        v-else-if="screen === 'data'"
        @back="back"
        @changed="refreshSummary"
      />
      <AboutScreen
        v-else-if="screen === 'about'"
        @back="back"
        @open="go"
      />
      <LegalScreen
        v-else
        :kind="legalKind"
        @back="back"
      />
    </template>
  </main>
</template>

<style>
html, body, #app { margin: 0; height: 100%; background: #0b0a14; color: #dfe6ff; overflow: hidden;
  font-family: system-ui, sans-serif; touch-action: none; }
.screen { box-sizing: border-box; position: relative; height: 100%; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 16px; text-align: center; padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)); }
h1 { font-size: 3rem; margin: 0; letter-spacing: .05em; }
button, select, textarea { font: inherit; color: inherit; background: #26305a; border: 1px solid #4a5aa0;
  border-radius: 8px; padding: 12px 20px; min-height: 44px; }
button:focus-visible, select:focus-visible, a:focus-visible, input:focus-visible, textarea:focus-visible, tr:focus-visible { outline: 2px solid #bfe4ff; outline-offset: 2px; }
a { color: #9fc4ff; }
button.primary { background: #2f6f4f; border-color: #58b98a; font-size: 1.25rem; padding: 14px 36px; }
button.danger { border-color: #d0605a; }
button:disabled { opacity: .5; }
.start-failed { position: absolute; inset: 0; z-index: 10; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 14px; padding: 24px; background: #0b0a14; text-align: center; }
.start-failed h2 { margin: 0; }
.start-failed p { max-width: 30em; margin: 0; }
.start-failed .reason { font-size: .8em; opacity: .6; }
.start { display: flex; flex-direction: column; gap: 12px; align-items: stretch; width: min(100%, 22rem); }
.start .subtitle { margin: -8px 0 0; font-size: 1.2rem; opacity: .85; }
.controls { max-width: 22em; opacity: .75; margin: 0 auto; }
.muted { opacity: .7; margin: 0; }
.toast { display: flex; gap: 8px; align-items: center; justify-content: space-between; background: #1b2150; border: 1px solid #4a5aa0; border-radius: 8px; padding: 6px 12px; }
.foot { position: absolute; left: 0; right: 0; bottom: max(12px, env(safe-area-inset-bottom)); font-size: .9rem; }
.share-note { margin: 0; font-size: .85rem; color: #ffd23a; }
.version { opacity: .6; font-variant-numeric: tabular-nums; }
.install { display: flex; flex-direction: column; gap: 6px; text-align: left; background: #1b2150; border: 1px solid #4a5aa0; border-radius: 10px; padding: 10px 12px; }
.install p { margin: 0; opacity: .85; }
.install-actions { display: flex; gap: 8px; }
.install-actions button { flex: 1; font-size: 1rem; }
.page { width: min(100%, 34rem); height: 100%; overflow-y: auto; touch-action: pan-y; text-align: left; display: flex; flex-direction: column; gap: 12px; padding-bottom: 24px; box-sizing: border-box; }
.head { display: flex; gap: 12px; align-items: center; }
.page-title { font-size: 1.6rem; letter-spacing: 0; }
.page h2 { font-size: 1.1rem; margin: 8px 0 0; }
.cards { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.cards.two { display: grid; grid-template-columns: 1fr 1fr; }
.card { display: flex; flex-direction: column; gap: 2px; width: 100%; text-align: left; }
.card.selected, .tabs .selected { border-color: #bfe4ff; box-shadow: 0 0 10px #5aa8ff; }
.tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.group { display: flex; flex-direction: column; gap: 8px; border: 1px solid #4a5aa0; border-radius: 8px; }
.row { display: flex; gap: 8px; align-items: center; min-height: 44px; }
.field { display: flex; flex-direction: column; gap: 4px; }
.table { width: 100%; border-collapse: collapse; }
.table th, .table td { padding: 8px 6px; border-bottom: 1px solid #2a3260; text-align: left; }
.plain { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.box { border-left: 4px solid #5aa8ff; padding: 4px 12px; background: #141a3a; border-radius: 4px; }
.modal { position: fixed; inset: 0; background: rgba(5, 6, 16, .8); display: flex; align-items: center; justify-content: center; padding: 16px; }
.modal .box { max-width: 24rem; background: #1b2150; }
.two-buttons { display: flex; gap: 8px; }
.legal address { font-style: normal; }
</style>
