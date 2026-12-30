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

| Thành phần     | Công nghệ                                                                    |
| -------------- | ---------------------------------------------------------------------------- |
| Ngôn ngữ       | JavaScript (Node.js ≥ 18; đã kiểm thử với Node v22.23.2)                     |
| Server         | `http` module thuần của Node (không framework)                               |
| Client         | `public/index.html`, `public/app.js`, `public/rules.js`, `public/styles.css` |
| Thư viện ngoài | **Không có** — không cần `npm install`                                       |

Ba task của đề được đáp ở:

| Task   | Yêu cầu đề                                                                   | File phụ trách                                                                                 |
| ------ | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Task 1 | Form đăng ký chỉ validate ở server, quan sát phạt độ trễ round-trip          | `server.js` (`POST /api/register`), chế độ _"Chỉ validate ở server"_ trong `public/index.html` |
| Task 2 | Đưa luật kiểm tra xuống client (JavaScript)                                  | `public/rules.js` + `public/app.js` (`validateLocally()`)                                      |
| Task 3 | Đo và lập bảng chênh lệch hiệu năng, đối chiếu 8 ngụy biện của Peter Deutsch | `measure.js` + `results.json` + README này                                                     |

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
- Trên `http://localhost:4321`: nhập dữ liệu ở form, chuyển công tắc giữa _Chỉ validate ở server_ (Task 1) và _Validate tại client trước khi gửi_ (Task 2), bảng log đo tại chỗ hiển thị thời gian từng lần submit.

**Kết quả mong đợi khi thành công:**

- `node server.js` in dòng thông báo server đang lắng nghe ở cổng 4321; mở trình duyệt thấy form đăng ký.
- `node measure.js` in bảng 4 dòng WAN, trong đó **Task 2 – dữ liệu SAI ≈ 0.0 ms**, delta tăng theo WAN; cuối cùng in dòng ghi `results.json`.
- `node bypass_test.js` kết thúc bằng `KẾT LUẬN: PASS toàn bộ...`.

**Lỗi thường gặp:**

| Triệu chứng                 | Cách xử lý                                            |
| --------------------------- | ----------------------------------------------------- |
| `'node' is not recognized`  | Chưa cài Node hoặc chưa mở PowerShell mới sau khi cài |
| `EADDRINUSE` port 4321      | Cổng đang bận → `$env:PORT=4322; node server.js`      |
| Trình duyệt hiện form cũ    | `Ctrl+F5` (cache JS/CSS)                              |
| Console tiếng Việt lỗi font | Trong PowerShell: `chcp 65001`                        |
