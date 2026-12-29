<script setup lang="ts">
import { computed } from 'vue';
import type { Difficulty } from '../game/difficulty';
import { difficultyIcon } from '../game/cardIcons';

/**
 * The highest difficulty a cloud has beaten a campaign on (2026-12-13), and the slider's thumb: a dot for Einfach
 * (2026-12-14), one chevron for Normal, two for Schwer, a skull for Extrem. Drawn in the game's coloured-pencil hatching (2026-12-16);
 * below 24 px the coarser drawing, so the hatching still reads. IconDefs.vue (in App.vue) holds the filters.
 */
const props = defineProps<{ level: Difficulty; size?: number }>();
const px = computed(() => props.size ?? 18);
const markup = computed(() => difficultyIcon(props.level, px.value < 24 ? 'small' : 'large'));
</script>

<template>
  <!-- eslint-disable vue/no-v-html -- the markup is built in cardIcons.ts from fixed paths, never from input -->
  <svg
    class="badge"
    :class="level"
    viewBox="0 0 100 100"
    :width="px"
    :height="px"
    aria-hidden="true"
    focusable="false"
    v-html="markup"
  />
</template>

<style scoped>
.badge { flex: none; vertical-align: middle; overflow: visible; }
</style>
