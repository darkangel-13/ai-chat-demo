<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import AppSidebar from "@/components/AppSidebar.vue";
import ChatInput from "@/components/ChatInput.vue";
import MessageItem from "@/components/MessageItem.vue";
import { useChat } from "@/composables/useChat";
import { appConfig } from "@/config/env";
import { getConversation, setActive } from "@/store/chat";

/**
 * AI 会话页。
 * - 进入即加载当前会话全部历史消息（数据来自持久化 store）；
 * - 流式逐段渲染 + 新消息平滑滚动到底部；
 * - 生成中可「终止」，出错/终止可「重试」；
 * - 响应式：PC 内联侧栏，移动端侧栏折叠进抽屉。
 */
const route = useRoute();
const router = useRouter();
const { sending, send, retry, stop } = useChat();

const convId = computed(() => route.params.id as string);
const conv = computed(() => getConversation(convId.value));
const messages = computed(() => conv.value?.messages ?? []);

// 移动端抽屉开关
const drawerVisible = ref(false);
// 消息滚动容器
const scrollEl = ref<HTMLElement>();

/** 滚动到底部；load 时用 auto，流式时用 smooth */
function scrollToBottom(behavior: ScrollBehavior = "smooth") {
  nextTick(() => {
    const el = scrollEl.value;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior });
  });
}

// 校验会话是否存在并激活；不存在则回列表页
watch(
  convId,
  (id) => {
    if (!id || !getConversation(id)) {
      router.replace({ name: "sessions" });
      return;
    }
    setActive(id);
    // 切换会话时立即定位到底部（加载历史）
    scrollToBottom("auto");
  },
  { immediate: true },
);

// 消息数量变化（新增消息）-> 滚动到底
watch(
  () => messages.value.length,
  () => scrollToBottom("smooth"),
);
// 流式内容增长 -> 跟随滚动
watch(
  () => messages.value[messages.value.length - 1]?.content,
  () => {
    if (sending.value) scrollToBottom("smooth");
  },
);

function onSend(text: string) {
  send(convId.value, text);
}
function onRetry(messageId: string) {
  retry(convId.value, messageId);
}
function backToList() {
  router.push({ name: "sessions" });
}

// 离开页面时终止进行中的流，避免后台继续写入
onBeforeUnmount(() => stop());
</script>

<template>
  <div class="flex h-full">
    <!-- PC 端内联侧栏（>= md 显示） -->
    <aside class="hidden w-72 shrink-0 border-r border-gray-200 md:block">
      <AppSidebar />
    </aside>

    <!-- 移动端抽屉侧栏 -->
    <el-drawer
      v-model="drawerVisible"
      direction="ltr"
      size="78%"
      :with-header="false"
      class="md:hidden"
    >
      <AppSidebar @select="drawerVisible = false" />
    </el-drawer>

    <!-- 主区域 -->
    <section class="flex min-w-0 flex-1 flex-col">
      <!-- 头部 -->
      <header
        class="flex items-center gap-2 border-b border-gray-200 bg-white px-3 py-3 sm:px-4"
      >
        <!-- 移动端：打开抽屉 -->
        <button
          class="btn-ghost md:hidden"
          title="会话列表"
          @click="drawerVisible = true"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M3 6h18M3 12h18M3 18h18" />
          </svg>
        </button>
        <!-- 移动端：返回列表页 -->
        <button class="btn-ghost md:hidden" title="返回" @click="backToList">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        <div class="min-w-0 flex-1">
          <h1 class="truncate text-base font-semibold text-gray-800">
            {{ conv?.title || "对话" }}
          </h1>
          <p class="text-xs text-gray-400">
            {{ appConfig.useMock ? "Mock 流式演示" : "真实接口" }}
            <span v-if="sending" class="ml-1 text-brand">· 正在生成…</span>
          </p>
        </div>

        <!-- PC 端：返回列表 -->
        <el-button
          class="hidden md:inline-flex"
          size="small"
          text
          @click="backToList"
        >
          全部会话
        </el-button>
      </header>

      <!-- 消息区 -->
      <div ref="scrollEl" class="flex-1 overflow-y-auto px-3 py-4 sm:px-6">
        <div class="mx-auto flex max-w-chat flex-col gap-4 sm:gap-5">
          <!-- 空会话引导 -->
          <div
            v-if="messages.length === 0"
            class="flex-center mt-16 flex-col gap-3 text-center"
          >
            <div
              class="flex-center h-14 w-14 rounded-2xl bg-brand text-2xl font-bold text-white"
            >
              AI
            </div>
            <p class="text-gray-500">开始你的第一个提问吧</p>
            <p class="max-w-sm text-xs text-gray-400">
              提示：Mock
              模式下发送含「错误」的消息可演示失败重试，含「超时」可演示超时中断。
            </p>
          </div>

          <MessageItem
            v-for="msg in messages"
            :key="msg.id"
            :message="msg"
            @retry="onRetry(msg.id)"
          />
        </div>
      </div>

      <!-- 输入区 -->
      <ChatInput :sending="sending" @send="onSend" @stop="stop" />
    </section>
  </div>
</template>
