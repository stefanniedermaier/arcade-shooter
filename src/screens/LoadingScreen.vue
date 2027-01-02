<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { CampaignId } from '../game/campaigns';
import { loadA11y, type AvatarId } from '../game/save';
import { cloudSprite, spriteUrl } from '../game/spriteUrls';
import type { ModId } from '../game/modes';
import ModIcon from '../game/ModIcon.vue';
import type { RandomMod } from '../game/randomizer';
import CloudAttack from './CloudAttack.vue';
import type { MidKind } from '../game/midboss';
import { pickTip, tipPicture, type Tip } from '../game/tips';

/**
 * Loading screen at the start of a run: the player's cloud shows its own attack (`CloudAttack`) while the sprites are drawn, a
 * progress bar, and a tip on where the run starts (`tips.ts`): an enemy or a feature of the section, the boss or mid-boss, the run's
 * weather. Once everything is
 * ready, a tap (or Enter / Space) starts the run, so the tip can be read in peace.
 */
const props = defineProps<{ campaign: CampaignId; avatar: AvatarId; section: number; progress: number; ready: boolean; mid?: MidKind; mods?: ModId[]; hard?: boolean; extreme?: boolean;
  /** The Randomizer's wave: the modifier it brings takes the tip's place. */
  glitch?: RandomMod }>();
const emit = defineEmits<{ (e: 'start'): void }>();
const { t } = useI18n();

const tip = pickTip(props.campaign, props.section, Math.random, { mid: props.mid, mods: props.mods, hard: props.hard, extreme: props.extreme, avatar: props.avatar });
const picture = props.glitch ? undefined : (tipPicture(tip).map(spriteUrl).find(Boolean)) ?? (tip.kind === 'feature' ? spriteUrl(cloudSprite(props.avatar, props.campaign)) : undefined);
const TIP_TEXT: { [K in Tip['kind']]: (tip: Extract<Tip, { kind: K }>) => [label: string, name: string, text: string] } = {
  boss: (x) => [t('loading.boss'), t(`campaignBosses.${x.campaign}`), t(`bossTips.${x.campaign}`)],
  mid: (x) => [t('loading.mid'), t(`mid.names.${x.id}`), t(`midTips.${x.id}`)],
  feature: (x) => [t('loading.feature'), t(`features.${x.id}.name`), t(`features.${x.id}.tip`)],
  mod: (x) => [t('loading.mod'), t(`mods.${x.id}.name`), t(`mods.${x.id}.text`)],
  enemy: (x) => [t('loading.tip'), t(`foes.${x.id}.name`), t(`foes.${x.id}.tip`)],
};
const [label, name, text] = props.glitch ? [t('random.mod'), t(`random.names.${props.glitch}`), t(`random.texts.${props.glitch}`)] : (TIP_TEXT[tip.kind] as (x: Tip) => [string, string, string])(tip);

const light = props.campaign === 'forest' || props.campaign === 'mountains' || props.campaign === 'prairie';
const a11y = loadA11y();
const calm = a11y.reduceMotion || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
const percent = computed(() => Math.round(Math.min(1, Math.max(0, props.progress)) * 100));

const startBtn = ref<HTMLButtonElement | null>(null);
watch(() => props.ready, async (r) => {
  if (!r) return;
  await nextTick();
  startBtn.value?.focus();
});
function start() {
  if (props.ready) emit('start');
}
/**
 * Enter or Space starts the run, and nothing else may see that key: the play field behind would take the same Enter to
 * confirm its overlay – a run's opening shop would close at once (plans 13, 14). So the loading screen listens first
 * (capture) and stops the key there.
 */
function onKey(e: KeyboardEvent) {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  e.stopImmediatePropagation();
  start();
}
onMounted(() => window.addEventListener('keydown', onKey, true));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey, true));
</script>

