<script setup lang="ts">
import { applyUpdate, canInstall, dismissInstall, install, installDismissed, needsIosHint, updateReady } from './pwa';
import type { PlaytestOptions } from './game/playtest';
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { playableAvatar, type CampaignId } from './game/campaigns';
import { load, loadCampaign, loadDifficulty, loadResume, loadSelected, loadUnlocked, saveCampaign, saveSelected, type AvatarId } from './game/save';
import { isHard } from './game/difficulty';
import { newRun, runCampaign, runFactors, runMid, randomWave, runStep, type RunMode, type RunState } from './game/modes';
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
import ModeButtons from './screens/ModeButtons.vue';
import EntryDialog from './screens/EntryDialog.vue';
import { RANDOM_WAVES } from './game/randomizer';
import CloudScreen from './screens/CloudScreen.vue';
import DataScreen from './screens/DataScreen.vue';
import LegalScreen from './screens/LegalScreen.vue';
import PlaytestScreen from './screens/PlaytestScreen.vue';
import { share } from './share';
import SettingsScreen from './screens/SettingsScreen.vue';
import LoadingScreen from './screens/LoadingScreen.vue';
import ShareIcon from './game/ShareIcon.vue';
import MenuIcon from './game/MenuIcon.vue';
import IconDefs from './game/IconDefs.vue';
import WeatherGuideScreen from './screens/WeatherGuideScreen.vue';
import AchievementsScreen from './screens/AchievementsScreen.vue';
import { achievementCount, dismissNotice, startCheck } from './game/achievements';
import WhatsNewDialog from './WhatsNewDialog.vue';

type Screen = 'start' | 'guide' | 'achievements' | 'playtest' | 'campaign' | 'cloud' | 'settings' | 'data' | 'about' | 'a11y' | 'imprint' | 'privacy' | 'licences';
/** Where "back" (and the browser's back button) leads from each sub-screen (plan 09 §1.1). */
const PARENT: Record<Screen, Screen> = { start: 'start', guide: 'start', achievements: 'start', playtest: 'start', campaign: 'start', cloud: 'campaign', settings: 'start', data: 'settings', about: 'start', a11y: 'about', imprint: 'about', privacy: 'about', licences: 'about' };

const { t, locale } = useI18n();
const screen = ref<Screen>('start');
const playing = ref(false);
/** Boss test level: pick cards first, then fight only the boss. Playtest builds show it without URL parameters (plan 09 §13). */
const bossTest = ref(false);
/** Options of a playtest run (debug only); null for a normal run. */
const playtest = ref<PlaytestOptions | null>(null);
/**
 * The playtest panel is hidden since 2026-12-10. It shows with `?debug=1` (or `?playtest`), or after seven taps on the
 * version in the footer, which works in the installed app without an address bar; the same taps hide it again.
 * Switched on by taps it lasts only for this visit (sessionStorage: it survives reloads and updates, but the next time
 * the app is opened it is hidden again, owner 2026-12-12). The old lasting flag is cleared.
 */
const PLAYTEST_KEY = 'cumulo.playtest';
const readPlaytestFlag = () => {
  try {
    localStorage.removeItem(PLAYTEST_KEY);
    return sessionStorage.getItem(PLAYTEST_KEY) === '1';
  } catch {
    return false;
  }
};
const query = new URLSearchParams(location.search);
const debug = ref(query.has('debug') || query.has('playtest') || readPlaytestFlag());
let versionTaps: number[] = [];
function tapVersion() {
  const now = performance.now();
  versionTaps = [...versionTaps.filter((t) => now - t < 3000), now];
  if (versionTaps.length < 7) return;
  versionTaps = [];
  debug.value = !debug.value;
  try { if (debug.value) sessionStorage.setItem(PLAYTEST_KEY, '1'); else sessionStorage.removeItem(PLAYTEST_KEY); } catch { /* the flag lasts for this page */ }
}
const inputMode = ref<InputMode>(loadInputMode());
const unlocked = ref(loadUnlocked());
const avatar = ref<AvatarId>(loadSelected());
const campaign = ref<CampaignId>(loadCampaign());
/** Achievements (plan 17): the start page's counter and, once after the update, how many the save already proved. */
const achCount = ref(achievementCount());
const achNotice = ref(0);
const refreshSummary = () => {
  achNotice.value = startCheck();
  achCount.value = achievementCount();
  unlocked.value = loadUnlocked();
  avatar.value = loadSelected();
  campaign.value = loadCampaign();
};
function closeNotice() {
  dismissNotice();
  achNotice.value = 0;
}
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
const playing_avatar = computed(() => (run.value ? run.value.avatar : playableAvatar(campaign.value, avatar.value)));
/**
 * The world tour and the boss rush (plans 13, 14): the mode chosen in the campaign choice, and the running run. Each
 * world of a run is a PlayField of its own (it loads only that world's sprites); `advance` hands the run to the next.
 */
