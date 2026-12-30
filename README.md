# LAB 01 — Client-Server Form-Validation Split Layout (Architecting Latency Hiding)

## 1. Thông tin trường, khoa và sinh viên

- **Khoa:** Công nghệ Thông tin 2
- **Trường:** Học viện Công nghệ Bưu chính Viễn thông – Phân viện Thành phố Hồ Chí Minh
- **Mã sinh viên:** N23DCCN059
- **Họ và tên:** Lê Bá Thuần
- **Email:** n23dccn059@student.ptithcm.edu.vn

## 2. Thông tin học phần

- **Mã học phần:** INT1405
- **Tên học phần:** Hệ thống Phân tán (Distributed Systems)

## 3. Bài giảng

Lecture 01 – Overview of Distributed Systems (The Illusion of One).

## 4. Chương sách

Tanenbaum & van Steen – Chapters 1 & 2.

## 5. Chủ đề kiến thức

Tổng quan hệ thống phân tán, kiến trúc Client–Server và kỹ thuật che giấu độ trễ mạng (Latency Hiding).

## 6. Mô tả bài tập được giao

Thiết kế một kiến trúc Client–Server có sự phân chia trách nhiệm trong việc kiểm tra dữ liệu biểu mẫu. Chuyển việc kiểm tra dữ liệu đầu vào sang phía Client nhằm che giấu độ trễ mạng WAN.

Yêu cầu:

- Thiết kế kiến trúc Client–Server.
- Phân chia việc kiểm tra dữ liệu giữa Client và Server.
- Client thực hiện kiểm tra dữ liệu đầu vào để giảm các lượt trao đổi mạng đồng bộ.
- Server phải xác thực lại dữ liệu để ngăn chặn giả mạo từ Client.
- Xem xét các trường hợp ngoại lệ và bảo mật.

**Sản phẩm cần nộp:** sơ đồ kiến trúc, giải thích lý do giảm độ trễ, thiết kế phân chia giao diện Client/Server.

**Rubric:**

- Architecture & Latency-Hiding Rationale: 40%.
- Client-Server Split & Interface Design: 35%.
- Edge-Case & Security Considerations: 25%.

## 7. Mục tiêu bài tập

- Xây dựng biểu mẫu đăng ký với **một nguồn luật kiểm tra duy nhất** (`public/rules.js`), dùng cho cả client và server.
- Chứng minh bằng số đo rằng dữ liệu sai bị chặn ngay tại client → **không gửi request** → tiết kiệm đúng một vòng khứ hồi WAN (RTT).
- Server vẫn là **nơi phán quyết cuối cùng**: mọi request gửi thẳng (bỏ qua form/client JS) đều bị kiểm tra lại.

## 8. Công nghệ sử dụng

| Thành phần | Công nghệ |
|---|---|
| Ngôn ngữ | JavaScript (Node.js ≥ 18; đã kiểm thử với Node v22.23.2) |
| Server | `http` module thuần của Node (không framework) |
| Client | `public/index.html`, `public/app.js`, `public/rules.js`, `public/styles.css` |
| Thư viện ngoài | **Không có** — không cần `npm install` |

Ba task của đề được đáp ở:

| Task | Yêu cầu đề | File phụ trách |
|---|---|---|
| Task 1 | Form đăng ký chỉ validate ở server, quan sát phạt độ trễ round-trip | `server.js` (`POST /api/register`), chế độ *"Chỉ validate ở server"* trong `public/index.html` |
| Task 2 | Đưa luật kiểm tra xuống client (JavaScript) | `public/rules.js` + `public/app.js` (`validateLocally()`) |
| Task 3 | Đo và lập bảng chênh lệch hiệu năng, đối chiếu 8 ngụy biện của Peter Deutsch | `measure.js` + `results.json` + README này |

Cơ chế giấu độ trễ (`server.js`): mỗi request chịu `await sleep(oneWayLatencyMs)` ở **hai chặng** (trước xử lý và trước khi trả response) → tổng chi phí mô phỏng = `2 × oneWayLatencyMs`, đúng một RTT WAN.

## 9. Hướng dẫn cài đặt môi trường

1. Cài Node.js ≥ 18 và mở PowerShell mới; kiểm tra:

   ```powershell
   node -v
   ```

2. Không cần cài package nào (không có `package.json` / `node_modules`).

## 10. Hướng dẫn thực thi chương trình

