<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

// 自动生成导航菜单（排除 404）
const navLinks = computed(() =>
  router.getRoutes()
    .filter(route => route.name && route.name !== 'NotFound')
    .map(route => ({
      path: route.path === '/' ? '/' : route.path,
      name: String(route.name)
    }))
)
</script>

<template>
  <div id="app">
    <nav>
      <router-link
        v-for="link in navLinks"
        :key="link.path"
        :to="link.path"
      >
        {{ link.name }}
      </router-link>
    </nav>
    <router-view />
  </div>
</template>

<style>
#app {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  display: flex;
}

nav {
  display: flex;
  flex-direction: column;
  padding: 20px;
  background: #f5f5f5;
}

nav a {
  margin-right: 15px;
  text-decoration: none;
  color: #333;
}

nav a.router-link-active {
  color: #42b983;
}
</style>