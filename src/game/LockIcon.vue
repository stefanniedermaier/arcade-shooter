<script setup lang="ts">
/** The padlock of the shop's lock button, also on locked choices such as the difficulty "Schwer": shut or open. */
defineProps<{ shut: boolean }>();
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
    class="lock-ic"
  ><path :d="shut ? 'M7.5 11V8a4.5 4.5 0 0 1 9 0v3' : 'M7.5 11V8a4.5 4.5 0 0 1 8.7-1.6'" /><rect
    x="4.5"
    y="11"
    width="15"
    height="10"
    rx="2.5"
    :class="{ shut }"
  /></svg>
</template>

<style scoped>
.lock-ic { width: 18px; height: 18px; flex: none; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.lock-ic .shut { fill: currentColor; }
</style>
