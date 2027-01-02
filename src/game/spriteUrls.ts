// Sprite SVGs are generated from the approved sketches by `npm run sprites` (scripts/). This module holds only their
// URLs (no PixiJS), so screens outside the play field – the loading screen – can show a sprite without loading the renderer.
export const SPRITE_FILES = import.meta.glob('../assets/sprites/*.svg', { query: '?url', import: 'default', eager: true }) as Record<string, string>;

/** URL of a sprite's first hatching variant, for images outside the play field (card pictures, the loading screen). */
export function spriteUrl(name: string): string | undefined {
  return Object.entries(SPRITE_FILES).find(([path]) => path.endsWith(`/${name}-0.svg`))?.[1];
}

/** The sprite of a cloud as it looks in a campaign: the rain cloud and the Schäfchenwolke have a look of their own on light paper, the others one look. */
export function cloudSprite(avatar: string, campaign: string): string {
  // woolly white needs a dark outline on light paper
  if (avatar === 'flockCloud') return campaign === 'forest' || campaign === 'prairie' || campaign === 'mountains' ? 'flockCloud' : 'flockPale';
  if (avatar !== 'rainCloud') return avatar;
  return campaign === 'forest' || campaign === 'prairie' ? 'cloudF' : campaign === 'mountains' ? 'cloudI' : 'cloud';
}
