<script setup lang="ts">
import { ref, watch } from 'vue';
import { applyUpdate, checkForUpdate, updateReady, type UpdateCheck } from '../pwa';
import { showAllNotes } from '../whatsNew';
import { useI18n } from 'vue-i18n';
import { THEME_MODES, loadA11y, loadControls, loadInput, loadTheme, saveA11y, saveControls, saveInput, saveLocale, saveTheme, type A11y, loadUnlocked, type Controls, type InputMode, type ThemeMode } from '../game/save';
import { applyTheme } from '../theme';
import { LOCALES, type Locale } from '../i18n';
import ScreenHeader from './ScreenHeader.vue';

const emit = defineEmits<{ (e: 'back'): void; (e: 'open', s: 'data' | 'a11y'): void; (e: 'input', m: InputMode): void }>();
const { t, locale } = useI18n();
const MODES: InputMode[] = ['touchpad', 'joystick'];
const mode = ref<InputMode>(loadInput());
const a11y = ref<A11y>(loadA11y());
const KEYS = ['reduceFlashing', 'reduceMotion', 'contrast', 'markers'] as const;
function setMode(m: InputMode) {
  mode.value = m;
  saveInput(m);
  emit('input', m);
}
watch(a11y, (v) => saveA11y(v), { deep: true });
const controls = ref<Controls>(loadControls());
watch(controls, (v) => saveControls(v), { deep: true });
/** The Mammatuswolke's help: empty the pouches on their own once 1, 2 or 3 are full. Shown once the cloud is open. */
const POURS = [0, 1, 2, 3];
const mammatus = loadUnlocked().includes('mammatusCloud');
const theme = ref<ThemeMode>(loadTheme());
function setTheme(m: ThemeMode) {
  theme.value = m;
  saveTheme(m);
  applyTheme(m);
}
/** Manual update (plan 09 §4.2): check, then reload into the new version. */
const version = __APP_VERSION__;
const checking = ref(false);
const result = ref<UpdateCheck | null>(null);
async function check() {
  checking.value = true;
  result.value = null;
  result.value = await checkForUpdate();
  checking.value = false;
}
watch(locale, (l) => saveLocale(l as Locale));
</script>

<template>
  <section class="page">
    <ScreenHeader
      :title="t('settings')"
      @back="emit('back')"
    />
    <fieldset class="group">
      <legend>{{ t('settingsPage.controls') }}</legend>
      <label
        v-for="m in MODES"
        :key="m"
        class="row"
      >
        <input
          type="radio"
          name="input"
          :value="m"
          :checked="mode === m"
          @change="setMode(m)"
        >
        {{ t(`inputModes.${m}`) }}
      </label>
      <label class="row">
        <input
          v-model="controls.leftHanded"
          type="checkbox"
          role="switch"
        >
        {{ t('settingsPage.leftHanded') }}
      </label>
      <label class="row">
        <input
          v-model="controls.haptics"
          type="checkbox"
          role="switch"
        >
        {{ t('settingsPage.haptics') }}
      </label>
      <label
        v-if="mammatus"
        class="field"
      >
        {{ t('settingsPage.autoPour') }}
        <select v-model.number="controls.autoPour">
          <option
            v-for="n in POURS"
            :key="n"
            :value="n"
          >{{ t(`settingsPage.pour${n}`) }}</option>
        </select>
      </label>
      <small class="muted">{{ t('settingsPage.keyboard') }}</small>
    </fieldset>
    <fieldset class="group">
      <legend>{{ t('settingsPage.theme') }}</legend>
      <label
        v-for="m in THEME_MODES"
        :key="m"
        class="row"
      >
        <input
          type="radio"
          name="theme"
          :value="m"
          :checked="theme === m"
          @change="setTheme(m)"
        >
        {{ t(`themeModes.${m}`) }}
      </label>
    </fieldset>
    <label class="field">
      {{ t('language') }}
      <select v-model="locale">
        <option
          v-for="l in LOCALES"
          :key="l"
          :value="l"
        >{{ l === 'de' ? 'Deutsch' : 'English' }}</option>
      </select>
    </label>
    <fieldset class="group">
      <legend>{{ t('settingsPage.accessibility') }}</legend>
      <label
        v-for="k in KEYS"
        :key="k"
        class="row"
      >
        <input
          v-model="a11y[k]"
          type="checkbox"
          role="switch"
        >
        {{ t(`settingsPage.${k}`) }}
      </label>
      <button
        type="button"
        @click="emit('open', 'a11y')"
      >
        {{ t('settingsPage.statement') }} →
      </button>
    </fieldset>
    <fieldset class="group">
      <legend>{{ t('settingsPage.app') }}</legend>
      <small class="muted">{{ t('aboutPage.version', { v: version }) }}</small>
      <button
        v-if="updateReady"
        class="primary"
        type="button"
        @click="applyUpdate"
      >
        {{ t('settingsPage.updateNow') }}
      </button>
      <button
        v-else
        type="button"
        :disabled="checking"
        @click="check"
      >
        {{ checking ? t('settingsPage.checking') : t('settingsPage.checkUpdate') }}
      </button>
      <small
        class="muted"
        role="status"
      >{{ updateReady ? t('settingsPage.updateReady') : result ? t(`settingsPage.update_${result}`) : '' }}</small>
      <button
        type="button"
        @click="showAllNotes"
      >
        {{ t('aboutPage.whatsNew') }} →
      </button>
    </fieldset>
    <fieldset class="group">
      <legend>{{ t('settingsPage.yourData') }}</legend>
      <button
        type="button"
        @click="emit('open', 'data')"
      >
        {{ t('settingsPage.yourDataOpen') }} →
      </button>
    </fieldset>
  </section>
</template>
