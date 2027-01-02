<script setup lang="ts">
import { computed } from 'vue';
import type { CampaignId } from '../game/campaigns';
import type { AvatarId } from '../game/save';
import { cloudSprite, spriteUrl } from '../game/spriteUrls';
import { ATTACKS, HERD, MIST, shotsOf, tintMatrix } from './cloudAttacks';

/**
 * The cloud with its own attack, as in the play field (`cloudAttacks.ts`). Everything moves by CSS transforms and opacity,
 * which stay smooth while the sprites are drawn on the main thread. `calm`: a still picture; `soft`: fainter lightning.
 */
const props = defineProps<{ avatar: AvatarId; campaign: CampaignId; light: boolean; calm: boolean; soft: boolean }>();
const cloud = spriteUrl(props.avatar === 'rainbowCloud' ? 'rainbowCloudBare' : cloudSprite(props.avatar, props.campaign));
const attack = ATTACKS[props.avatar];
const shot = computed(() => (attack.kind === 'shots' ? spriteUrl((props.light && attack.light) || attack.sprite) : undefined));
const tint = attack.kind === 'shots' ? attack.tint?.[props.light ? 'light' : 'dark'] : undefined;
const tintId = `attack-tint-${props.avatar}`;
/** The cold air the big drops leave, tinted as in the play field. */
const mist = attack.kind === 'shots' && attack.reach ? spriteUrl('fogPuff') : undefined;
const shots = attack.kind === 'shots' ? shotsOf(attack) : [];
const fallStyle = (s: { x: number; dx: number; at: number }) => {
  if (attack.kind !== 'shots') return {};
  const reach = attack.reach ?? 1;
  return {
    '--x': `${s.x}px`, '--dx': `${s.dx}px`, '--reach': reach, '--time': `${attack.time}s`,
    animationDelay: `${-s.at * attack.time}s`,
    // the still picture: each shot where it is on its way
    ...(props.calm ? { transform: `translate(${s.x + s.dx * s.at}px, calc(var(--fall) * ${(s.at * reach).toFixed(3)}))` } : {}),
  };
};
const angle = (s: { dx: number }) => (attack.kind === 'shots' && attack.aim ? `rotate(${180 - (Math.atan2(s.dx, 130) * 180) / Math.PI}deg)` : undefined);
/** The rainbow's bands from outside in: arc over the cloud, a beam down from each foot. */
const BANDS = 6;
const band = (k: number) => {
  const r = 62 - k * 3.4;
  return `M${110 - r} 400V72A${r} ${r} 0 0 1 ${110 + r} 72V400`;
};
/** Two bolts that take turns, each jumping on from where it struck. */
const BOLTS = [
  { main: 'M110 66L98 92L112 100L94 134L106 142L92 172', jump: 'M92 172L120 160L132 172L162 158' },
  { main: 'M112 66L126 90L112 100L132 128L122 138L136 166', jump: 'M136 166L108 178L98 166L64 176' },
];
/** Mammatuswolke: streaks of rain, scattered, in a tile 96 high that repeats. */
const STREAKS = Array.from({ length: 46 }, (_, i) => `M${2 + i * 3} ${((i * i * 13 + i * 29) % 96).toFixed()}v${10 + ((i * 7) % 16)}`).join('');
</script>

