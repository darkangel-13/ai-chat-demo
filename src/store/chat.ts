import { reactive, watch } from "vue";
import type { ChatMessage, Conversation, MessageStatus, Role } from "@/types";
import { uid } from "@/utils";

/** localStorage 持久化 key */
const STORAGE_KEY = "ai-chat-demo:conversations";
const ACTIVE_KEY = "ai-chat-demo:active-id";

interface ChatState {
  conversations: Conversation[];
  /** 当前激活的会话 id */
  activeId: string | null;
}

/** 从 localStorage 读取会话，做基本容错 */
function loadFromStorage(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // 兜底修复历史数据里缺失的字段，避免旧数据结构导致渲染异常
    return parsed.map((c: Conversation) => ({
      ...c,
      messages: (c.messages ?? []).map((m: ChatMessage) => ({
        ...m,
        // 刷新后不应残留 streaming 状态，统一收敛为 done
        status: m.status === "streaming" ? "done" : (m.status ?? "done"),
      })),
    }));
  } catch (err) {
    console.warn("[chat-store] 读取本地会话失败，已重置", err);
    return [];
  }
}

export const chatState = reactive<ChatState>({
  conversations: loadFromStorage(),
  activeId: localStorage.getItem(ACTIVE_KEY),
});

// 深度监听，任何变化都写回 localStorage，保证刷新不丢失
watch(
  () => chatState.conversations,
  (val) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(val));
  },
  { deep: true },
);

watch(
  () => chatState.activeId,
  (val) => {
    if (val) localStorage.setItem(ACTIVE_KEY, val);
    else localStorage.removeItem(ACTIVE_KEY);
  },
);

/** 列表按最后更新时间倒序 */
export function sortedConversations(): Conversation[] {
  return [...chatState.conversations].sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getConversation(
  id: string | null | undefined,
): Conversation | undefined {
  if (!id) return undefined;
  return chatState.conversations.find((c) => c.id === id);
}

/** 新建空白会话并设为激活，返回会话对象 */
export function createConversation(title = "新的会话"): Conversation {
  const now = Date.now();
  const conv: Conversation = {
    id: uid("conv_"),
    title,
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
  chatState.conversations.push(conv);
  chatState.activeId = conv.id;
  return conv;
}

export function setActive(id: string) {
  chatState.activeId = id;
}

export function removeConversation(id: string) {
  const idx = chatState.conversations.findIndex((c) => c.id === id);
  if (idx > -1) chatState.conversations.splice(idx, 1);
  if (chatState.activeId === id) {
    chatState.activeId = chatState.conversations[0]?.id ?? null;
  }
}

export function renameConversation(id: string, title: string) {
  const conv = getConversation(id);
  if (conv) {
    conv.title = title;
    conv.updatedAt = Date.now();
  }
}

/** 追加一条消息，返回该消息引用（便于流式更新） */
export function addMessage(
  convId: string,
  role: Role,
  content = "",
  status: MessageStatus = "done",
): ChatMessage | null {
  const conv = getConversation(convId);
  if (!conv) return null;
  const msg: ChatMessage = {
    id: uid("msg_"),
    role,
    content,
    createdAt: Date.now(),
    status,
  };
  conv.messages.push(msg);
  touchConversation(convId);
  // 首条用户消息作为会话主题
  if (role === "user" && conv.title === "新的会话" && content.trim()) {
    conv.title = content.trim().slice(0, 20);
  }
  return msg;
}

/** 更新指定消息（流式追加内容 / 改状态 / 记录错误） */
export function updateMessage(
  convId: string,
  msgId: string,
  patch: Partial<ChatMessage>,
) {
  const conv = getConversation(convId);
  if (!conv) return;
  const msg = conv.messages.find((m) => m.id === msgId);
  if (!msg) return;
  Object.assign(msg, patch);
  touchConversation(convId);
}

/** 删除消息（例如重试前移除失败的助手消息） */
export function removeMessage(convId: string, msgId: string) {
  const conv = getConversation(convId);
  if (!conv) return;
  const idx = conv.messages.findIndex((m) => m.id === msgId);
  if (idx > -1) conv.messages.splice(idx, 1);
}

function touchConversation(convId: string) {
  const conv = getConversation(convId);
  if (conv) conv.updatedAt = Date.now();
}

/** 清空全部数据（调试用） */
export function clearAll() {
  chatState.conversations = [];
  chatState.activeId = null;
}
