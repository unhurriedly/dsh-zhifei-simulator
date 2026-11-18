/**
 * Host half of the 智飞模拟器 bundle.
 *
 * The simulator is a self-contained page made of index.html, ui.css, app.js,
 * engine.js and scene.js. It is served from the Harness web server as a
 * same-origin page, so the Client panel can frame it and every interaction
 * (canvas rendering, pointer dragging, local command parsing) keeps working
 * without a build step or network dependency.
 *
 * GET|HEAD /dsh-zhifei-simulator/            -> index.html
 * GET|HEAD /dsh-zhifei-simulator/index.html  -> index.html
 * GET|HEAD /dsh-zhifei-simulator/ui.css      -> ui.css
 * GET|HEAD /dsh-zhifei-simulator/app.js      -> app.js
 * GET|HEAD /dsh-zhifei-simulator/engine.js   -> engine.js
 * GET|HEAD /dsh-zhifei-simulator/scene.js    -> scene.js
 */
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

export const inject = ['webServer']

const PREFIX = '/dsh-zhifei-simulator'
const PAGE_DIR = fileURLToPath(new URL('./', import.meta.url))
const PAGE_ROUTES = new Map([
  [PREFIX, 'index.html'],
  [`${PREFIX}/index.html`, 'index.html'],
  [`${PREFIX}/ui.css`, 'ui.css'],
  [`${PREFIX}/app.js`, 'app.js'],
  [`${PREFIX}/engine.js`, 'engine.js'],
  [`${PREFIX}/scene.js`, 'scene.js'],
])

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
}

function sendText(res, status, body, contentType = 'text/plain; charset=utf-8') {
  res.statusCode = status
  res.setHeader('content-type', contentType)
  res.setHeader('content-length', String(Buffer.byteLength(body)))
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-content-type-options', 'nosniff')
  res.end(body)
}

function pathnameOf(req) {
  try {
    const path = new URL(req.url ?? '/', 'http://127.0.0.1').pathname
    return path.length > 1 ? path.replace(/\/+$/, '') : path
  } catch {
    return ''
  }
}

export function apply(ctx) {
  async function handler(req, res) {
    const method = req.method ?? 'GET'
    if (method !== 'GET' && method !== 'HEAD') {
      res.setHeader('allow', 'GET, HEAD')
      sendText(res, 405, 'method not allowed')
      return
    }
    const file = PAGE_ROUTES.get(pathnameOf(req))
    if (file === undefined) {
      sendText(res, 404, 'not found')
      return
    }
    try {
      const page = await readFile(new URL(file, `file://${PAGE_DIR}`))
      const extension = file.slice(file.lastIndexOf('.'))
      res.statusCode = 200
      res.setHeader('content-type', MIME[extension] ?? 'application/octet-stream')
      res.setHeader('content-length', String(page.byteLength))
      res.setHeader('cache-control', 'no-store')
      res.setHeader('x-content-type-options', 'nosniff')
      res.end(method === 'HEAD' ? undefined : page)
    } catch (error) {
      console.warn(`[zhifei-simulator] ${error instanceof Error ? error.message : String(error)}`)
      sendText(res, 500, 'zhifei-simulator page is missing')
    }
  }

  ctx.effect(
    () => ctx.webServer.register({ kind: 'prefix', path: PREFIX, handler }),
    'zhifei-simulator: local simulator page route',
  )
}
