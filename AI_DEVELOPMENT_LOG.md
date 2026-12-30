# AI 开发过程记录

> 本文件用于满足 `quest.md` 交付要求中「如使用 AI 开发，仓库中请保留完成 AI 开发过程完整记录」。
> 记录本项目（Vue3 AI 对话聊天 Web 应用）借助 AI 编程助手从 0 到 1 的完整开发过程：需求解读、技术选型、实现步骤、关键决策、遇到的问题与修复、以及验证结果。

---

## 一、需求解读

原始需求见 [`quest.md`](./quest.md)。核心目标：基于 Vue3 实现 Web AI 对话聊天功能，包含**会话列表**与**AI 流式问答**。

将需求拆解为可交付项：

| 分类       | 要求                                                                                                                       |
| ---------- | -------------------------------------------------------------------------------------------------------------------------- |
| 工程       | BunJS 管理依赖 + Vite 构建；`bun install && bun dev` 可直接启动；`bun run build` 可产出构建包                              |
| 框架       | Vue3 `<script setup>` 组合式 API；WindiCSS 原子化样式                                                                      |
| UI         | Element Plus 按需引入，不整包注册                                                                                          |
| 流式       | 固定使用 `@microsoft/fetch-event-source`，不用原生 `EventSource`                                                           |
| 渲染       | `marked` 解析 Markdown；`echarts` 预留图表渲染入口，AI 返回图表配置时直接出图                                              |
| 会话列表页 | 展示主题 + 创建/更新时间；localStorage 持久化刷新不丢；新建空白会话并跳转；点击进入历史对话                                |
| AI 会话页  | 自动加载历史消息；用户/AI 差异化样式；流式逐段渲染 + 平滑滚动；终止生成；错误提示 + 重试；空输入禁发；多行输入与快捷键边界 |
| Mock       | 环境变量 `VITE_USE_MOCK` 开关；本地可读流逐字下发；事件格式与真实 SSE 一致；切换真实接口零改动                             |
| 环境       | `.env.development` / `.env.test` / `.env.production` 三份，统一 `import.meta.env` 读取                                     |
| 响应式     | WindiCSS 响应式前缀 + 弹性布局；适配 H5 与 PC；窄屏侧边栏可折叠                                                            |
| 文档       | README 写清运行方式、环境要求、目录结构                                                                                    |

---

## 二、技术选型与关键决策

