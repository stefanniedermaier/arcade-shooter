<script setup lang="ts">
/** The shared defs of the card pictograms: the rough pencil filter (as in the sprites) and a hatch pattern per colour. */
import { HATCH_COLOURS, ROUGH, hatchPattern } from './cardIcons';

const defs = `<filter id="${ROUGH}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="2.4" xChannelSelector="R" yChannelSelector="G"/></filter>${HATCH_COLOURS.map(hatchPattern).join('')}`;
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
