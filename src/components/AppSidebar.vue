<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  chatState,
  createConversation,
  removeConversation,
  setActive,
  sortedConversations,
} from "@/store/chat";
import { formatListTime } from "@/utils";

/**
 * 会话侧边栏：展示会话主题与创建/最后更新时间，支持新建、进入、删除。
 * PC 端内联显示，移动端放入抽屉；选择会话后 emit('select') 供外层关闭抽屉。
 */
const emit = defineEmits<{ (e: "select"): void }>();

const router = useRouter();
const route = useRoute();

const list = computed(() => sortedConversations());
const activeId = computed(() => chatState.activeId);

function newChat() {
  const conv = createConversation();
  router.push({ name: "chat", params: { id: conv.id } });
  emit("select");
}

function open(id: string) {
  setActive(id);
  if (route.params.id !== id) {
    router.push({ name: "chat", params: { id } });
  }
  emit("select");
}

function onDelete(id: string) {
  removeConversation(id);
  // 删除的正是当前会话时，跳转到剩余的第一个会话或回列表页
  if (route.params.id === id) {
    const next = sortedConversations()[0];
    if (next) router.replace({ name: "chat", params: { id: next.id } });
    else router.replace({ name: "sessions" });
  }
}
</script>

<template>
  <div class="flex h-full flex-col bg-white">
    <!-- 头部：标题 + 新建 -->
    <div
      class="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-3"
    >
      <span class="text-base font-semibold text-gray-800">会话</span>
      <el-button type="primary" size="small" round @click="newChat"
        >+ 新建会话</el-button
      >
    </div>

    <!-- 列表 -->
    <div class="flex-1 overflow-y-auto px-2 py-2">
      <el-empty
        v-if="list.length === 0"
        description="暂无会话，点击新建开始"
        :image-size="80"
      />
      <ul v-else class="flex flex-col gap-1">
        <li
          v-for="conv in list"
          :key="conv.id"
          class="group flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 transition-colors"
          :class="activeId === conv.id ? 'bg-brand/10' : 'hover:bg-gray-100'"
          @click="open(conv.id)"
        >
          <div class="min-w-0 flex-1">
            <div
              class="truncate text-sm font-medium"
              :class="activeId === conv.id ? 'text-brand' : 'text-gray-800'"
            >
              {{ conv.title }}
            </div>
            <div class="mt-0.5 flex items-center gap-2 text-xs text-gray-400">
              <span>创建 {{ formatListTime(conv.createdAt) }}</span>
              <span>·</span>
              <span>更新 {{ formatListTime(conv.updatedAt) }}</span>
            </div>
          </div>
          <!-- 删除（阻止冒泡，避免触发进入会话） -->
          <el-popconfirm
            title="确定删除该会话？"
            confirm-button-text="删除"
            cancel-button-text="取消"
            width="200"
            @confirm="onDelete(conv.id)"
          >
            <template #reference>
              <button
                class="shrink-0 rounded p-1 text-gray-300 opacity-0 transition-opacity hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
                title="删除会话"
                @click.stop
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path
                    d="M3 6h18M8 6V4h8v2m1 0v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6h12z"
                  />
                </svg>
              </button>
            </template>
          </el-popconfirm>
        </li>
      </ul>
    </div>
  </div>
</template>
