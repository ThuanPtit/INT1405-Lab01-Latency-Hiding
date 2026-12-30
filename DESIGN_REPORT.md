# Báo cáo thiết kế — Lab 01: Architecting Latency Hiding

## 1. Mục tiêu
Chứng minh tác động của độ trễ WAN tới trải nghiệm người dùng và cách **giấu độ trễ**
bằng cách chuyển việc kiểm tra dữ liệu (validation) xuống client, đồng thời đối chiếu
với 8 giả định sai của Peter Deutsch.

## 2. Kiến trúc client–server
```
Browser (public/index.html + app.js) ──HTTP──▶ server.js (Node stdlib)
                                                │  await sleep(oneWay)  chặng đi
                                                │  validateRegistration(payload)
                                                │  await sleep(oneWay)  chặng về
                                                ▼
                                       201 Created / 422 Unprocessable
```
- `server.js` không dùng thư viện ngoài; mỗi request `POST /api/register` chịu
  `2 × oneWayLatencyMs` (mô phỏng một round-trip WAN thật). Biến môi trường
  `WAN_LATENCY_MS` đổi mức trễ (mặc định 150 ms một chiều → RTT ≈ 300 ms).
- `public/rules.js` là nguồn luật duy nhất (họ tên, email, SĐT, mật khẩu,
  môn thể thao, điều khoản, nhập lại mật khẩu). Server dùng qua `validation.js`
  (`require('./public/rules.js')`), client nạp cùng file này bằng `<script src="rules.js">`.
  Luật kiểm tra `confirmPassword` kiểm tra kiểu tường minh: hai giá trị `undefined`
  không bị coi là khớp nhau. Server **luôn** kiểm tra lại.
- Task 1: form chỉ validate ở server — dữ liệu sai vẫn đi trọn một vòng WAN rồi
  mới nhận lỗi.
- Task 2: `public/app.js` gọi `validateLocally()` (dùng chung `rules.js`) chạy trước
  khi gửi; dữ liệu sai bị chặn tại chỗ, **0 request** lên server.
- Task 3: `measure.js` dựng server thật ở 4 mức trễ (0/50/150/400 ms một chiều),
  mỗi ca chạy 5 lần cho payload sai và payload đúng, ghi `results.json`.

## 3. Kết quả đo (từ `results.json`, 5 lần/ca)
| WAN 1 chiều | RTT | Task 1 dữ liệu sai | Task 2 dữ liệu sai | Delta | Task 1 hợp lệ | Task 2 hợp lệ |
|---|---|---|---|---|---|---|
| 0 ms | 0 ms | 44.3 ms | 0.02 ms | 44.2 ms | 29.2 ms | 28.0 ms |
| 50 ms | 100 ms | 124.4 ms | 0.02 ms | 124.4 ms | 125.5 ms | 125.4 ms |
| 150 ms | 300 ms | 311.6 ms | 0.01 ms | 311.5 ms | 314.7 ms | 311.9 ms |
| 400 ms | 800 ms | 816.9 ms | 0.02 ms | 816.9 ms | 813.6 ms | 811.3 ms |

*(Số đo từ lần chạy mới nhất trong `results.json`; mỗi lần chạy có thể lệch nhẹ.)*

**Nhận xét:**
- Với dữ liệu sai, delta xấp xỉ đúng một RTT (RTT 800 ms → tiết kiệm ~816,9 ms).
  Client-side validation cắt hẳn vòng khứ hồi; `serverRequestsForBadData=1` so với
  `clientRequestsForBadData=0` chứng minh không có request nào được gửi.
- Với dữ liệu hợp lệ, hai chế độ gần như bằng nhau vì cả hai đều phải chạm server
  một lần. Validate ở client **không làm chậm đường đi hợp lệ**, chỉ cắt đường đi sai.

## 4. Đối chiếu 8 giả định sai của Peter Deutsch
1. **Network is reliable** — giảm nhẹ một phần: lỗi định dạng được báo ngay cả khi
   mạng chập chờn, nhưng server vẫn phải kiểm tra lại.
