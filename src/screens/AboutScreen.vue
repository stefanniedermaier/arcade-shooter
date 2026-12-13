<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { LEGAL } from '../legal';
import { canInstall, install, needsIosHint } from '../pwa';
import ScreenHeader from './ScreenHeader.vue';
import { showAllNotes } from '../whatsNew';

const emit = defineEmits<{ (e: 'back'): void; (e: 'open', s: 'a11y' | 'imprint' | 'privacy' | 'licences'): void }>();
const { t } = useI18n();
const version = __APP_VERSION__;
</script>

<template>
  <section class="page">
    <ScreenHeader
      :title="t('about')"
      @back="emit('back')"
    />
    <h2>{{ t('title') }} – {{ t('subtitle') }}</h2>
    <p class="muted">
      {{ t('aboutPage.version', { v: version }) }}
    </p>
    <p>{{ t('aboutPage.text') }}</p>
    <button
      v-if="canInstall"
      type="button"
      @click="install"
    >
      {{ t('aboutPage.install') }}
    </button>
    <p
      v-else-if="needsIosHint()"
      class="muted"
    >
      {{ t('aboutPage.iosHint') }}
    </p>
    <button
      type="button"
      @click="showAllNotes"
    >
      {{ t('aboutPage.whatsNew') }} →
    </button>
    <button
      type="button"
      @click="emit('open', 'a11y')"
    >
      {{ t('aboutPage.accessibility') }} →
    </button>
    <button
      type="button"
      @click="emit('open', 'imprint')"
    >
      {{ t('imprint') }} →
    </button>
    <button
      type="button"
      @click="emit('open', 'privacy')"
    >
      {{ t('privacy') }} →
    </button>
    <button
      type="button"
      @click="emit('open', 'licences')"
    >
      {{ t('aboutPage.licences') }} →
    </button>
    <a
      :href="LEGAL.repo"
      target="_blank"
      rel="noopener noreferrer"
    >{{ t('aboutPage.source') }} ↗</a>
  </section>
</template>
