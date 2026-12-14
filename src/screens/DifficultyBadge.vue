<script setup lang="ts">
import type { Difficulty } from '../game/difficulty';

/** The highest difficulty a cloud has beaten a campaign on (2026-12-13): a dot for Einfach (2026-12-14), one chevron for Normal, two for Schwer. */
defineProps<{ level: Difficulty; size?: number }>();
</script>

<template>
  <svg
    class="badge"
    :class="level"
    viewBox="0 0 24 24"
    :width="size ?? 18"
    :height="size ?? 18"
    aria-hidden="true"
    focusable="false"
  >
    <circle
      cx="12"
      cy="12"
      r="10.5"
    />
    <circle
      v-if="level === 'easy'"
      class="dot"
      cx="12"
      cy="12"
      r="3.4"
    />
    <path
      v-else-if="level === 'normal'"
      d="M7 14.5l5-5 5 5"
    />
    <template v-else>
      <path d="M7 12.5l5-5 5 5" />
      <path d="M7 17.5l5-5 5 5" />
    </template>
  </svg>
</template>

<style scoped>
.badge { flex: none; vertical-align: middle; }
.badge circle { stroke: var(--surface); stroke-width: 1.5; }
.badge path { fill: none; stroke: var(--surface); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.badge.normal circle { fill: var(--success); }
.badge.hard circle { fill: var(--danger); }
.badge.easy circle { fill: var(--band-rare); }
.badge.easy .dot { fill: var(--surface); stroke: none; }
</style>
