<script setup lang="ts">
/** A token of the Randomizer (plan 28): a turquoise die whose far corner crumbles into pixels. Decoration: the text beside it says what it counts. */
const props = withDefaults(defineProps<{ pips?: number; size?: number }>(), { pips: 5, size: 20 });
const SPOTS: Record<number, [number, number][]> = {
  1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
};
const spots = () => SPOTS[props.pips].map(([x, y]) => ({ x: 6.2 + x * 4.55, y: 12.5 + y * 4.5 }));
</script>

<template>
  <svg
    class="die"
    viewBox="0 0 28 28"
    :width="size"
    :height="size"
    aria-hidden="true"
  >
    <g class="die-edge">
      <path
        class="die-top"
        d="M3 9L8 4H21L19 9z"
      />
      <path
        class="die-side"
        d="M19 9L21 4L24 6V19L19 25z"
      />
      <rect
        class="die-front"
        x="2.5"
        y="9"
        width="16.5"
        height="16"
        rx="2.4"
      />
    </g>
    <circle
      v-for="s in spots()"
      :key="`${s.x}-${s.y}`"
      class="die-pip"
      :cx="s.x"
      :cy="s.y"
      :r="pips === 1 ? 2.5 : 1.75"
    />
    <path
      class="die-top"
      d="M22.6 2.4h2.4v2.4h-2.4zM25.4 4.6h1.8v1.8h-1.8zM24.6 .4h1.4v1.4h-1.4z"
    />
  </svg>
</template>

<style scoped>
.die { flex: none; vertical-align: -.25em; }
.die-edge { stroke: var(--die-ink); stroke-width: 1.4; stroke-linejoin: round; }
.die-top { fill: var(--die-top); }
.die-side { fill: var(--die-side); }
.die-front { fill: var(--die); }
.die-pip { fill: var(--die-ink); }
</style>
