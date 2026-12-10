<script setup lang="ts">
/** The shared defs of the card pictograms: the rough outline and the paper grain, as in the sprites. */
import { GRAIN, ROUGH } from './cardIcons';

const defs = `<filter id="${ROUGH}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="2.4" xChannelSelector="R" yChannelSelector="G"/></filter><filter id="${GRAIN}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 3 -0.45" result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/></filter>`;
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