<template>
  <div
    class="attack"
    :class="[avatar, { light, calm, soft }]"
    aria-hidden="true"
  >
    <svg
      v-if="tint !== undefined"
      class="defs"
      width="0"
      height="0"
    ><filter
      :id="tintId"
      color-interpolation-filters="sRGB"
    ><feColorMatrix :values="tintMatrix(tint)" /></filter></svg>
    <svg
      v-if="attack.kind === 'shots' && attack.reach"
      class="defs"
      width="0"
      height="0"
    ><filter
      :id="`${tintId}-mist`"
      color-interpolation-filters="sRGB"
    ><feColorMatrix :values="tintMatrix(MIST[light ? 'light' : 'dark'])" /></filter></svg>
    <div class="field">
      <template v-if="attack.kind === 'shots'">
        <span
          v-for="s in shots"
          :key="s.key"
          class="shot"
          :style="fallStyle(s)"
        ><i
          v-if="attack.thread"
          class="thread"
        /><span
          :class="{ shrink: attack.reach }"
          :style="{ transform: attack.reach && calm ? `scale(${1 - 0.65 * s.at})` : angle(s) }"
        ><img
          v-if="shot"
          :src="shot"
          :class="{ spin: attack.spin }"
          :style="{ scale: attack.scale, filter: tint === undefined ? undefined : `url(#${tintId})` }"
          alt=""
        ></span></span>
        <img
          v-if="attack.reach && mist"
          class="cold"
          :src="mist"
          :style="{ filter: `url(#${tintId}-mist)` }"
          alt=""
        >
      </template>
      <svg v-else-if="attack.kind === 'beam'">
        <path
          v-for="k in BANDS"
          :key="k"
          :d="band(k - 1)"
          :class="`band b${k}`"
        />
        <path
          :d="band(2.5)"
          class="shine"
        />
      </svg>
      <svg v-else-if="attack.kind === 'bolt'">
        <g
          v-for="(b, i) in BOLTS"
          :key="i"
          class="strike"
          :class="`s${i}`"
        >
          <path
            v-for="c in ['halo', 'main', 'core']"
            :key="c"
            :class="c"
            :d="`${b.main} ${b.jump}`"
          />
        </g>
      </svg>
      <template v-else-if="attack.kind === 'rings'">
        <span
          v-for="n in 4"
          :key="n"
          class="ring"
          :style="{ animationDelay: `${-n * 0.55}s`, ...(calm ? { transform: `translate(-50%, calc(var(--fall) * ${(n - 0.6) / 4})) scale(${0.55 + n * 0.11})` } : {}) }"
        ><svg viewBox="-34 -28 68 56"><ellipse
          class="halo"
          rx="30"
          ry="24"
        /><ellipse
          class="main"
          rx="30"
          ry="24"
        /><g class="beads"><circle
          v-for="a in 3"
          :key="a"
          :cx="Math.cos((a * Math.PI * 2) / 3) * 30"
          :cy="Math.sin((a * Math.PI * 2) / 3) * 24"
          r="2.6"
        /></g></svg></span>
      </template>
      <template v-else-if="attack.kind === 'curtain'">
        <i class="veil" />
        <i class="veil second" />
      </template>
      <template v-else-if="attack.kind === 'pour'">
        <i class="flat" />
        <svg
          class="rain"
          viewBox="0 0 140 140"
        ><g class="falling"><path
          v-for="o in [0, -96]"
          :key="o"
          :d="STREAKS"
          :transform="`translate(0 ${o})`"
        /></g></svg>
      </template>
      <template v-else-if="attack.kind === 'herd'">
        <span
          v-for="(t, i) in HERD"
          :key="i"
          class="shot"
          :style="{ top: `${t.y - 20}px`, '--x': `${t.x}px`, '--dx': '0px', '--reach': 1, '--time': `${t.time}s`, animationDelay: `${-i * 0.37}s`, ...(calm ? { transform: `translate(${t.x}px, ${40 + (i * 37) % 60}px)` } : {}) }"
        ><img
          :src="spriteUrl((light && t.light) || t.sprite)"
          :class="{ spin: t.spin }"
          :style="{ scale: t.scale }"
          alt=""
        ></span>
        <img
          v-for="(t, i) in HERD"
          :key="`c${i}`"
          class="tuft"
          :src="spriteUrl(light ? 'tuft' : 'tuftPale')"
          :style="{ left: `calc(50% + ${t.x}px)`, top: `${t.y}px`, animationDelay: `${-i * 0.5}s` }"
          alt=""
        >
      </template>
      <img
        v-else
        class="funnel"
        :src="spriteUrl('funnel')"
        alt=""
      >
    </div>
    <img
      v-if="cloud"
      class="cloud"
      :src="cloud"
      alt=""
    >
  </div>
