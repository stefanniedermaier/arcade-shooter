<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { achName, type AchResult } from './achievements';
import { spriteUrl } from './spriteUrls';

/** New achievements at the end of a run (plan 17): a strip above the end screen, and a cloud they unlocked. */
defineProps<{ news: AchResult }>();
const { t } = useI18n();
</script>

<template>
  <div
    class="ach-strip"
    role="status"
  >
    <p
      v-for="id in news.earned"
      :key="id"
      class="ach-new"
    >
      <span aria-hidden="true">★</span> {{ t('ach.new', { name: achName(t, id) }) }}
    </p>
    <figure
      v-for="c in news.clouds"
      :key="c"
      class="unlock"
    >
      <img
        :src="spriteUrl(c)"
        alt=""
        width="264"
        height="192"
      >
      <figcaption>{{ t(`${c}Unlocked`) }}</figcaption>
    </figure>
  </div>
</template>

<style scoped>
.ach-strip { display: flex; flex-direction: column; align-items: center; gap: var(--sp-1); max-width: 100%; }
.ach-new { margin: 0; padding: 4px 12px; border-radius: 999px; font-weight: 600; color: var(--ink);
  background: color-mix(in srgb, var(--cat-special) 30%, var(--surface)); border: 2px solid var(--cat-special); }
.unlock { margin: 0; display: flex; flex-direction: column; align-items: center; gap: var(--sp-1); }
.unlock img { width: min(200px, 55vw); height: auto; aspect-ratio: 132 / 96; object-fit: contain; filter: drop-shadow(0 0 12px var(--glow)); }
.unlock figcaption { font-weight: 600; color: var(--accent-ink); }
</style>