Mọi lệnh chạy từ thư mục `lab1_latency_hiding` (PowerShell):

```powershell
cd D:\HocPhan_2026-2027\CacHeThongPhanTan\baiTap\lab1_latency_hiding

# 1) Web server (mặc định WAN 150 ms một chiều) -> mở http://localhost:4321
node server.js

# Đổi độ trễ WAN (PowerShell dùng $env:, không dùng WAN_LATENCY_MS=... như bash):
$env:WAN_LATENCY_MS=400; node server.js   # RTT ≈ 800 ms
$env:WAN_LATENCY_MS=20;  node server.js   # RTT ≈ 40 ms
# (Đổi cổng: $env:PORT=4322; node server.js)

# 2) Đo tự động 4 mức WAN 0 / 50 / 150 / 400 ms -> in bảng + ghi results.json
node measure.js

# 3) Kiểm thử server chống giả mạo / bỏ qua client validation -> ghi bypass_test_output.log
node bypass_test.js
```

- Chạy nhanh: nhấp đúp `run_measure.bat` (chạy `node measure.js`).
- Trên `http://localhost:4321`: nhập dữ liệu ở form, chuyển công tắc giữa *Chỉ validate ở server* (Task 1) và *Validate tại client trước khi gửi* (Task 2), bảng log đo tại chỗ hiển thị thời gian từng lần submit.

**Kết quả mong đợi khi thành công:**

- `node server.js` in dòng thông báo server đang lắng nghe ở cổng 4321; mở trình duyệt thấy form đăng ký.
- `node measure.js` in bảng 4 dòng WAN, trong đó **Task 2 – dữ liệu SAI ≈ 0.0 ms**, delta tăng theo WAN; cuối cùng in dòng ghi `results.json`.
- `node bypass_test.js` kết thúc bằng `KẾT LUẬN: PASS toàn bộ...`.

**Lỗi thường gặp:**

| Triệu chứng | Cách xử lý |
|---|---|
| `'node' is not recognized` | Chưa cài Node hoặc chưa mở PowerShell mới sau khi cài |
| `EADDRINUSE` port 4321 | Cổng đang bận → `$env:PORT=4322; node server.js` |
| Trình duyệt hiện form cũ | `Ctrl+F5` (cache JS/CSS) |
| Console tiếng Việt lỗi font | Trong PowerShell: `chcp 65001` |

## 11. Kết quả thực thi và ảnh chụp màn hình

**Số đo thật (`node measure.js`, lấy từ `results.json`):**

| WAN 1 chiều | RTT | Task 1 — dữ liệu SAI | Task 2 — dữ liệu SAI | Delta | Task 1 — hợp lệ | Task 2 — hợp lệ |
|---|---|---|---|---|---|---|
| 0 ms | 0 ms | 44.3 ms | **0.0 ms** | 44.2 ms | 29.2 ms | 28.0 ms |
| 50 ms | 100 ms | 124.4 ms | **0.0 ms** | 124.4 ms | 125.5 ms | 125.4 ms |
| 150 ms | 300 ms | 311.6 ms | **0.0 ms** | 311.5 ms | 314.7 ms | 311.9 ms |
| 400 ms | 800 ms | 816.9 ms | **0.0 ms** | 816.9 ms | 813.6 ms | 811.3 ms |

- Khi dữ liệu **sai**, delta ≈ đúng **một round-trip** (816.9 ≈ 800 ms): client-side validation cắt trọn vòng khứ hồi.
- Khi dữ liệu **đúng**, hai chế độ gần bằng nhau (314.7 vs 311.9 ms) vì cả hai đều phải chạm server một lần.
- Task 2 = 0 ms vì **không có request nào được gửi**; kiểm chứng bằng `serverRequestsForBadData = 0` trong `results.json`.

**Kết quả thật của `node bypass_test.js` (`bypass_test_output.log`):**

```text
  Kết quả : PASS
KẾT LUẬN: PASS toàn bộ. Server từ chối mọi dữ liệu sai hoặc giả mạo.
Validate tại client chỉ để giảm độ trễ; server vẫn là nơi phán quyết cuối cùng.
```

Các ca kiểm chứng: dữ liệu sai gửi thẳng → 422; payload rỗng `{}` → 422; giả mạo kiểu (`agree="true"`, `sport` lạ, `phone` có chữ) → 422; `confirmPassword` không khớp → 422; JSON hỏng → 400; dữ liệu hợp lệ (đối chứng) → 201.

