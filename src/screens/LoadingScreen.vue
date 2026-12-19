<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { CampaignId } from '../game/campaigns';
import { loadA11y, type AvatarId } from '../game/save';
import { cloudSprite, spriteUrl } from '../game/spriteUrls';
import { pickTip, tipPicture } from '../game/tips';

/**
 * Loading screen at the start of a run: the player's cloud rains while the sprites are drawn, a progress bar,
 * and a tip on a random enemy of the section the run starts in (the boss in the boss fight). Once everything is
 * ready, a tap (or Enter / Space) starts the run, so the tip can be read in peace.
 */
const props = defineProps<{ campaign: CampaignId; avatar: AvatarId; section: number; progress: number; ready: boolean }>();
const emit = defineEmits<{ (e: 'start'): void }>();
const { t } = useI18n();

const tip = pickTip(props.campaign, props.section);
const picture = tipPicture(tip).map(spriteUrl).find(Boolean);
const name = tip.kind === 'boss' ? t(`campaignBosses.${tip.campaign}`) : t(`foes.${tip.id}.name`);
const text = tip.kind === 'boss' ? t(`bossTips.${tip.campaign}`) : t(`foes.${tip.id}.tip`);

const cloud = spriteUrl(cloudSprite(props.avatar, props.campaign));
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
    <div
      class="rain"
      aria-hidden="true"
    >
      <img
        v-if="cloud"
        class="rain-cloud"
        :src="cloud"
        alt=""
      >
      <span
        v-for="i in 7"
        :key="i"
        class="drop"
        :style="{ left: `${14 + i * 9}%`, animationDelay: `${(i * 0.37) % 1}s` }"
      />
    </div>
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
      <div>
        <small class="tip-label">{{ tip.kind === 'boss' ? t('loading.boss') : t('loading.tip') }}</small>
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
.rain { position: relative; width: 180px; height: 150px; }
.rain-cloud { position: absolute; left: 50%; top: 0; width: 150px; transform: translateX(-50%); animation: bob 2.4s ease-in-out infinite; }
.drop { position: absolute; top: 70px; width: 4px; height: 12px; border-radius: 2px 2px 4px 4px; background: var(--drop); opacity: 0;
  animation: fall 1s linear infinite; }
.light .drop { background: var(--drop-paper); }
.calm .rain-cloud, .calm .drop { animation: none; }
.calm .drop { opacity: .6; top: 96px; }
@keyframes bob { 50% { transform: translate(-50%, -6px); } }
@keyframes fall { 0% { transform: translateY(0); opacity: 0; } 15% { opacity: .9; } 100% { transform: translateY(70px); opacity: 0; } }
.loading-title { margin: 0; font-family: var(--font-display); font-size: var(--fs-title); font-weight: 600; }
.bar { width: min(80%, 20rem); height: 8px; border-radius: 4px; background: var(--hud-shade); overflow: hidden; }
.bar-fill { height: 100%; background: var(--hud-fill); transition: width .2s; }
.light .bar { background: var(--hud-paper-shade); }
.light .bar-fill { background: var(--hud-paper-fill); }
.tip { display: flex; gap: 14px; align-items: center; text-align: left; width: min(100%, 24rem); padding: 12px 14px; border-radius: var(--r-card);
  background: var(--tip-dark); border: 1px solid var(--hud-mark); box-sizing: border-box; }
.light .tip { background: var(--tip-paper); border-color: var(--tip-paper-line); }
.tip-picture { width: 84px; height: 84px; object-fit: contain; flex: none; }
.tip-label { font-size: var(--fs-small); opacity: .75; }
.tip-name { margin: 2px 0 4px; font-family: var(--font-display); font-weight: 600; font-size: 1.15rem; }
.tip-text { margin: 0; line-height: 1.4; }
.start-btn { min-width: 12rem; }

</style>
