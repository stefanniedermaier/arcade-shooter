<script setup lang="ts">
import { computed } from 'vue';
import { RANDOM_MODS, type RandomMod } from './randomizer';

/** A modifier's sign (plan 28): red works against the player, violet has two sides, green helps. */
const props = defineProps<{ id: RandomMod }>();
const SIGNS: Record<RandomMod, string> = {
  fast: '<path d="M6 30h16M4 22h14M10 14h10" /><path d="M24 12l12 10-12 10z" class="in"/>',
  armour: '<path d="M22 6l14 5v10c0 9-7 14-14 17C15 35 8 30 8 21V11z" /><path d="M15 21h14"/>',
  reload: '<circle cx="10" cy="22" r="5" class="in"/><circle cx="23" cy="22" r="5" class="in"/><circle cx="36" cy="22" r="5" class="in"/>',
  bigShots: '<circle cx="10" cy="22" r="4" class="in"/><path d="M17 22h5"/><circle cx="32" cy="22" r="9" class="in"/>',
  fastShots: '<circle cx="33" cy="22" r="6" class="in"/><path d="M4 16h18M8 22h15M4 28h18"/>',
  twins: '<circle cx="16" cy="22" r="9"/><circle cx="27" cy="22" r="9" stroke-dasharray="3 4"/>',
  last: '<path d="M12 12l12 12M24 12L12 24"/><circle cx="33" cy="33" r="5" class="in"/>',
  lag: '<rect x="6" y="16" width="11" height="11" stroke-dasharray="3 3"/><path d="M19 22h6"/><rect x="28" y="16" width="11" height="11" class="in"/>',
  fog: '<path d="M5 15h34M9 22h28M5 29h34" stroke-dasharray="10 4"/>',
  smog: '<path d="M5 18h34v9H5z" class="in"/><path d="M14 31v6M22 31v6M30 31v6"/>',
  small: '<path d="M6 6l9 9M15 8v7H8M38 38l-9-9M29 36v-7h7"/><circle cx="22" cy="22" r="4" class="in"/>',
  big: '<path d="M14 14L6 6M6 13V6h7M30 30l8 8M38 31v7h-7"/><circle cx="22" cy="22" r="8" class="in"/>',
  crowd: '<circle cx="10" cy="14" r="4" class="in"/><circle cx="23" cy="10" r="4" class="in"/><circle cx="35" cy="16" r="4" class="in"/><circle cx="14" cy="28" r="4" class="in"/><circle cx="28" cy="30" r="4" class="in"/>',
  heat: '<path d="M8 32a14 14 0 0 1 28 0z"/><path d="M15 12q4-4 0-8M22 12q4-4 0-8M29 12q4-4 0-8"/>',
  thunder: '<path d="M25 4L11 25h10l-3 15 15-22H23z" class="in"/>',
  foehn: '<path d="M5 16h22a5 5 0 1 0-5-5M5 23h30M5 30h18a5 5 0 1 1-5 5"/>',
  acid: '<path d="M8 32l-2-18 9 8 7-12 7 12 9-8-2 18z" class="in"/>',
  gold: '<circle cx="15" cy="16" r="7" class="in"/><circle cx="29" cy="28" r="7" class="in"/>',
  cold: '<path d="M22 5v34M7 13l30 18M37 13L7 31"/>',
};
const sign = computed(() => SIGNS[props.id]);
</script>

<template>
  <!-- eslint-disable vue/no-v-html -- constant shapes from above -->
  <svg
    class="mod-icon"
    :class="RANDOM_MODS[id]"
    viewBox="0 0 44 44"
    width="26"
    height="26"
    aria-hidden="true"
    v-html="sign"
  />
</template>

<style scoped>
.mod-icon { flex: none; padding: 2px; border-radius: 6px; background: var(--mod-ground); fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.mod-icon :deep(.in) { fill: currentColor; }
.bad { color: var(--mod-bad); }
.mixed { color: var(--mod-mixed); }
.good { color: var(--mod-good); }
</style>
