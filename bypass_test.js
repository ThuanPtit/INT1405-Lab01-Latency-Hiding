/**
 * bypass_test.js — Kiểm chứng server luôn kiểm tra lại dữ liệu.
 *
 * Mô phỏng người dùng giả mạo: bỏ qua form và validate tại client, gửi thẳng
 * request HTTP tới POST /api/register (giống dùng curl hoặc sửa JavaScript).
 * Kỳ vọng: server từ chối mọi dữ liệu sai (422) hoặc JSON hỏng (400),
 * chỉ chấp nhận dữ liệu hợp lệ (201).
 *
 * Chạy: node bypass_test.js
 * Kết quả in ra console và lưu vào bypass_test_output.log.
 */

"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createServer } = require("./server");

const ONE_WAY_LATENCY_MS = 5; // nhỏ để test nhanh; server vẫn kiểm tra lại như thật

const lines = [];

function log(line = "") {
  lines.push(line);
  console.log(line);
}

async function postRaw(port, bodyText, contentType = "application/json") {
  const response = await fetch(`http://127.0.0.1:${port}/api/register`, {
    method: "POST",
    headers: { "Content-Type": contentType },
    body: bodyText,
  });
  let json = null;
  try {
    json = await response.json();
  } catch {
    // body không phải JSON (không xảy ra với server này)
  }
  return { status: response.status, body: json };
}

const GOOD_PAYLOAD = {
  fullName: "Lê Bá Thuần",
  email: "thuan@example.com",
  phone: "0862680850",
  sport: "BONG_DA",
  password: "abc12345",
  confirmPassword: "abc12345",
  agree: true,
};

const CASES = [
  {
    name: "Dữ liệu sai gửi thẳng, bỏ qua validate client",
    payload: {
      fullName: "A",
      email: "thuan@example",
      phone: "12345",
      sport: "",
      password: "abc",
      confirmPassword: "abcd",
      agree: false,
    },
    expectedStatus: 422,
    expectedFields: ["fullName", "email", "phone", "sport", "password", "confirmPassword", "agree"],
  },
  {
    name: "Payload rỗng {} (giả mạo tối thiểu)",
    payload: {},
    expectedStatus: 422,
    expectedFields: ["fullName", "email", "phone", "sport", "password", "agree"],
  },
  {
    name: "Giả mạo kiểu dữ liệu: agree = \"true\" (chuỗi), sport lạ, phone chứa chữ",
    payload: {
      ...GOOD_PAYLOAD,
      agree: "true",
      sport: "BONG_CHAY",
      phone: "086268085a",
    },
    expectedStatus: 422,
    expectedFields: ["phone", "sport", "agree"],
  },
  {
    name: "Hợp lệ về định dạng nhưng confirmPassword khác password",
    payload: { ...GOOD_PAYLOAD, confirmPassword: "abc12346" },
    expectedStatus: 422,
    expectedFields: ["confirmPassword"],
  },
  {
    name: "JSON hỏng (không phải object hợp lệ)",
    rawBody: "{not-valid-json",
    expectedStatus: 400,
    expectedFields: ["_form"],
  },
  {
    name: "Dữ liệu hợp lệ gửi thẳng (đối chứng)",
    payload: GOOD_PAYLOAD,
    expectedStatus: 201,
    expectedFields: [],
  },
];

(async () => {
  const server = createServer({ oneWayLatencyMs: ONE_WAY_LATENCY_MS });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

  log("=".repeat(78));
  log("  LAB 01 - KIỂM CHỨNG CHỐNG GIẢ MẠO TỪ CLIENT (SERVER RE-VALIDATION)");
  log("=".repeat(78));
  log(`Server chạy tại http://127.0.0.1:${port} (độ trễ giả lập ${ONE_WAY_LATENCY_MS} ms/chiều)`);
  log("Mọi request dưới đây đi thẳng tới server, KHÔNG qua validate của form.\n");

  let failed = 0;

  for (const testCase of CASES) {
    const bodyText = testCase.rawBody !== undefined ? testCase.rawBody : JSON.stringify(testCase.payload);
    const { status, body } = await postRaw(port, bodyText);
    const errors = body && body.errors ? Object.keys(body.errors) : [];
    const missing = testCase.expectedFields.filter((f) => !errors.includes(f));
    const statusOk = status === testCase.expectedStatus;
    const ok = statusOk && missing.length === 0;

    log(`[CASE] ${testCase.name}`);
    log(`  Gửi     : ${bodyText.slice(0, 120)}${bodyText.length > 120 ? "..." : ""}`);
    log(`  Nhận    : HTTP ${status} | ok=${body && body.ok} | lỗi=[${errors.join(", ")}]`);
    log(`  Kỳ vọng : HTTP ${testCase.expectedStatus}` +
      (testCase.expectedFields.length ? ` | có lỗi ở [${testCase.expectedFields.join(", ")}]` : ""));
    log(`  Kết quả : ${ok ? "PASS" : "FAIL"}`);
    if (!ok) {
      failed += 1;
      if (!statusOk) log(`    -> Sai mã trạng thái`);
      if (missing.length) log(`    -> Thiếu lỗi ở: ${missing.join(", ")}`);
    }
    log();
  }

  await new Promise((resolve) => server.close(resolve));

  log("=".repeat(78));
  if (failed === 0) {
    log("KẾT LUẬN: PASS toàn bộ. Server từ chối mọi dữ liệu sai hoặc giả mạo.");
    log("Validate tại client chỉ để giảm độ trễ; server vẫn là nơi phán quyết cuối cùng.");
  } else {
    log(`KẾT LUẬN: FAIL ${failed} trường hợp. Xem chi tiết ở trên.`);
  }
  log("=".repeat(78));

  fs.writeFileSync(path.join(__dirname, "bypass_test_output.log"), lines.join("\n") + "\n", "utf8");
  console.log(`\nĐã lưu log vào: bypass_test_output.log`);
  process.exit(failed === 0 ? 0 : 1);
})();
