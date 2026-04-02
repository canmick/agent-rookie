/**
 * 获取路径的最后一段作为路由名称
 */
export function basename(path: string): string {
  const segments = path.split('/').filter(Boolean)
  return segments[segments.length - 1] || 'home'
}