**Đối chiếu 8 giả định sai của Peter Deutsch (Task 3):**

| # | Giả định sai | Có được giảm nhẹ? | Lý do |
|---|---|---|---|
| 1 | The network is reliable | Một phần | Phản hồi lỗi không phụ thuộc round-trip thành công, nhưng server vẫn phải kiểm tra lại |
| 2 | **Latency is zero** | **Có (chính)** | Delta đo được = đúng phần round-trip bị loại khỏi vòng phản hồi lỗi |
| 3 | Bandwidth is infinite | Có | Payload sai không gửi qua dây (0 request, ít byte lãng phí) |
| 4 | The network is secure | Không | Validate ở client không tin cậy được (sửa JS / dùng `curl`), server bắt buộc validate lại |
| 5 | Topology doesn't change | Không | Không liên quan chỗ đặt luật validate |
| 6 | There is one administrator | Có, kèm rủi ro | Client và server dùng chung `public/rules.js`, server vẫn là nguồn sự thật |
| 7 | Transport cost is zero | Có | Mỗi submit sai tiết kiệm 1 round-trip, ít tải server/pin client |
| 8 | The network is homogeneous | Không | Không liên quan |

### Ảnh chụp màn hình

> **Chưa có ảnh thực tế trong repo.** Cần tự chụp theo hướng dẫn dưới đây rồi lưu vào thư mục `screenshots/`; sau đó thay các dòng ghi chú bằng ảnh theo cú pháp `![mô tả](screenshots/tên-ảnh.png)`.

| Tệp cần chụp | Nội dung bắt buộc phải thấy |
|---|---|
| `screenshots/client-validation.png` | Form trên `http://localhost:4321`, ở chế độ *Validate tại client*: nhập dữ liệu sai → lỗi hiện ngay, dòng log cho thời gian ≈ 0 ms và **không request nào trong tab Network** |
| `screenshots/server-validation.png` | Terminal chạy `node bypass_test.js` (hoặc `run_measure.bat`): thấy các dòng `PASS` và bảng đo độ trễ |
| `screenshots/measure-latency.png` | Bảng 4 mức WAN của `node measure.js` (Delta tăng dần) |

## 12. Sản phẩm cần nộp

| Tệp | Vai trò |
|---|---|
| `server.js` | HTTP server: `/api/register`, `/api/latency`, phục vụ static (chặn path traversal), giả lập trễ WAN 2 chặng |
| `validation.js` | Re-export `public/rules.js` để server dùng `require('./validation')` |
| `public/rules.js` | Bộ luật kiểm tra dùng chung (nguồn sự thật duy nhất) |
| `public/index.html`, `public/app.js`, `public/styles.css` | Giao diện form + công tắc Task 1/Task 2 + bảng log đo |
| `measure.js` | Đo Task 1 vs Task 2 cho 4 mức WAN → `results.json` |
| `bypass_test.js` | Test giả mạo/bỏ qua client validation |
| `results.json`, `trace_output.log`, `bypass_test_output.log` | Minh chứng lần chạy thật |
| `DESIGN_REPORT.md` | Sơ đồ kiến trúc + giải thích cơ chế giảm độ trễ + đối chiếu Deutsch |
| `BaoCao_Latency_Hiding_NganGon.docx` | Báo cáo tóm tắt |
| `run_measure.bat` | Chạy nhanh trên Windows |
| `screenshots/` | Ảnh minh chứng (cần bổ sung) |

## 13. Tiêu chí đánh giá

| Tiêu chí | Trọng số | Bằng chứng |
|---|---:|---|
| Architecture & Latency-Hiding Rationale | 40% | `DESIGN_REPORT.md`, `measure.js`, `results.json`, mục 11 |
| Client-Server Split & Interface Design | 35% | `public/rules.js` dùng chung; API `POST /api/register` trả JSON `{ok, errors}`; chế độ Task 1/Task 2 |
| Edge-Case & Security Considerations | 25% | `bypass_test.js`, `bypass_test_output.log`, giới hạn body, chặn path traversal |

## 14. Ghi chú về tính khớp giữa đề và bài làm

- Đề ghi stack "Client–Server (JavaScript + HTTP)" — bài làm khớp: JavaScript thuần, Node `http`, không framework.
- Đã kiểm thử: `node measure.js` (exit 0), `node bypass_test.js` (PASS toàn bộ) ngày 30/12/2026.
