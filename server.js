/**
 * lab1_latency_hiding / server.js
 * Practical Lab: Architecting Latency Hiding
 *
 * Task 1 — Server-side registration form: mọi kiểm tra nằm ở server, mỗi lần
 *          submit đều phải đi hết một vòng WAN (round-trip) mới biết sai ở đâu.
 * Task 2 — Cùng endpoint đó, nhưng client tự kiểm tra trước khi gửi
 *          (xem public/app.js) → phản hồi tức thì.
 * Task 3 — measure.js đo và in bảng so sánh độ trễ 2 đường đi.
 *
 * Không dùng thư viện ngoài (chỉ module chuẩn của Node) để chạy được ngay,
 * không cần npm install.
 */

'use strict'

const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { validateRegistration } = require('./validation')

const PUBLIC_DIR = path.join(__dirname, 'public')

// Độ trễ MỘT CHIỀU (ms). Round-trip thật = 2 × giá trị này.
// Đổi bằng biến môi trường: WAN_LATENCY_MS=400 node server.js
const DEFAULT_ONE_WAY_LATENCY_MS = Number(process.env.WAN_LATENCY_MS ?? 150)

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 1e6) req.destroy() // chống payload rác
    })
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        reject(new Error('Body không phải JSON hợp lệ.'))
      }
    })
    req.on('error', reject)
  })
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  })
  res.end(body)
}

function serveStatic(req, res, urlPath) {
  const relative = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '')
  const filePath = path.join(PUBLIC_DIR, relative)

  // Chặn path traversal: file phải nằm trong public/
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403).end('Forbidden')
    return
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404 Not Found')
      return
    }
    const ext = path.extname(filePath).toLowerCase()
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream' })
    res.end(data)
  })
}

/**
 * Xử lý 1 request đăng ký, mô phỏng đúng chi phí của một vòng WAN:
 *   client --(1 chiều)--> server --xử lý--> server --(1 chiều)--> client
 */
async function handleRegister(req, res, oneWayLatencyMs) {
  const startedAt = Date.now()

  // Chặng đi: dữ liệu băng qua WAN tới server
  await sleep(oneWayLatencyMs)
  const arrivedAt = Date.now()

  let payload
  try {
    payload = await readJsonBody(req)
  } catch (error) {
    await sleep(oneWayLatencyMs)
    sendJson(res, 400, { ok: false, errors: { _form: error.message } })
    return
  }

  // Server LUÔN là nơi phán quyết cuối cùng — client validate chỉ là bản sao cho nhanh.
  const result = validateRegistration(payload)
  const validatedAt = Date.now()

  // Chặng về: phản hồi băng qua WAN quay lại client
  await sleep(oneWayLatencyMs)

  sendJson(res, result.valid ? 201 : 422, {
    ok: result.valid,
    errors: result.errors,
    checkedFields: result.checkedFields,
    timing: {
      simulateOneWayMs: oneWayLatencyMs,
      simulateRoundTripMs: oneWayLatencyMs * 2,
      serverProcessingMs: validatedAt - arrivedAt,
      serverTotalMs: Date.now() - startedAt,
    },
    message: result.valid ? 'Đăng ký thành công.' : 'Dữ liệu không hợp lệ.',
  })
}

function createServer({ oneWayLatencyMs = DEFAULT_ONE_WAY_LATENCY_MS } = {}) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`)

    if (req.method === 'POST' && url.pathname === '/api/register') {
      handleRegister(req, res, oneWayLatencyMs).catch(() => {
        if (!res.headersSent) sendJson(res, 500, { ok: false, errors: { _form: 'Lỗi server.' } })
      })
      return
    }

    if (req.method === 'GET' && url.pathname === '/api/latency') {
      sendJson(res, 200, { oneWayLatencyMs, roundTripMs: oneWayLatencyMs * 2 })
      return
    }

    if (req.method === 'GET') {
      serveStatic(req, res, url.pathname)
      return
    }

    res.writeHead(405).end('Method Not Allowed')
  })

  return server
}

if (require.main === module) {
  const port = Number(process.env.PORT ?? 4321)
  const server = createServer()

  server.listen(port, () => {
    console.log('─'.repeat(58))
    console.log('  LAB 1 — ARCHITECTING LATENCY HIDING')
    console.log('─'.repeat(58))
    console.log(`  URL đang chạy     : http://localhost:${port}`)
    console.log(`  Độ trễ WAN 1 chiều: ${DEFAULT_ONE_WAY_LATENCY_MS} ms  (round-trip ≈ ${DEFAULT_ONE_WAY_LATENCY_MS * 2} ms)`)
    console.log('  Đổi độ trễ        : WAN_LATENCY_MS=800 node server.js')
    console.log('─'.repeat(58))
  })
}

module.exports = { createServer, DEFAULT_ONE_WAY_LATENCY_MS }
