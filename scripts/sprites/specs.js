/* Sprite list: what to draw, at which size (field units) and in how many hatching variants.
 * `seed` fixes the hatching of a sprite: it must be unique and never change, so adding, removing or
 * reordering sprites leaves all others exactly as they are (give a new sprite the next free number).
 * Each build(A) returns SVG markup centred on (0, 0) unless `box` fixes the viewBox. Sizes are the
 * approved sketch sizes scaled so they match the hitboxes in src/game/enemies.ts. */
window.SPECS = [
  { name: 'cloud', seed: 0, variants: 2, build: (A) => A.cloud(0, 0, 0.9) },
  {
    name: 'thundercell', seed: 1,
    variants: 2,
    build: (A) => `<g transform="scale(.8) translate(-100 -77)">${A.thunderBody()}</g>`,
  },
  { name: 'smogPuff', seed: 2, variants: 2, build: (A) => A.E.smog(0, 0, 1.05) },
  { name: 'sootFlake', seed: 3, variants: 2, build: (A) => A.E.soot(0, 0, 0.55) },
  { name: 'exhaustDrone', seed: 4, variants: 2, build: (A) => A.E.drone(0, 0, 0.75) },
  { name: 'plasticBag0', seed: 5, variants: 2, build: (A) => A.E.bag(0, 0, 0.85, 0) },
  { name: 'plasticBag1', seed: 6, variants: 2, build: (A) => A.E.bag(0, 0, 0.85, 1) },
  { name: 'plasticBag2', seed: 7, variants: 2, build: (A) => A.E.bag(0, 0, 0.85, 2) },
  { name: 'plasticBottle0', seed: 8, variants: 2, build: (A) => A.E.bottle(0, 0, 0.6, 0) },
  { name: 'plasticBottle1', seed: 9, variants: 2, build: (A) => A.E.bottle(0, 0, 0.6, 1) },
  { name: 'plasticBottle2', seed: 10, variants: 2, build: (A) => A.E.bottle(0, 0, 0.6, 2) },
  { name: 'oilDrop', seed: 11, variants: 2, build: (A) => A.E.oil(0, 0, 1.1) },
  { name: 'smokestack', seed: 12, variants: 2, build: (A) => A.stack(0, 30, 0.9) + A.ember(0, -4, 0.6) },
  {
    // Factory Stack boss, drawn as in the sketch (sketch coordinates; the stack's centre is x 200)
    // every part has an opaque fill under its hatching, so the skyline never shows through the stack
    name: 'stackTower', seed: 13,
    variants: 2,
    box: [120, 20, 160, 280],
    build: (A) =>
      A.pencil('<path d="M150 300L164 92h72l14 208z"/>', { c: '#9a4f36', d: '#55261a', ol: '#c98a6e', sh: [16, 10], gap: 2.4, bg: '#2e1710' }) +
      A.pencil('<path d="M161 146h78v9h-78zM157 203h86v9h-86z"/>', { c: '#cfc6b8', d: '#7a7064', gap: 2, bg: '#3a3630' }) +
      A.pencil('<rect x="146" y="194" width="14" height="30" rx="2"/><rect x="240" y="194" width="14" height="30" rx="2"/>', { c: '#55535f', d: '#2a2830', ol: '#9a97a8', sh: [3, 3], bg: '#1e1d24' }) +
      A.glow(200, 76, 44, '#ff6a1a', 0.55) +
      A.pencil('<rect x="152" y="72" width="96" height="24" rx="4"/>', { c: '#5e2a1c', d: '#2c120a', ol: '#a8644a', sh: [4, 4], bg: '#1c0c07' }) +
      A.pencil('<ellipse cx="200" cy="74" rx="40" ry="7"/>', { c: '#ff9a3a', ol: '#ffd9a0', gap: 1.6, base: [0.7, 1] }) +
      A.ember(200, 180, 2.1) +
      A.pencil('<rect x="180" y="226" width="40" height="16" rx="2"/>', { c: '#2a1612', d: '#120806', ol: '#6a4a3e', gap: 2, bg: '#0e0604' }) +
      A.glow(200, 234, 14, '#ff6a1a', 0.35),
  },
  {
    // a lighter fill than the skyline's, so the pipes stand out in front of it
    name: 'stackPipeL', seed: 14,
    variants: 2,
    box: [50, 85, 120, 145],
    build: (A) =>
      A.pencil('<rect x="70" y="120" width="20" height="96"/><rect x="70" y="200" width="98" height="18"/><rect x="62" y="104" width="36" height="20" rx="3"/>', { c: '#7a7788', d: '#34323e', ol: '#b4b1c4', sh: [5, 5], bg: '#3c3a48' }) +
      A.glow(80, 104, 10, '#ff7a2a', 0.45),
  },
  {
    name: 'stackPipeR', seed: 15,
    variants: 2,
    box: [230, 85, 120, 145],
    build: (A) =>
      A.pencil('<rect x="310" y="120" width="20" height="96"/><rect x="232" y="200" width="98" height="18"/><rect x="302" y="104" width="36" height="20" rx="3"/>', { c: '#7a7788', d: '#34323e', ol: '#b4b1c4', sh: [5, 5], bg: '#3c3a48' }) +
      A.glow(320, 104, 10, '#ff7a2a', 0.45),
  },
  { name: 'drop', seed: 16, variants: 2, build: (A) => A.drop(0, 0, 0.9) },
  { name: 'soot', seed: 17, variants: 2, build: (A) => A.soot(0, 0, 0.72) },
  { name: 'cap', seed: 18, variants: 2, build: (A) => A.cap(0, 0, 0.8) },
  { name: 'hail', seed: 19, variants: 2, build: (A) => A.hail(0, 0, 0.7) },
  { name: 'flake', seed: 20, variants: 2, build: (A) => A.flake(0, 0, 0.8) },
  { name: 'sun', seed: 21, variants: 2, build: (A) => A.sun(0, 0, 13) },
  { name: 'whirl', seed: 22, variants: 2, build: (A) => A.whirl(0, 0, 0.9) },
  {
    name: 'mist', seed: 23,
    variants: 2,
    build: () =>
      '<g opacity=".6" filter="url(#halo)"><path d="M0 -4l-1 8" stroke="#7fc4f0" stroke-width="3" fill="none"/></g><path d="M0 -4l-1 8" stroke="#d2ecff" stroke-width="1.3" stroke-linecap="round" fill="none"/>',
  },
  {
    name: 'bgClean', seed: 24,
    variants: 1,
    box: [0, 0, 360, 640],
    build: (A) => A.sky(360, 640, A.SKY_DUSK(360, 640)),
  },
  {
    // the smog: faded out over a section, so the indigo underneath takes over
    name: 'bgSmog', seed: 25,
    variants: 1,
    box: [0, 0, 360, 640],
    build: (A) => A.sky(360, 640, A.SKY_CITY(360, 640)).replace(/^<rect[^>]*\/>/, ''),
  },
  {
    name: 'bgCity', seed: 26,
    variants: 1,
    box: [0, 520, 360, 230],
    build: (A) =>
      A.pencil('<path d="M0 750V588h36v-24h31v36h24v-55h36v48h22v-31h48v62h26v-41h34v22h36v-48h29v74h38V750z"/>', {
        c: '#3a3546', d: '#211d29', ol: '#6c667c', gap: 2.6, sh: [0, -20], bg: '#17151c',
      }),
  },
  {
    // (kept last, so adding it did not change the hatching seeds of the sprites above)
    // a side pipe that broke off in phase 2: short pipe, mouth up, two rotors, ember eyes
    name: 'pipeDrone', seed: 27,
    variants: 2,
    build: (A) =>
      A.pencil('<rect x="-30" y="-1" width="60" height="3"/><ellipse cx="-28" cy="-3" rx="11" ry="3"/><ellipse cx="28" cy="-3" rx="11" ry="3"/>', { c: '#9aa2ac', d: '#555b63', ol: '#cdd3da', sh: [2, 2] }) +
      A.pencil('<rect x="-10" y="-8" width="20" height="30"/><rect x="-18" y="-24" width="36" height="18" rx="3"/>', { c: '#6b6878', d: '#34323e', ol: '#a8a5b8', sh: [4, 4], bg: '#1e1d24' }) +
      A.glow(0, -24, 12, '#ff7a2a', 0.55) +
      A.pencil('<ellipse cx="0" cy="-23" rx="13" ry="3"/>', { c: '#ff9a3a', ol: '#ffd9a0', gap: 1.4, base: [0.7, 1] }) +
      A.ember(0, 8, 0.7),
  },
  {
    // phase 2: an iron lid on the stack's opening (sketch coordinates, like stackTower)
    name: 'stackLid', seed: 28,
    variants: 2,
    box: [140, 40, 120, 50],
    build: (A) =>
      A.pencil('<rect x="148" y="62" width="104" height="18" rx="4"/><rect x="186" y="52" width="28" height="12" rx="3"/>', { c: '#55535f', d: '#2a2830', ol: '#9a97a8', sh: [4, 4], bg: '#1e1d24' }) +
      A.pencil('<path d="M150 76h100v4h-100z"/>', { c: '#ff9a3a', gap: 1.4, base: [0.5, 0.9], over: 0 }) +
      [160, 180, 220, 240].map((x) => `<circle cx="${x}" cy="71" r="2" fill="#a8a5b8" opacity=".8"/>`).join(''),
  },
];
