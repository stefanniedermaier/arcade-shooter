<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { ACHIEVEMENTS, ACH_GROUPS, OLD_CLOUDS, UNLOCK_BY, achName, achText, achievementCount, progress, type AchDef, type AchId } from '../game/achievements';
import { CAMPAIGNS } from '../game/campaigns';
import { midsOf } from '../game/midboss';
import { ALL_AVATARS, load } from '../game/save';
import { cloudSprite, spriteUrl } from '../game/spriteUrls';
import ScreenHeader from './ScreenHeader.vue';

/**
 * The achievements (plan 17): badges by group, gold when earned and grey with their progress while open; the masteries
 * as an album of the seven campaigns × the clouds (a new cloud's column once it is unlocked). A tap shows the details.
 */
const emit = defineEmits<{ (e: 'back'): void }>();
const { t, locale } = useI18n();
const save = load();
const count = achievementCount(save);
const groups = ACH_GROUPS.map((g) => ({ id: g, items: ACHIEVEMENTS.filter((a) => a.group === g && (g !== 'master' || !a.cloud || OLD_CLOUDS.includes(a.cloud) || a.cloud in save.unlocked)) }));
const albumClouds = ALL_AVATARS.filter((a) => OLD_CLOUDS.includes(a) || a in save.unlocked);
const won = (c: string, a: string) => !!save.cleared[c as keyof typeof save.cleared]?.[a as keyof typeof save.unlocked];
/** *Zwischen den Fronten*, *Ruhe nach dem Sturm*: which mid-bosses have fallen, by campaign, with their picture (owner, 2026-12-26). */
const mids = CAMPAIGNS.map((c) => ({ campaign: c, all: midsOf(c).map((id) => ({ id, beaten: save.seen.mids.includes(id) })) }));
const earned = (id: AchId) => save.achievements[id];
const prog = (id: AchId) => progress(id, save);
const share = (id: AchId) => {
  const p = prog(id);
  return p ? Math.min(1, p[0] / p[1]) : 0;
};
const dateOf = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale.value);

const info = ref<AchDef | null>(null);
const closeBtn = ref<HTMLButtonElement>();
let opener: HTMLElement | null = null;
function open(a: AchDef, ev: Event) {
  opener = ev.currentTarget as HTMLElement;
  info.value = a;
  void nextTick(() => closeBtn.value?.focus({ preventScroll: true }));
}
function close() {
  info.value = null;
  void nextTick(() => opener?.focus());
}
/** The cloud this achievement still unlocks; nothing once the cloud is there, by the key or by the count (owner, 2026-12-25). */
const keyFor = (a: AchDef | null) => (a?.key && !(a.key in save.unlocked) ? a.key : undefined);
const unlockOf = computed(() => (keyFor(info.value) ? UNLOCK_BY.find((u) => u.key === info.value!.id) : undefined));
</script>

