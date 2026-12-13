import './theme.css';
import { createApp } from 'vue';
import App from './App.vue';
import { initPwa } from './pwa';
import { loadLocale, loadTheme } from './game/save';
import { applyTheme } from './theme';
import { createAppI18n, detectLocale } from './i18n';
import { initWhatsNew } from './whatsNew';

// before anything writes to the storage: an empty one is a fresh install
void initWhatsNew();

applyTheme(loadTheme());
initPwa();
createApp(App).use(createAppI18n(loadLocale() ?? detectLocale(navigator.languages))).mount('#app');
