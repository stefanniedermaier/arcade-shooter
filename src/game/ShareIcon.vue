<script setup lang="ts">
/**
 * The usual share sign of the platform (owner, 2026-12-15): on Apple devices the box with an arrow out of it, elsewhere
 * (Android, Windows, Linux) the three linked dots.
 */
const apple = typeof navigator !== 'undefined'
  && (/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
    class="share-ic"
  >
    <template v-if="apple">
      <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" />
      <path d="M8 10.5H6.5a1.5 1.5 0 0 0-1.5 1.5v7.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V12a1.5 1.5 0 0 0-1.5-1.5H16" />
    </template>
    <template v-else>
      <path d="M8.2 10.8 15.8 6.7M8.2 13.2l7.6 4.1" />
      <circle
        cx="6"
        cy="12"
        r="2.6"
      />
      <circle
        cx="18"
        cy="5.5"
        r="2.6"
      />
      <circle
        cx="18"
        cy="18.5"
        r="2.6"
      />
    </template>
  </svg>
</template>

<style scoped>
.share-ic { width: 18px; height: 18px; flex: none; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.share-ic circle { fill: currentColor; stroke: none; }
</style>
