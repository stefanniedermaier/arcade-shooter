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
      <span aria-hidden="true">←</span>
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
.back { flex: none; width: 48px; height: 48px; padding: 0; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; line-height: 1; }
</style>