const mode = ref<RunMode | null>(null);
const run = ref<RunState | null>(null);
const runKey = ref(0);
/** The campaign the play field shows: the run's world, else the chosen campaign. */
const fieldCampaign = computed(() => (run.value ? runCampaign(run.value) : campaign.value));

// the page language follows the UI language (WCAG 3.1.1)
watch(locale, (l) => { document.documentElement.lang = l; }, { immediate: true });

function go(s: Screen) {
  screen.value = s;
  if (s !== 'start') history.pushState({ s }, '');
}
function back() {
  if (history.state?.s) history.back();
  else screen.value = parentOf(screen.value);
}
/** A mode's cloud choice is reached from the start page (plans 13, 14), a campaign's from the campaign choice. */
const parentOf = (s: Screen): Screen => (s === 'cloud' && mode.value ? 'start' : PARENT[s]);
const onPop = () => { entering.value = null; screen.value = parentOf(screen.value); };
onMounted(() => window.addEventListener('popstate', onPop));
onBeforeUnmount(() => window.removeEventListener('popstate', onPop));

function pickCampaign(id: CampaignId) {
  mode.value = null;
  campaign.value = id;
  saveCampaign(id);
  go('cloud');
}
function pickCloud(id: AvatarId) {
  avatar.value = id;
  saveSelected(id);
  if (mode.value === 'random') entering.value = id;
  else if (mode.value) startMode(newRun(mode.value, id, load().seen.mids));
  else startRun(false);
}
/** The Randomizer asks for its tokens before it starts (plan 28): the cloud picked for it. */
const entering = ref<AvatarId | null>(null);
function pickMode(m: RunMode) {
  mode.value = m;
  go('cloud');
}
/** Start a run of the tour or the rush (a new one, a checkpoint, or a playtest's). */
function startMode(r: RunState, options: PlaytestOptions | null = null) {
  run.value = r;
  avatar.value = r.avatar;
  playtest.value = options;
  bossTest.value = false;
  runKey.value++;
  loader.value = { progress: 0, ready: false };
  playing.value = true;
}
function resumeMode(m: RunMode) {
  const r = loadResume(m);
  if (r) startMode(r);
}
/**
 * The next world or fight of the run: a fresh play field behind the loading screen. `quick` (from the shop after a win, its
 * sprites drawn during the shop): no loading screen – the fight starts as soon as the field is ready, and the loading
 * screen only shows if that takes longer than a moment (owner, 2026-12-20).
 */
