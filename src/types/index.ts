/** 消息角色 */
export type Role = "user" | "assistant";

/** 消息状态：用于流式渲染 / 错误重试等 UI 判断 */
export type MessageStatus = "streaming" | "done" | "error" | "aborted";

/** 单条消息 */
export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
  /** 助手消息的生成状态；用户消息固定为 done */
  status: MessageStatus;
  /** 出错时的错误信息，用于展示与重试 */
  error?: string;
}

/** 一次会话（对话） */
export interface Conversation {
  id: string;
  /** 会话主题：默认取首条用户消息，可后续覆盖 */
  title: string;
  createdAt: number;
  /** 最后更新时间：用于列表排序 */
  updatedAt: number;
  messages: ChatMessage[];
}

/** 发送给后端的对话请求体（兼容 OpenAI / 火山方舟风格） */
export interface ChatRequestBody {
  model?: string;
  stream: boolean;
  messages: Array<{ role: Role; content: string }>;
}
