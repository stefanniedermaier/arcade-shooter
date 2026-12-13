<script setup lang="ts">
/** Shows the release notes of the versions released since the player's last visit (`whatsNew.ts`); closing marks them as seen. */
import { computed, nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { dismissWhatsNew, pendingNotes } from './whatsNew';

const { t, locale } = useI18n();
const ok = ref<HTMLButtonElement>();
const versions = computed(() =>
  pendingNotes.value.map((n) => ({
    version: n.version,
    // midday, so the day does not shift in time zones west of UTC
    date: new Date(`${n.date}T12:00:00`).toLocaleDateString(locale.value, { day: 'numeric', month: 'long', year: 'numeric' }),
    items: (locale.value === 'de' ? n.de : n.en).length > 0 ? (locale.value === 'de' ? n.de : n.en) : n.en,
  })),
);
watch(versions, (v) => {
  if (v.length) void nextTick(() => ok.value?.focus());
});
</script>

<template>
  <div
    v-if="versions.length"
    class="modal whats-new"
    role="dialog"
    aria-modal="true"
    aria-labelledby="whats-new-title"
    @keydown.esc="dismissWhatsNew()"
    @pointerdown.self="dismissWhatsNew()"
  >
    <div class="box">
      <h2 id="whats-new-title">
        {{ t('whatsNew.title') }}
      </h2>
      <div class="list">
        <section
          v-for="entry in versions"
          :key="entry.version"
        >
          <h3>
            {{ t('aboutPage.version', { v: entry.version }) }}
            <span class="muted"> · {{ entry.date }}</span>
          </h3>
          <ul>
            <li
              v-for="(item, i) in entry.items"
              :key="i"
            >
              {{ item }}
            </li>
          </ul>
        </section>
      </div>
      <button
        ref="ok"
        class="primary"
        type="button"
        @click="dismissWhatsNew()"
      >
        {{ t('whatsNew.ok') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.whats-new { z-index: 30; }
.box { display: flex; flex-direction: column; gap: var(--sp-3); max-height: min(80vh, 40rem); padding: var(--sp-4); text-align: left; border: 1px solid var(--line); border-radius: var(--r-card); box-shadow: var(--shadow); }
.box h2 { margin: 0; font-size: 1.3rem; }
.list { overflow-y: auto; display: flex; flex-direction: column; gap: var(--sp-4); }
.list h3 { margin: 0 0 var(--sp-2); font-size: 1rem; }
.list h3 .muted { font-weight: 400; color: var(--mute); }
.list ul { margin: 0; padding-left: 1.2em; display: flex; flex-direction: column; gap: 6px; font-size: var(--fs-small); line-height: 1.45; }
</style>
