import { copyFileSync, existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * GitHub Pages 没有 SPA 重写规则：
 * 直接访问 /some/deep/link 会 404，所以把 index.html 复制成 404.html，
 * Pages 在找不到文件时返回它，前端路由再接住地址。
 */
const outDir = join(process.cwd(), '.output', 'public')
const indexPath = join(outDir, 'index.html')

if (!existsSync(indexPath)) {
  console.error('[make-404] 找不到 .output/public/index.html，请先运行 npm run generate')
  process.exit(1)
}

copyFileSync(indexPath, join(outDir, '404.html'))

// Jekyll 会忽略下划线开头的目录，加这个空文件让它别插手
writeFileSync(join(outDir, '.nojekyll'), '')

console.log('[make-404] 已生成 404.html 与 .nojekyll')
