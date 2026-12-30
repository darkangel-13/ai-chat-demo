<script setup lang="ts">
import { computed } from "vue";
import { parseSegments } from "@/utils/markdown";
import EchartsBlock from "./EchartsBlock.vue";

/**
 * 内容渲染器：把 AI 返回的原始文本按分段渲染。
 * - 普通文本 -> marked 解析为 Markdown（已做 XSS 净化）
 * - 闭合的 ```echarts 代码块 -> EchartsBlock 直接出图
 */
const props = defineProps<{ content: string }>();

const segments = computed(() => parseSegments(props.content));
</script>

<template>
  <div class="min-w-0">
    <template v-for="(seg, i) in segments" :key="i">
      <div
        v-if="seg.type === 'markdown'"
        class="markdown-body"
        v-html="seg.html"
      ></div>
      <EchartsBlock v-else :option="seg.option" />
    </template>
  </div>
</template>
