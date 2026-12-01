// Love小家 本地静态服务器启动器
// 用法: node serve.mjs   —— 启动后自动用默认浏览器打开 http://127.0.0.1:8899/
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { exec } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const PORT = 8899
const HOST = '127.0.0.1'
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '.output', 'public')
const URL_HOME = `http://${HOST}:${PORT}/`

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
}

function openBrowser() {
  if (process.platform === 'win32') {
    exec(`start "" "${URL_HOME}"`, { shell: 'cmd.exe' })
  } else if (process.platform === 'darwin') {
    exec(`open "${URL_HOME}"`)
  } else {
    exec(`xdg-open "${URL_HOME}"`)
  }
}

if (!fs.existsSync(ROOT)) {
  console.error(`未找到构建产物: ${ROOT}\n请先在项目目录执行: npm run generate`)
  process.exit(1)
}

function resolveFile(urlPath) {
  let decoded
  try {
    decoded = decodeURIComponent(urlPath.split('?')[0].split('#')[0])
  } catch {
    decoded = '/'
  }
  const safePath = path.normalize(decoded).replace(/^([/\\])+/, '')
  const target = path.join(ROOT, safePath)
  if (!target.startsWith(ROOT)) return null
  if (fs.existsSync(target) && fs.statSync(target).isFile()) return target
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    const indexFile = path.join(target, 'index.html')
    if (fs.existsSync(indexFile)) return indexFile
  }
  const htmlFile = path.join(ROOT, `${safePath.replace(/\/$/, '')}.html`)
  if (safePath && fs.existsSync(htmlFile)) return htmlFile
  const fallback = path.join(ROOT, 'index.html')
  return fs.existsSync(fallback) ? fallback : null
}

const server = http.createServer((req, res) => {
  const file = resolveFile(req.url || '/')
  if (!file) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
    res.end('404 Not Found')
    return
  }
  const ext = path.extname(file).toLowerCase()
  res.writeHead(200, {
    'content-type': MIME[ext] || 'application/octet-stream',
    'cache-control': ext === '.html' ? 'no-store' : 'public, max-age=3600',
  })
  fs.createReadStream(file).pipe(res)
})

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`端口 ${PORT} 已被占用，直接用浏览器打开 ${URL_HOME}`)
    openBrowser()
    setTimeout(() => process.exit(0), 800)
    return
  }
  console.error(err)
  process.exit(1)
})

server.listen(PORT, HOST, () => {
  console.log(`Love小家 已在运行: ${URL_HOME}`)
  openBrowser()
})
