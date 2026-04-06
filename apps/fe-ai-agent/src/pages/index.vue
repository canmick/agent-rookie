<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <div class="page">
    <h1>{{ title || '首页' }}</h1>
    <slot />
  </div>
</template>

<style scoped>
.page {
  padding: 20px;
}
</style>
