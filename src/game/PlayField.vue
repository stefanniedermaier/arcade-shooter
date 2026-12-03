<script setup lang="ts">
import { Application, Container, Graphics } from 'pixi.js';
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { FIELD_H, FIELD_W, fitField } from './field';

const host = ref<HTMLDivElement>();
let app: Application | undefined;
let destroyed = false;

onMounted(async () => {
  const created = new Application();
  await created.init({
    resizeTo: host.value,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
    antialias: false,
    background: '#0b0a14',
    preference: 'webgl',
  });
  if (destroyed) {
    created.destroy(true);
    return;
  }
  app = created;
  host.value!.appendChild(app.canvas);

  const world = new Container();
  const sky = new Graphics().rect(0, 0, FIELD_W, FIELD_H).fill('#2a2350');
  const smog = new Graphics().rect(0, FIELD_H * 0.55, FIELD_W, FIELD_H * 0.45).fill({ color: '#4a3328', alpha: 0.6 });
  world.addChild(sky, smog);
  app.stage.addChild(world);

  const layout = () => {
    const fit = fitField(app!.screen.width, app!.screen.height);
    world.scale.set(fit.scale);
    world.position.set(fit.x, fit.y);
  };
  app.renderer.on('resize', layout);
  layout();
});

onBeforeUnmount(() => {
  destroyed = true;
  app?.destroy(true, { children: true });
  app = undefined;
});
</script>

<template>
  <div
    ref="host"
    class="playfield"
  />
</template>

<style scoped>
.playfield { position: absolute; inset: 0; }
.playfield :deep(canvas) { display: block; }
</style>
