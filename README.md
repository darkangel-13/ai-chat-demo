# AI 对话聊天 Web 应用（Vue3 + Vite + Bun）

一个可本地运行的 Vue3 AI 流式对话 Web 应用。包含**会话列表页**与**AI 会话页**，支持流式逐字输出、终止生成、失败重试、Markdown 与 ECharts 图表渲染，并同时适配移动端 H5 与 PC 端。默认使用**本地 Mock SSE**，无需后端即可体验完整流式效果，也可一键切换到真实接口。

---

## 一、技术栈

| 分类            | 选型                                                                    |
| --------------- | ----------------------------------------------------------------------- |
| 包管理 / 运行时 | **Bun**                                                                 |
| 构建工具        | **Vite**                                                                |
| 核心框架        | **Vue 3**（`<script setup>` 组合式 API）                                |
| 样式方案        | **WindiCSS**（原子化 + 响应式前缀）                                     |
| UI 组件库       | **Element Plus**（`unplugin-vue-components` 按需自动引入，不整包注册）  |
| 流式对话        | **@microsoft/fetch-event-source**（非原生 `EventSource`）               |
| 内容渲染        | **marked** 解析 Markdown + **dompurify** 净化；**echarts** 图表渲染入口 |
| 路由            | vue-router（hash 模式，便于纯静态部署）                                 |
| 持久化          | localStorage                                                            |

---

## 二、环境要求

- **Bun** ≥ 1.0（推荐最新版，作为包管理与脚本运行时）
  - 安装（macOS/Linux）：`curl -fsSL https://bun.sh/install | bash`
  - 安装（Windows PowerShell）：`powershell -c "irm bun.sh/install.ps1 | iex"`
  - 校验：`bun --version`
- **Node.js** ≥ 18（部分工具链依赖 Node API；本机验证使用 v20）
- 现代浏览器（支持 `fetch` / `ReadableStream` / `AbortController`）

> 说明：项目脚本统一使用 Bun。若暂无 Bun，也可临时用 `npm install && npm run dev` 启动（依赖与脚本兼容），但**推荐用 Bun**。

---

## 三、运行方式

```bash
# 1. 安装依赖（Bun）
bun install

# 2. 启动开发服务器（development 环境，默认开启 Mock）
bun dev
# 默认地址：http://localhost:5173

# 3. 生产构建
bun run build          # 使用 .env.production，产物在 dist/

# 其它可用脚本
bun run dev:test       # 以 test 环境启动
bun run build:test     # 以 test 环境构建
bun run preview        # 预览已构建的 dist 产物
```

启动后打开浏览器访问终端提示的地址即可。首次进入为「会话列表页」，点击右上角 **新建会话** 进入对话页开始体验。

### Mock 演示小技巧

在 Mock 模式下（`VITE_USE_MOCK=true`）：

- 正常提问：AI 以流式逐段返回，内容含 Markdown 与一个 **ECharts 柱状图**（验证图表渲染入口）。
- 发送包含 **「错误」/「error」** 的消息：模拟后端 500，用于演示 **错误提示 + 重试按钮**。
- 发送包含 **「超时」/「timeout」** 的消息：模拟长时间无响应，用于演示 **超时中断**。
- 生成过程中点击 **「终止生成」**：随时中断当前 SSE 请求，已生成内容保留。

---

## 四、多环境配置

三份环境文件位于项目根目录，业务代码统一通过 `import.meta.env` 读取（已封装在 `src/config/env.ts`）：

| 文件               | 用途                                | 对应命令                                  |
| ------------------ | ----------------------------------- | ----------------------------------------- |
| `.env.development` | 开发环境（默认开启 Mock）           | `bun dev`                                 |
| `.env.test`        | 测试环境                            | `bun run dev:test` / `bun run build:test` |
| `.env.production`  | 生产环境（默认关闭 Mock，直连后端） | `bun run build`                           |

环境变量说明：

| 变量                | 含义                                       |
| ------------------- | ------------------------------------------ |
| `VITE_USE_MOCK`     | `true` 走本地 Mock SSE；`false` 走真实接口 |
| `VITE_API_BASE_URL` | 接口基础地址                               |
| `VITE_API_TIMEOUT`  | 请求超时时间（毫秒）                       |
| `VITE_CHAT_PATH`    | SSE 对话接口路径                           |
| `VITE_APP_TITLE`    | 应用标题                                   |

`.env.development` 示例：

```ini
VITE_USE_MOCK=true
VITE_API_BASE_URL=/api
VITE_API_TIMEOUT=60000
VITE_CHAT_PATH=/chat/completions
```

---

## 五、切换到真实接口

Mock 与真实接口**共用同一条 `@microsoft/fetch-event-source` 解析链路**，事件格式完全一致（`data: {"choices":[{"delta":{"content":"..."}}]}`，以 `data: [DONE]` 结束），因此切换时业务层代码零改动。步骤：

1. 把对应环境文件里的 `VITE_USE_MOCK` 改为 `false`。
2. 把 `VITE_API_BASE_URL` 换成真实后端地址（或保持 `/api` 并在 `vite.config.ts` 的 `server.proxy` 里把 `/api` 代理到后端以规避跨域）。
3. 按需调整 `VITE_CHAT_PATH`、`VITE_API_TIMEOUT`。
4. 重启 `bun dev` 即可。

