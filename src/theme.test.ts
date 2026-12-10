// The design system (src/theme.css) holds every colour of the app; the components use only its tokens.
import { describe, expect, it } from 'vitest';
import css from './theme.css?raw';

const VUE = import.meta.glob('./**/*.vue', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const COLOUR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(/;

/** The tokens of one block: `:root {`, the dark block, or the dark block inside the media query. */
function tokens(start: string): Record<string, string> {
  const i = css.indexOf(start);
  const block = css.slice(i, css.indexOf('}', i));
  return Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}
const light = tokens(':root {');
const dark = tokens(":root[data-theme='dark'] {");
const darkMedia = tokens(":root:not([data-theme='light']) {");

const lum = (hex: string) => {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};
const contrast = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

describe('design system', () => {
  it('has no colour values in the components, only tokens', () => {
    expect(Object.keys(VUE).length).toBeGreaterThan(10);
    const offenders: string[] = [];
    for (const [f, text] of Object.entries(VUE)) {
      const styles = [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
      const inline = [...text.matchAll(/\sstyle="([^"]*)"/g)].map((m) => m[1]).join('\n');
      for (const line of `${styles}\n${inline}`.split('\n')) if (COLOUR.test(line)) offenders.push(`${f}: ${line.trim()}`);
    }
    expect(offenders).toEqual([]);
  });

  it('gives the dark theme the same tokens whether chosen in the settings or by the system', () => {
    expect(darkMedia).toEqual(dark);
    for (const k of Object.keys(dark)) expect(light).toHaveProperty(k);
  });

  it.each([['light', light], ['dark', dark]] as const)('meets WCAG AA in the %s theme', (_, t) => {
    expect(contrast(t['--ink'], t['--bg'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t['--ink'], t['--surface'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t['--ink'], t['--raised'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t['--mute'], t['--bg'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t['--mute'], t['--surface'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t['--on-primary'], t['--primary'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t['--accent-ink'], t['--surface'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t['--danger'], t['--bg'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t['--success'], t['--surface'])).toBeGreaterThanOrEqual(3);
    expect(contrast(t['--link'], t['--bg'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t['--focus'], t['--bg'])).toBeGreaterThanOrEqual(3);
    expect(contrast(t['--on-band-common'], t['--band-common'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t['--on-band-rare'], t['--band-rare'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t['--on-band-epic'], t['--band-epic'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t['--on-band-epic'], t['--band-epic-2'])).toBeGreaterThanOrEqual(4.5);
    for (const c of ['weapon', 'projectile', 'element', 'special', 'control', 'risk']) expect(contrast(t[`--cat-${c}`], t['--surface']), c).toBeGreaterThanOrEqual(3);
  });
});
