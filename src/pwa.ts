import { computed, ref } from 'vue';
import { registerSW } from 'virtual:pwa-register';

/** PWA life cycle (plan 09 §4.2, §4.3): update prompt on menu screens only, install button, hourly update check. */
export const updateReady = ref(false);
let reload: ((reloadPage?: boolean) => Promise<void>) | null = null;
let registration: ServiceWorkerRegistration | undefined;

export function initPwa(): void {
  reload = registerSW({
    onNeedRefresh: () => { updateReady.value = true; },
    onRegisteredSW: (_url, reg) => {
      registration = reg;
      if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000);
    },
  });
}

export const applyUpdate = (): void => { void reload?.(true); };

/** Result of a manual update check: ready to apply, already the newest, no connection, or no service worker (dev). */
export type UpdateCheck = 'ready' | 'latest' | 'offline' | 'unsupported';

/** Settings → "Check for updates": asks the server for a new version and waits until it is downloaded. */
export async function checkForUpdate(): Promise<UpdateCheck> {
  if (updateReady.value) return 'ready';
  const reg = registration;
  if (!reg) return 'unsupported';
  try {
    await reg.update();
  } catch {
    return 'offline';
  }
  const sw = reg.installing;
  if (sw) {
    // a new version is downloading: wait until it is installed (or gave up), at most 30 s
    await new Promise<void>((done) => {
      const timer = setTimeout(done, 30000);
      sw.addEventListener('statechange', () => {
        if (sw.state !== 'installing') {
          clearTimeout(timer);
          done();
        }
      });
    });
  }
  if (reg.waiting) updateReady.value = true;
  return updateReady.value ? 'ready' : 'latest';
}

interface InstallEvent extends Event {
  prompt(): Promise<void>;
}
const installEvent = ref<InstallEvent | null>(null);
const standalone = () => typeof matchMedia === 'function' && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || (navigator as { standalone?: boolean }).standalone === true);

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEvent.value = e as InstallEvent;
  });
  window.addEventListener('appinstalled', () => { installEvent.value = null; });
}

/** Chromium offers an install prompt; iOS needs the "Share → Add to Home Screen" hint. */
export const canInstall = computed(() => installEvent.value !== null && !standalone());
export const needsIosHint = (): boolean => /iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone();
/** "Later" on the start screen's install box hides it until the browser tab is closed (nothing is stored). */
const DISMISS_KEY = 'cumulo.installLater';
export const installDismissed = ref(typeof sessionStorage !== 'undefined' && sessionStorage.getItem(DISMISS_KEY) === '1');
export function dismissInstall(): void {
  installDismissed.value = true;
  try {
    sessionStorage.setItem(DISMISS_KEY, '1');
  } catch {
    // private mode without storage: hidden for this page view only
  }
}
export const install = async (): Promise<void> => {
  const e = installEvent.value;
  installEvent.value = null;
  await e?.prompt();
};
