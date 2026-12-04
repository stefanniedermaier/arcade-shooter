/* Sprite list: what to draw, at which size (field units) and in how many hatching variants.
 * Each build(A) returns SVG markup centred on (0, 0) unless `box` fixes the viewBox. Sizes are the
 * approved sketch sizes scaled so they match the hitboxes in src/game/enemies.ts. */
window.SPECS = [
  { name: 'cloud', variants: 2, build: (A) => A.cloud(0, 0, 0.9) },
  {
    name: 'thundercell',
    variants: 2,
    build: (A) => `<g transform="scale(.8) translate(-100 -77)">${A.thunderBody()}</g>`,
  },
  { name: 'smogPuff', variants: 2, build: (A) => A.E.smog(0, 0, 1.05) },
  { name: 'sootFlake', variants: 2, build: (A) => A.E.soot(0, 0, 0.55) },
  { name: 'exhaustDrone', variants: 2, build: (A) => A.E.drone(0, 0, 0.75) },
  { name: 'plasticBag0', variants: 2, build: (A) => A.E.bag(0, 0, 0.85, 0) },
  { name: 'plasticBag1', variants: 2, build: (A) => A.E.bag(0, 0, 0.85, 1) },
  { name: 'plasticBag2', variants: 2, build: (A) => A.E.bag(0, 0, 0.85, 2) },
  { name: 'plasticBottle0', variants: 2, build: (A) => A.E.bottle(0, 0, 0.6, 0) },
  { name: 'plasticBottle1', variants: 2, build: (A) => A.E.bottle(0, 0, 0.6, 1) },
  { name: 'plasticBottle2', variants: 2, build: (A) => A.E.bottle(0, 0, 0.6, 2) },
  { name: 'oilDrop', variants: 2, build: (A) => A.E.oil(0, 0, 1.1) },
  { name: 'smokestack', variants: 2, build: (A) => A.stack(0, 30, 0.9) + A.ember(0, -4, 0.6) },
  {
    // Factory Stack boss, drawn as in the sketch (sketch coordinates; the stack's centre is x 200)
    name: 'stackTower',
    variants: 2,
    box: [120, 20, 160, 280],
    build: (A) =>
      A.pencil('<path d="M150 300L164 92h72l14 208z"/>', { c: '#9a4f36', d: '#55261a', ol: '#c98a6e', sh: [16, 10], gap: 2.4 }) +
      A.pencil('<path d="M161 146h78v9h-78zM157 203h86v9h-86z"/>', { c: '#cfc6b8', d: '#7a7064', gap: 2 }) +
      A.pencil('<rect x="146" y="194" width="14" height="30" rx="2"/><rect x="240" y="194" width="14" height="30" rx="2"/>', { c: '#55535f', d: '#2a2830', ol: '#9a97a8', sh: [3, 3], bg: '#1e1d24' }) +
      A.glow(200, 76, 44, '#ff6a1a', 0.55) +
      A.pencil('<rect x="152" y="72" width="96" height="24" rx="4"/>', { c: '#5e2a1c', d: '#2c120a', ol: '#a8644a', sh: [4, 4] }) +
      A.pencil('<ellipse cx="200" cy="74" rx="40" ry="7"/>', { c: '#ff9a3a', ol: '#ffd9a0', gap: 1.6, base: [0.7, 1] }) +
      A.ember(200, 180, 2.1) +
      A.pencil('<rect x="180" y="226" width="40" height="16" rx="2"/>', { c: '#2a1612', d: '#120806', ol: '#6a4a3e', gap: 2 }) +
      A.glow(200, 234, 14, '#ff6a1a', 0.35),
  },
  {
    name: 'stackPipeL',
    variants: 2,
    box: [50, 85, 120, 145],
    build: (A) =>
      A.pencil('<rect x="70" y="120" width="20" height="96"/><rect x="70" y="200" width="98" height="18"/><rect x="62" y="104" width="36" height="20" rx="3"/>', { c: '#6b6878', d: '#34323e', ol: '#a8a5b8', sh: [5, 5], bg: '#1e1d24' }) +
      A.glow(80, 104, 10, '#ff7a2a', 0.45),
  },
  {
    name: 'stackPipeR',
    variants: 2,
    box: [230, 85, 120, 145],
    build: (A) =>
      A.pencil('<rect x="310" y="120" width="20" height="96"/><rect x="232" y="200" width="98" height="18"/><rect x="302" y="104" width="36" height="20" rx="3"/>', { c: '#6b6878', d: '#34323e', ol: '#a8a5b8', sh: [5, 5], bg: '#1e1d24' }) +
      A.glow(320, 104, 10, '#ff7a2a', 0.45),
  },
  { name: 'drop', variants: 2, build: (A) => A.drop(0, 0, 0.9) },
  { name: 'soot', variants: 2, build: (A) => A.soot(0, 0, 0.72) },
  { name: 'cap', variants: 2, build: (A) => A.cap(0, 0, 0.8) },
  { name: 'hail', variants: 2, build: (A) => A.hail(0, 0, 0.7) },
  { name: 'flake', variants: 2, build: (A) => A.flake(0, 0, 0.8) },
  { name: 'sun', variants: 2, build: (A) => A.sun(0, 0, 13) },
  { name: 'whirl', variants: 2, build: (A) => A.whirl(0, 0, 0.9) },
  {
    name: 'mist',
    variants: 2,
    build: () =>
      '<g opacity=".6" filter="url(#halo)"><path d="M0 -4l-1 8" stroke="#7fc4f0" stroke-width="3" fill="none"/></g><path d="M0 -4l-1 8" stroke="#d2ecff" stroke-width="1.3" stroke-linecap="round" fill="none"/>',
  },
  {
    name: 'bgClean',
    variants: 1,
    box: [0, 0, 360, 640],
    build: (A) => A.sky(360, 640, A.SKY_DUSK(360, 640)),
  },
  {
    // the smog: faded out over a section, so the indigo underneath takes over
    name: 'bgSmog',
    variants: 1,
    box: [0, 0, 360, 640],
    build: (A) => A.sky(360, 640, A.SKY_CITY(360, 640)).replace(/^<rect[^>]*\/>/, ''),
  },
  {
    name: 'bgCity',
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
    name: 'pipeDrone',
    variants: 2,
    build: (A) =>
      A.pencil('<rect x="-30" y="-1" width="60" height="3"/><ellipse cx="-28" cy="-3" rx="11" ry="3"/><ellipse cx="28" cy="-3" rx="11" ry="3"/>', { c: '#9aa2ac', d: '#555b63', ol: '#cdd3da', sh: [2, 2] }) +
      A.pencil('<rect x="-10" y="-8" width="20" height="30"/><rect x="-18" y="-24" width="36" height="18" rx="3"/>', { c: '#6b6878', d: '#34323e', ol: '#a8a5b8', sh: [4, 4], bg: '#1e1d24' }) +
      A.glow(0, -24, 12, '#ff7a2a', 0.55) +
      A.pencil('<ellipse cx="0" cy="-23" rx="13" ry="3"/>', { c: '#ff9a3a', ol: '#ffd9a0', gap: 1.4, base: [0.7, 1] }) +
      A.ember(0, 8, 0.7),
  },
];
