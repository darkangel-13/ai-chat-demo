/// <reference types="vite/client" />
/// <reference types="vite-plugin-windicss/client" />

interface ImportMetaEnv {
  /** 是否启用本地 Mock SSE，字符串 'true' / 'false' */
  readonly VITE_USE_MOCK: string;
  /** 接口基础地址 */
  readonly VITE_API_BASE_URL: string;
  /** 请求超时时间（毫秒） */
  readonly VITE_API_TIMEOUT: string;
  /** SSE 对话接口路径 */
  readonly VITE_CHAT_PATH: string;
  /** 应用标题 */
  readonly VITE_APP_TITLE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module "*.vue" {
  import type { DefineComponent } from "vue";
  const component: DefineComponent<{}, {}, any>;
  export default component;
}
