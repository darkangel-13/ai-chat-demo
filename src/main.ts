import { createApp } from "vue";
import App from "./App.vue";
import router from "./router";
import { appConfig } from "./config/env";

// WindiCSS 原子化样式（虚拟模块由 vite-plugin-windicss 提供）
import "virtual:windi.css";
// 全局基础样式 + Markdown 渲染样式
import "./styles/main.css";

// Element Plus 采用按需自动引入（见 vite.config.ts 的 unplugin-vue-components），
// 无需在此整包注册。

const app = createApp(App);
app.use(router);
app.mount("#app");

// 同步页面标题
document.title = appConfig.appTitle;