function advanceRun(r: RunState, quick = false) {
  run.value = r;
  runKey.value++;
  failure.value = null;
  loader.value = { progress: 0, ready: false, quiet: quick };
  if (quick) {
    const key = runKey.value;
    window.setTimeout(() => {
      // still the same field and still loading: show the loading screen after all
      if (runKey.value === key && loader.value?.quiet) loader.value.quiet = false;
    }, QUIET_WAIT);
  }
}
/** How long a quick start waits for the field before it shows the loading screen after all (ms). */
const QUIET_WAIT = 600;
/** The play field is ready: a quick start begins at once, otherwise the loading screen offers the start. */
function fieldReady() {
  const l = loader.value;
  if (!l) return;
  if (l.quiet) loader.value = null;
  else l.ready = true;
}
/** Loading screen at the start of a run (null once the player started it): how far the sprites are, and whether all is ready. */
const loader = ref<{ progress: number; ready: boolean; quiet?: boolean } | null>(null);
/** Why the play field could not start (renderer, sprites, GPU); shown with a reload instead of a stuck loading screen. */
const failure = ref<string | null>(null);
function reload() {
  location.reload();
}
/** The section the run starts in, for the loading screen's tip (past the last one: the boss). */
const startSection = computed(() => (run.value ? runStep(run.value).section : playtest.value?.section ?? (bossTest.value ? 6 : Number(new URLSearchParams(location.search).get('section')) || 1)));
function startPlaytest(o: { campaign: CampaignId; avatar: AvatarId; boss: boolean; options: PlaytestOptions; run?: RunState }) {
  if (o.run) {
    startMode(o.run, o.options);
    return;
  }
  run.value = null;
  campaign.value = o.campaign;
  avatar.value = o.avatar;
  playtest.value = o.options;
  bossTest.value = o.boss;
  loader.value = { progress: 0, ready: false };
  playing.value = true;
}
function startRun(test = false) {
  run.value = null;
  playtest.value = null;
  bossTest.value = test;
  loader.value = { progress: 0, ready: false };
  playing.value = true;
}
function exit() {
  failure.value = null;
  playing.value = false;
  loader.value = null;
  run.value = null;
  screen.value = 'start';
  refreshSummary();
}
</script>

<template>
  <main class="screen">
    <!-- the pencil filters (rough outline, paper grain) of every hatched icon: card pictograms, difficulty badges -->
    <IconDefs />
    <PlayField
      v-if="playing"
      :key="`${inputMode}-${runKey}`"
      :avatar="avatar"
      :campaign="fieldCampaign"
      :boss-test="bossTest"
      :playtest="playtest ?? undefined"
      :hold="!!loader"
      :run="run ?? undefined"
      @progress="(p: number) => loader && (loader.progress = p)"
      @ready="fieldReady"
      @failed="(reason: string) => (failure = reason)"
      @exit="exit"
      @advance="advanceRun"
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
      v-else-if="playing && loader && !loader.quiet"
      :campaign="fieldCampaign"
      :avatar="playing_avatar"
      :section="startSection"
      :mid="run && runStep(run).kind === 'mid' ? runMid(run, runCampaign(run)) : undefined"
      :mods="run?.mods"
      :hard="run ? runFactors(run).extras : isHard(loadDifficulty())"
      :extreme="!run && loadDifficulty() === 'extreme'"
      :glitch="run?.mode === 'random' && run.at < RANDOM_WAVES ? randomWave(run).mod : undefined"
      :progress="loader.progress"
      :ready="loader.ready"
      @start="loader = null"
    />
    <template v-if="!playing">
      <EntryDialog
        v-if="entering"
        :avatar="entering"
        @start="(r) => { entering = null; startMode(r); }"
        @close="entering = null"
      />
      <div
        v-if="screen === 'start'"
        class="start"
      >
        <!-- sharing the game: an icon in the top right corner, no text (owner, 2026-12-15) -->
        <button
          type="button"
          class="share-corner"
          :aria-label="t('share.button')"
          :title="t('share.button')"
          :disabled="sharing"
          @click="shareGame"
        >
          <ShareIcon />
        </button>
        <p
          v-if="shareNote"
          class="share-note"
          role="status"
        >
          {{ shareNote }}
        </p>
        <img
          class="logo"
          src="/icon-192.png"
          alt=""
          width="88"
          height="88"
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
        <ModeButtons
          @mode="pickMode"
          @resume="resumeMode"
        />
        <button
          type="button"
          class="icon-btn"
          @click="go('guide')"
        >
          <MenuIcon name="weather" />
          {{ t('glossary.title') }}
        </button>
        <button
          type="button"
          class="icon-btn"
          @click="closeNotice(); go('achievements')"
        >
          <MenuIcon name="trophy" />
          {{ t('ach.title') }} <span class="ach-count">{{ achCount.done }}/{{ achCount.total }}</span>
        </button>
        <p
          v-if="achNotice > 0"
          class="ach-notice"
          role="status"
        >
          {{ t('ach.notice', { n: achNotice }) }}
          <button
            type="button"
            @click="closeNotice"
          >
            {{ t('ach.ok') }}
          </button>
        </p>
        <button
          type="button"
          class="icon-btn"
          @click="go('settings')"
        >
          <MenuIcon name="settings" />
          {{ t('settings') }}
        </button>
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
        <footer class="home-foot">
          <a
            href="#about"
            @click.prevent="go('about')"
          >{{ t('about') }}</a> ·
          <a
            href="#imprint"
            @click.prevent="go('imprint')"
          >{{ t('imprint') }}</a> ·
          <a
            href="#privacy"
            @click.prevent="go('privacy')"
          >{{ t('privacy') }}</a> ·
          <a :href="locale === 'de' ? '/de/guide/' : '/guide/'">{{ t('guideLink') }}</a> ·
          <span
            class="version"
            @click="tapVersion"
          >v{{ version }}</span>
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
        :mode="mode ?? undefined"
        @back="back"
        @pick="pickCloud"
      />
      <PlaytestScreen
        v-else-if="screen === 'playtest'"
        :campaign="campaign"
        :avatar="avatar"
        @back="back"
        @start="startPlaytest"
      />
      <AchievementsScreen
        v-else-if="screen === 'achievements'"
        @back="back"
      />
      <WeatherGuideScreen
        v-else-if="screen === 'guide'"
        :avatar="avatar"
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
    <WhatsNewDialog v-if="!playing" />
  </main>
