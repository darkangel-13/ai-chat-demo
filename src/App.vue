<script setup lang="ts">
// 应用根组件：仅承载路由出口，具体布局在各视图内实现
</script>

<template>
  <div class="h-screen w-screen overflow-hidden bg-gray-50 text-gray-900">
    <router-view v-slot="{ Component }">
      <component :is="Component" />
    </router-view>
  </div>
</template>
