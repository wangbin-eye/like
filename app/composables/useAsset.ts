/**
 * 静态资源路径拼装。
 * GitHub Pages 如果是「用户名.github.io/仓库名」这种子路径部署，
 * 所有 public/ 下的绝对路径都要带上 baseURL，否则 404。
 * baseURL 为 '/'（自定义域名 / 根站点）时，返回结果和原来完全一致。
 *
 * 用法：const asset = useAsset()  →  asset('/hero.jpg')
 */
export function useAsset() {
  const base = (useRuntimeConfig().app.baseURL || '/').replace(/\/+$/, '')
  return (path: string) => `${base}/${String(path).replace(/^\/+/, '')}`
}