</template>

<style scoped>
.attack { --fall: 130px; position: relative; flex: none; width: 220px; height: calc(70px + var(--fall)); }
/* a phone held sideways: the whole scene smaller */
@media (max-height: 640px) { .attack { zoom: .7; } }
.defs { position: absolute; }
.cloud { position: absolute; left: 50%; top: 0; width: 140px; transform: translateX(-50%); animation: bob 2.4s ease-in-out infinite; }
.rainbowCloud .cloud { width: 104px; top: 22px; }
@keyframes bob { 50% { transform: translate(-50%, -5px); } }
/* everything fades out towards the lower edge */
.field { position: absolute; inset: 0; overflow: hidden; mask-image: linear-gradient(black calc(100% - 34px), transparent); }
.field > svg { width: 100%; height: 100%; }

/* a fixed size, larger than every sprite: the middle must not depend on an image still loading */
.shot { position: absolute; left: 50%; top: 58px; width: 60px; height: 60px; margin-left: -30px; display: grid; place-items: center; animation: fall var(--time) linear infinite; }
.shot > span { display: grid; }
.shot > .thread { position: absolute; bottom: 50%; width: 2.4px; height: 30px; border-radius: 2px; background: linear-gradient(transparent, var(--fx-acid)); }
.spin { animation: turn 2.1s linear infinite; }
@keyframes fall {
  0% { transform: translate(var(--x), 0); opacity: 0; }
  10%, 88% { opacity: 1; }
  100% { transform: translate(calc(var(--x) + var(--dx)), calc(var(--fall) * var(--reach))); opacity: 0; }
}
@keyframes turn { to { transform: rotate(360deg); } }
/* virga: the big drops shrink and evaporate into cold air */
.shrink { animation: shrink var(--time) linear infinite; animation-delay: inherit; }
@keyframes shrink { to { transform: scale(.35); } }
.cold { position: absolute; left: 50%; top: calc(48px + var(--fall) * .62); width: 170px; height: 76px; transform: translateX(-50%); opacity: .85; animation: breathe 1.8s ease-in-out infinite; }
@keyframes breathe { 50% { opacity: .4; } }

.band { fill: none; stroke-width: 3.7; }
.b1 { stroke: var(--fx-red); } .b2 { stroke: var(--fx-orange); } .b3 { stroke: var(--fx-yellow); }
.b4 { stroke: var(--fx-green); } .b5 { stroke: var(--fx-blue); } .b6 { stroke: var(--fx-violet); }
.shine { fill: none; stroke: var(--on-dark); stroke-width: 2.4; stroke-dasharray: 26 60; opacity: .6; animation: run 1.2s linear infinite; }
@keyframes run { to { stroke-dashoffset: -86; } }

.strike { opacity: 0; animation: strike 1.8s linear infinite; }
.strike.s1 { animation-delay: -.9s; }
.strike path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
.strike .halo { stroke: var(--fx-bolt); stroke-width: 11; opacity: .3; }
.strike .main { stroke: var(--fx-bolt); stroke-width: 4.4; }
.strike .core { stroke: var(--fx-bolt-core); stroke-width: 1.7; }
.light .strike .main { stroke: var(--fx-bolt-paper); }
@keyframes strike { 0% { opacity: 0; } 3%, 18% { opacity: var(--peak, 1); } 42%, 100% { opacity: 0; } }
.soft { --peak: .5; }

