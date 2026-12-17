# ScratchEdu VN — Học Lý Thuyết & Thực Hành Lập Trình Scratch THCS (Lớp 6–9)

Website học lý thuyết Scratch 3.0 từ A–Z và thực hành lập trình kéo thả Blockly tích hợp **Sân khấu 4:3** và **Hệ thống Tự động chấm bài 2 lớp** dành cho học sinh Tin học THCS (lớp 6, 7, 8, 9) và ôn thi Tin học trẻ.

## Tính năng chính

1. **Học lý thuyết A–Z (Lớp 6 → Lớp 9):**
   - Chia lộ trình theo khối lớp, cấp độ (*Cơ bản / Khá / Nâng cao – Ôn thi*) và 8 chuyên mục học liệu.
   - Minh họa khối lệnh chuẩn màu Scratch 3.0, bảng chạy tay mô phỏng từng bước (*Step-by-step*) và trắc nghiệm nhanh cuối bài.
2. **Sân chơi Thực hành Kéo thả Scratch 3.0 (Blockly Zelos):**
   - 10 nhóm khối lệnh chuẩn màu Scratch 3.0 (Chuyển động, Hiển thị, Âm thanh, Sự kiện, Điều khiển, Cảm biến, Các phép toán, Biến số, Khối của tôi, Bút vẽ).
   - Sân khấu 4:3 hỗ trợ Bút vẽ (Pen), bóng nói/suy nghĩ, biến số/danh sách hiển thị, bàn phím mũi tên cho game, nút **Cờ Xanh**, **Từng bước**, **Dừng** và nhập/xuất dự án `.sb3` / `.json`.
3. **Tự động chấm bài 2 lớp (Auto-Grader):**
   - **Lớp 1:** Kiểm tra cấu trúc khối lệnh bắt buộc và giới hạn số khối tối ưu.
   - **Lớp 2:** Chạy kiểm thử tự động (hình học nét vẽ, bộ test nhập–xuất bài giải toán, tương tác phím và va chạm trong game) chấm điểm thang 10 kèm phản hồi chi tiết tiếng Việt.
4. **Hệ thống Tài khoản & Quản lý Giáo viên:**
   - Học sinh: Lưu tiến độ, điểm XP, huy hiệu, lịch sử nộp bài.
   - Giáo viên: Xem danh sách học sinh, bảng điểm tự chấm, xuất báo cáo `.csv`, thêm/xóa bài tập và nạp tài liệu HTML/PDF/SB3.

## Cài đặt & Chạy trên máy tính (Windows / macOS / Linux)

Yêu cầu: **Node.js 22+** (sử dụng `node:sqlite` tích hợp sẵn).

```bash
# 1. Cài đặt thư viện cho server và client
npm run install:all

# 2. Build giao diện React
npm run build

# 3. Khởi động máy chủ
npm start
```

Hoặc trên Windows, chạy trực tiếp tệp `start.bat` và mở trình duyệt tại `http://localhost:3001`.

## Tài khoản dùng thử mặc định (Seed Data)

- **Giáo viên:** `giaovien` / `123456`
- **Học sinh mẫu:** `hocsinh` / `123456`

## Triển khai miễn phí lên Cloudflare Workers / Pages (`dash.cloudflare.com`)

- **Nếu deploy bằng Cloudflare Workers (`*.workers.dev`):** Repo đã có sẵn tệp `wrangler.jsonc` trỏ tới `./client/dist`. Trong **Settings → Build** của Worker chỉ cần đặt:
  - **Build command:** `npm run build`
  - **Deploy command:** `npx wrangler deploy` *(nếu trước đó có cờ `--assets=client` thì xóa cờ đó đi hoặc đổi thành `--assets=client/dist`)*
- **Nếu deploy bằng Cloudflare Pages (`*.pages.dev`):**
  - **Build command:** `npm run build`
  - **Build output directory:** `client/dist`

## Nạp tài liệu từ Google Drive

Chép các tệp `.pdf`, `.html`, `.sb3`, `.json` vào các thư mục tương ứng trong `materials/` (ví dụ `materials/08-TAI-LIEU-PDF-12-CHUONG/`), hoặc dùng chức năng tải lên trực tiếp trong **Trang Quản lý Giáo viên** (`/giao-vien`).
