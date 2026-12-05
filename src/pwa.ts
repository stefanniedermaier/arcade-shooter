import { computed, ref } from 'vue';
import { registerSW } from 'virtual:pwa-register';

/** PWA life cycle (plan 09 §4.2, §4.3): update prompt on menu screens only, install button, hourly update check. */
export const updateReady = ref(false);
let reload: ((reloadPage?: boolean) => Promise<void>) | null = null;

export function initPwa(): void {
  reload = registerSW({
    onNeedRefresh: () => { updateReady.value = true; },
    onRegisteredSW: (_url, reg) => {
      if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000);
    },
  });
}

export const applyUpdate = (): void => { void reload?.(true); };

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
export const install = async (): Promise<void> => {
  const e = installEvent.value;
  installEvent.value = null;
  await e?.prompt();
};
