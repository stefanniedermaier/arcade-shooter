// Applies the colour theme of the menus (src/theme.css): the system's mode, or light or dark fixed in the settings.
import type { ThemeMode } from './game/save';

const dark = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
let current: ThemeMode = 'system';

/** The browser bar takes the page's ground colour. */
function syncThemeColor() {
  const meta = document.querySelector('meta[name="theme-color"]:not([media])') ?? Object.assign(document.head.appendChild(document.createElement('meta')), { name: 'theme-color' });
  meta.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
}

export function applyTheme(mode: ThemeMode): void {
  current = mode;
  const root = document.documentElement;
  if (mode === 'system') delete root.dataset.theme;
  else root.dataset.theme = mode;
  syncThemeColor();
}

dark?.addEventListener('change', () => { if (current === 'system') syncThemeColor(); });
