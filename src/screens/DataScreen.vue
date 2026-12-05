<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { applyImport, deleteAll, exportSave, hasBackup, parseImport, undoImport, type ImportResult } from '../game/save';
import ScreenHeader from './ScreenHeader.vue';

const emit = defineEmits<{ (e: 'back'): void; (e: 'changed'): void }>();
const { t, n: fmt, locale } = useI18n();
const persisted = ref<boolean | null>(null);
const preview = ref<Extract<ImportResult, { ok: true }> | null>(null);
const message = ref('');
const pasted = ref('');
const backup = ref(hasBackup());
const file = ref<HTMLInputElement>();

onMounted(async () => {
  try {
    persisted.value = (await navigator.storage?.persisted?.()) ?? null;
  } catch {
    persisted.value = null;
  }
});

async function doExport() {
  const text = exportSave(__APP_VERSION__);
  const name = `cumulo-save-${new Date().toISOString().slice(0, 10)}.json`;
  const f = new File([text], name, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [f] })) {
      await navigator.share({ files: [f] });
      return;
    }
  } catch {
    /* share was cancelled or failed: fall through to the download */
  }
  try {
    const url = URL.createObjectURL(f);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  } catch {
    await navigator.clipboard?.writeText(text);
    message.value = t('data.copied');
  }
}

function check(text: string) {
  const r = parseImport(text);
  if (r.ok) {
    preview.value = r;
    message.value = '';
  } else {
    preview.value = null;
    message.value = t(`data.reasons.${r.reason}`);
  }
}

async function onFile() {
  const f = file.value?.files?.[0];
  if (f) check(f.size > 200_000 ? 'x'.repeat(70_000) : await f.text());
  if (file.value) file.value.value = '';
}

function replace() {
  if (!preview.value) return;
  applyImport(preview.value.data);
  if (preview.value.data.settings.locale) locale.value = preview.value.data.settings.locale;
  preview.value = null;
  backup.value = hasBackup();
  message.value = t('data.imported');
  emit('changed');
}

function undo() {
  if (undoImport()) message.value = t('data.undone');
  backup.value = hasBackup();
  emit('changed');
}

function wipe() {
  if (!confirm(t('data.deleteAsk'))) return;
  deleteAll();
  backup.value = false;
  message.value = t('data.deleted');
  emit('changed');
}
</script>

<template>
  <section class="page">
    <ScreenHeader
      :title="t('data.title')"
      @back="emit('back')"
    />
    <p>{{ t('data.intro') }}</p>
    <p v-if="persisted !== null">
      {{ t('data.persisted') }}: <strong>{{ persisted ? t('data.yes') : t('data.no') }}</strong>
    </p>
    <p class="muted">
      {{ t('data.safari') }}
    </p>
    <button
      type="button"
      @click="doExport"
    >
      {{ t('data.export') }}
    </button>
    <button
      type="button"
      @click="file?.click()"
    >
      {{ t('data.import') }}
    </button>
    <input
      ref="file"
      type="file"
      accept=".json,application/json"
      hidden
      @change="onFile"
    >
    <label class="field">
      {{ t('data.paste') }}
      <textarea
        v-model="pasted"
        rows="3"
      />
    </label>
    <button
      type="button"
      :disabled="!pasted"
      @click="check(pasted)"
    >
      {{ t('data.pasteButton') }}
    </button>
    <button
      v-if="backup"
      type="button"
      @click="undo"
    >
      {{ t('data.undo') }}
    </button>
    <button
      type="button"
      class="danger"
      @click="wipe"
    >
      {{ t('data.deleteAll') }}
    </button>
    <p
      v-if="message"
      role="status"
    >
      {{ message }}
    </p>
    <div
      v-if="preview"
      class="modal"
      role="dialog"
      aria-modal="true"
      :aria-label="t('data.previewTitle')"
    >
      <div class="box">
        <h2>{{ t('data.previewTitle') }}</h2>
        <ul class="plain">
          <li>{{ t('data.previewClouds', { list: preview.summary.clouds.map((a) => t(`avatars.${a}`)).join(', ') }) }}</li>
          <li v-if="preview.summary.best">
            {{ t('data.previewBest', { n: fmt(preview.summary.best.points), campaign: t(`campaigns.${preview.summary.best.campaign}`) }) }}
          </li>
          <li>{{ t('data.previewRuns', { n: preview.summary.runs }) }}</li>
        </ul>
        <p>{{ t('data.previewWarn') }}</p>
        <div class="two-buttons">
          <button
            type="button"
            autofocus
            @click="preview = null"
          >
            {{ t('data.cancel') }}
          </button>
          <button
            type="button"
            class="danger"
            @click="replace"
          >
            {{ t('data.replace') }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
