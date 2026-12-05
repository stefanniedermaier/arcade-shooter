import { createApp } from 'vue';
import App from './App.vue';
import { initPwa } from './pwa';
import { loadLocale } from './game/save';
import { createAppI18n, detectLocale } from './i18n';

initPwa();
createApp(App).use(createAppI18n(loadLocale() ?? detectLocale(navigator.languages))).mount('#app');
