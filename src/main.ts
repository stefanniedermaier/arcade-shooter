import { createApp } from 'vue';
import App from './App.vue';
import { createAppI18n, detectLocale } from './i18n';

createApp(App).use(createAppI18n(detectLocale(navigator.languages))).mount('#app');
