import { fetchEventSource } from "@microsoft/fetch-event-source";
import { appConfig } from "@/config/env";
import { createMockFetch } from "./mock";
import type { ChatRequestBody } from "@/types";

/** 流式回调集合 */
export interface StreamCallbacks {
  /** 每收到一段增量文本时触发（逐段渲染，不等完整返回） */
  onDelta: (text: string) => void;
  /** 正常结束（收到 [DONE] 或流关闭） */
  onDone?: () => void;
  /** 用户主动终止 */
  onAbort?: () => void;
  /** 网络异常 / 接口报错 / 超时 */
  onError?: (err: Error) => void;
}

/** 对外暴露的控制器：可中途终止 */
export interface StreamHandle {
  abort: () => void;
}

type AbortReason = "user" | "timeout" | null;

/**
 * 发起一次流式对话请求。
 *
 * - 真实模式：使用 window.fetch 请求 appConfig.chatUrl。
 * - Mock 模式（VITE_USE_MOCK=true）：注入本地构造的 fetch，事件格式与真实 SSE 一致，
 *   因此解析逻辑、回调完全共用，切换到真实接口时业务层零改动。
 *
 * 切换真实接口方法：把 .env.* 里的 VITE_USE_MOCK 改为 false，
 * 并把 VITE_API_BASE_URL 换成真实后端地址即可。
 */
export function streamChat(
  body: ChatRequestBody,
  callbacks: StreamCallbacks,
): StreamHandle {
  const controller = new AbortController();
  let abortReason: AbortReason = null;
  let completed = false;
  // 已停止（完成/中断/超时）后，忽略任何后续到达的增量，防止内容继续追加
  let stopped = false;

  // 超时保护：到时自动中断，并在回调里作为错误上报
  const timer = window.setTimeout(() => {
    if (!completed) {
      abortReason = "timeout";
      stopped = true;
      controller.abort();
    }
  }, appConfig.apiTimeout);

  const finish = () => window.clearTimeout(timer);

  fetchEventSource(appConfig.chatUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify(body),
    signal: controller.signal,
    // 页面切到后台也保持连接，避免移动端/切标签页时中断
    openWhenHidden: true,
    // Mock 模式注入自定义 fetch；真实模式省略即用 window.fetch
    ...(appConfig.useMock ? { fetch: createMockFetch() } : {}),

    onopen: async (response) => {
      const contentType = response.headers.get("content-type") ?? "";
      if (response.ok && contentType.includes("text/event-stream")) {
        return;
      }
      // 非流式响应或错误状态码：抛错以进入统一错误处理（并阻止内部重试）
      throw new Error(`接口请求失败（HTTP ${response.status}）`);
    },

    onmessage: (ev) => {
      // 已停止（中断/超时/完成）后到达的帧一律忽略
      if (stopped) return;
      // 结束标记，与真实 SSE 一致
      if (ev.data === "[DONE]") {
        completed = true;
        stopped = true;
        return;
      }
      try {
        const json = JSON.parse(ev.data);
        // 兼容流式增量（delta）与整段（message）两种结构
        const delta: string =
          json?.choices?.[0]?.delta?.content ??
          json?.choices?.[0]?.message?.content ??
          "";
        if (delta) callbacks.onDelta(delta);
      } catch {
        // 忽略心跳、注释等非 JSON 数据帧
      }
    },

    onclose: () => {
      // 流正常关闭
      completed = true;
      stopped = true;
    },

    onerror: (err) => {
      // 抛出以停止 fetch-event-source 的内部自动重试，改由 UI 的「重试」按钮手动重发
      throw err instanceof Error ? err : new Error(String(err));
    },
  })
    .then(() => {
      // 正常结束或外部中断都会 resolve 到这里
      finish();
      if (abortReason === "timeout") {
        callbacks.onError?.(new Error("请求超时，请点击重试"));
        return;
      }
      if (abortReason === "user") {
        callbacks.onAbort?.();
        return;
      }
      callbacks.onDone?.();
    })
    .catch((err: unknown) => {
      // 网络错误 / onopen 抛错 / onerror 抛错会进入这里
      finish();
      if (abortReason === "timeout") {
        callbacks.onError?.(new Error("请求超时，请点击重试"));
        return;
      }
      if (abortReason === "user") {
        callbacks.onAbort?.();
        return;
      }
      callbacks.onError?.(err instanceof Error ? err : new Error(String(err)));
    });

  return {
    abort: () => {
      if (completed) return;
      abortReason = "user";
      // 先置 stopped，确保中断后即便有残留帧到达也不再更新 UI
      stopped = true;
      controller.abort();
    },
  };
}
