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
      @click="$emit('back')"
    >
      ← {{ t('back') }}
    </button>
    <div>
      <h1 class="page-title">
        {{ title }}
      </h1>
      <small v-if="sub">{{ sub }}</small>
    </div>
  </header>
</template>
