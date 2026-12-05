<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { loadA11y, loadInput, saveA11y, saveInput, saveLocale, type A11y, type InputMode } from '../game/save';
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
      <small class="muted">{{ t('settingsPage.keyboard') }}</small>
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
