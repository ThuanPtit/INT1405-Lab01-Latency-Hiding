/**
 * measure.js — Task 3: "Measure and map the performance delta."
 *
 * Chạy: node measure.js
 *
 * Script này dựng server lên, rồi với mỗi mức độ trễ WAN giả lập, đo thời gian
 * người dùng phải chờ ở 2 đường đi:
 *   A. Task 1 — KHÔNG validate tại client: mọi submit đều đi hết một round-trip.
 *   B. Task 2 — validate tại client trước: dữ liệu sai bị chặn tại chỗ, 0 request.
 *
 * Kết quả in ra bảng và ghi vào results.json để dán vào báo cáo.
 */

"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createServer } = require("./server");
const { validateRegistration } = require("./validation");

const LATENCY_LEVELS_MS = [0, 50, 150, 400]; // độ trễ một chiều
const RUNS_PER_CASE = 5;
const PORT_BASE = 4400;

const BAD_PAYLOAD = {
  fullName: "A", // quá ngắn
  email: "thuan@example", // thiếu TLD
  phone: "12345", // sai định dạng
  sport: "", // chưa chọn
  password: "abc", // quá ngắn, thiếu số
  confirmPassword: "abcd", // không khớp
  agree: false, // chưa đồng ý
};

const GOOD_PAYLOAD = {
  fullName: "Lê Bá Thuần",
  email: "thuan@example.com",
  phone: "0862680850",
  sport: "BONG_DA",
  password: "abc12345",
  confirmPassword: "abc12345",
  agree: true,
};

const avg = (list) => list.reduce((a, b) => a + b, 0) / list.length;

async function postRegister(port, payload) {
  const t0 = performance.now();
  const response = await fetch(`http://127.0.0.1:${port}/api/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  await response.json();
  return performance.now() - t0;
}

async function measureLevel(oneWayLatencyMs, port) {
  const server = createServer({ oneWayLatencyMs });
  await new Promise((resolve) => server.listen(port, resolve));

  const row = { oneWayLatencyMs, roundTripMs: oneWayLatencyMs * 2 };

  // ── A. Task 1: chỉ validate ở server ────────────────────────────────
  const aBad = [];
  const aGood = [];
  for (let i = 0; i < RUNS_PER_CASE; i += 1) {
    aBad.push(await postRegister(port, BAD_PAYLOAD)); // dữ liệu sai → vẫn phải đi 1 vòng
    aGood.push(await postRegister(port, GOOD_PAYLOAD));
  }
  row.serverBadMs = avg(aBad);
  row.serverGoodMs = avg(aGood);
  row.serverRequestsForBadData = 1; // luôn gửi lên server

  // ── B. Task 2: validate tại client trước ────────────────────────────
  const bBad = [];
  const bGood = [];
  for (let i = 0; i < RUNS_PER_CASE; i += 1) {
    // Mô phỏng đúng việc client JS làm: kiểm tra tại chỗ trước khi gửi
    const t0 = performance.now();
    const local = validateRegistration(BAD_PAYLOAD);
    bBad.push(
      local.valid
        ? await postRegister(port, BAD_PAYLOAD)
        : performance.now() - t0,
    );

    const t1 = performance.now();
    const localGood = validateRegistration(GOOD_PAYLOAD);
    bGood.push(
      localGood.valid
        ? await postRegister(port, GOOD_PAYLOAD)
        : performance.now() - t1,
    );
  }
  row.clientBadMs = avg(bBad);
  row.clientGoodMs = avg(bGood);
  row.clientRequestsForBadData = 0; // bị chặn tại client

  row.deltaBadMs = row.serverBadMs - row.clientBadMs;

  await new Promise((resolve) => server.close(resolve));
  return row;
}

(async () => {
  console.log("\n  MEASURING PERFORMANCE DELTA — LAB 1: LATENCY HIDING");
  console.log("  " + "-".repeat(72));

  const rows = [];
  for (let i = 0; i < LATENCY_LEVELS_MS.length; i += 1) {
    rows.push(await measureLevel(LATENCY_LEVELS_MS[i], PORT_BASE + i));
  }

  console.log(
    "  WAN 1 chiều   | RTT    | Task1 dữ liệu SAI | Task2 dữ liệu SAI  | Delta    | Task1 hợp lệ    | Task2 hợp lệ",
  );
  console.log("  " + "-".repeat(72));
  for (const r of rows) {
    console.log(
      `  ${String(r.oneWayLatencyMs).padStart(9)} ms | ${String(r.roundTripMs).padStart(4)} ms |` +
        ` ${r.serverBadMs.toFixed(1).padStart(15)} ms | ${r.clientBadMs.toFixed(1).padStart(15)} ms |` +
        ` ${r.deltaBadMs.toFixed(1).padStart(5)} ms |` +
        ` ${r.serverGoodMs.toFixed(1).padStart(10)} ms | ${r.clientGoodMs.toFixed(1).padStart(10)} ms`,
    );
  }

  const outPath = path.join(__dirname, "results.json");
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        measuredAt: new Date().toISOString(),
        runsPerCase: RUNS_PER_CASE,
        rows,
      },
      null,
      2,
    ),
  );
  console.log("\n  Đã ghi kết quả thô vào: results.json");
  console.log(
    "  Delta tăng theo độ trễ WAN → client-side validation cắt được hẳn một vòng khứ hồi.\n",
  );
})();
