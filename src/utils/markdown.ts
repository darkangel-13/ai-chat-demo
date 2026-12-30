import { marked } from "marked";
import DOMPurify from "dompurify";

/** 渲染分段：Markdown 文本段 或 ECharts 图表段 */
export type Segment =
  | { type: "markdown"; html: string }
  | { type: "chart"; option: Record<string, unknown>; raw: string };

marked.setOptions({
  gfm: true,
  breaks: true, // 单换行也渲染为 <br>，更贴近聊天场景
});

/** 把 Markdown 文本转成安全 HTML */
export function renderMarkdown(text: string): string {
  const html = marked.parse(text, { async: false }) as string;
  // 净化，防止 XSS
  return DOMPurify.sanitize(html);
}

/**
 * 把整段 AI 内容拆成「Markdown 文本」与「图表」两类分段。
 * 仅当 ```echarts 代码块**闭合**时才解析为图表，
 * 这样流式输出过程中未闭合的 JSON 不会被误渲染。
 */
export function parseSegments(content: string): Segment[] {
  const segments: Segment[] = [];
  const re = /```echarts[^\n]*\n([\s\S]*?)```/g;
  let last = 0;
  let match: RegExpExecArray | null;

  while ((match = re.exec(content)) !== null) {
    if (match.index > last) {
      segments.push({
        type: "markdown",
        html: renderMarkdown(content.slice(last, match.index)),
      });
    }
    const raw = match[1].trim();
    try {
      const option = JSON.parse(raw) as Record<string, unknown>;
      segments.push({ type: "chart", option, raw });
    } catch {
      // JSON 不完整/非法时，退回按普通代码块展示，避免整段渲染失败
      segments.push({ type: "markdown", html: renderMarkdown(match[0]) });
    }
    last = match.index + match[0].length;
  }

  if (last < content.length) {
    segments.push({
      type: "markdown",
      html: renderMarkdown(content.slice(last)),
    });
  }
  return segments;
}
