# Bóng Cây Tuổi Thơ — Bản Điện Thoại (3 Môi Trường & Thời Tiết Bắc Ninh)

Ứng dụng web game vừa học vừa chơi môn **Sinh học THPT (Bồi dưỡng HSG Lớp 11 & Lớp 12)** tối ưu riêng cho **màn hình điện thoại**, phong cách hoạt hình hoài niệm làng quê Việt Nam, không thanh thông tin rườm rà phía trên bầu trời.

---

## 1. Bố cục 3 môi trường & Góc nhìn Vườn ↔ Cây
- **Màn hình mặc định (Giữa — `Ngắm Cây`):**
  - Bầu trời rộng thoáng không bị che bởi thanh HUD; cây cổ thụ vươn cao ở trung tâm – bên phải, mép **Lô Đất** ló ra ở rìa trái.
  - Bấm **`← Lô Đất`** (hoặc chạm vào mép ruộng bên trái) để camera trượt mượt sang góc nhìn **`Xem Vườn`** (phóng rõ 2 lô ruộng, gieo hạt, tưới nước, thu hoạch Vàng và khôi phục 15 câu); bấm **`Ngắm Cây →`** để quay lại.
  - Bấm **`🌿 Chăm Cây`** ở chính giữa đáy màn hình để trả lời câu hỏi Sinh học chăm cây lên 30 cấp độ.
- **Chuyển qua lại 3 môi trường (bấm nút hoặc vuốt ngang trên điện thoại / phím mũi tên Trái – Phải):**
  - **Bên trái (`← BV`):** Trạm Y Tế & Khám Bệnh Người (lưu thống kê câu hỏi & độ chính xác chuyên môn).
  - **Ở giữa (`Cây`):** Cây Cổ Thụ 30 cấp độ & Vườn Nông Trại 2 lô đất.
  - **Bên phải (`Thú →`):** Sân Nhà & Khu Nuôi Thú Cưng (đồng bộ Kho Vàng thu hoạch từ nông trại).
- **Cụm 3 nút nhỏ góc trên phải:**
  - `🍃` Bật/tắt bảng công thức mô phỏng Quang hợp (ban ngày) / Hô hấp (ban đêm).
  - `🔊` Bật/tắt âm thanh tự nhiên tổng hợp bằng Web Audio API.
  - `🛠️` Mở bảng kiểm thử **Dev / Time-Travel** (hoặc phím tắt `Alt + D`).

---

## 2. Thời gian & Thời tiết thực tế Bắc Ninh (Nắng là chủ đạo)
- Đồng bộ giờ thực theo múi giờ Việt Nam (`Asia/Ho_Chi_Minh`) và lấy dữ liệu thời tiết thực tế tại **Bắc Ninh (`21.1861, 106.0763`)** qua Open-Meteo.
- Ưu tiên **Nắng là chủ đạo, hạn chế mưa**: chỉ chuyển sang mưa khi Bắc Ninh có mưa đáng kể (`rain >= 0.4 mm` hoặc `precipitation >= 0.5 mm` hoặc mã WMO mưa vừa/to/dông). Khi mất mạng, chế độ dự phòng vẫn giữ ~90% nắng và không lặp 2 ngày mưa liên tiếp.

---

## 3. Cách mở & Kiểm thử nhanh
1. Mở trực tiếp file `index.html` trên điện thoại hoặc bật chế độ giao diện điện thoại (F12 → Toggle Device Toolbar) trên trình duyệt máy tính.
2. Bấm icon **`🛠️`** ở góc trên phải để kiểm thử nhanh:
   - Chuyển nhanh `👀 Ngắm Cây` ↔ `🌾 Xem Vườn` hoặc `← BV` / `Cây` / `Thú →`.
   - Kiểm tra trạng thái giờ & thời tiết Bắc Ninh thực tế ở dòng đầu bảng Dev (`📍 Bắc Ninh ...`).
   - Tua nhanh giờ trong ngày, ép Nắng/Mưa, tăng cấp cây `1 → 30`, tua `00:00` hôm sau, tua héo/chết/chín nông trại, hoặc kích hoạt sự kiện cố định **Tối 12/01/2027**.
