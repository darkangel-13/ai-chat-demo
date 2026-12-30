<script setup lang="ts">
import type { ChatMessage } from "@/types";
import MarkdownRenderer from "./MarkdownRenderer.vue";

/**
 * 单条消息展示。
 * - 用户消息：右对齐、品牌色气泡、纯文本（保留换行）
 * - AI 消息：左对齐、浅色气泡、Markdown/图表渲染，生成中显示闪烁光标
 * - AI 出错/被终止：展示提示与「重试」按钮
 */
defineProps<{ message: ChatMessage }>();
const emit = defineEmits<{ (e: "retry"): void }>();
</script>

<template>
  <div
    class="flex w-full gap-2 sm:gap-3"
    :class="message.role === 'user' ? 'flex-row-reverse' : 'flex-row'"
  >
    <!-- 头像 -->
    <div
      class="flex-center h-8 w-8 shrink-0 rounded-full text-sm font-bold text-white select-none"
      :class="message.role === 'user' ? 'bg-brand' : 'bg-emerald-500'"
    >
      {{ message.role === "user" ? "我" : "AI" }}
    </div>

    <!-- 气泡 -->
    <div
      class="flex min-w-0 max-w-[85%] flex-col sm:max-w-[75%]"
      :class="message.role === 'user' ? 'items-end' : 'items-start'"
    >
      <div
        class="rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed shadow-sm"
        :class="
          message.role === 'user'
            ? 'rounded-tr-sm bg-brand text-white'
            : 'rounded-tl-sm border border-gray-100 bg-white text-gray-800'
        "
      >
        <!-- 用户消息：纯文本保留换行 -->
        <div
          v-if="message.role === 'user'"
          class="whitespace-pre-wrap break-words"
        >
          {{ message.content }}
        </div>

        <!-- AI 消息：Markdown + 图表 -->
        <div v-else class="min-w-0">
          <MarkdownRenderer :content="message.content" />
          <!-- 生成中且暂无内容时的占位 -->
          <span
            v-if="message.status === 'streaming'"
            class="streaming-cursor"
          ></span>
        </div>
      </div>

      <!-- 状态提示区（仅 AI 消息） -->
      <div
        v-if="
          message.role === 'assistant' &&
          (message.status === 'error' || message.status === 'aborted')
        "
        class="mt-1.5 flex items-center gap-2 text-xs"
      >
        <span v-if="message.status === 'error'" class="text-red-500">
          ⚠ {{ message.error || "生成失败" }}
        </span>
        <span v-else class="text-gray-400">已终止生成</span>
        <el-button size="small" text type="primary" @click="emit('retry')"
          >重试</el-button
        >
      </div>
    </div>
  </div>
</template>
