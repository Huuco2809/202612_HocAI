# Việc cần làm

## GĐ1. Sổ vị trí và chi tiết — xong
- [x] Dựng khung phía sau, cơ sở dữ liệu, test (F1)
- [x] Đọc bảng theo dõi, nạp sẵn 116 vị trí khi sổ còn trống (F1)
- [x] Lấy danh sách, chi tiết; sửa tay hệ số nhân, CT/PT, PDM (F2, F9)
- [x] Nối giao diện: danh sách theo nhà máy và nhóm, chi tiết thẻ Thông tin, nút Sửa (F2, F9)
- [x] Build, chạy cả ứng dụng, kiểm tra C1, C10

## GĐ2. Đẩy file, AI đọc, tự cập nhật — xong
- [x] Cơ sở dữ liệu: file đã đẩy, phiếu, nhật ký, lịch sử thay thế (F3, F7, F8)
- [x] Gửi file cho AI đọc: PDF có chữ, bản scan, Word; file dài chia lượt; báo lỗi rõ (F3)
- [x] Tự nhận vị trí, quy tắc R1–R14, tự cập nhật phiếu sạch, phiếu chờ xem (F4, F5, F8)
- [x] Thay đổi cũ → mới, nhật ký, hoàn tác (F6, F7)
- [x] Hàng đợi đọc file, API đẩy file, duyệt phiếu, xem trang gốc (F3, F5)
- [x] Giao diện Đẩy file & cập nhật, Nhật ký (F3, F5, F6, F7)
- [x] Chi tiết: thẻ Kết quả kiểm định, lịch sử thay thế, mở file gốc (F8, F9)
- [x] Build, chạy cả ứng dụng, kiểm tra C2–C10
## GĐ3. Cảnh báo, tra cứu, xuất báo cáo — xong
- [x] Cài đặt lưu trong sổ: mốc Sắp hết hạn / Gấp, chu kỳ kế hoạch, ngưỡng so sánh; đổi chu kỳ thì tính lại kế hoạch (F13)
- [x] Trạng thái hạn 5 mức (F10)
- [x] Xuất Excel đúng mẫu 3 sheet và theo bộ lọc (F12)
- [x] Giao diện: ô đếm và nhãn theo cài đặt, tìm theo số GCN/tem mọi lần, nút xuất, hộp Cài đặt (F10, F11, F12, F13)
- [x] Build, chạy cả ứng dụng, kiểm tra C11, C13
## GĐ4. So sánh sai số qua các năm — xong
- [x] Tính so sánh ở máy chủ: ghép điểm công tơ (Pha + %In + cos, Umax/Umin riêng), TU/TI (cuộn + % dung lượng + mức), tóm tắt, chênh lệch, ngưỡng theo Cài đặt (F14)
- [x] Thẻ So sánh qua các năm lấy kết quả từ máy chủ: Hai lần / Nhiều lần, biểu đồ, bảng, xu hướng một điểm (F9, F14)
- [x] Kiểm tra C12, C15 bằng biên bản 2026 thật của công tơ 20017051 và dữ liệu thử; C14 cần AI đọc thật cả thư mục

## GĐ5. Đăng nhập và phân quyền
- [x] Máy chủ: bảng tài khoản và phiên, băm mật khẩu, 3 vai trò, buộc đổi mật khẩu, quản lý tài khoản, ghi tên người vào nhật ký (C16–C18)
- [x] Giao diện: trang đăng nhập, đổi mật khẩu bắt buộc, menu người dùng, màn hình Tài khoản, ẩn mục và nút theo vai trò
- [ ] Người dùng duyệt đặc tả mới và thử đăng nhập thật bằng cả 3 vai trò

## GĐ6. Chatbot hỏi đáp — đang làm
- [x] Máy chủ: bảng lưu tin nhắn theo tài khoản, công cụ tra sổ chỉ đọc, gọi AI, API chat (C19, C20)
- [x] Giao diện: nút nổi, khung chat, tải lịch sử, nút Xóa
- [ ] Người dùng thử hỏi thật bằng khóa AI
- [x] Chi phí AI: ghi token và tiền mỗi lần gọi AI, thẻ Chi phí AI theo file, theo tính năng (C21)
- [x] Chatbot hoàn thiện: AI đủ chỗ suy nghĩ (không còn trả lời rỗng), thêm công cụ lập lịch kiểm định theo năm gom theo nơi lắp đặt, báo lỗi rõ khi câu hỏi quá phức tạp
- [x] Tối ưu: không đọc lại file giống hệt (so mã băm), giới hạn 100 MB mỗi file, nén dữ liệu gửi qua mạng, cơ sở dữ liệu chế độ WAL