<template>
  <section class="page">
    <ScreenHeader
      :title="t('ach.title')"
      :sub="t('ach.count', { n: count.done, total: count.total })"
      @back="emit('back')"
    />
    <p class="muted">
      {{ t('ach.intro') }}
    </p>
    <section
      v-for="g in groups"
      :key="g.id"
      class="group"
      :aria-labelledby="`ach-${g.id}`"
    >
      <h2 :id="`ach-${g.id}`">
        {{ t(`ach.groups.${g.id}`) }}
      </h2>
      <ul class="badges">
        <li
          v-for="a in g.items"
          :key="a.id"
        >
          <button
            type="button"
            class="badge"
            :class="{ done: earned(a.id), key: keyFor(a) }"
            @click="open(a, $event)"
          >
            <svg
              class="medal"
              viewBox="0 0 40 40"
              aria-hidden="true"
            >
              <circle
                cx="20"
                cy="20"
                r="16"
              />
              <path
                v-if="earned(a.id)"
                d="M20 9l3.3 6.9 7.5.9-5.5 5.2 1.4 7.4L20 25.8l-6.7 3.6 1.4-7.4-5.5-5.2 7.5-.9z"
              />
              <path
                v-else
                class="open"
                d="M14 19v-3a6 6 0 0 1 12 0v3M12.5 19h15v10h-15z"
              />
            </svg>
            <span class="text">
              <strong>{{ achName(t, a.id) }}</strong>
              <small v-if="earned(a.id)">{{ dateOf(earned(a.id)!) }}</small>
              <small v-else-if="prog(a.id)">{{ prog(a.id)![0] }}/{{ prog(a.id)![1] }}</small>
              <small
                v-if="keyFor(a)"
                class="key-note"
              >{{ t('ach.keyOf', { cloud: t(`avatars.${keyFor(a)}`) }) }}</small>
              <span
                v-if="!earned(a.id) && prog(a.id)"
                class="bar"
                aria-hidden="true"
              ><span :style="{ width: `${share(a.id) * 100}%` }" /></span>
            </span>
          </button>
        </li>
      </ul>
      <!-- the masteries' album: which campaign each cloud has beaten on Normal or Schwer -->
      <div
        v-if="g.id === 'master'"
        class="album-wrap"
      >
        <table class="album">
          <caption>{{ t('ach.album') }}</caption>
          <thead>
            <tr>
              <td />
              <th
                v-for="a in albumClouds"
                :key="a"
                scope="col"
              >
                <img
                  :src="spriteUrl(cloudSprite(a, 'city'))"
                  :alt="t(`avatars.${a}`)"
                  :title="t(`avatars.${a}`)"
                  width="34"
                  height="22"
                >
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="c in CAMPAIGNS"
              :key="c"
            >
              <th scope="row">
                {{ t(`campaigns.${c}`) }}
              </th>
              <td
                v-for="a in albumClouds"
                :key="a"
                :class="{ won: won(c, a) }"
              >
                <span aria-hidden="true">{{ won(c, a) ? '★' : '·' }}</span>
                <span class="sr-only">{{ won(c, a) ? t('ach.cellWon') : t('ach.cellOpen') }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    <div
      v-if="info"
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ach-info-title"
      @keydown.esc="close"
      @pointerdown.self="close"
    >
      <div class="box sheet">
        <h2 id="ach-info-title">
          {{ achName(t, info.id) }}
        </h2>
        <p>{{ achText(t, info.id) }}</p>
        <p
          v-if="earned(info.id)"
          class="done-note"
        >
          {{ t('ach.earnedOn', { date: dateOf(earned(info.id)!) }) }}
        </p>
        <p v-else-if="prog(info.id)">
          {{ t('ach.progress', { n: prog(info.id)![0], total: prog(info.id)![1] }) }}
        </p>
        <p
          v-if="unlockOf"
          class="key-note"
        >
          {{ t('ach.keyText', { cloud: t(`avatars.${unlockOf.cloud}`), n: unlockOf.count }) }}
        </p>
        <dl
          v-if="info.id === 'allMids' || info.id === 'afterStorm'"
          class="mids"
        >
          <div
            v-for="m in mids"
            :key="m.campaign"
          >
            <dt>{{ t(`campaigns.${m.campaign}`) }}</dt>
            <dd
              v-for="b in m.all"
              :key="b.id"
              :class="{ beaten: b.beaten }"
            >
              <span aria-hidden="true">{{ b.beaten ? '✓' : '○' }}</span>
              <img
                :src="spriteUrl(b.id)"
                alt=""
              >
              {{ t(`mid.names.${b.id}`) }}
              <span class="sr-only">{{ b.beaten ? t('ach.cellWon') : t('ach.cellOpen') }}</span>
            </dd>
          </div>
        </dl>
        <button
          ref="closeBtn"
          class="primary"
          type="button"
          @click="close"
        >
          {{ t('cloudInfo.close') }}
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.group h2 { font-size: 1.1rem; margin: var(--sp-3) 0 var(--sp-2); }
.badges { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: var(--sp-2); }
.badge { width: 100%; height: 100%; display: flex; gap: 8px; align-items: flex-start; text-align: left; padding: 8px; border-radius: var(--r-card);
  background: var(--surface); border: 1px solid var(--line); color: var(--ink); min-height: 0; }
.badge.key { border: 2px solid color-mix(in srgb, var(--cat-special) 70%, var(--line)); }
.medal { width: 36px; height: 36px; flex: none; }
.medal circle { fill: color-mix(in srgb, var(--line) 25%, var(--surface)); stroke: var(--line); stroke-width: 2.5; }
.medal path { fill: var(--ink); }
.medal path.open { fill: none; stroke: var(--line); stroke-width: 2.2; stroke-linejoin: round; }
.badge.done .medal circle { fill: color-mix(in srgb, var(--cat-special) 55%, var(--surface)); stroke: var(--ink); }
.text { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.text strong { font-size: .92rem; line-height: 1.2; }
.text small { font-size: .78rem; opacity: .8; }
.key-note { color: var(--accent-ink); font-weight: 600; }
.bar { display: block; height: 5px; border-radius: 3px; background: color-mix(in srgb, var(--line) 50%, transparent); overflow: hidden; margin-top: 2px; }
.bar > span { display: block; height: 100%; background: var(--accent); }
.album-wrap { overflow-x: auto; margin-top: var(--sp-2); }
.album { border-collapse: collapse; font-size: .85rem; }
.album caption { text-align: left; font-weight: 600; padding-bottom: 4px; }
.album th[scope='row'] { text-align: left; padding-right: 8px; font-weight: 500; white-space: nowrap; }
.album td { text-align: center; width: 36px; height: 28px; border: 1px solid color-mix(in srgb, var(--line) 50%, transparent); opacity: .45; }
.album td.won { opacity: 1; color: var(--accent-ink); font-weight: 700; }
.album thead td { border: none; }
.album img { width: 34px; height: 22px; object-fit: contain; }
.modal { z-index: 20; }
.sheet { display: flex; flex-direction: column; gap: var(--sp-2); padding: var(--sp-4); text-align: left; border: 1px solid var(--line); border-radius: var(--r-card); box-shadow: var(--shadow); }
/* taller than a phone held sideways: the text scrolls, the button stays */
.sheet { max-height: 100%; overflow-y: auto; padding-bottom: 0; }
.sheet > * { flex: none; }
.sheet > .primary { position: sticky; bottom: var(--sp-4); margin-bottom: var(--sp-4); box-shadow: 0 0 0 var(--sp-2) var(--surface), 0 var(--sp-4) 0 var(--sp-2) var(--surface); }
.sheet h2 { margin: 0; text-align: center; }
.sheet p { margin: 0; }
.mids { margin: 0; font-size: .9rem; line-height: 1.25; }
.mids > div { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 6px; padding: 4px 0; border-top: 1px solid color-mix(in srgb, var(--line) 50%, transparent); }
.mids dt { grid-column: 1 / -1; font-size: .78rem; opacity: .8; }
.mids dd { position: relative; margin: 0; font-size: .82rem; line-height: 1.15; text-align: center; overflow-wrap: break-word; hyphens: auto; }
.mids img { display: block; width: 100%; height: 66px; object-fit: contain; margin: -10px 0 -8px; filter: grayscale(1); opacity: .65; } /* the sprites have a wide empty rim */
.mids dd.beaten img { filter: none; opacity: 1; }
.mids dd > span:first-child { position: absolute; left: 0; top: 0; }
.mids dd.beaten { font-weight: 600; }
.mids dd.beaten > span:first-child { color: var(--success); }
.done-note { color: var(--success); }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
