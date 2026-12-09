// Sharing (2026-12-09): a picture card drawn on a canvas, shared with the Web Share API where the device can share
// files; else the text and link alone; else the picture is downloaded and the text with the link copied.
import type { CampaignId } from './game/campaigns';

/** The bosses' portraits, taken from the game by `npm run boss-portraits`. */
const PORTRAITS = import.meta.glob('./assets/bosses/*.jpg', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
export const bossPortrait = (c: CampaignId): string | undefined => PORTRAITS[`./assets/bosses/${c}.jpg`];

export const SITE_URL = 'https://cumulo.niedermaier.bayern/';

export interface Card {
  /** The big line, e.g. "The Factory Stack defeated!" */
  headline: string;
  /** Smaller lines under it. */
  lines: string[];
  /** The picture on the left: a boss portrait or the app icon. */
  picture?: string;
  /** A small picture beside the headline: the cloud that played. */
  badge?: string;
}

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Lines of `text` no wider than `max` in the context's font. */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) { out.push(line); line = word; } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/** Draws the share card, 1200 × 630 like the Open Graph image, as a PNG. */
export async function drawCard(card: Card): Promise<Blob> {
  const W = 1200, H = 630;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  // paper and graphite (design concept B)
  sky.addColorStop(0, '#f4efe3'); sky.addColorStop(1, '#ebe4d3');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  await Promise.all(['700 58px Fredoka', '600 30px Fredoka'].map((f) => document.fonts?.load(f).catch(() => undefined)));
  let left = 70;
  if (card.picture) {
    try {
      const img = await load(card.picture);
      const w = 480, h = 480, x = 60, y = (H - h) / 2;
      const s = Math.max(w / img.width, h / img.height);
      ctx.save();
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 28); ctx.clip();
      ctx.drawImage(img, x + (w - img.width * s) / 2, y + (h - img.height * s) / 2, img.width * s, img.height * s);
      ctx.restore();
      ctx.strokeStyle = '#b9ae96'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 28); ctx.stroke();
      left = x + w + 50;
    } catch { /* without the picture the text takes the whole card */ }
  }
  const max = W - left - 60;
  ctx.fillStyle = '#2f6fd6'; ctx.font = '600 32px Fredoka, system-ui, sans-serif'; ctx.textBaseline = 'middle';
  let brandX = left;
  if (card.badge) {
    // the cloud that played, small beside the game's name
    try { const b = await load(card.badge); ctx.drawImage(b, left - 14, 50, 110, 110); brandX = left + 104; } catch { /* no badge */ }
  }
  ctx.fillText('Cumulo – Clear Skies', brandX, 105);
  ctx.textBaseline = 'top';
  let y = 190;
  // the headline gets smaller until it fits in three lines
  let size = 58, lines: string[] = [];
  for (; size >= 40; size -= 6) {
    ctx.font = `700 ${size}px Fredoka, system-ui, sans-serif`;
    lines = wrap(ctx, card.headline, max);
    if (lines.length <= 2 || (lines.length === 3 && size <= 46)) break;
  }
  ctx.fillStyle = '#2a2833';
  for (const l of lines.slice(0, 3)) { ctx.fillText(l, left, y); y += size * 1.17; }
  y += 12;
  ctx.fillStyle = '#855c00'; ctx.font = '600 34px system-ui, sans-serif';
  for (const text of card.lines) for (const l of wrap(ctx, text, max)) { if (y > H - 120) break; ctx.fillText(l, left, y); y += 44; }
  ctx.fillStyle = '#5f5a52'; ctx.font = '500 28px system-ui, sans-serif';
  ctx.fillText(SITE_URL.replace(/^https:\/\/|\/$/g, ''), left, H - 80);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no image'))), 'image/png'));
}

/** How a share went: shared, copied (picture downloaded, text copied) or cancelled. */
export type ShareResult = 'shared' | 'copied' | 'cancelled';

export async function share(text: string, card: Card, filename: string): Promise<ShareResult> {
  let blob: Blob | undefined;
  try { blob = await drawCard(card); } catch { /* share without a picture */ }
  const file = blob ? new File([blob], filename, { type: 'image/png' }) : undefined;
  try {
    if (file && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text: `${text} ${SITE_URL}` });
      return 'shared';
    }
    if (navigator.share) {
      await navigator.share({ title: 'Cumulo – Clear Skies', text, url: SITE_URL });
      return 'shared';
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'cancelled';
  }
  if (blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }
  try { await navigator.clipboard.writeText(`${text} ${SITE_URL}`); } catch { /* the download is still there */ }
  return 'copied';
}
