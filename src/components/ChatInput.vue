<script setup lang="ts">
import { nextTick, ref, watch } from "vue";

/**
 * 聊天输入框。
 * 边界处理：
 * - 空输入（含纯空格）禁止发送；
 * - Enter 发送、Shift+Enter 换行；
 * - 中文输入法组合态（composition）下 Enter 不触发发送；
 * - 生成中禁用发送、改为「终止生成」。
 */
const props = defineProps<{ sending: boolean }>();
const emit = defineEmits<{
  (e: "send", text: string): void;
  (e: "stop"): void;
}>();

const text = ref("");
const ta = ref<HTMLTextAreaElement>();
const composing = ref(false);

/** 自适应高度（最多约 160px 后出现滚动条） */
function autoResize() {
  const el = ta.value;
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
}
watch(text, () => nextTick(autoResize));

function submit() {
  const val = text.value.trim();
  if (!val || props.sending) return;
  emit("send", val);
  text.value = "";
  nextTick(autoResize);
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === "Enter" && !e.shiftKey && !composing.value) {
    e.preventDefault();
    submit();
  }
}
</script>

<template>
  <div class="border-t border-gray-200 bg-white px-3 py-2.5 sm:px-4">
    <div
      class="mx-auto flex max-w-chat items-end gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 focus-within:border-brand focus-within:bg-white"
    >
      <textarea
        ref="ta"
        v-model="text"
        rows="1"
        placeholder="输入消息，Enter 发送 / Shift+Enter 换行"
        class="max-h-40 flex-1 resize-none bg-transparent text-[15px] leading-6 text-gray-800 outline-none placeholder:text-gray-400"
        @keydown="onKeydown"
        @compositionstart="composing = true"
        @compositionend="composing = false"
      ></textarea>

      <!-- 生成中：终止；否则：发送 -->
      <el-button
        v-if="sending"
        type="danger"
        round
        size="small"
        class="shrink-0"
        @click="emit('stop')"
      >
        终止生成
      </el-button>
      <el-button
        v-else
        type="primary"
        round
        size="small"
        class="shrink-0"
        :disabled="!text.trim()"
        @click="submit"
      >
        发送
      </el-button>
    </div>
  </div>
</template>
