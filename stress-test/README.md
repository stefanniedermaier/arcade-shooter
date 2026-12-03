# Cumulo – PixiJS stress test

Throw-away page (published at `/stress-test/` next to the app) that answers plan 01 open item 7: can PixiJS (WebGL) draw **500+ projectiles
plus particles at 60 fps** on the owner's phones? It uses the final look's ingredients: portrait
field with the cloud at the top, enemies rising from below, projectile sprites with baked
shape-halos, additive particles, a scrolling paper-grain layer.

## Run

```bash
cd stress-test
npm install
npm run dev        # open the printed LAN URL on the phone (same Wi-Fi)
```

Or `npm run build` and serve `dist/` anywhere (HTTPS needed only for the clipboard button).

## Use

1. Phone: disable low-power mode (it caps many phones at 30 fps), keep the screen on.
2. Tap **Run auto test**. Stages use 250, 500, 750, 1000, 1500, 2000, 3000, 4000, 6000, 8000, 12000 projectiles
   (half player, half enemy) and 2× that many particles. Each stage warms up 1 s and measures 3 s.
3. A stage **passes** at avg ≥ 56 fps and p95 frame time ≤ 20 ms. The test stops at the first
   failing stage; "Max sustained" is the last passing one.
4. **Copy result JSON** and paste it back (includes GPU, user agent, resolution).

Toggles to find the cost driver: ParticleContainer vs. plain sprites, paper grain, blur filter on
the glow layer, render resolution (1× / 1.5× / 2× / native). URL parameters: `?auto=1`,
`?p=<projectiles>`, `?q=<particles>`, `?pc=0`, `?res=1|1.5|2|native`.

Target from the plan: at least the 500-projectile stage passes at native resolution.
