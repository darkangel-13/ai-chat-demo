import {
  createRouter,
  createWebHashHistory,
  type RouteRecordRaw,
} from "vue-router";

const routes: RouteRecordRaw[] = [
  {
    path: "/",
    name: "sessions",
    component: () => import("@/views/SessionListView.vue"),
    meta: { title: "会话列表" },
  },
  {
    path: "/chat/:id",
    name: "chat",
    component: () => import("@/views/ChatView.vue"),
    meta: { title: "对话" },
  },
  { path: "/:pathMatch(.*)*", redirect: "/" },
];

export const router = createRouter({
  // 使用 hash 模式，便于纯静态部署（file/任意静态服务器）无需额外 rewrite 配置
  history: createWebHashHistory(),
  routes,
});

export default router;
