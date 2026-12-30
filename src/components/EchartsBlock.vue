<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import * as echarts from "echarts";

/**
 * ECharts 图表渲染入口。
 * AI 返回 ```echarts { ...option } ``` 代码块时，MarkdownRenderer 会把解析出的 option 传进来直接出图。
 */
const props = defineProps<{ option: Record<string, unknown> }>();

const el = ref<HTMLDivElement>();
// 图表实例无需深层响应式，用 shallowRef 避免性能损耗
const chart = shallowRef<echarts.ECharts>();

function render() {
  if (!el.value) return;
  if (!chart.value) chart.value = echarts.init(el.value);
  // notMerge=true：配置整体替换，避免流式更新时残留旧系列
  chart.value.setOption(props.option, true);
}

function resize() {
  chart.value?.resize();
}

onMounted(() => {
  render();
  window.addEventListener("resize", resize);
});

watch(() => props.option, render, { deep: true });

onBeforeUnmount(() => {
  window.removeEventListener("resize", resize);
  chart.value?.dispose();
});
</script>

<template>
  <div ref="el" class="my-2 h-64 w-full sm:h-80"></div>
</template>
