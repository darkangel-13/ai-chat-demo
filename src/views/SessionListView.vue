<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { appConfig } from "@/config/env";
import {
  createConversation,
  setActive,
  sortedConversations,
} from "@/store/chat";
import { formatListTime, formatTime } from "@/utils";

/**
 * 会话列表页（应用入口）。
 * - 展示每条会话的主题、创建时间与最后更新时间；
 * - 新建会话：生成空白会话并跳转对话页；
 * - 点击已有会话：直接进入对应历史对话。
 */
const router = useRouter();
const list = computed(() => sortedConversations());

function newChat() {
  const conv = createConversation();
  router.push({ name: "chat", params: { id: conv.id } });
}

function open(id: string) {
  setActive(id);
  router.push({ name: "chat", params: { id } });
}
</script>

<template>
  <div class="flex h-full flex-col">
    <!-- 顶部栏 -->
    <header class="flex-center border-b border-gray-200 bg-white px-4 py-4">
      <div class="flex w-full max-w-3xl items-center justify-between">
        <div class="flex items-center gap-2">
          <div
            class="flex-center h-9 w-9 rounded-xl bg-brand text-lg font-bold text-white"
          >
            AI
          </div>
          <div>
            <h1 class="text-lg font-semibold leading-tight text-gray-800">
              {{ appConfig.appTitle }}
            </h1>
            <p class="text-xs text-gray-400">
              {{
                appConfig.useMock
                  ? "Mock 模式 · 本地流式演示"
                  : "已连接真实接口"
              }}
            </p>
          </div>
        </div>
        <el-button type="primary" round @click="newChat">+ 新建会话</el-button>
      </div>
    </header>

    <!-- 列表区 -->
    <main class="flex-1 overflow-y-auto px-4 py-5">
      <div class="mx-auto w-full max-w-3xl">
        <el-empty
          v-if="list.length === 0"
          description="还没有会话，点击右上角新建一个吧"
        />
        <div v-else class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div
            v-for="conv in list"
            :key="conv.id"
            class="cursor-pointer rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand hover:shadow-md"
            @click="open(conv.id)"
          >
            <div class="flex items-start justify-between gap-2">
              <h2
                class="line-clamp-2 flex-1 text-[15px] font-medium text-gray-800"
              >
                {{ conv.title }}
              </h2>
              <span
                class="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500"
              >
                {{ conv.messages.length }} 条
              </span>
            </div>
            <div class="mt-3 flex flex-col gap-1 text-xs text-gray-400">
              <span>创建：{{ formatTime(conv.createdAt) }}</span>
              <span>更新：{{ formatListTime(conv.updatedAt) }}</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>
