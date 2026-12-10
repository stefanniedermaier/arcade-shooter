<script setup lang="ts">
/** One pictogram of cardIcons.ts; IconDefs.vue must be on the page for its filter and hatching. */
defineProps<{ markup: string }>();
</script>

<template>
  <!-- eslint-disable vue/no-v-html -- the markup is built in cardIcons.ts from fixed paths, never from input -->
  <svg
    class="card-icon"
    viewBox="0 0 100 100"
    aria-hidden="true"
    v-html="markup"
  />
</template>

<style scoped>
.card-icon { display: block; width: 100%; height: 100%; overflow: visible; }
</style>
