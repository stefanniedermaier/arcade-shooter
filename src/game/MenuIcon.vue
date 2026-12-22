<script setup lang="ts">
/**
 * The signs on the buttons of the menus over the field (owner, 2026-12-15): pause, a section or run that ends, the shop;
 * also on the start page's secondary buttons (weather guide, settings).
 * Line icons in the style of the lock and share signs, drawn in the button's text colour.
 */
export type MenuIconName = 'play' | 'cards' | 'home' | 'retry' | 'restart' | 'stats' | 'next' | 'boss' | 'weather' | 'settings' | 'trophy';
defineProps<{ name: MenuIconName }>();

const PATHS: Record<MenuIconName, string[]> = {
  // resume: the play triangle (filled)
  play: ['M8 5.5v13l10.5-6.5z'],
  // the cards of the run: two cards, one behind the other
  cards: ['M9 3.5h8.5a2 2 0 0 1 2 2V17', 'M6.5 7h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z'],
  // back to the start page: a house
  home: ['M3.5 11.5 12 4l8.5 7.5', 'M6 10v9.5a1 1 0 0 0 1 1h3.5v-6h3v6H17a1 1 0 0 0 1-1V10'],
  // the same section or run again: an arrow turning back
  retry: ['M4 12a8 8 0 1 0 2.4-5.7L4 8.6', 'M4 4v4.6h4.6'],
  // a new run from the start: back to the first mark
  restart: ['M6 5v14', 'M18.5 5.5 9.5 12l9 6.5z'],
  // the run's statistics: bars
  stats: ['M3.5 20.5h17', 'M7 17v-5', 'M12 17V7', 'M17 17v-8'],
  // on to the next section
  next: ['M4.5 12h14', 'M13 6l6 6-6 6'],
  // on to the boss: a flag
  boss: ['M6 21V4', 'M6 4.5h11l-2.5 4 2.5 4H6'],
  // the weather guide: a cloud with a bolt
  weather: ['M8 16.5H6.5a4 4 0 0 1-.4-8 5.5 5.5 0 0 1 10.6-1.2A4 4 0 0 1 17.5 16.5H16', 'M12.5 12 10 16h4l-2.5 4'],
  // settings: three sliders
  // achievements: a cup on a foot
  trophy: ['M7 4h10v5a5 5 0 0 1-10 0z', 'M7 6H4.5a3 3 0 0 0 3 4', 'M17 6h2.5a3 3 0 0 1-3 4', 'M12 14v3.5', 'M8 20.5h8', 'M9.5 20.5l.5-3h4l.5 3'],
  settings: ['M4 6h9', 'M17 6h3', 'M15 4v4', 'M4 12h3', 'M11 12h9', 'M9 10v4', 'M4 18h11', 'M19 18h1', 'M17 16v4'],
};
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
    class="menu-ic"
    :class="name"
  ><path
    v-for="(d, i) in PATHS[name]"
    :key="i"
    :d="d"
  /></svg>
</template>

<style scoped>
.menu-ic { width: 18px; height: 18px; flex: none; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.menu-ic.play path, .menu-ic.restart path:last-child { fill: currentColor; }
</style>
