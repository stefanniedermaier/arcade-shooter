<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { loadSelected, loadUnlocked, saveSelected, type AvatarId } from './game/save';
import { loadInputMode, saveInputMode, type InputMode } from './game/settings';
import PlayField from './game/PlayField.vue';
import { LOCALES, type Locale } from './i18n';

const { t, locale } = useI18n();
const playing = ref(false);
/** Boss test level: pick cards first, then fight only the boss. */
const bossTest = ref(false);
const showSettings = ref(false);
const inputMode = ref<InputMode>(loadInputMode());
const MODES: InputMode[] = ['touchpad', 'joystick'];

function setMode(m: InputMode) {
  inputMode.value = m;
  saveInputMode(m);
}
const unlocked = ref(loadUnlocked());
const avatar = ref<AvatarId>(loadSelected());
const AVATARS: AvatarId[] = ['rainCloud', 'thundercell'];

function choose(id: AvatarId) {
  if (!unlocked.value.includes(id)) return;
  avatar.value = id;
  saveSelected(id);
}

function exit() {
  playing.value = false;
  unlocked.value = loadUnlocked();
}
</script>

<template>
  <main class="screen">
    <PlayField
      v-if="playing"
      :key="inputMode"
      :avatar="avatar"
      :boss-test="bossTest"
      @exit="exit"
    />
    <template v-if="!playing">
      <h1>{{ t('title') }}</h1>
      <p>{{ t('tagline') }}</p>
      <p class="controls">
        {{ t('controlsHint') }}
      </p>
      <div class="avatars">
        <h2>{{ t('avatarTitle') }}</h2>
        <button
          v-for="a in AVATARS"
          :key="a"
          type="button"
          class="avatar"
          :class="{ selected: avatar === a }"
          :disabled="!unlocked.includes(a)"
          :aria-pressed="avatar === a"
          @click="choose(a)"
        >
          <strong>{{ t(`avatars.${a}`) }}</strong>
          <small>{{ unlocked.includes(a) ? t(`specials.${a}`) : t('locked') }}</small>
        </button>
      </div>
      <button
        class="primary"
        type="button"
        @click="bossTest = false; playing = true"
      >
        {{ t('start') }}
      </button>
      <button
        type="button"
        @click="bossTest = true; playing = true"
      >
        {{ t('bossTest') }}
      </button>
      <button
        type="button"
        @click="showSettings = !showSettings"
      >
        {{ t('settings') }}
      </button>
      <fieldset
        v-if="showSettings"
        class="settings"
      >
        <legend>{{ t('inputMode') }}</legend>
        <label
          v-for="m in MODES"
          :key="m"
        >
          <input
            type="radio"
            name="input"
            :value="m"
            :checked="inputMode === m"
            @change="setMode(m)"
          >
          {{ t(`inputModes.${m}`) }}
        </label>
      </fieldset>
      <label class="lang">
        {{ t('language') }}
        <select v-model="locale">
          <option
            v-for="l in LOCALES"
            :key="l"
            :value="(l as Locale)"
          >{{ l.toUpperCase() }}</option>
        </select>
      </label>
    </template>
  </main>
</template>

<style>
html, body, #app { margin: 0; height: 100%; background: #0b0a14; color: #dfe6ff; overflow: hidden;
  font-family: system-ui, sans-serif; touch-action: none; }
.screen { box-sizing: border-box; position: relative; height: 100%; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 16px; text-align: center; padding: 16px; }
h1 { font-size: 3rem; margin: 0; letter-spacing: .05em; }
button, select { font: inherit; color: inherit; background: #26305a; border: 1px solid #4a5aa0;
  border-radius: 8px; padding: 12px 20px; min-height: 44px; }
button.primary { background: #2f6f4f; border-color: #58b98a; font-size: 1.25rem; padding: 14px 36px; }
.avatars { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; align-items: center; }
.avatars h2 { width: 100%; margin: 0; font-size: 1rem; opacity: .75; }
.avatar { display: flex; flex-direction: column; gap: 2px; }
.avatar.selected { border-color: #bfe4ff; box-shadow: 0 0 10px #5aa8ff; }
.avatar:disabled { opacity: .5; }
.settings { display: flex; flex-direction: column; gap: 8px; text-align: left; border: 1px solid #4a5aa0; border-radius: 8px; }
.settings label { display: flex; gap: 8px; align-items: center; min-height: 44px; }
.lang { display: flex; gap: 8px; align-items: center; }
.controls { max-width: 22em; opacity: .75; margin: 0; }
</style>
