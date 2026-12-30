import type { ChatRequestBody } from "@/types";

/**
 * 本地 Mock SSE。
 *
 * 关键点：Mock 不另起一套逻辑，而是返回一个「自定义 fetch」，
 * 它构造一个 ReadableStream，按 SSE 规范逐段下发 `data: {...}\n\n`，
 * 事件格式与真实后端（OpenAI / 火山方舟风格）完全一致。
 * 因此 @microsoft/fetch-event-source 的解析链路、业务层回调都无需改动，
 * 只要把 VITE_USE_MOCK 改为 false 就能无缝切到真实接口。
 */

/** 演示用回答：包含 Markdown 语法与一个 echarts 代码块（用于验证图表渲染入口） */
const MOCK_ANSWER = `你好！我是本地 **Mock** 的 AI 助手，当前正在以 *流式* 方式逐段返回内容。

下面是一段演示，用来验证 Markdown 渲染能力：

1. 支持有序列表
2. 支持行内代码 \`const a = 1\`
3. 支持引用与分割线

> 这是一段引用文字，用于展示样式。

---

我还能返回图表配置，前端会直接用 ECharts 出图：

\`\`\`echarts
{
  "title": { "text": "近 7 日访问量" },
  "tooltip": {},
  "xAxis": { "data": ["周一","周二","周三","周四","周五","周六","周日"] },
  "yAxis": {},
  "series": [{ "name": "访问量", "type": "bar", "data": [820, 932, 901, 1034, 1290, 1330, 1520] }]
}
\`\`\`

以上就是本次 Mock 回复的全部内容，切换到真实接口后此处会由后端模型生成。`;

/** 简易休眠 */
function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** 把整段文本切成小块，模拟「逐字/逐段」下发 */
function splitToChunks(text: string): string[] {
  const chunks: string[] = [];
  let i = 0;
  while (i < text.length) {
    // 每段 1~4 个字符，制造自然的流式节奏；遇到换行时单独成段
    const char = text[i];
    if (char === "\n") {
      chunks.push("\n");
      i += 1;
      continue;
    }
    const size = 1 + Math.floor(Math.random() * 4);
    chunks.push(text.slice(i, i + size));
    i += size;
  }
  return chunks;
}

/** 从请求体里取出最后一条用户消息，用于触发特殊 Mock 场景 */
function lastUserContent(init?: RequestInit): string {
  try {
    const body = JSON.parse(String(init?.body ?? "{}")) as ChatRequestBody;
    const lastUser = [...(body.messages ?? [])]
      .reverse()
      .find((m) => m.role === "user");
    return lastUser?.content ?? "";
  } catch {
    return "";
  }
}

/**
 * 创建 Mock 版 fetch。签名与全局 fetch 兼容，可直接传给 fetchEventSource 的 `fetch` 选项。
 */
export function createMockFetch(): typeof fetch {
  const mockFetch = (
    _input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const userText = lastUserContent(init);

    // 特殊场景：消息里包含「错误 / error / 报错」时，模拟后端 500，用于验证错误提示与重试
    if (/错误|报错|error/i.test(userText)) {
      return Promise.resolve(
        new Response(JSON.stringify({ message: "Mock 服务器内部错误" }), {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }),
      );
    }

    // 特殊场景：包含「超时 / timeout」时，长时间不下发数据，用于验证超时中断
    const shouldTimeout = /超时|timeout/i.test(userText);

    const encoder = new TextEncoder();
    const chunks = splitToChunks(MOCK_ANSWER);
    let index = 0;
    // closed 标记：确保 controller.close() 只调用一次，且关闭后不再 enqueue
    let closed = false;
    // fetch-event-source 会把内部请求控制器的 signal 透传给 fetch，
    // 真实 fetch 靠它取消响应体流；Mock 必须同样监听，才能实现「终止生成」。
    const signal = init?.signal ?? null;

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const close = () => {
          if (closed) return;
          closed = true;
          try {
            controller.close();
          } catch {
            // 流可能已被关闭，忽略
          }
        };
        if (signal?.aborted) close();
        else signal?.addEventListener("abort", close, { once: true });
      },
      async pull(controller) {
        // 已中断则停止产出，读取端会随之结束
        if (closed || signal?.aborted) {
          if (!closed) {
            closed = true;
            try {
              controller.close();
            } catch {
              // ignore
            }
          }
          return;
        }
        if (shouldTimeout) {
          // 一直挂起，不产出数据，直到外部超时中断
          await sleep(5000);
          return;
        }
        if (index >= chunks.length) {
          // 与真实 SSE 一致：以 [DONE] 结束
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          closed = true;
          controller.close();
          return;
        }
        const piece = chunks[index++];
        // 事件负载结构与真实接口保持一致：choices[0].delta.content
        const payload = { choices: [{ delta: { content: piece } }] };
        if (closed) return;
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(payload)}\n\n`),
        );
        // 每段之间的间隔，模拟网络逐字下发
        await sleep(40);
      },
    });

    return Promise.resolve(
      new Response(stream, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      }),
    );
  };
  return mockFetch as typeof fetch;
}
