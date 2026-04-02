/**
 * 自动注册 pages 目录下所有 .vue 文件为路由
 * 文件名格式: [path].vue 或 [path/index].vue
 * 
 * 示例:
 *   pages/home.vue        -> /
 *   pages/about.vue       -> /about
 *   pages/user/list.vue   -> /user/list
 *   pages/user/index.vue  -> /user
 */
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { basename } from './utils'

// 动态导入 pages 目录下所有 .vue 文件
const modules = import.meta.glob('../pages/**/*.vue')

// 生成路由配置
const routes: RouteRecordRaw[] = Object.entries(modules).map(([path, component]) => {
  // 转换路径: ../pages/home.vue -> /home
  //          ../pages/user/list.vue -> /user/list
  let name = path
    .replace('../pages', '')
    .replace('.vue', '')
    .replace(/\/index$/, '') // /index.vue -> /
    .replace(/\/index\//, '/') // /user/index.vue -> /user

  // 特殊处理根路径
  if (name === '') {
    name = '/'
  }

  return {
    path: name,
    name: basename(name),
    component,
  } as RouteRecordRaw
})

// 添加 404 页面
routes.push({
  path: '/:pathMatch(.*)*',
  name: 'NotFound',
  component: () => import('../pages/NotFound.vue'),
})

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
