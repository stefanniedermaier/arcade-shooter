/* Sprite list: what to draw, at which size (field units) and in how many hatching variants.
 * `seed` fixes the hatching of a sprite: it must be unique and never change, so adding, removing or
 * reordering sprites leaves all others exactly as they are (give a new sprite the next free number).
 * Each build(A) returns SVG markup centred on (0, 0) unless `box` fixes the viewBox. Sizes are the
 * approved sketch sizes scaled so they match the hitboxes in src/game/enemies.ts. */
const BOX_BODY = (A) =>
  A.pencil('<path d="M-24 -16h40v34h-40z"/>', { c: '#8a7458', d: '#4a3a28', ol: '#2c241c', sh: [3, 3], gap: 1.7, w: 1.1, bg: '#5a4a38' }) +
  A.pencil('<path d="M-27 -16l4 -8h42l4 8z"/>', { c: '#6a7078', d: '#33373c', ol: '#2c241c', sh: [2, 2], gap: 1.5, w: 1 }) +
  '<path d="M-24 -4h12M-24 7h12" stroke="#2c241c" stroke-width="1" opacity=".5" filter="url(#rough)"/>';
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
  // the shaft reaches down past the bottom edge of the field (2026-12-09): it stands at GROUND_Y - r - 6, 140 above the edge
  { name: 'smokestack', seed: 12, variants: 2, build: (A) => A.stack(0, 150, 0.9, 193) + A.ember(0, -4, 0.6) },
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
  // ---- Forest campaign (plan 04): kept last, so adding it did not change the hatching seeds above.
  // The flowers have no eyes; `*Open` is the bloom (drawn briefly when a flower is watered, and as the spots of the meadow).
  { name: 'bud0', seed: 29, variants: 2, build: (A) => A.FOREST.F.bud(0, 0, 0.9, false, 0) },
  { name: 'bud1', seed: 30, variants: 2, build: (A) => A.FOREST.F.bud(0, 0, 0.9, false, 1) },
  { name: 'bud2', seed: 31, variants: 2, build: (A) => A.FOREST.F.bud(0, 0, 0.9, false, 2) },
  { name: 'budOpen0', seed: 32, variants: 2, build: (A) => A.FOREST.F.bud(0, 0, 1, true, 0) },
  { name: 'budOpen1', seed: 33, variants: 2, build: (A) => A.FOREST.F.bud(0, 0, 1, true, 1) },
  { name: 'budOpen2', seed: 34, variants: 2, build: (A) => A.FOREST.F.bud(0, 0, 1, true, 2) },
  { name: 'bellflower', seed: 35, variants: 2, build: (A) => A.FOREST.F.bell(0, 0, 1.1, false) },
  { name: 'bellflowerOpen', seed: 36, variants: 2, build: (A) => A.FOREST.F.bell(0, 0, 1.1, true) },
  { name: 'dandelion', seed: 37, variants: 2, build: (A) => A.FOREST.F.dandelion(0, 0, 0.8, false) },
  { name: 'dandelionOpen', seed: 38, variants: 2, build: (A) => A.FOREST.F.dandelion(0, 0, 0.8, true) },
  { name: 'sunflower', seed: 39, variants: 2, build: (A) => A.FOREST.F.sunflower(0, 0, 1.4, false) },
  { name: 'sunflowerOpen', seed: 40, variants: 2, build: (A) => A.FOREST.F.sunflower(0, 0, 1.2, true) },
  { name: 'barkBeetle', seed: 41, variants: 2, build: (A) => A.FOREST.E.beetle(0, 0, 0.6) },
  { name: 'emberSprite', seed: 42, variants: 2, build: (A) => A.FOREST.E.sprite(0, 0, 0.7) },
  { name: 'matchstick0', seed: 43, variants: 2, build: (A) => A.FOREST.E.match(0, 0, 0.85, 0) },
  { name: 'matchstick1', seed: 44, variants: 2, build: (A) => A.FOREST.E.match(0, 0, 0.85, 1) },
  { name: 'matchstick2', seed: 45, variants: 2, build: (A) => A.FOREST.E.match(0, 0, 0.85, 2) },
  { name: 'grill', seed: 46, variants: 2, build: (A) => A.FOREST.E.grill(0, 0, 0.85) },
  { name: 'glassShard', seed: 47, variants: 2, build: (A) => A.FOREST.E.shard(0, 0, 0.55) },
  { name: 'emberCone', seed: 48, variants: 2, build: (A) => A.FOREST.E.cone(0, 0, 1.1) },
  // the forest's enemy shot, the rain drop and the rain cloud with the darker outlines for light paper
  { name: 'flameShot', seed: 138, variants: 2, build: (A) => A.FOREST.flame(0, 0, 0.6) },
  // the Clear-Cutter's arms with the blade thrown (same box as cutterSawL / R), and the flying blade (centre at the origin)
  { name: 'cutterArmL', seed: 139, variants: 2, box: [-30, -30, 100, 100], build: (A) => A.FOREST.CUT.arm(false) },
  { name: 'cutterArmR', seed: 140, variants: 2, box: [-70, -30, 100, 100], build: (A) => A.FOREST.CUT.arm(true) },
  { name: 'cutterBlade', seed: 141, variants: 2, box: [-32, -32, 64, 64], build: (A) => A.FOREST.CUT.blade() },
  { name: 'dropF', seed: 50, variants: 2, build: (A) => A.FOREST.drop(0, 0, 0.9) },
  // ---- mine: the windsock on its mast (the sock's mouth is at (0, 0), where it hangs on the mast) and the belt's box
  {
    name: 'vaneMast', seed: 143,
    variants: 1,
    build: (A) =>
      A.pencil('<rect x="-2.2" y="-4" width="4.4" height="64" rx="1.5"/>', { c: '#9a948a', d: '#4a443c', ol: '#2c241c', sh: [1.5, 1.5], gap: 1.4, w: 1 }) +
      A.pencil('<path d="M-11 66h22l-4 -7h-14z"/>', { c: '#7a6a58', d: '#3a2e24', ol: '#2c241c', sh: [2, 2], gap: 1.4, w: 1 }) +
      A.pencil('<circle cx="0" cy="-5" r="3"/>', { c: '#d8a040', d: '#7a5216', ol: '#2c241c', sh: [1, 1], gap: 1.2, w: .9 }),
  },
  {
    name: 'vaneSock', seed: 144,
    variants: 1,
    build: (A) => {
      // a cone in five bands, red and white, narrowing from the mouth to the tail
      const top = (x) => -7 + x * 0.1, bot = (x) => 7 - x * 0.1;
      let g = '';
      for (let i = 0; i < 5; i++) {
        const a = 1 + i * 8, b = a + 8;
        const shape = `<path d="M${a} ${top(a)}L${b} ${top(b)}L${b} ${bot(b)}L${a} ${bot(a)}z"/>`;
        g += i % 2 ? A.pencil(shape, { c: '#f2ead8', d: '#a89c86', sh: [1.5, 2], gap: 1.3, w: 1 }) : A.pencil(shape, { c: '#e0623a', d: '#8a3016', sh: [1.5, 2], gap: 1.3, w: 1 });
      }
      return g + '<path d="M1 -7L41 -3M1 7L41 3M41 -3L41 3M1 -7.5L1 7.5" stroke="#2c241c" stroke-width="1.3" stroke-linecap="round" fill="none" opacity=".85" filter="url(#rough)"/>' +
        '<ellipse cx="1" cy="0" rx="2" ry="7.5" fill="none" stroke="#2c241c" stroke-width="1.4" filter="url(#rough)"/>';
    },
  },
  {
    // the box on the rim the belt's lumps come out of; the gate faces the field (+x): shut while the belt stands
    name: 'beltBox', seed: 145,
    variants: 1,
    build: (A) => BOX_BODY(A) +
      A.pencil('<path d="M-6 -10h18v26h-18z"/>', { c: '#c99a4a', d: '#7a5420', ol: '#2c241c', sh: [2, 2], gap: 1.4, w: 1 }) +
      '<path d="M-6 -10L12 16M12 -10L-6 16M-6 3h18" stroke="#3a2a18" stroke-width="1.6" stroke-linecap="round" opacity=".85" filter="url(#rough)"/>',
  },
  {
    // ... and open while it runs: a dark mouth, the gate rolled up under the roof
    name: 'beltBoxOpen', seed: 146,
    variants: 1,
    build: (A) => BOX_BODY(A) +
      A.pencil('<path d="M-6 -6h18v22h-18z"/>', { c: '#2a2018', d: '#0c0806', sh: [2, 2], gap: 1.4, w: 1.1, base: [.8, 1], bg: '#1a140e' }) +
      A.pencil('<path d="M-7 -12h20v5h-20z"/>', { c: '#c99a4a', d: '#7a5420', ol: '#2c241c', sh: [1, 1], gap: 1.3, w: .9 }),
  },
  {
    // the drizzle veil on light paper (forest, mountains): darker and a little longer, or it vanishes in the cream
    name: 'mistF', seed: 142,
    variants: 2,
    build: () =>
      '<g opacity=".7" filter="url(#halo)"><path d="M0 -5l-1.2 10" stroke="#3d7fc4" stroke-width="3.6" fill="none"/></g><path d="M0 -5l-1.2 10" stroke="#1d4f86" stroke-width="1.8" stroke-linecap="round" fill="none"/>',
  },
  { name: 'cloudF', seed: 51, variants: 2, build: (A) => A.FOREST.cloud(0, 0, 0.9) },
  // the rainbow cloud: the cloud under a rainbow arc (dark-paper look, it plays in the City too)
  // the arc spans the cloud; its feet (bands 96 to 54, drawn at a third: 25 field units out) cast the two beams.
  // In play the arc is drawn with the beams' own colour bands (PlayField), so the field shows the bare cloud.
  { name: 'rainbowCloud', seed: 52, variants: 2, build: (A) => A.FOREST.rainbow(0, 12, 96, 7, 12, 2.4) + A.cloud(0, 0, 0.9, '#e6d8ec', '#a08aae', '#f4eefa') },
  { name: 'rainbowCloudBare', seed: 196, variants: 2, build: (A) => A.cloud(0, 0, 0.9, '#e6d8ec', '#a08aae', '#f4eefa') },
  {
    // the Clear-Cutter: tracks, hull and cab (the cab's top is local y -30); its centre is x 100
    name: 'cutterBody', seed: 53, variants: 2, box: [0, -34, 200, 140],
    build: (A) => A.FOREST.CUT.body(),
  },
  // saw arms: the blade's centre is at (30, 30) of the left one and (70, 30) of the right one (sprite box 100 x 100)
  {
    // the cab's armoured roof (2026-12-10): a riveted steel plate over the cab, it shows the cab cannot be hurt
    name: 'cutterRoof', seed: 147, variants: 2,
    build: (A) =>
      A.pencil('<path d="M-40 4L-34 -8h68l6 12z"/>', { c: '#8a9298', d: '#3e464c', ol: '#161a1e', sh: [3, 3], gap: 1.4, w: 1, bg: '#5a6268' }) +
      A.pencil('<path d="M-36 4h72v6h-72z"/>', { c: '#5a6268', d: '#262c30', ol: '#161a1e', sh: [2, 2], gap: 1.3, w: 1 }) +
      [-28, -14, 0, 14, 28].map((x) => `<circle cx="${x}" cy="-1.5" r="2" fill="#c8cdd0" stroke="#161a1e" stroke-width="1"/>`).join('') +
      '<path d="M-30 4v10M30 4v10" stroke="#161a1e" stroke-width="3.2" stroke-linecap="round" filter="url(#rough)"/>',
  },
  { name: 'cutterSawL', seed: 54, variants: 2, box: [-30, -30, 100, 100], build: (A) => A.FOREST.CUT.saw(false) },
  { name: 'cutterSawR', seed: 55, variants: 2, box: [-70, -30, 100, 100], build: (A) => A.FOREST.CUT.saw(true) },
  // the burner: the flame's middle is at (30, 40) of its 60 x 90 box
  { name: 'cutterBurner', seed: 56, variants: 2, box: [-30, -40, 60, 90], build: (A) => A.FOREST.CUT.burner() },
  // phase 3's flame cone, pointing up from the nozzle at (0, 0): 520 long, 133 half wide at its end (SWEEP_REACH, SWEEP_ARC)
  { name: 'cutterFlame', seed: 195, variants: 2, box: [-150, -590, 300, 600], build: (A) => A.FOREST.CUT.cone() },
  {
    // clear sky on cream paper; the ochre haze (bgHaze) is faded out over it as the forest blooms
    name: 'bgMeadow', seed: 57, variants: 1, box: [0, 0, 360, 640],
    build: (A) => A.FOREST.sky(360, 640, A.FOREST.SKY_CLEAR(360, 640)),
  },
  {
    name: 'bgHaze', seed: 58, variants: 1, box: [0, 0, 360, 640],
    build: (A) => A.FOREST.sky(360, 640, A.FOREST.SKY_HAZE(360, 640), false),
  },
  {
    // trees at the edges and the forest floor, in field coordinates (it is placed at y 400, so the tree tops are not cut off)
    name: 'bgTrees', seed: 59, variants: 1, box: [0, 400, 360, 240],
    build: (A) => {
      const tree = (x, y, s, c = '#6fa35a', d = '#3f6e36') =>
        A.pencil(`<rect x="${x - 4 * s}" y="${y - 6 * s}" width="${8 * s}" height="${30 * s}"/>`, { c: '#9a7a5a', d: '#5a4030', ol: '#3a2a1a', gap: 1.8, sh: [2, 2], bg: '#d8c4a8' }) +
        A.pencil(A.circ([[x, y - 24 * s, 20 * s], [x - 14 * s, y - 8 * s, 15 * s], [x + 14 * s, y - 8 * s, 15 * s]]), { c, d, ol: '#2e5226', gap: 2, sh: [6 * s, 6 * s], base: [0.45, 0.85], bg: '#cfe4bc' });
      const birch = (x, y, s) =>
        A.pencil(`<rect x="${x - 5 * s}" y="${y - 70 * s}" width="${10 * s}" height="${70 * s}"/>`, { c: '#ece4cc', d: '#b8ac90', ol: '#5a5444', gap: 2, sh: [3, 0], bg: '#faf6ea' }) +
        `<path d="M${x - 5 * s} ${y - 56 * s}h${5 * s}M${x} ${y - 38 * s}h${5 * s}M${x - 5 * s} ${y - 20 * s}h${4 * s}" stroke="#3a3a30" stroke-width="${2 * s}"/>`;
      return (
        tree(30, 470, 1.15, '#7fb069', '#4f7a45') + tree(330, 462, 1.25) + birch(66, 492, 1) + birch(292, 488, 0.9) + tree(176, 484, 0.8, '#8cbc72', '#56824a') +
        A.pencil('<path d="M0 500q70 -18 140 -6t120 -8t100 10V640H0z"/>', { c: '#9bc77c', d: '#6a9a56', ol: '#3c6230', gap: 2.4, sh: [0, -18], base: [0.4, 0.75], bg: '#dcecc6' })
      );
    },
  },
  {
    // the rainbow that rises over the forest when the Clear-Cutter falls
    name: 'bgRainbow', seed: 60, variants: 1, box: [0, 0, 360, 640],
    build: (A) => A.FOREST.rainbow(180, 560, 300, 18, 560, 2.2),
  },
  // ---- Mountains campaign (plan 05): again appended, the seeds above stay as they are.
  { name: 'blackSnow', seed: 61, variants: 2, build: (A) => A.ICE.E.blackSnow(0, 0, 0.55) },
  { name: 'snowball', seed: 62, variants: 2, build: (A) => A.ICE.E.snowball(0, 0, 1.05, false) },
  { name: 'snowballBig', seed: 63, variants: 2, build: (A) => A.ICE.E.snowball(0, 0, 1.1, true) },
  { name: 'cup', seed: 64, variants: 2, build: (A) => A.ICE.E.cup(0, 0, 0.65) },
  { name: 'gondola', seed: 65, variants: 2, build: (A) => A.ICE.E.gondola(0, 0, 0.8, true) },
  { name: 'cabin', seed: 66, variants: 2, build: (A) => A.ICE.E.gondola(0, 0, 1, false) },
  { name: 'cannon', seed: 67, variants: 2, build: (A) => A.ICE.E.cannon(0, 0, 0.9) },
  { name: 'yeti', seed: 68, variants: 2, build: (A) => A.ICE.E.yeti(0, 0, 0.85) },
  // the ice block drawn over a frozen enemy (the game scales it to the enemy), and the splinters when it breaks
  { name: 'iceShell', seed: 69, variants: 2, build: (A) => A.ICE.shell(0, 0, 48, 54) },
  { name: 'iceShards', seed: 70, variants: 2, build: (A) => A.ICE.shards(0, 0, 1) },
  { name: 'hailCloud', seed: 71, variants: 2, build: (A) => A.ICE.hailCloud(0, 0, 0.9) },
  { name: 'hailI', seed: 72, variants: 2, build: (A) => A.ICE.hailI(0, 0, 0.75) },
  // the three shapes of the Smoke Dragon's shots (the spike points up, the game rotates it)
  { name: 'smokeShot', seed: 73, variants: 2, build: (A) => A.ICE.smokeShot(0, 0, 0.9) },
  { name: 'gustShot', seed: 74, variants: 2, build: (A) => A.ICE.gust(0, 0, 0.8, 0) },
  { name: 'spikeShot', seed: 75, variants: 2, build: (A) => A.ICE.spikeShot(0, 0, 0.9, 0) },
  { name: 'bgFrost', seed: 76, variants: 1, box: [0, 0, 360, 640], build: (A) => A.ICE.sky(360, 640, A.ICE.SKY_FROST(360, 640)) },
  { name: 'bgFoehn', seed: 77, variants: 1, box: [0, 0, 360, 640], build: (A) => A.ICE.sky(360, 640, A.ICE.SKY_FOEHN(360, 640), false) },
  { name: 'bgRidge', seed: 78, variants: 1, box: [0, 440, 360, 200], build: (A) => A.ICE.ridge(false) },
  { name: 'bgRidgeClean', seed: 79, variants: 1, box: [0, 440, 360, 200], build: (A) => A.ICE.ridge(true) },
  // the Smoke Dragon in sketch coordinates (400 x 300): every part is its own sprite, rotated around its joint
  { name: 'dragonBody', seed: 80, variants: 2, box: [100, 90, 200, 200], build: (A) => A.ICE.DRAGON.body() },
  { name: 'dragonHead', seed: 81, variants: 2, box: [40, 36, 110, 100], build: (A) => A.ICE.DRAGON.head() },
  { name: 'dragonWingN', seed: 82, variants: 2, box: [170, 25, 185, 165], build: (A) => A.ICE.DRAGON.wingN() },
  { name: 'dragonWingF', seed: 83, variants: 2, box: [195, 20, 185, 170], build: (A) => A.ICE.DRAGON.wingF() },
  { name: 'dragonTail', seed: 84, variants: 2, box: [245, 160, 160, 130], build: (A) => A.ICE.DRAGON.tail() },
  // the rain cloud for the pale mountain sky: slate-blue body and a dark outline
  { name: 'cloudI', seed: 85, variants: 2, build: (A) => A.FOREST.cloud(0, 0, 0.9, '#8fa8c8', '#42597e', '#22324c', '#dfe9f5') },
  // ---- Ocean campaign (plan 06): appended again. Animals have small dark dot eyes, the evil ones ember slits.
  { name: 'microplastic', seed: 86, variants: 2, build: (A) => A.SEA.E.micro(0, 0, 0.8) },
  { name: 'oilSlick', seed: 87, variants: 2, build: (A) => A.SEA.E.slick(0, 0, 1) },
  { name: 'jellyBag', seed: 88, variants: 2, build: (A) => A.SEA.E.jelly(0, 0, 0.7) },
  { name: 'toxicDrum', seed: 89, variants: 2, build: (A) => A.SEA.E.drum(0, 0, 0.95) },
  { name: 'oilRig', seed: 90, variants: 2, build: (A) => A.SEA.E.rig(0, 0, 0.9) },
  { name: 'plasticIslet', seed: 91, variants: 2, build: (A) => A.SEA.E.islet(0, 0, 0.95) },
  { name: 'fish', seed: 92, variants: 2, build: (A) => A.SEA.A.fish(0, 0, 1) },
  { name: 'fishFree', seed: 93, variants: 2, build: (A) => A.SEA.A.fishFree(0, 0, 1) },
  { name: 'gull', seed: 94, variants: 2, build: (A) => A.SEA.A.gull(0, 0, 0.8) },
  { name: 'gullFree', seed: 95, variants: 2, build: (A) => A.SEA.A.gullFree(0, 0, 0.8) },
  { name: 'turtle', seed: 96, variants: 2, build: (A) => A.SEA.A.turtle(0, 0, 1.1) },
  { name: 'turtleFree', seed: 97, variants: 2, build: (A) => A.SEA.A.turtleFree(0, 0, 1.1) },
  { name: 'dolphin', seed: 98, variants: 2, build: (A) => A.SEA.A.dolphin(0, 0, 0.85) },
  { name: 'dolphinFree', seed: 99, variants: 2, build: (A) => A.SEA.A.dolphinFree(0, 0, 0.85) },
  { name: 'swirlCloud', seed: 100, variants: 2, build: (A) => A.SEA.cloud(0, 0, 0.9) },
  { name: 'maelstromSpiral', seed: 101, variants: 2, box: [-135, -135, 270, 270], build: (A) => A.SEA.spiral() },
  { name: 'trashKnot', seed: 102, variants: 2, build: (A) => A.SEA.knot(0, 0, 1) },
  { name: 'bgSea', seed: 103, variants: 1, box: [0, 0, 360, 640], build: (A) => A.sky(360, 640, A.SEA.SKY_SEA(360, 640)) },
  { name: 'bgOil', seed: 104, variants: 1, box: [0, 0, 360, 640], build: (A) => A.sky(360, 640, A.SEA.SKY_OIL(360, 640)) },
  // the sea's moving surface (2026-12-12): tiles, repeated and moved by the game
  { name: 'seaSwell', seed: 169, variants: 1, box: [0, 0, 360, 320], build: (A) => A.SEA.swell(360, 320) },
  { name: 'seaRipple', seed: 170, variants: 1, box: [0, 0, 360, 200], build: (A) => A.SEA.ripples(360, 200, 70) },
  { name: 'bgWaves', seed: 105, variants: 1, box: [0, 440, 360, 200], build: (A) => A.SEA.wave(360, 440, 200, 40) },
  // ---- Open-pit mine (plan 07): appended again. Evil things have ember eyes, coal has a grey glint.
  { name: 'coalLump', seed: 106, variants: 2, build: (A) => A.MINE.E.lump(0, 0, 1) },
  { name: 'beltLump', seed: 107, variants: 2, build: (A) => A.MINE.E.lump(0, 0, 0.9) },
  { name: 'dustPlume', seed: 108, variants: 2, build: (A) => A.MINE.E.plume(0, 0, 0.9) },
  { name: 'briquette', seed: 109, variants: 2, build: (A) => A.MINE.E.brick(0, 0, 0.9) },
  { name: 'dumpTruck', seed: 110, variants: 2, build: (A) => A.MINE.E.truck(0, 0, 0.9) },
  { name: 'blastCharge', seed: 111, variants: 2, build: (A) => A.MINE.E.charge(0, 0, 0.9) },
  { name: 'smoulderingSeam', seed: 112, variants: 2, build: (A) => A.MINE.E.seam(0, 0, 1) },
  { name: 'gustCloud', seed: 113, variants: 2, build: (A) => A.MINE.gustCloud(0, 0, 0.9) },
  { name: 'gustFan', seed: 114, variants: 1, build: (A) => A.MINE.fan(0, 0, 1.2) },
  // the excavator's boxes are centred on (0, 0): the game places the sprites by their centre (anchor 0.5)
  { name: 'excHull', seed: 115, variants: 2, box: [-100, -72, 200, 144], build: (A) => A.MINE.hull(0, 0, 1) },
  { name: 'excWheel', seed: 116, variants: 2, box: [-44, -44, 88, 88], build: (A) => A.MINE.wheel(0, 0, 1) },
  { name: 'excBoom', seed: 117, variants: 2, box: [-60, -38, 120, 76], build: (A) => A.MINE.boom(0, 0, 1) },
  { name: 'excCab', seed: 118, variants: 2, box: [-24, -26, 48, 52], build: (A) => A.MINE.cab(0, 0, 1) },
  // brown-grey paper of the pit (2026-12-12, after the sketch) and the dust that settles as the run goes on
  { name: 'bgMine', seed: 119, variants: 1, box: [0, 0, 360, 640], build: (A) => A.sky(360, 640, A.MINE.SKY_PIT(360, 640)).replace('#1c1b21', '#3a3430') },
  { name: 'bgDust', seed: 120, variants: 1, box: [0, 0, 360, 640], build: (A) => A.sky(360, 640, A.MINE.SKY_DUST(360, 640)).replace(/^<rect[^>]*\/>/, '') },
  // the terraces from the rim (y 170) down to the coal seam (y 505), the whole field high
  { name: 'bgTerraces', seed: 121, variants: 1, box: [0, 0, 360, 640], build: (A) => A.MINE.terraces(false) + A.MINE.seamFloor() },
  { name: 'bgTerracesGreen', seed: 122, variants: 1, box: [0, 0, 360, 640], build: (A) => A.MINE.terraces(true) },
  // ---- Starry night (plan 08): appended again. Lights are cold white, magenta or cyan; moths have dark dot eyes.
  { name: 'showDrone', seed: 123, variants: 2, build: (A) => A.NIGHT.E.show(0, 0, 0.8) },
  { name: 'skyLantern', seed: 124, variants: 2, build: (A) => A.NIGHT.E.lantern(0, 0, 0.95) },
  { name: 'adDrone', seed: 125, variants: 2, build: (A) => A.NIGHT.E.ad(0, 0, 0.85) },
  { name: 'flashCamera', seed: 126, variants: 2, build: (A) => A.NIGHT.E.camera(0, 0, 0.85) },
  { name: 'skyBeamer', seed: 127, variants: 2, build: (A) => A.NIGHT.E.beamer(0, 0, 1) },
  { name: 'mirrorBall', seed: 128, variants: 2, build: (A) => A.NIGHT.E.ball(0, 0, 1) },
  { name: 'moth', seed: 129, variants: 2, build: (A) => A.NIGHT.E.moth(0, 0, 0.8) },
  { name: 'mothFree', seed: 130, variants: 2, build: (A) => A.NIGHT.E.moth(0, 0, 1.2) },
  { name: 'auroraCloud', seed: 131, variants: 2, box: [-53, -54, 106, 108], build: (A) => A.NIGHT.aurora(0, 0, 0.9) },
  // the Light Eater (draft 2026-12-12): the left arm lit, broken and fallen around the lit box's centre, the box on
  // the ground, a spark, and the billboard on its pole (boxes not centred: the game sets the anchors from them)
  { name: 'lightArm', seed: 132, variants: 2, box: [-40, -46, 134, 80], build: (A) => A.NIGHT.armLit() },
  { name: 'lightArmBroken', seed: 165, variants: 2, box: [-28, -16, 122, 76], build: (A) => A.NIGHT.armBroken() },
  { name: 'lightStump', seed: 166, variants: 2, box: [52, 0, 42, 48], build: (A) => A.NIGHT.armStump() },
  { name: 'lightWreck', seed: 167, variants: 2, box: [-36, -28, 72, 56], build: (A) => A.NIGHT.armWreck() },
  { name: 'sparkShot', seed: 168, variants: 2, build: (A) => A.NIGHT.sparkShot(0, 0, 1.25) },
  { name: 'lightScreen', seed: 133, variants: 2, box: [-60, -46, 120, 188], build: (A) => A.NIGHT.screen(0, 0, 1) },
  { name: 'bgNight', seed: 134, variants: 1, box: [0, 0, 360, 640], build: (A) => A.sky(360, 640, A.NIGHT.SKY_NIGHT(360, 640)).replace('#1c1b21', '#0c1030') },
  { name: 'bgDome', seed: 135, variants: 1, box: [0, 0, 360, 640], build: (A) => A.sky(360, 640, A.NIGHT.SKY_DOME(360, 640)).replace(/^<rect[^>]*\/>/, '') },
  // constellation figures in field units (draft 2026-12-12)
  { name: 'conUrsaMinor', seed: 161, variants: 1, box: [50, 80, 205, 195], build: (A) => A.NIGHT.wagon() },
  { name: 'conCassiopeia', seed: 162, variants: 1, box: [94, 68, 170, 165], build: (A) => A.NIGHT.queen() },
  { name: 'conOrion', seed: 163, variants: 1, box: [80, 58, 195, 292], build: (A) => A.NIGHT.hunter() },
  { name: 'conLyra', seed: 164, variants: 1, box: [196, 110, 116, 166], build: (A) => A.NIGHT.lyre() },
  { name: 'conCygnus', seed: 160, variants: 1, box: [160, 50, 160, 190], build: (A) => A.NIGHT.swan() },
  { name: 'bgHill', seed: 136, variants: 1, box: [0, 440, 360, 200], build: (A) => A.NIGHT.hill(false) },
  // whirlwind with dark lines for the light paper of forest and mountains (the light one vanishes there)
  { name: 'whirlDark', seed: 137, variants: 2, build: (A) => A.whirl(0, 0, 0.9, true) },
  // ---- Prairie (plan 11): appended again. Evil things have ember eyes, the chemicals are poison green.
  { name: 'chaffSwirl', seed: 171, variants: 2, build: (A) => A.PRAIRIE.E.chaff(0, 0, 0.8) },
  { name: 'fertiliserSack', seed: 172, variants: 2, build: (A) => A.PRAIRIE.E.sack(0, 0, 1.25) },
  { name: 'pellet', seed: 173, variants: 2, build: (A) => A.PRAIRIE.E.pellet(0, 0, 2.6) },
  { name: 'sprayCan', seed: 174, variants: 2, build: (A) => A.PRAIRIE.E.can(0, 0, 1.1) },
  { name: 'fieldSprayer', seed: 175, variants: 2, build: (A) => A.PRAIRIE.E.sprayer(0, 12, 0.85) },
  { name: 'cropDuster', seed: 176, variants: 2, build: (A) => A.PRAIRIE.E.duster(0, 0, 0.75) },
  { name: 'stubbleFire', seed: 177, variants: 2, build: (A) => A.PRAIRIE.E.fire(0, 0, 0.85) },
  { name: 'pivotArm', seed: 178, variants: 2, build: (A) => A.PRAIRIE.E.pivot(0, 0, 0.9) },
  { name: 'bale', seed: 179, variants: 2, build: (A) => A.PRAIRIE.E.bale(0, 0, 1) },
  { name: 'poisonShot', seed: 180, variants: 2, build: (A) => A.PRAIRIE.poison(0, 0, 1.6) },
  { name: 'grainShot', seed: 181, variants: 2, build: (A) => A.PRAIRIE.grain(0, 0, 1.6) },
  { name: 'dustBand', seed: 182, variants: 1, box: [0, -22, 360, 114], build: (A) => A.PRAIRIE.dustBand() },
  { name: 'bgPrairie', seed: 183, variants: 1, box: [0, 0, 360, 640], build: (A) => A.PRAIRIE.sky(360, 640, A.PRAIRIE.SKY_SUMMER(360, 640)) },
  { name: 'bgHazePrairie', seed: 184, variants: 1, box: [0, 0, 360, 640], build: (A) => A.PRAIRIE.sky(360, 640, A.PRAIRIE.SKY_DUSTY(360, 640), false) },
  { name: 'bgFields', seed: 185, variants: 1, box: [0, 0, 360, 240], build: (A) => A.PRAIRIE.land(false) },
  { name: 'bgFieldsHealed', seed: 186, variants: 1, box: [0, 0, 360, 240], build: (A) => A.PRAIRIE.land(true) },
  // the Giant Combine: boxes centred on (0, 0), except the body (the header's line) and the auger (its foot)
  { name: 'combBody', seed: 187, variants: 2, box: [-176, -160, 352, 200], build: (A) => A.PRAIRIE.combBody() },
  { name: 'combReelHalf', seed: 188, variants: 2, box: [-82, -19, 164, 38], build: (A) => A.PRAIRIE.reelHalf() },
  { name: 'combAuger', seed: 189, variants: 2, box: [-8, -11, 138, 22], build: (A) => A.PRAIRIE.auger() },
  { name: 'combFlap', seed: 190, variants: 2, box: [-40, -25, 80, 50], build: (A) => A.PRAIRIE.flap() },
  { name: 'combDrum', seed: 191, variants: 2, box: [-40, -25, 80, 50], build: (A) => A.PRAIRIE.drum() },
  // ---- Tornado cloud (plan 10)
  { name: 'tornadoCloud', seed: 192, variants: 2, build: (A) => A.TORNADO.cloud(0, 0, 0.9) },
  { name: 'funnel', seed: 193, variants: 2, box: [-34, -2, 68, 206], build: (A) => A.TORNADO.funnel() },
  { name: 'funnelFoot', seed: 194, variants: 2, box: [-30, -18, 60, 30], build: (A) => A.TORNADO.foot() },
  // ---- Mid-bosses (plan 12): between waves 3 and 4, one per campaign
  { name: 'jamBus', seed: 197, variants: 2, build: (A) => A.MID.bus() },
  { name: 'jamCar', seed: 198, variants: 2, build: (A) => A.MID.car() },
  { name: 'beetleQueen', seed: 199, variants: 2, build: (A) => A.MID.queen(false) },
  { name: 'beetleQueenWings', seed: 200, variants: 2, build: (A) => A.MID.queen(true) },
  { name: 'beetleEgg', seed: 201, variants: 2, build: (A) => A.MID.egg() },
  { name: 'groomer', seed: 202, variants: 2, build: (A) => A.MID.groomer() },
  { name: 'ghostNet', seed: 203, variants: 2, build: (A) => A.MID.net() },
  { name: 'netBuoy', seed: 204, variants: 2, build: (A) => A.MID.buoy() },
  { name: 'megaDrill', seed: 205, variants: 2, build: (A) => A.MID.drill() },
  { name: 'laserRig', seed: 206, variants: 2, build: (A) => A.MID.rig() },
  { name: 'balePress', seed: 207, variants: 2, build: (A) => A.MID.baler() },
  // ---- Hard-only enemies (plan 15): two per campaign on "Schwer"
  { name: 'smogAmpel', seed: 208, variants: 2, build: (A) => A.HARD.ampel() },
  { name: 'leafBlower', seed: 209, variants: 2, build: (A) => A.HARD.blower() },
  { name: 'bramble', seed: 210, variants: 2, build: (A) => A.HARD.bramble() },
  { name: 'tinder', seed: 211, variants: 2, build: (A) => A.HARD.tinder() },
  { name: 'iceMirror', seed: 212, variants: 2, build: (A) => A.HARD.mirror() },
  { name: 'rime', seed: 213, variants: 2, build: (A) => A.HARD.rime() },
  { name: 'sponge', seed: 214, variants: 2, build: (A) => A.HARD.sponge() },
  { name: 'seaMine', seed: 215, variants: 2, build: (A) => A.HARD.mine() },
  { name: 'thumper', seed: 216, variants: 2, build: (A) => A.HARD.thumper() },
  { name: 'minecart', seed: 217, variants: 2, build: (A) => A.HARD.box() },
  { name: 'cart', seed: 218, variants: 2, build: (A) => A.HARD.cart() },
  { name: 'fireworks', seed: 219, variants: 2, build: (A) => A.HARD.fireworks() },
  { name: 'rocket', seed: 220, variants: 2, build: (A) => A.HARD.rocket() },
  { name: 'motionLamp', seed: 221, variants: 2, build: (A) => A.HARD.lamp() },
  { name: 'locust', seed: 222, variants: 2, build: (A) => A.HARD.locust() },
  { name: 'locusts', seed: 223, variants: 2, build: (A) => A.HARD.locusts() },
  { name: 'dustDevil', seed: 224, variants: 2, build: (A) => A.HARD.devil() },
  // ---- The clouds of 0.11.0 (plans 18 to 20): Blutschnee in its four rage looks, Virga, the Säurewolke, their shots
  { name: 'bloodSnowCloud', seed: 225, variants: 2, build: (A) => A.NEW.blood(0, 0, 0.9, 0) },
  { name: 'bloodSnowCloud1', seed: 226, variants: 2, build: (A) => A.NEW.blood(0, 0, 0.9, 1) },
  { name: 'bloodSnowCloud2', seed: 227, variants: 2, build: (A) => A.NEW.blood(0, 0, 0.9, 2) },
  { name: 'bloodSnowCloud3', seed: 228, variants: 2, build: (A) => A.NEW.blood(0, 0, 0.9, 3) },
  { name: 'virgaCloud', seed: 229, variants: 2, build: (A) => A.NEW.virga(0, 0, 0.9) },
  { name: 'acidCloud', seed: 230, variants: 2, build: (A) => A.NEW.acid(0, 0, 0.9) },
  { name: 'bloodFlake', seed: 231, variants: 2, build: (A) => A.NEW.flake5(0, 0, 0.9) },
  { name: 'acidBead', seed: 233, variants: 2, build: (A) => A.NEW.acidBead(0, 0, 0.9) },
  { name: 'rustCloud', seed: 234, variants: 2, build: (A) => A.NEW.rust(0, 0, 0.9) },
  { name: 'rustDrop', seed: 232, variants: 2, build: (A) => A.NEW.rustDrop(0, 0, 0.9) },
  { name: 'fogPuff', seed: 235, variants: 2, box: [-90, -66, 180, 132], build: (A) => A.NEW.fogPuff() },
  // ---- The second mid-bosses (plan 12, 0.13.0) and what they bring
  { name: 'wreckingBall', seed: 236, variants: 2, build: (A) => A.MID2.cab() },
  { name: 'craneMast', seed: 237, variants: 2, build: (A) => A.MID2.mast() },
  { name: 'ironBall', seed: 238, variants: 2, build: (A) => A.MID2.ball() },
  { name: 'emberFox', seed: 239, variants: 2, build: (A) => A.MID2.at(0.8, A.MID2.fox(true)) },
  { name: 'emberFoxBlind', seed: 240, variants: 2, build: (A) => A.MID2.at(0.8, A.MID2.fox(false)) },
  { name: 'foxStump', seed: 241, variants: 2, build: (A) => A.MID2.stump(false) },
  { name: 'foxStumpEyes', seed: 242, variants: 2, build: (A) => A.MID2.stump(true) },
  { name: 'sootBall', seed: 243, variants: 2, build: (A) => A.MID2.snow() },
  { name: 'snowDrift', seed: 244, variants: 2, build: (A) => A.MID2.drift() },
  { name: 'trashKraken', seed: 245, variants: 2, build: (A) => A.MID2.kraken() },
  { name: 'krakenArm', seed: 246, variants: 2, build: (A) => A.MID2.armLink() },
  { name: 'blastMaster', seed: 247, variants: 2, build: (A) => A.MID2.truck() },
  { name: 'fuseSpark', seed: 248, variants: 2, build: (A) => A.MID2.spark() },
  { name: 'ferrisWheel', seed: 249, variants: 2, build: (A) => A.MID2.hub() },
  { name: 'wheelRim', seed: 250, variants: 2, build: (A) => A.MID2.wheelRim() },
  { name: 'wheelStand', seed: 251, variants: 2, build: (A) => A.MID2.wheelStand() },
  { name: 'wheelCar0', seed: 252, variants: 2, build: (A) => A.MID2.car2(0) },
  { name: 'wheelCar1', seed: 253, variants: 2, build: (A) => A.MID2.car2(1) },
  { name: 'wheelCar2', seed: 254, variants: 2, build: (A) => A.MID2.car2(2) },
  { name: 'wheelCar3', seed: 255, variants: 2, build: (A) => A.MID2.car2(3) },
  { name: 'wheelCarDark', seed: 256, variants: 2, build: (A) => A.MID2.car2(4) },
  { name: 'scarecrow', seed: 257, variants: 2, build: (A) => A.MID2.scarecrow() },
  { name: 'strawCrow', seed: 258, variants: 2, build: (A) => A.MID2.crow() },
  { name: 'vice', seed: 259, variants: 2, build: (A) => A.MID3.vice() },
  { name: 'viceJaw', seed: 260, variants: 2, build: (A) => A.MID3.jaw() },
  { name: 'viceNut', seed: 261, variants: 2, build: (A) => A.MID3.nut() },
  { name: 'viceBolt', seed: 262, variants: 2, build: (A) => A.MID3.bolt() },
  { name: 'pitchSpider', seed: 263, variants: 2, build: (A) => A.MID3.at(0.85, A.MID3.spider(false)) },
  { name: 'pitchSpiderBack', seed: 264, variants: 2, build: (A) => A.MID3.at(0.85, A.MID3.spider(true)) },
  { name: 'spiderThread', seed: 265, variants: 2, build: (A) => A.MID3.bead() },
  { name: 'grumbleHorn', seed: 266, variants: 2, build: (A) => A.MID3.at(1.1, A.MID3.horn()) },
  { name: 'canCrab', seed: 267, variants: 2, build: (A) => A.MID3.crab() },
  { name: 'crabHouse0', seed: 268, variants: 2, build: (A) => A.MID3.house(0) },
  { name: 'crabHouse1', seed: 269, variants: 2, build: (A) => A.MID3.house(1) },
  { name: 'crabHouse2', seed: 270, variants: 2, build: (A) => A.MID3.house(2) },
  { name: 'crabHouse3', seed: 271, variants: 2, build: (A) => A.MID3.house(3) },
  { name: 'windingTower', seed: 272, variants: 2, build: (A) => A.MID3.wheel() + A.MID3.hub() },
  { name: 'towerFrame', seed: 274, variants: 2, build: (A) => A.MID3.frame() },
  { name: 'mineCage', seed: 275, variants: 2, build: (A) => A.MID3.cage() },
  { name: 'neonSnake', seed: 276, variants: 2, build: (A) => A.MID3.snake() },
  { name: 'snakeBody0', seed: 277, variants: 2, build: (A) => A.MID3.link(0) },
  { name: 'snakeBody1', seed: 278, variants: 2, build: (A) => A.MID3.link(1) },
  { name: 'snakeBody2', seed: 279, variants: 2, build: (A) => A.MID3.link(2) },
  { name: 'snakeBody3', seed: 280, variants: 2, build: (A) => A.MID3.link(3) },
  { name: 'snakeLamp', seed: 281, variants: 2, build: (A) => A.MID3.lamp() },
  { name: 'seedDrill', seed: 282, variants: 2, build: (A) => A.MID3.at(0.8, A.MID3.drill()) },
  { name: 'seedling', seed: 283, variants: 2, build: (A) => A.MID3.sprout() },
  { name: 'coverFlower', seed: 285, variants: 2, build: (A) => A.FOREST.F.sunflower(0, 0, 1.2, true) },
  { name: 'thistle', seed: 284, variants: 2, build: (A) => A.MID3.thistle() },
  // ---- Mammatuswolke (plan 24): whole for the menus; body and pouches apart for the play field
  { name: 'mammatusCloud', seed: 286, variants: 2, box: [-70, -58, 140, 116], build: (A) => `<g transform="scale(.9)">${A.NEW.mammatusFull()}</g>` },
  { name: 'mammatusBody', seed: 287, variants: 2, build: (A) => `<g transform="scale(.9)">${A.NEW.mammatus()}</g>` },
  { name: 'pouchEmpty', seed: 288, variants: 2, build: (A) => `<g transform="scale(.9)">${A.NEW.pouch(false)}</g>` },
  { name: 'pouchFull', seed: 289, variants: 2, build: (A) => `<g transform="scale(.9)">${A.NEW.pouch(true)}</g>` },
  // ---- Schäfchenwolke (plan 26): the cloud and its small clouds, dark outline for light paper and the menus, pale for dark paper
  { name: 'flockCloud', seed: 290, variants: 2, build: (A) => `<g transform="scale(.9)">${A.NEW.flock(false)}</g>` },
  { name: 'flockPale', seed: 291, variants: 2, build: (A) => `<g transform="scale(.9)">${A.NEW.flock(true)}</g>` },
  { name: 'tuft', seed: 292, variants: 2, build: (A) => A.NEW.tuft(false) },
  { name: 'tuftPale', seed: 293, variants: 2, build: (A) => A.NEW.tuft(true) },
];
