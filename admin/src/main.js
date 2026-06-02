import { createApp } from 'vue';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import App from './App.vue';
import router from './router';

window.addEventListener('error', (e) => {
  document.body.innerHTML = `<pre style="padding:20px;color:red;white-space:pre-wrap;word-break:break-all;">Runtime Error: ${e.message}\n${e.error?.stack || ''}</pre>`;
});
window.addEventListener('unhandledrejection', (e) => {
  document.body.innerHTML = `<pre style="padding:20px;color:red;white-space:pre-wrap;word-break:break-all;">Unhandled Promise: ${e.reason}</pre>`;
});

try {
  const app = createApp(App);
  app.use(createPinia());
  app.use(router);
  app.use(ElementPlus);
  app.mount('#app');
} catch (e) {
  document.body.innerHTML = `<pre style="padding:20px;color:red;white-space:pre-wrap;word-break:break-all;">Mount Error: ${e.message}\n${e.stack}</pre>`;
}
