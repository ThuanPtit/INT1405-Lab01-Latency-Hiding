# Ảnh minh chứng — LAB 01

Thư mục này đang **trống** (chưa có ảnh thực tế). Chụp trên máy của bạn rồi lưu đúng tên dưới đây.

| Tệp | Cách chụp | Phải thấy gì |
|---|---|---|
| `client-validation.png` | Chạy `node server.js`, mở `http://localhost:4321`, chọn chế độ *Validate tại client*, nhập dữ liệu sai, bấm Đăng ký; chụp cả trình duyệt (mở F12 → tab Network) | Lỗi đỏ hiện ngay trên form; bảng log có thời gian ≈ 0 ms; tab Network **không có request** `/api/register` |
| `server-validation.png` | Mở PowerShell trong `lab1_latency_hiding`, chạy `node bypass_test.js`; chụp cửa sổ terminal | Các dòng `Kết quả : PASS` và `KẾT LUẬN: PASS toàn bộ...` |
| `measure-latency.png` | Chạy `node measure.js`; chụp bảng kết quả | Bảng 4 mức WAN với `Task 2 dữ liệu SAI = 0.0 ms` và Delta tăng dần |

## Cách chụp nhanh trên Windows

1. `Win + Shift + S` → chọn vùng → lưu vào thư mục này với tên đúng bảng trên.
2. Hoặc `Win + PrtSc` (chụp toàn màn hình, ảnh vào `Pictures\Screenshots`), rồi copy sang đây và đổi tên.
3. Sau khi có ảnh: mở `../README.md`, mục 11, thay ghi chú bằng `![mô tả](screenshots/client-validation.png)` v.v.

Không dùng ảnh từ Internet hoặc ảnh dựng lại từ kết quả không chạy.
