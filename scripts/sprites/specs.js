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
    name: 'chimney',
    variants: 2,
    build: (A) => {
      const tower = '<path d="M-27 36L-21 -34h42l6 70z"/>';
      const bands = '<path d="M-23 -10h46v7h-46zM-25 16h50v7h-50z"/>';
      return (
        A.glow(0, -40, 24, '#ff6a1a', 0.5) +
        A.pencil(tower, { c: '#9a4f36', d: '#55261a', ol: '#c98a6e', sh: [8, 6], gap: 2.2 }) +
        A.pencil(bands, { c: '#cfc6b8', d: '#7a7064', gap: 2 }) +
        A.pencil('<rect x="-30" y="-46" width="60" height="14" rx="4"/>', { c: '#5e2a1c', d: '#2c120a', ol: '#a8644a', sh: [4, 4] }) +
        A.pencil('<ellipse cx="0" cy="-45" rx="24" ry="5"/>', { c: '#ff9a3a', ol: '#ffd9a0', gap: 1.6, base: [0.7, 1] }) +
        A.ember(0, 8, 1.1)
      );
    },
  },
  {
    name: 'stump',
    variants: 2,
    build: (A) =>
      A.glow(0, -4, 16, '#ff6a1a', 0.35) +
      A.pencil('<path d="M-24 8L-20 -8l10 -3l8 5l9 -6l9 4l8 -1l5 9z"/>', { c: '#2a1612', d: '#120806', ol: '#6a4a3e', gap: 2 }),
  },
  {
    name: 'bossBase',
    variants: 2,
    box: [0, 0, 360, 100],
    build: (A) => {
      const hall = '<path d="M0 100V38h46v-14h64v14h40v-22h60v22h54v-14h46v14h50V100z"/>';
      const pipes = '<rect x="46" y="48" width="20" height="52"/><rect x="300" y="48" width="20" height="52"/><rect x="60" y="62" width="240" height="14" rx="2"/>';
      let win = '';
      for (let i = 0; i < 7; i++) win += `<rect x="${24 + i * 48}" y="${34 + (i % 2) * 6}" width="18" height="10" rx="1.5"/>`;
      return (
        A.pencil(hall, { c: '#3a3546', d: '#211d29', ol: '#6c667c', gap: 2.4, sh: [0, -14], bg: '#17151c' }) +
        A.pencil(pipes, { c: '#6b6878', d: '#34323e', ol: '#a8a5b8', sh: [4, 4], bg: '#1e1d24' }) +
        A.glow(180, 44, 120, '#ff6a1a', 0.12) +
        `<g fill="#ff9a3a" opacity=".9">${win}</g>`
      );
    },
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
      }) +
      A.stack(72, 640, 1.0) +
      A.stack(282, 640, 1.2) +
      `<g opacity=".7">${A.pencil(A.circ([[282, 548, 12], [290, 532, 16], [72, 566, 10], [78, 550, 13]]), { c: '#8a8072', gap: 2.6, base: [0.3, 0.6] })}</g>`,
  },
];
