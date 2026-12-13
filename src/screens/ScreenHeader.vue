<script setup lang="ts">
import { useI18n } from 'vue-i18n';

defineProps<{ title: string; sub?: string }>();
defineEmits<{ (e: 'back'): void }>();
const { t } = useI18n();
</script>

<template>
  <header class="head">
    <button
      type="button"
      class="back"
      :aria-label="t('back')"
      :title="t('back')"
      @click="$emit('back')"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="24"
        height="24"
      >
        <path
          d="M19 12H5M11 5l-7 7 7 7"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
    <div>
      <h1 class="page-title">
        {{ title }}
      </h1>
      <small v-if="sub">{{ sub }}</small>
    </div>
  </header>
</template>

<style scoped>
/* the back button is an arrow alone (2026-12-10): a square of the touch size, named for screen readers */
.back { flex: none; width: 48px; height: 48px; padding: 0; display: flex; align-items: center; justify-content: center; line-height: 0; }
.back svg { display: block; }
</style>
