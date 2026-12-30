/**
 * 统一的环境变量读取入口。
 * 业务代码不要直接读 import.meta.env，而是从这里拿已经解析好的配置，
 * 方便集中管理与类型收敛。
 */
export interface AppConfig {
  /** 是否启用本地 Mock SSE */
  useMock: boolean;
  /** 接口基础地址 */
  apiBaseUrl: string;
  /** 请求超时时间（毫秒） */
  apiTimeout: number;
  /** 对话接口完整地址 */
  chatUrl: string;
  /** 应用标题 */
  appTitle: string;
}

const raw = import.meta.env;

export const appConfig: AppConfig = {
  // 环境变量读取到的都是字符串，这里统一转成布尔 / 数字
  useMock: String(raw.VITE_USE_MOCK).toLowerCase() === "true",
  apiBaseUrl: raw.VITE_API_BASE_URL ?? "/api",
  apiTimeout: Number(raw.VITE_API_TIMEOUT ?? 60000),
  chatUrl: `${raw.VITE_API_BASE_URL ?? "/api"}${raw.VITE_CHAT_PATH ?? "/chat/completions"}`,
  appTitle: raw.VITE_APP_TITLE ?? "AI 对话助手",
};
