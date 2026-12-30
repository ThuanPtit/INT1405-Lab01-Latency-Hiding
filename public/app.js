/**
 * public/app.js — Task 2: "Ship code to the client (JavaScript) to validate
 * data formatting locally before transmission."
 *
 * Bộ luật được nạp từ public/rules.js (cùng file server dùng qua validation.js),
 * nên client và server không còn hai bản luật copy tay. Server vẫn là nơi
 * phán quyết cuối cùng.
 */

/** Chạy đúng bộ luật như server, nhưng ngay trên máy người dùng — 0 ms mạng. */
function validateLocally(payload) {
  const { valid, errors } = window.RegistrationRules.validateRegistration(payload)
  return { valid, errors }
}

// ── DOM ────────────────────────────────────────────────────────────────────
const form = document.getElementById('registerForm')
const resultBox = document.getElementById('result')
const logBody = document.querySelector('#logTable tbody')
const summary = document.getElementById('summary')
const latencyBadge = document.getElementById('latencyBadge')
const submitBtn = document.getElementById('submitBtn')

let sampleIndex = 0
const samples = []

function currentMode() {
  return document.querySelector('input[name="mode"]:checked')?.value ?? 'server'
}

function readPayload() {
  return {
    fullName: form.fullName.value,
    email: form.email.value,
    phone: form.phone.value,
    sport: form.sport.value,
    password: form.password.value,
    confirmPassword: form.confirmPassword.value,
    agree: form.agree.checked,
  }
}

function clearErrors() {
  document.querySelectorAll('[data-error-for]').forEach((node) => {
    node.textContent = ''
  })
}

function showErrors(errors) {
  clearErrors()
  for (const [field, message] of Object.entries(errors)) {
    const node = document.querySelector(`[data-error-for="${field}"]`)
    if (node) node.textContent = message
    else if (field === '_form') window.alert(message)
  }
}

function renderResult({ ok, elapsedMs, sentRequest, modeLabel, serverTiming }) {
  resultBox.hidden = false
  resultBox.className = ok ? 'result ok' : 'result bad'

  const lines = [
    `<strong>${ok ? '✅ Hợp lệ' : '❌ Dữ liệu sai'}</strong>`,
    `Thời gian người dùng phải chờ: <b>${elapsedMs.toFixed(1)} ms</b>`,
    `Request gửi lên server: <b>${sentRequest ? 'CÓ (1 round-trip WAN)' : 'KHÔNG (chặn tại client)'}</b>`,
    `Chế độ: ${modeLabel}`,
  ]
  if (serverTiming) {
    lines.push(
      `<small>Server tự báo: xử lý ${serverTiming.serverProcessingMs} ms · tổng ${serverTiming.serverTotalMs} ms · giả lập round-trip ${serverTiming.simulateRoundTripMs} ms</small>`
    )
  }
  resultBox.innerHTML = lines.join('<br />')
}

function pushSample(sample) {
  sampleIndex += 1
  samples.push(sample)

  const row = document.createElement('tr')
  row.className = sample.ok ? 'row-ok' : 'row-bad'
  row.innerHTML = `
    <td>${sampleIndex}</td>
    <td>${sample.modeLabel}</td>
    <td>${sample.validData ? 'hợp lệ' : 'sai'}</td>
    <td><b>${sample.elapsedMs.toFixed(1)}</b></td>
    <td>${sample.sentRequest ? 'có' : 'không'}</td>
    <td>${sample.ok ? '✅' : '❌'}</td>
  `
  logBody.prepend(row)
  renderSummary()
}

function renderSummary() {
  if (samples.length === 0) return
  const byMode = { server: [], client: [] }
  for (const s of samples) byMode[s.mode].push(s)

  const describe = (list) => {
    if (list.length === 0) return '—'
    const avg = list.reduce((sum, s) => sum + s.elapsedMs, 0) / list.length
    const requests = list.filter((s) => s.sentRequest).length
    return `trung bình <b>${avg.toFixed(1)} ms</b>, gửi ${requests}/${list.length} request`
  }

  const only = (list, valid) => list.filter((s) => s.validData === valid)

  const serverBad = describe(only(byMode.server, false))
  const clientBad = describe(only(byMode.client, false))

  summary.innerHTML = `
    <b>Task 1 (chỉ server)</b> — dữ liệu SAI: ${serverBad}<br />
    <b>Task 2 (validate tại client)</b> — dữ liệu SAI: ${clientBad}<br />
    Chênh lệch khi dữ liệu sai chính là “performance delta” cần ghi vào báo cáo.
  `
}

// ── Nộp form ──────────────────────────────────────────────────────────────
form.addEventListener('submit', async (event) => {
  event.preventDefault()
  const mode = currentMode()
  const payload = readPayload()
  const modeLabel = mode === 'client' ? 'Validate tại client' : 'Chỉ validate ở server'

  const t0 = performance.now()
  let localResult = null

  // Task 2: kiểm tra ngay tại client trước khi động tới mạng
  if (mode === 'client') {
    localResult = validateLocally(payload)
    if (!localResult.valid) {
      const elapsedMs = performance.now() - t0 // chỉ vài phần nghìn ms
      showErrors(localResult.errors)
      renderResult({ ok: false, elapsedMs, sentRequest: false, modeLabel })
      pushSample({ mode, modeLabel, ok: false, elapsedMs, sentRequest: false, validData: false })
      return
    }
  }

  showErrors({})
  submitBtn.disabled = true
  submitBtn.textContent = 'Đang gửi qua WAN…'

  try {
    const response = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await response.json()
    const elapsedMs = performance.now() - t0

    showErrors(data.errors ?? {})
    renderResult({
      ok: data.ok,
      elapsedMs,
      sentRequest: true,
      modeLabel,
      serverTiming: data.timing,
    })
    pushSample({
      mode,
      modeLabel,
      ok: data.ok,
      elapsedMs,
      sentRequest: true,
      validData: data.ok,
    })
  } catch (error) {
    const elapsedMs = performance.now() - t0
    renderResult({ ok: false, elapsedMs, sentRequest: true, modeLabel })
    pushSample({ mode, modeLabel, ok: false, elapsedMs, sentRequest: true, validData: true })
  } finally {
    submitBtn.disabled = false
    submitBtn.textContent = 'Đăng ký'
  }
})

document.getElementById('resetBtn').addEventListener('click', () => {
  logBody.innerHTML = ''
  samples.length = 0
  sampleIndex = 0
  summary.textContent = 'Chưa có mẫu đo nào.'
  resultBox.hidden = true
})

fetch('/api/latency')
  .then((r) => r.json())
  .then((cfg) => {
    latencyBadge.textContent = `Độ trễ WAN đang giả lập: ${cfg.oneWayLatencyMs} ms một chiều → round-trip ≈ ${cfg.roundTripMs} ms`
  })
  .catch(() => {
    latencyBadge.textContent = 'Không đọc được cấu hình độ trễ.'
  })