<template>
  <div
    class="loading"
    :class="[campaign, { light, calm }]"
    @pointerdown.stop
    @click="start"
  >
    <CloudAttack
      :avatar="avatar"
      :campaign="campaign"
      :light="light"
      :calm="calm"
      :soft="a11y.reduceFlashing"
    />
    <p
      class="loading-title"
      role="status"
    >
      {{ ready ? t('loading.start') : t('loading.title') }}
    </p>
    <div
      class="bar"
      role="progressbar"
      :aria-valuenow="percent"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-label="t('loading.title')"
    >
      <div
        class="bar-fill"
        :style="{ width: `${percent}%` }"
      />
    </div>
    <section class="tip">
      <img
        v-if="picture"
        class="tip-picture"
        :src="picture"
        alt=""
      >
      <ModIcon
        v-if="glitch"
        :id="glitch"
        class="tip-glitch"
      />
      <div>
        <small class="tip-label">{{ label }}</small>
        <h2 class="tip-name">
          {{ name }}
        </h2>
        <p class="tip-text">
          {{ text }}
        </p>
      </div>
    </section>
    <button
      ref="startBtn"
      class="primary start-btn"
      type="button"
      :disabled="!ready"
      @click.stop="start"
    >
      {{ ready ? t('loading.startKey') : `${percent} %` }}
    </button>
  </div>
</template>

<style scoped>
.loading { position: absolute; inset: 0; z-index: 20; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 18px; padding: max(24px, env(safe-area-inset-top)) 20px max(24px, env(safe-area-inset-bottom)); box-sizing: border-box;
  background: var(--camp-city); color: var(--hud-ink); text-align: center; }
.loading.forest { background: var(--camp-forest); }
.loading.mountains { background: var(--camp-mountains); }
.loading.ocean { background: var(--camp-ocean); }
.loading.mine { background: var(--camp-mine); }
.loading.night { background: var(--camp-night); }
.loading.prairie { background: var(--camp-prairie); }
.loading.light { color: var(--camp-paper-ink); }
/* a phone held sideways: the cloud beside the tip, so everything fits */
@media (max-height: 480px) and (min-width: 600px) { .loading .attack { position: absolute; left: 0; top: calc(50% - 100px); } }
.loading-title { margin: 0; font-family: var(--font-display); font-size: var(--fs-title); font-weight: 600; }
.bar { width: min(80%, 20rem); height: 8px; border-radius: 4px; background: var(--hud-shade); overflow: hidden; }
.bar-fill { height: 100%; background: var(--hud-fill); transition: width .2s; }
.light .bar { background: var(--hud-paper-shade); }
.light .bar-fill { background: var(--hud-paper-fill); }
.tip { display: flex; gap: 14px; align-items: center; text-align: left; width: min(100%, 24rem); padding: 12px 14px; border-radius: var(--r-card);
  background: var(--tip-dark); border: 1px solid var(--hud-mark); box-sizing: border-box; }
.light .tip { background: var(--tip-paper); border-color: var(--tip-paper-line); }
.tip-picture { width: 84px; height: 84px; object-fit: contain; flex: none; }
.tip-glitch { width: 60px; height: 60px; }
.tip-label { font-size: var(--fs-small); opacity: .75; }
.tip-name { margin: 2px 0 4px; font-family: var(--font-display); font-weight: 600; font-size: 1.15rem; }
.tip-text { margin: 0; line-height: 1.4; }
.start-btn { min-width: 12rem; }
/* small phones: everything closer together, so the start button stays on the screen even under the longest tip */
@media (max-width: 380px), (max-height: 700px) {
  .loading { gap: 10px; padding: max(12px, env(safe-area-inset-top)) 16px max(12px, env(safe-area-inset-bottom)); }
  .tip { gap: 10px; padding: 10px 12px; font-size: .9rem; }
  .tip-picture { width: 56px; height: 56px; }
  .tip-text { line-height: 1.3; }
  .start-btn { flex: none; padding: 8px 16px; font-size: 1rem; }
}

</style>