真实接口约定（如与后端不一致，仅需改 `src/api/sse.ts` 的 `onmessage` 解析）：

- 请求：`POST {VITE_API_BASE_URL}{VITE_CHAT_PATH}`，`Content-Type: application/json`，Body 为 `{ "stream": true, "messages": [{ "role", "content" }] }`。
- 响应：标准 SSE 流，逐帧下发增量文本，结束帧为 `data: [DONE]`。
- 若后端需要鉴权（如 API Key），请在 `src/api/sse.ts` 的 `headers` 中追加，**不要将密钥硬编码进仓库**，建议通过环境变量或后端代理注入。

> Mock 的实现方式：`src/api/mock.ts` 返回一个自定义 `fetch`，内部用 `ReadableStream` 按 SSE 规范逐段下发文本；在 Mock 模式下通过 `fetchEventSource` 的 `fetch` 选项注入，从而复用真实解析逻辑。

---

## 六、目录结构

```text
ai-chat-demo/
├─ index.html                     # HTML 入口
├─ package.json                   # 依赖与脚本（Bun 管理）
├─ vite.config.ts                 # Vite 配置：Vue / WindiCSS / Element Plus 按需引入 / 代理
├─ windi.config.ts                # WindiCSS 配置：扫描范围、主题、shortcuts
├─ tsconfig.json                  # TypeScript 配置
├─ .env.development               # 开发环境变量（默认 Mock=true）
├─ .env.test                      # 测试环境变量
├─ .env.production                # 生产环境变量（默认 Mock=false）
├─ .gitignore
├─ README.md                      # 项目说明（本文件）
├─ AI_DEVELOPMENT_LOG.md          # AI 开发过程完整记录
├─ public/
│  └─ favicon.svg
└─ src/
   ├─ main.ts                     # 应用入口：挂载 router、引入 windi.css 与全局样式
   ├─ App.vue                     # 根组件（承载路由出口）
   ├─ env.d.ts                    # 环境变量与 .vue 类型声明
   ├─ config/
   │  └─ env.ts                   # 统一读取/解析 import.meta.env
   ├─ types/
   │  └─ index.ts                 # 会话、消息、请求体等类型定义
   ├─ utils/
   │  ├─ index.ts                 # id 生成、时间格式化
   │  └─ markdown.ts              # marked 解析 + dompurify 净化 + echarts 分段
   ├─ store/
   │  └─ chat.ts                  # 会话状态（reactive）+ localStorage 持久化
   ├─ api/
   │  ├─ sse.ts                   # 基于 @microsoft/fetch-event-source 的流式封装（超时/终止/错误）
   │  └─ mock.ts                  # 本地 Mock SSE（自定义 fetch + ReadableStream）
   ├─ composables/
   │  └─ useChat.ts               # 发送/终止/重试/流式累积编排
   ├─ router/
   │  └─ index.ts                 # 路由：会话列表页 / 对话页
   ├─ components/
   │  ├─ AppSidebar.vue           # 会话侧边栏（列表/新建/删除，PC 内联 + 移动端抽屉复用）
   │  ├─ ChatInput.vue            # 输入框（多行、Enter 发送、终止生成、空输入禁发）
   │  ├─ MessageItem.vue          # 单条消息（用户/AI 差异化样式、错误与重试）
   │  ├─ MarkdownRenderer.vue     # 内容分段渲染（Markdown / 图表）
   │  └─ EchartsBlock.vue         # ECharts 图表渲染入口
   ├─ views/
   │  ├─ SessionListView.vue      # 会话列表页
   │  └─ ChatView.vue             # AI 会话页（自动滚动、响应式布局）
   └─ styles/
      └─ main.css                 # 全局基础样式 + Markdown 富文本样式 + 流式光标
```

---

## 七、功能对照

**会话列表页**

- ✅ 展示每条会话主题与创建 / 最后更新时间，数据持久化到 localStorage，刷新不丢失
- ✅ 新建会话入口：生成空白会话并跳转对话页
- ✅ 点击已有会话直接进入对应历史对话
- ✅ 支持删除会话

**AI 会话页**

- ✅ 进入自动加载当前会话全部历史消息，用户 / AI 消息差异化样式
- ✅ 流式逐段渲染，不等接口完整返回；新消息平滑滚动到底部
- ✅ 「终止生成」按钮，输出中可随时中断当前 SSE 请求
- ✅ 网络异常 / 接口报错 / 超时给出错误提示与重试按钮，点击重发上一次提问
- ✅ 空输入禁止发送；Enter 发送、Shift+Enter 换行；中文输入法组合态不误发

**响应式**

- ✅ WindiCSS 响应式前缀 + 弹性布局，适配移动端 H5 与 PC 端
- ✅ 窄屏下侧边会话栏折叠进抽屉

---

## 八、AI 开发过程记录

本项目使用 AI 编程助手完成，按交付要求保留完整开发过程记录，详见 [`AI_DEVELOPMENT_LOG.md`](./AI_DEVELOPMENT_LOG.md)（含需求解读、技术选型决策、实现时间线、环境安装踩坑、验证结果、以及「终止生成」Bug 的根因与修复过程）。
