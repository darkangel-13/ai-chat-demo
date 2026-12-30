import { ref } from "vue";
import { streamChat, type StreamHandle } from "@/api/sse";
import {
  addMessage,
  getConversation,
  removeMessage,
  updateMessage,
} from "@/store/chat";
import type { Role } from "@/types";

/**
 * 对话流式交互编排。
 * 负责：发送用户消息 -> 追加助手占位 -> 流式累积 -> 结束/中断/错误状态收敛，以及失败重试。
 * 同一时刻只维护一个进行中的流。
 */
export function useChat() {
  /** 是否有正在生成的回复 */
  const sending = ref(false);
  let handle: StreamHandle | null = null;

  function reset() {
    sending.value = false;
    handle = null;
  }

  /** 追加助手占位消息并启动流式请求 */
  function beginAssistantTurn(convId: string) {
    const conv = getConversation(convId);
    if (!conv) return;

    // 组装请求上下文：仅带上已完成的消息（过滤掉流式/错误/中断的残缺消息）
    const messages = conv.messages
      .filter((m) => m.status === "done")
      .map((m) => ({ role: m.role as Role, content: m.content }));

    const assistant = addMessage(convId, "assistant", "", "streaming");
    if (!assistant) return;

    sending.value = true;
    let buffer = "";

    handle = streamChat(
      { stream: true, messages },
      {
        onDelta(delta) {
          buffer += delta;
          // 逐段写回，触发响应式渲染，实现流式效果
          updateMessage(convId, assistant.id, { content: buffer });
        },
        onDone() {
          updateMessage(convId, assistant.id, { status: "done" });
          reset();
        },
        onAbort() {
          // 用户主动终止：保留已生成内容，标记为 aborted
          updateMessage(convId, assistant.id, { status: "aborted" });
          reset();
        },
        onError(err) {
          updateMessage(convId, assistant.id, {
            status: "error",
            error: err.message,
          });
          reset();
        },
      },
    );
  }

  /** 发送一条新的用户消息 */
  function send(convId: string, text: string) {
    const content = text.trim();
    if (!content || sending.value) return;
    addMessage(convId, "user", content, "done");
    beginAssistantTurn(convId);
  }

  /** 重试：移除失败/中断的助手消息后，用相同上下文重新发起 */
  function retry(convId: string, messageId: string) {
    if (sending.value) return;
    removeMessage(convId, messageId);
    beginAssistantTurn(convId);
  }

  /** 终止当前生成 */
  function stop() {
    handle?.abort();
  }

  return { sending, send, retry, stop };
}
