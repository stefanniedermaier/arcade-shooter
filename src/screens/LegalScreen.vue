<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { LEGAL } from '../legal';
import ScreenHeader from './ScreenHeader.vue';

defineProps<{ kind: 'imprint' | 'privacy' | 'a11y' | 'licences' }>();
defineEmits<{ (e: 'back'): void }>();
const { t } = useI18n();
const SECTIONS = ['stored', 'hosting', 'backup', 'share', 'control', 'rights'] as const;
const TITLES = { stored: 'storedTitle', hosting: 'hostingTitle', backup: 'backupTitle', share: 'shareTitle', control: 'controlTitle', rights: 'rightsTitle' } as const;
</script>

<template>
  <section class="page legal">
    <ScreenHeader
      :title="kind === 'imprint' ? t('legalPage.imprintTitle') : kind === 'privacy' ? t('legalPage.privacyTitle') : kind === 'a11y' ? t('a11yStatement.title') : t('aboutPage.licences')"
      @back="$emit('back')"
    />
    <template v-if="kind === 'imprint'">
      <h2>{{ t('legalPage.provider') }}</h2>
      <address>{{ LEGAL.name }}<br>{{ LEGAL.street }}<br>{{ LEGAL.city }}<br>{{ LEGAL.country }}</address>
      <p>{{ t('legalPage.projectNote') }}</p>
      <h2>{{ t('legalPage.contact') }}</h2>
      <p>{{ LEGAL.email }}</p>
      <p>{{ t('legalPage.contactText') }}</p>
    </template>
    <template v-else-if="kind === 'privacy'">
      <div class="box">
        <strong>{{ t('legalPage.inShort') }}</strong>
        <p>{{ t('legalPage.short') }}</p>
      </div>
      <template
        v-for="s in SECTIONS"
        :key="s"
      >
        <h2>{{ t(`legalPage.${TITLES[s]}`) }}</h2>
        <p>{{ t(`legalPage.${s}`) }}</p>
      </template>
      <div class="box">
        <h2>{{ t('legalPage.objectTitle') }}</h2>
        <p>{{ t('legalPage.object') }}</p>
      </div>
      <h2>{{ t('legalPage.responsibleTitle') }}</h2>
      <p>{{ t('legalPage.responsible') }}</p>
      <address>{{ LEGAL.name }}, {{ LEGAL.street }}, {{ LEGAL.city }}, {{ LEGAL.country }}<br>{{ LEGAL.email }}</address>
    </template>
    <template v-else-if="kind === 'a11y'">
      <p>{{ t('a11yStatement.menus') }}</p>
      <p>{{ t('a11yStatement.game') }}</p>
      <p>{{ t('a11yStatement.limits') }}</p>
    </template>
    <template v-else>
      <p>{{ t('aboutPage.licencesText') }}</p>
      <p>{{ t('aboutPage.licencesThird') }}</p>
      <!-- written by scripts/licences.mjs at build time: Cumulo's licence and every shipped package's licence text -->
      <a
        href="licences.txt"
        target="_blank"
        rel="noopener"
      >{{ t('aboutPage.licencesFull') }} ↗</a>
    </template>
  </section>
</template>