2. **Latency is zero** — trọng tâm của lab: loại bỏ hẳn round-trip khỏi đường
   phản hồi lỗi (delta đo được = 44–817 ms tùy RTT).
3. **Bandwidth is infinite** — payload sai không đi qua mạng (0 request, giảm byte).
4. **Network is secure** — ❌ không giúp; client sửa được JS, nên server vẫn là
   nguồn phán quyết cuối cùng.
5. **Topology doesn't change** — không liên quan.
6. **One administrator** — giảm nhẹ: client và server dùng chung một file luật
   `public/rules.js` nên không còn lệch luật; server vẫn là nguồn phán quyết cuối.
7. **Transport cost is zero** — mỗi submit sai tiết kiệm một round-trip và chi phí
   xử lý phía server.
8. **Network is homogeneous** — không liên quan.

## 5. Kết luận
Local validation là kỹ thuật latency hiding nhắm trực tiếp vào ngụy biện
"latency is zero" và mang lợi ích phụ ở "bandwidth is infinite" / "transport cost
is zero"; nó không thay thế kiểm tra phía server.

## 6. Phân chia giao diện và chức năng giữa Client và Server

| Thành phần | Client (`public/index.html`, `app.js`, `rules.js`) | Server (`server.js`, `validation.js`, `rules.js`) |
|---|---|---|
| Giao diện | Form đăng ký, ô nhập, nút gửi, chọn chế độ Task 1 / Task 2, bảng log thời gian | Không có giao diện; trả JSON |
| Thu thập dữ liệu | Đọc giá trị form thành payload | Nhận JSON qua `POST /api/register` |
| Kiểm tra định dạng | `validateLocally()` chạy trước khi gửi (chỉ để giảm độ trễ) | `validateRegistration()` kiểm tra lại **mọi trường** |
| Quyết định cuối cùng | Không có quyền quyết định | **Nguồn sự thật duy nhất**: trả `201` nếu hợp lệ, `422` kèm danh sách lỗi nếu sai |
| Phản hồi lỗi | Hiển thị lỗi tại chỗ (0 ms mạng) hoặc hiển thị lỗi server trả về | Trả lỗi theo từng trường trong `errors` |
| Xử lý lỗi định dạng gửi lên | Không áp dụng | JSON hỏng → `400`; payload quá lớn → hủy request |
| Giấu độ trễ WAN | Chặn dữ liệu sai trước khi gửi (0 request) | Mô phỏng trễ 2 chặng cho request hợp lệ |

**Ranh giới tin cậy:** kiểm tra phía client là tối ưu trải nghiệm, **không phải ranh giới bảo mật**.
Mọi request từ client đều có thể bị sửa hoặc gửi thẳng bằng công cụ khác. Vì vậy server
luôn kiểm tra lại toàn bộ dữ liệu, kiểm tra kiểu chặt (`agree === true`, `sport` nằm trong
danh sách cho phép), và trả lỗi theo từng trường.

## 7. Kiểm chứng chống giả mạo từ Client (`bypass_test.js`)
Script gửi thẳng request HTTP tới server, bỏ qua form và validate của client:
- Dữ liệu sai gửi thẳng → `422`, đủ lỗi ở cả 7 trường.
- Payload rỗng `{}` → `422`, báo thiếu các trường bắt buộc.
- Giả mạo kiểu: `agree = "true"` (chuỗi thay vì boolean), `sport` lạ, `phone` chứa chữ → `422`.
- `confirmPassword` khác `password` → `422`.
- JSON hỏng → `400`.
- Dữ liệu hợp lệ gửi thẳng → `201` (đối chứng).

Kết quả in ra console và lưu ở `bypass_test_output.log`.

## 8. Minh chứng
- Mã nguồn: `server.js`, `validation.js`, `public/rules.js`, `public/app.js`, `public/index.html`, `measure.js`, `bypass_test.js`.
- Log: `trace_output.log` (console của `node measure.js`), `bypass_test_output.log`, số thô `results.json`.
- Chạy lại: `node measure.js`, `node bypass_test.js`, hoặc `node server.js` rồi mở `http://localhost:4321`.