| 决策点        | 选择                                                                           | 理由                                                                        |
| ------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| 状态管理      | 轻量 `reactive` 单例 store（非 Pinia）                                         | 会话数据结构简单，单文件 store + `watch` 深度持久化即可，减少依赖与心智负担 |
| 持久化        | `localStorage` + `watch(deep)` 自动写回                                        | 满足「刷新不丢失」；对历史数据做字段兜底修复，避免旧结构导致渲染异常        |
| 路由模式      | `createWebHashHistory`（hash）                                                 | 便于纯静态部署，无需服务器 rewrite 配置                                     |
| Element Plus  | `unplugin-vue-components` + `ElementPlusResolver` 按需自动引入                 | 满足「不整包注册」；模板直接写 `<el-xxx>` 自动注册组件与样式                |
| Markdown 安全 | `marked` + `dompurify` 净化                                                    | 防止 AI 返回内容中的 XSS                                                    |
| 图表入口      | 约定 ` ```echarts ` 代码块承载 JSON option                                     | 仅当代码块**闭合**时才解析出图，流式过程中未闭合 JSON 不误渲染              |
| SSE Mock      | 自定义 `fetch` + `ReadableStream`，通过 `fetchEventSource` 的 `fetch` 选项注入 | 复用同一条解析链路，事件格式与真实接口完全一致，切换零改动                  |
| 图标          | 内联 SVG（不引 `@element-plus/icons-vue`）                                     | 减少额外依赖                                                                |

---

## 三、实现步骤（时间线）

1. **初始化工程骨架**：`package.json`（Bun 脚本）、`vite.config.ts`、`tsconfig.json`、`index.html`、`windi.config.ts`、`.gitignore`、`public/favicon.svg`。
2. **多环境配置**：三份 `.env.*` 文件 + `src/config/env.ts` 统一读取解析（字符串转布尔/数字，拼出 `chatUrl`）。
3. **类型与工具**：`src/types`（会话/消息/请求体）、`src/utils`（id 生成、时间格式化）、`src/utils/markdown.ts`（分段解析）。
4. **状态与持久化**：`src/store/chat.ts`（`reactive` + localStorage 深度监听 + 会话/消息 CRUD）。
5. **SSE 层**：`src/api/sse.ts`（基于 `fetch-event-source`，含超时、终止、错误处理）与 `src/api/mock.ts`（本地可读流）。
6. **交互编排**：`src/composables/useChat.ts`（发送 / 终止 / 重试 / 流式累积）。
7. **路由与入口**：`src/router`、`src/main.ts`、`src/App.vue`、`src/styles/main.css`（Markdown 富文本样式 + 流式光标）。
8. **UI 组件**：`AppSidebar` / `ChatInput` / `MessageItem` / `MarkdownRenderer` / `EchartsBlock`。
9. **页面**：`SessionListView`（会话列表页）、`ChatView`（AI 会话页，PC 内联侧栏 / 移动端抽屉）。
10. **文档**：`README.md`（运行方式 / 环境要求 / 目录结构 / 切换真实接口）。
11. **环境与验证**：安装 Bun → `bun install` → `bun dev` → `bun run build` → 浏览器端到端验证。

---

## 四、环境与依赖安装过程

- 本机已装 nvm + Node v20.14.0，但**未安装 Bun**。
- Bun 是独立运行时，**不需要切换 Node 版本**。
- 通过 `npm install -g bun` 安装（npm 全局前缀 `C:\Program Files\nodejs`，已在 PATH），装得 Bun **1.5.0**。
- **踩坑**：PowerShell 默认执行策略拦截 `bun.ps1`，直接敲 `bun` 报「禁止运行脚本」。
  - 解决：`Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`（仅当前用户、无需管理员），之后 `bun` 可直接调用；临时绕过也可用 `bun.cmd`。
- `bun install`：119 个包安装成功，生成 `bun.lock`。

---

## 五、验证结果

### 1. 构建验证

- `bun dev`：Vite 6.4.6 启动成功，http://localhost:5173 正常。
- `bun run build`：2216 个模块转换、约 6s 完成，`dist/` 产物正常输出。
  - 唯一提示：`ChatView` chunk 约 1.19MB（gzip 400KB），因 ECharts 整包引入，属体积告警非错误（优化建议见文末）。

### 2. 浏览器端到端验证（首轮）

| 验证项                                              | 结果  |
| --------------------------------------------------- | ----- |
| 会话列表页 →「新建会话」跳转对话页                  | ✅    |
| 流式逐段输出（内容逐步增长可见）                    | ✅    |
| Markdown 渲染（加粗/列表/引用/代码块/分割线）       | ✅    |
| ECharts 柱状图真实出图（「近 7 日访问量」）         | ✅    |
| 发送含「错误」消息 → HTTP 500 → 红色提示 + 重试按钮 | ✅    |
| 控制台 error                                        | ✅ 无 |

---

## 六、发现的问题与修复记录

### 问题 1：Mock 流式返回中点击「终止生成」，内容不停止

- **现象**：AI 流式输出过程中点击「终止生成」，UI 状态已变为「已终止」，但气泡内容仍持续增长。
- **根因**：真实 `fetch` 在 `AbortController.abort()` 时会取消响应体流使读取中断；而 Mock 的自定义 `fetch` 返回的是自建 `ReadableStream`，**未监听 `init.signal`**，abort 后 `pull()` 仍不断 `enqueue`。`@microsoft/fetch-event-source` 收到外部 signal abort 只会 `resolve()` 外层 Promise（触发 `onAbort`），并不会停止仍在运行的内部读取循环，于是 `onmessage → onDelta` 继续追加内容。
- **修复**（两处）：
  1. `src/api/mock.ts`：`ReadableStream` 的 `start` 中对 `init?.signal` 注册 `abort` 监听并 `controller.close()`；`pull` 中检查 `closed/aborted` 提前返回、关闭后不再 `enqueue`，使 Mock 流行为与真实 fetch 一致。
  2. `src/api/sse.ts`：新增 `stopped` 标志，在中断 / 超时 / `[DONE]` / `onclose` 时置位，`onmessage` 首行 `if (stopped) return`，兜底杜绝残留帧更新 UI。
- **复验**：浏览器实测点击「终止生成」后内容**立即冻结**（终止前 9 字符，等待 5 秒后仍 9 字符，增长量 0），显示「已终止生成」+ 重试按钮，控制台无 error。
- **可复用教训**：任何用 `ReadableStream` 模拟可取消请求的 Mock，都必须把 `init.signal` 接到流的取消逻辑上，否则 `AbortController` 对其无效。

---

## 七、Mock 与真实接口切换说明（摘自实现约定）

Mock 与真实接口**共用同一条 `@microsoft/fetch-event-source` 解析链路**，事件格式一致（`data: {"choices":[{"delta":{"content":"..."}}]}`，以 `data: [DONE]` 结束）。切换步骤：

1. 把对应 `.env.*` 里的 `VITE_USE_MOCK` 改为 `false`；
2. 把 `VITE_API_BASE_URL` 换成真实后端地址（或保持 `/api` 并在 `vite.config.ts` 的 `server.proxy` 代理到后端规避跨域）；
3. 按需调整 `VITE_CHAT_PATH`、`VITE_API_TIMEOUT`；
4. 重启 `bun dev`。

若后端返回结构与默认约定不同，仅需改 `src/api/sse.ts` 的 `onmessage` 解析；鉴权信息（如 API Key）应通过环境变量或后端代理注入，**不硬编码进仓库**。

---

## 八、后续可优化项（非阻塞）

- **ECharts 按需引入**：将 `EchartsBlock.vue` 的 `import * as echarts from 'echarts'` 换成 `echarts/core` + 按需注册用到的图表/组件，可显著减小 `ChatView` chunk 体积。
- **暗色主题**：`windi.config.ts` 已预留 `darkMode: 'class'`，可补充暗色配色。
- **持久化写入节流**：流式期间 `watch(deep)` 每个增量都会写 localStorage，可对写回做防抖以进一步优化性能。

---

_本记录随开发过程同步维护，反映真实的 AI 辅助开发轨迹。_