</template>

<style>
/* global layer of the design system; every value comes from src/theme.css */
html, body, #app { margin: 0; height: 100%; background: var(--bg); color: var(--ink); overflow: hidden;
  font-family: var(--font); touch-action: none; }
.screen { box-sizing: border-box; position: relative; height: 100%; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: var(--sp-4); text-align: center; padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)); }
h1 { font-family: var(--font-display); font-weight: 700; font-size: var(--fs-display); line-height: 1.05; margin: 0; }
h2, .page-title { font-family: var(--font-display); font-weight: 600; }
button, select, textarea { font: inherit; color: var(--ink); background: var(--raised); border: 1px solid var(--line);
  border-radius: var(--r-button); padding: var(--sp-3) var(--sp-5); min-height: var(--tap); font-weight: 500;
  transition: background-color var(--t-state), border-color var(--t-state); }
textarea { background: var(--surface); }
button:hover:not(:disabled) { border-color: var(--ink); }
button:active:not(:disabled) { transform: translateY(1px); }
button:focus-visible, select:focus-visible, a:focus-visible, input:focus-visible, textarea:focus-visible, tr:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
input[type='checkbox'], input[type='radio'] { accent-color: var(--primary); width: 20px; height: 20px; }
a { color: var(--link); }
button.primary { background: var(--primary); color: var(--on-primary); border-color: transparent; font-size: 1.2rem; font-weight: 600; padding: 14px 36px; }
button.danger { color: var(--danger); border-color: var(--danger); }
button:disabled { opacity: .45; }
.start-failed { position: absolute; inset: 0; z-index: 10; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 14px; padding: 24px; background: var(--bg); text-align: center; }
.start-failed h2 { margin: 0; }
.start-failed p { max-width: 30em; margin: 0; }
.start-failed .reason { font-size: var(--fs-small); color: var(--mute); }
/* the home screen scrolls when it does not fit (a small phone, landscape): the footer stands below the menu, never over it */
.start { display: flex; flex-direction: column; gap: var(--sp-3); align-items: stretch; width: min(100%, 23rem); height: 100%; box-sizing: border-box; padding: 4px 6px; overflow-y: auto; touch-action: pan-y; }
.start > * { flex: none; }
.start .logo { margin-top: auto; }
.start .subtitle { margin: -8px 0 0; font-size: 1.2rem; color: var(--mute); }
.start .logo { width: 88px; height: 88px; border-radius: 20px; align-self: center; box-shadow: var(--shadow); }
.controls { max-width: 22em; color: var(--mute); margin: 0 auto; }
.muted { color: var(--mute); margin: 0; }
.toast { display: flex; gap: var(--sp-2); align-items: center; justify-content: space-between; background: var(--raised); border: 1px solid var(--line); border-left: 4px solid var(--accent); border-radius: var(--r-button); padding: 6px 12px; }
.home-foot { margin-top: auto; font-size: var(--fs-small); color: var(--mute); }
.icon-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
.ach-count { font-size: .85em; font-weight: 600; opacity: .75; }
.ach-notice { margin: 0; display: flex; gap: var(--sp-2); align-items: center; justify-content: space-between; background: var(--raised); border: 1px solid var(--line); border-left: 4px solid var(--cat-special); border-radius: var(--r-button); padding: 6px 12px; }
.share-corner { position: absolute; top: max(10px, env(safe-area-inset-top)); right: max(10px, env(safe-area-inset-right)); z-index: 2;
  display: inline-flex; align-items: center; justify-content: center; width: var(--tap); height: var(--tap); min-height: 0; padding: 0; border-radius: 50%; }
