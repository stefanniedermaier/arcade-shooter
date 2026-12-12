<script setup lang="ts">
/** The shared defs of the card pictograms: the rough outline and the paper grain, as in the sprites. */
import { ICON_DEFS as defs } from './cardIcons';
</script>

<template>
  <!-- eslint-disable vue/no-v-html -- fixed markup from cardIcons.ts -->
  <svg
    class="icon-defs"
    width="0"
    height="0"
    aria-hidden="true"
    focusable="false"
    v-html="`<defs>${defs}</defs>`"
  />
</template>

<style scoped>
.icon-defs { position: absolute; width: 0; height: 0; overflow: hidden; }
</style>