.ring { position: absolute; left: 50%; top: 52px; width: 68px; animation: ring 2.2s linear infinite; }
.ring svg { display: block; width: 100%; overflow: visible; }
.ring ellipse { fill: none; }
.ring .halo { stroke: var(--on-dark); stroke-width: 7; opacity: .2; }
.ring .main { stroke: var(--fx-ring); stroke-width: 2.8; }
.ring circle { fill: var(--on-dark); }
.light .ring .halo { stroke: var(--fx-ring-paper); }
.light .ring .main { stroke: var(--fx-ring-paper); }
.light .ring circle { fill: var(--fx-ring-paper); }
@keyframes ring {
  0% { transform: translate(-50%, 0) scale(.5); opacity: 0; }
  12%, 82% { opacity: 1; }
  100% { transform: translate(-50%, var(--fall)) scale(1.05); opacity: 0; }
}

.veil { position: absolute; left: 50%; top: 74px; width: 112px; height: 100%; margin-left: -56px; transform-origin: 50% 0; opacity: .75; filter: blur(5px);
  clip-path: polygon(38% 0, 62% 0, 82% 26%, 94% 55%, 100% 100%, 0 100%, 6% 55%, 18% 26%);
  background: linear-gradient(var(--fx-aurora-1), var(--fx-aurora-2) 45%, var(--fx-aurora-3) 75%); animation: sway 3.4s ease-in-out infinite alternate; }
.veil.second { width: 60px; margin-left: -30px; opacity: .5; animation-duration: 2.3s; animation-direction: alternate-reverse; }
@keyframes sway { from { transform: skewX(-7deg) scaleX(.88); } to { transform: skewX(7deg) scaleX(1.08); } }

/* Mammatuswolke: the flat layer grows with the pouches, then they empty at once */
.flat { position: absolute; left: 50%; top: 84px; width: 150px; height: 10px; margin-left: -75px; border-radius: 50%; background: var(--fx-pour); opacity: .45; animation: gather 3.6s linear infinite; }
.light .flat { background: var(--fx-pour-paper); }
.field > svg.rain { position: absolute; left: 50%; top: 88px; width: 140px; height: 140px; margin-left: -70px; overflow: hidden; mask-image: linear-gradient(90deg, transparent, black 24%, black 76%, transparent); animation: pour 3.6s linear infinite; }
.falling { fill: none; stroke: var(--fx-pour); stroke-width: 1.8; stroke-linecap: round; animation: rainfall .32s linear infinite; }
.light .falling { stroke: var(--fx-pour-paper); }
@keyframes gather { 0%, 8% { transform: scaleX(.27); } 60%, 88% { transform: scaleX(1); } 100% { transform: scaleX(.27); } }
@keyframes pour { 0%, 58% { opacity: 0; } 63%, 86% { opacity: 1; } 92%, 100% { opacity: 0; } }
@keyframes rainfall { to { transform: translateY(96px); } }

/* Schäfchenwolke: the small clouds bob beside the big one, each lets its extra fall */
.tuft { position: absolute; width: 58px; margin: -29px 0 0 -29px; animation: drift 2.4s ease-in-out infinite; }
@keyframes drift { 50% { transform: translateY(-4px); } }

/* the funnel grows as it does while the cloud stands still, holds, and starts again */
.funnel { position: absolute; left: 50%; top: 52px; width: 76px; height: calc(var(--fall) + 26px); margin-left: -38px; transform-origin: 50% 0; opacity: .9; animation: grow 4.2s ease-in-out infinite; }
.light .funnel { filter: brightness(.62); }
@keyframes grow {
  0% { transform: scale(.5, .3) skewX(5deg); opacity: 0; }
  8% { opacity: .8; }
  30% { transform: scale(.7, .55) skewX(-5deg); }
  55% { transform: scale(.88, .8) skewX(4deg); }
  75%, 92% { transform: scale(1, 1) skewX(-3deg); opacity: .95; }
  100% { transform: scale(1, 1) skewX(2deg); opacity: 0; }
}

/* reduced motion: the same picture, still */
.calm *, .calm .field > svg.rain { animation: none; }
.calm .strike.s0 { opacity: var(--peak, 1); }
</style>
