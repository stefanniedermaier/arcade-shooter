<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import PlayField from './game/PlayField.vue';
import { LOCALES, type Locale } from './i18n';

const { t, locale } = useI18n();
const playing = ref(false);
</script>

<template>
  <main class="screen">
    <PlayField v-if="playing" />
    <template v-if="!playing">
      <h1>{{ t('title') }}</h1>
      <p>{{ t('tagline') }}</p>
      <button
        class="primary"
        type="button"
        @click="playing = true"
      >
        {{ t('start') }}
      </button>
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
    <template v-else>
      <p class="hint">
        {{ t('playfieldHint') }}
      </p>
      <button
        class="back"
        type="button"
        @click="playing = false"
      >
        {{ t('back') }}
      </button>
    </template>
  </main>
</template>

<style>
html, body, #app { margin: 0; height: 100%; background: #0b0a14; color: #dfe6ff; overflow: hidden;
  font-family: system-ui, sans-serif; touch-action: none; }
.screen { position: relative; height: 100%; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 16px; text-align: center; padding: 16px; }
h1 { font-size: 3rem; margin: 0; letter-spacing: .05em; }
button, select { font: inherit; color: inherit; background: #26305a; border: 1px solid #4a5aa0;
  border-radius: 8px; padding: 12px 20px; min-height: 44px; }
button.primary { background: #2f6f4f; border-color: #58b98a; font-size: 1.25rem; padding: 14px 36px; }
.lang { display: flex; gap: 8px; align-items: center; }
.hint { position: absolute; top: 16px; left: 0; right: 0; z-index: 1; margin: 0; pointer-events: none; }
.back { position: absolute; bottom: 16px; z-index: 1; }
</style>
