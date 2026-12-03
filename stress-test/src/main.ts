import {
  Application,
  BlurFilter,
  Container,
  Particle,
  ParticleContainer,
  Rectangle,
  Sprite,
  Texture,
  TilingSprite,
} from 'pixi.js';

/** Logical play field (portrait). Everything is simulated in these units. */
const W = 360;
const H = 640;
/** Atlas is drawn at 2x so sprites stay sharp on high-DPI screens. */
const AS = 2;

/** Auto test: projectile counts per stage; particles are always 2x the projectiles. */
const STAGES = [250, 500, 750, 1000, 1500, 2000, 3000, 4000, 6000, 8000, 12000];
const WARMUP_S = 1;
const MEASURE_S = 3;
const PASS_FPS = 56;
const PASS_P95_MS = 20;
const ENEMIES = 40;

// ---------------------------------------------------------------- atlas

interface Atlas {
  drop: Texture;
  ember: Texture;
  spark: Texture;
  cloud: Texture;
  enemyA: Texture;
  bg: Texture;
  grain: Texture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function buildAtlas(): Atlas {
  const [canvas, ctx] = makeCanvas(256 * AS, 160 * AS);
  ctx.scale(AS, AS);
  const frames: Record<string, Rectangle> = {};
  const frame = (name: string, x: number, y: number, w: number, h: number) => {
    frames[name] = new Rectangle(x * AS, y * AS, w * AS, h * AS);
  };

  // Player projectile: cold blue drop, halo shaped like the drop (shadow blur).
  frame('drop', 0, 0, 32, 32);
  ctx.save();
  ctx.shadowColor = 'rgba(110,190,255,.95)';
  ctx.shadowBlur = 9;
  ctx.fillStyle = '#bfe4ff';
  ctx.beginPath();
  ctx.moveTo(16, 4);
  ctx.bezierCurveTo(23, 14, 23, 25, 16, 25);
  ctx.bezierCurveTo(9, 25, 9, 14, 16, 4);
  ctx.fill();
  ctx.restore();

  // Enemy projectile: ember orange diamond with orange halo.
  frame('ember', 32, 0, 32, 32);
  ctx.save();
  ctx.shadowColor = 'rgba(255,120,40,.95)';
  ctx.shadowBlur = 9;
  ctx.fillStyle = '#ffb25a';
  ctx.beginPath();
  ctx.moveTo(48, 6);
  ctx.lineTo(55, 16);
  ctx.lineTo(48, 26);
  ctx.lineTo(41, 16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Particle: soft white dot.
  frame('spark', 64, 0, 16, 16);
  const g = ctx.createRadialGradient(72, 8, 0, 72, 8, 8);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(64, 0, 16, 16);

  // Cloud: opaque base from overlapping blobs plus a few hatch strokes.
  frame('cloud', 0, 32, 96, 48);
  ctx.fillStyle = '#8f9bc4';
  for (const [x, y, r] of [[26, 62, 16], [44, 54, 20], [64, 60, 17], [78, 66, 11], [48, 68, 18]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(40,50,100,.55)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    const x = 12 + i * 3;
    ctx.beginPath();
    ctx.moveTo(x, 78);
    ctx.lineTo(x + 14, 50);
    ctx.stroke();
  }

  // Two smog-puff enemies with ember eye slits.
  for (const [name, x] of [['enemyA', 100], ['enemyB', 164]] as const) {
    frame(name, x, 32, 56, 48);
    ctx.fillStyle = name === 'enemyA' ? '#4b3a34' : '#3a3a4a';
    for (const [dx, dy, r] of [[14, 26, 12], [28, 20, 15], [42, 28, 11], [28, 34, 14]]) {
      ctx.beginPath();
      ctx.arc(x + dx, 32 + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ff7a2a';
    ctx.shadowColor = '#ff7a2a';
    ctx.shadowBlur = 4;
    ctx.fillRect(x + 18, 32 + 24, 7, 2);
    ctx.fillRect(x + 31, 32 + 24, 7, 2);
    ctx.shadowBlur = 0;
  }

  const source = Texture.from(canvas).source;
  const tex = (name: string) => new Texture({ source, frame: frames[name] });

  // Background: dusk indigo above a brown smog layer.
  const [bgC, bgX] = makeCanvas(4, 256);
  const bgG = bgX.createLinearGradient(0, 0, 0, 256);
  bgG.addColorStop(0, '#1b1a45');
  bgG.addColorStop(0.55, '#2a2350');
  bgG.addColorStop(1, '#4a3328');
  bgX.fillStyle = bgG;
  bgX.fillRect(0, 0, 4, 256);

  // Paper grain: tileable noise.
  const [grC, grX] = makeCanvas(256, 256);
  const img = grX.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 120 + Math.random() * 135;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = Math.random() * 60;
  }
  grX.putImageData(img, 0, 0);

  return {
    drop: tex('drop'),
    ember: tex('ember'),
    spark: tex('spark'),
    cloud: tex('cloud'),
    enemyA: tex('enemyA'),
    bg: Texture.from(bgC),
    grain: Texture.from(grC),
  };
}

// ---------------------------------------------------------------- layers

type View = Particle | Sprite;

interface Item {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  rot: number;
  vr: number;
  scale: number;
  alpha: number;
  view: View;
}

type Step = (it: Item, dt: number) => void;

/**
 * One batch of same-textured things. Rendered either as Particles in a
 * ParticleContainer (fast path) or as plain Sprites in a Container (what a
 * game with per-object filters/masks would fall back to).
 */
class Layer {
  readonly holder = new Container();
  readonly items: Item[] = [];
  private inner: Container | ParticleContainer | null = null;

  constructor(
    private readonly tex: Texture,
    private readonly blend: 'normal' | 'add',
    private readonly baseScale: number,
    private usePC: boolean,
    private readonly respawn: Step,
    private readonly step: Step,
  ) {
    this.mount();
  }

  respawnItem(it: Item): void {
    this.respawn(it, 1);
  }

  setMode(usePC: boolean): void {
    if (usePC === this.usePC) return;
    this.usePC = usePC;
    this.mount();
  }

  private makeView(it: Omit<Item, 'view'>): View {
    if (this.usePC) {
      return new Particle({
        texture: this.tex,
        x: it.x,
        y: it.y,
        anchorX: 0.5,
        anchorY: 0.5,
        scaleX: this.baseScale,
        scaleY: this.baseScale,
      });
    }
    const s = new Sprite(this.tex);
    s.anchor.set(0.5);
    return s;
  }

  private mount(): void {
    if (this.inner) {
      this.holder.removeChild(this.inner);
      this.inner.destroy();
    }
    if (this.usePC) {
      this.inner = new ParticleContainer({
        dynamicProperties: { position: true, vertex: true, rotation: true, color: true },
      });
    } else {
      this.inner = new Container();
    }
    this.inner.blendMode = this.blend;
    this.holder.addChild(this.inner);
    for (const it of this.items) {
      it.view = this.makeView(it);
      this.attach(it.view);
    }
  }

  private attach(v: View): void {
    if (this.inner instanceof ParticleContainer) this.inner.addParticle(v as Particle);
    else this.inner!.addChild(v as Sprite);
  }

  private detach(v: View): void {
    if (this.inner instanceof ParticleContainer) this.inner.removeParticle(v as Particle);
    else {
      this.inner!.removeChild(v as Sprite);
      (v as Sprite).destroy();
    }
  }

  setCount(n: number): void {
    while (this.items.length < n) {
      const it = { x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, rot: 0, vr: 0, scale: 1, alpha: 1 } as Item;
      this.respawn(it, 0);
      it.view = this.makeView(it);
      this.items.push(it);
      this.attach(it.view);
    }
    while (this.items.length > n) this.detach(this.items.pop()!.view);
  }

  update(dt: number): void {
    const pc = this.usePC;
    const base = this.baseScale;
    for (const it of this.items) {
      this.step(it, dt);
      const v = it.view;
      v.x = it.x;
      v.y = it.y;
      v.rotation = it.rot;
      v.alpha = it.alpha;
      const s = it.scale * base;
      if (pc) {
        (v as Particle).scaleX = s;
        (v as Particle).scaleY = s;
      } else (v as Sprite).scale.set(s);
    }
  }
}

// ---------------------------------------------------------------- result types

interface StageResult {
  projectiles: number;
  particles: number;
  avgFps: number;
  p95Ms: number;
  worstMs: number;
  pass: boolean;
}

// ---------------------------------------------------------------- main

async function main(): Promise<void> {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const nativeDpr = window.devicePixelRatio || 1;
  const params = new URLSearchParams(location.search);

  const app = new Application();
  await app.init({
    resizeTo: window,
    resolution: nativeDpr,
    autoDensity: true,
    antialias: false,
    background: '#0b0a14',
    preference: 'webgl',
    powerPreference: 'high-performance',
  });
  document.body.prepend(app.canvas);

  const atlas = buildAtlas();
  const world = new Container();
  app.stage.addChild(world);

  const bg = new Sprite(atlas.bg);
  bg.width = W;
  bg.height = H;
  const grain = new TilingSprite({ texture: atlas.grain, width: W, height: H });
  grain.alpha = 0.35;
  const cloud = new Sprite(atlas.cloud);
  cloud.anchor.set(0.5);
  cloud.scale.set(0.9);

  const clip = new Sprite(Texture.WHITE);
  clip.width = W;
  clip.height = H;
  world.mask = clip;
  world.addChild(clip);

  // Simulation state shared by the layers.
  const cloudPos = { x: W / 2, y: 70 };
  const enemyPos: { x: number; y: number; ph: number; sp: number }[] = [];
  for (let i = 0; i < ENEMIES; i++) {
    enemyPos.push({ x: Math.random() * W, y: 160 + Math.random() * 380, ph: Math.random() * 6.28, sp: 0.4 + Math.random() * 0.8 });
  }
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);

  const usePC0 = params.get('pc') !== '0';

  const playerBullets = new Layer(atlas.drop, 'normal', 1 / AS, usePC0,
    (it, dt) => {
      it.x = cloudPos.x + rnd(-45, 45);
      it.y = dt === 0 ? rnd(0, H) : cloudPos.y + 20;
      it.vx = rnd(-70, 70);
      it.vy = rnd(480, 820);
      it.rot = Math.PI + Math.atan2(it.vx, it.vy) * -1;
      it.scale = rnd(0.8, 1.2);
    },
    (it, dt) => {
      it.x += it.vx * dt;
      it.y += it.vy * dt;
      if (it.y > H + 20 || it.x < -20 || it.x > W + 20) playerBullets.respawnItem(it);
    });
  const enemyBullets = new Layer(atlas.ember, 'normal', 1 / AS, usePC0,
    (it, dt) => {
      const e = enemyPos[(Math.random() * ENEMIES) | 0];
      it.x = e.x;
      it.y = dt === 0 ? rnd(0, H) : e.y;
      it.vx = rnd(-60, 60);
      it.vy = -rnd(130, 300);
      it.vr = rnd(-4, 4);
      it.scale = rnd(0.7, 1);
    },
    (it, dt) => {
      it.x += it.vx * dt;
      it.y += it.vy * dt;
      it.rot += it.vr * dt;
      if (it.y < -20 || it.x < -20 || it.x > W + 20) enemyBullets.respawnItem(it);
    });
  const particles = new Layer(atlas.spark, 'add', 1 / AS, usePC0,
    (it, dt) => {
      const src = Math.random() < 0.6 ? enemyPos[(Math.random() * ENEMIES) | 0] : { x: rnd(0, W), y: rnd(40, H) };
      it.x = src.x;
      it.y = src.y;
      const a = Math.random() * 6.28;
      const sp = rnd(20, 130);
      it.vx = Math.cos(a) * sp;
      it.vy = Math.sin(a) * sp;
      it.max = rnd(0.4, 1.2);
      it.life = dt === 0 ? Math.random() * it.max : it.max;
      it.scale = rnd(0.5, 1.2);
    },
    (it, dt) => {
      it.life -= dt;
      if (it.life <= 0) {
        particles.respawnItem(it);
        return;
      }
      it.x += it.vx * dt;
      it.y += it.vy * dt;
      const k = it.life / it.max;
      it.alpha = k;
      it.scale *= 1 - 0.8 * dt;
    });
  const enemies = new Layer(atlas.enemyA, 'normal', 1 / AS, false,
    (it) => { it.scale = rnd(0.9, 1.3); },
    () => undefined);
  enemies.setCount(ENEMIES);
  const glowBlur = new BlurFilter({ strength: 3, quality: 2 });

  world.addChild(bg, grain, enemies.holder, enemyBullets.holder, playerBullets.holder, particles.holder, cloud);

  // ------------------------------------------------------------ layout

  const layout = () => {
    const s = Math.min(app.screen.width / W, app.screen.height / H);
    world.scale.set(s);
    world.x = (app.screen.width - W * s) / 2;
    world.y = (app.screen.height - H * s) / 2;
  };
  app.renderer.on('resize', layout);
  layout();

  // ------------------------------------------------------------ controls

  let projectiles = Number(params.get('p')) || 500;
  let partCount = Number(params.get('q')) || projectiles * 2;
  const applyCounts = () => {
    playerBullets.setCount(Math.ceil(projectiles / 2));
    enemyBullets.setCount(Math.floor(projectiles / 2));
    particles.setCount(partCount);
  };
  applyCounts();

  const setResolution = (v: string) => {
    const r = v === 'native' ? nativeDpr : Number(v);
    app.renderer.resize(app.screen.width, app.screen.height, r);
    layout();
  };

  $('pPlus').onclick = () => { projectiles += 250; applyCounts(); };
  $('pMinus').onclick = () => { projectiles = Math.max(0, projectiles - 250); applyCounts(); };
  $('qPlus').onclick = () => { partCount += 500; applyCounts(); };
  $('qMinus').onclick = () => { partCount = Math.max(0, partCount - 500); applyCounts(); };
  $<HTMLInputElement>('optPC').onchange = (e) => {
    const on = (e.target as HTMLInputElement).checked;
    for (const l of [playerBullets, enemyBullets, particles]) l.setMode(on);
  };
  $<HTMLInputElement>('optGrain').onchange = (e) => { grain.visible = (e.target as HTMLInputElement).checked; };
  $<HTMLInputElement>('optBlur').onchange = (e) => {
    particles.holder.filters = (e.target as HTMLInputElement).checked ? [glowBlur] : [];
  };
  $<HTMLSelectElement>('optRes').onchange = (e) => setResolution((e.target as HTMLSelectElement).value);
  $<HTMLInputElement>('optPC').checked = usePC0;
  if (params.has('res')) {
    $<HTMLSelectElement>('optRes').value = params.get('res')!;
    setResolution(params.get('res')!);
  }

  // ------------------------------------------------------------ auto test

  let running = false;
  let stage = 0;
  let stageT = 0;
  let samples: number[] = [];
  let results: StageResult[] = [];
  let startedAt = '';

  const startTest = () => {
    results = [];
    stage = 0;
    running = true;
    startedAt = new Date().toISOString();
    beginStage();
    $('result').textContent = '';
  };
  const beginStage = () => {
    projectiles = STAGES[stage];
    partCount = projectiles * 2;
    applyCounts();
    stageT = 0;
    samples = [];
  };
  const finishStage = () => {
    const sorted = [...samples].sort((a, b) => a - b);
    const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
    const r: StageResult = {
      projectiles,
      particles: partCount,
      avgFps: Math.round(1000 / avg),
      p95Ms: Math.round(sorted[Math.floor(sorted.length * 0.95)] * 10) / 10,
      worstMs: Math.round(sorted[sorted.length - 1] * 10) / 10,
      pass: false,
    };
    r.pass = r.avgFps >= PASS_FPS && r.p95Ms <= PASS_P95_MS;
    results.push(r);
    if (r.pass && stage + 1 < STAGES.length) {
      stage++;
      beginStage();
    } else {
      running = false;
      showResult(true);
    }
    showResult(!running);
  };
  const stopTest = () => {
    running = false;
    showResult(false);
  };
  $('start').onclick = startTest;
  $('stop').onclick = stopTest;

  const gpuName = (): string => {
    const r = app.renderer as unknown as { gl?: WebGL2RenderingContext | WebGLRenderingContext };
    const ext = r.gl?.getExtension('WEBGL_debug_renderer_info');
    return ext && r.gl ? String(r.gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'unknown';
  };

  const report = () => {
    const passed = results.filter((r) => r.pass);
    return {
      startedAt,
      userAgent: navigator.userAgent,
      gpu: gpuName(),
      renderer: app.renderer.name,
      dpr: nativeDpr,
      resolution: app.renderer.resolution,
      screen: `${app.screen.width}x${app.screen.height}`,
      particleContainer: $<HTMLInputElement>('optPC').checked,
      grain: grain.visible,
      blurFilter: !!particles.holder.filters?.length,
      criteria: `avg >= ${PASS_FPS} fps and p95 frame <= ${PASS_P95_MS} ms over ${MEASURE_S} s per stage`,
      maxPassedProjectiles: passed.length ? passed[passed.length - 1].projectiles : 0,
      stages: results,
    };
  };

  const showResult = (done: boolean) => {
    const rep = report();
    const lines = results.map(
      (r) => `<span class="${r.pass ? 'ok' : 'bad'}">${r.pass ? 'PASS' : 'FAIL'}</span> ${String(r.projectiles).padStart(4)} proj + ${String(r.particles).padStart(4)} part: ${r.avgFps} fps, p95 ${r.p95Ms} ms, worst ${r.worstMs} ms`,
    );
    if (done) lines.push(`\nMax sustained: <b>${rep.maxPassedProjectiles}</b> projectiles (+2x particles)`);
    $('result').innerHTML = lines.join('\n');
    (window as unknown as { __stress: unknown }).__stress = { done, report: rep };
  };

  $('copy').onclick = async () => {
    const text = JSON.stringify(report(), null, 2);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      $('result').textContent = text;
    }
  };

  if (params.has('auto')) startTest();

  // ------------------------------------------------------------ loop

  const recent: number[] = [];
  let t = 0;
  let hudT = 0;
  const stats = $('stats');
  const hasWebgl = app.renderer.name;

  app.ticker.add((ticker) => {
    const ms = ticker.deltaMS;
    const dt = Math.min(ms / 1000, 0.05);
    t += dt;

    cloudPos.x = W / 2 + Math.sin(t * 0.7) * W * 0.35;
    cloudPos.y = 70 + Math.sin(t * 1.3) * 20;
    cloud.x = cloudPos.x;
    cloud.y = cloudPos.y;
    for (const e of enemyPos) {
      e.x += Math.sin(t * e.sp + e.ph) * 30 * dt;
      e.x = (e.x + W) % W;
      e.y = Math.max(160, Math.min(560, e.y + Math.cos(t * e.sp * 0.7 + e.ph) * 20 * dt));
    }
    enemies.items.forEach((it, i) => {
      it.x = enemyPos[i].x;
      it.y = enemyPos[i].y;
    });
    grain.tilePosition.y += 40 * dt;

    enemies.update(dt);
    enemyBullets.update(dt);
    playerBullets.update(dt);
    particles.update(dt);

    recent.push(ms);
    if (recent.length > 120) recent.shift();

    if (running) {
      stageT += dt;
      if (stageT > WARMUP_S) samples.push(ms);
      if (stageT >= WARMUP_S + MEASURE_S) finishStage();
    }

    hudT += ms;
    if (hudT >= 400) {
      hudT = 0;
      const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
      const worst = Math.max(...recent);
      const phase = running
        ? `\ntest: stage ${stage + 1}/${STAGES.length} ${stageT < WARMUP_S ? 'warm-up' : 'measuring'}`
        : '';
      stats.textContent =
        `${Math.round(1000 / avg)} fps  ${avg.toFixed(1)} ms  worst ${worst.toFixed(0)} ms\n` +
        `proj ${projectiles}  part ${partCount}  enemies ${ENEMIES}\n` +
        `${hasWebgl}  res ${app.renderer.resolution}x${phase}`;
    }
  });
}

main().catch((e) => {
  document.body.insertAdjacentHTML('beforeend', `<pre style="color:#f88;padding:12px">${String(e?.stack ?? e)}</pre>`);
  throw e;
});