.start .share-corner .share-ic { width: 22px; height: 22px; }
.share-note { position: absolute; top: calc(max(10px, env(safe-area-inset-top)) + var(--tap) + 6px); right: max(10px, env(safe-area-inset-right)); z-index: 2;
  margin: 0; font-size: var(--fs-small); color: var(--accent-ink); background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-chip); padding: 4px 10px; }
.version { font-variant-numeric: tabular-nums; }
.install { display: flex; flex-direction: column; gap: 6px; text-align: left; background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-card); padding: 10px 12px; }
.install p { margin: 0; color: var(--mute); }
.install-actions { display: flex; gap: var(--sp-2); }
.install-actions button { flex: 1; font-size: 1rem; }
.page { width: min(100%, 28rem); height: 100%; overflow-y: auto; padding-inline: 6px; padding-top: 4px; touch-action: pan-y; text-align: left; display: flex; flex-direction: column; gap: var(--sp-3); padding-bottom: var(--sp-5); box-sizing: border-box; }
.head { display: flex; gap: var(--sp-3); align-items: center; }
.page-title { font-size: var(--fs-title); line-height: 1.1; margin: 0; }
.page h2 { font-size: 1.15rem; margin: var(--sp-2) 0 0; }
.cards { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--sp-2); }
.cards.two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
/* the two cards of a row are equally tall: the list item stretches with the row, the card fills it */
.cards.two > li { display: flex; }
.cards.two > li > .card { flex: 1; }
.card { display: flex; flex-direction: column; gap: 2px; width: 100%; text-align: left; background: var(--surface); border-radius: var(--r-card); box-shadow: var(--shadow); }
.card small { color: var(--mute); }
.card.selected, .tabs .selected { border-color: var(--primary); box-shadow: 0 0 0 2px var(--primary), 0 0 12px var(--selected-glow); }
.tabs { display: flex; flex-wrap: wrap; gap: var(--sp-2); }
.group { margin: 0; min-width: 0; display: flex; flex-direction: column; gap: var(--sp-2); border: 1px solid var(--line); border-radius: var(--r-card); background: var(--surface); padding: var(--sp-3) var(--sp-4); }
.group legend { font-family: var(--font-display); font-weight: 600; padding: 0 var(--sp-1); }
.row { display: flex; gap: var(--sp-2); align-items: center; min-height: 44px; }
.field { display: flex; flex-direction: column; gap: var(--sp-1); }
.table { width: 100%; border-collapse: collapse; }
.table th, .table td { padding: 8px 6px; border-bottom: 1px solid var(--line); text-align: left; }
.plain { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.box { border-left: 4px solid var(--primary); padding: 4px 12px; background: var(--surface); border-radius: var(--r-chip); }
.modal { position: fixed; inset: 0; background: var(--scrim); display: flex; align-items: center; justify-content: center; padding: var(--sp-4); }
.modal .box { max-width: 24rem; background: var(--surface); }
.two-buttons { display: flex; gap: var(--sp-2); }
.legal address { font-style: normal; }
</style>
