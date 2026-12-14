# Giao diện

## Phong cách của ứng dụng này
Trạng thái: **đã chọn** (phương án A – Bảng tra cứu).

| Mục | Giá trị |
|---|---|
| Bảng màu (id) | analytics-dashboard |
| Font (id) | be-vietnam-pro-noto-sans |
| Bố cục | Menu dọc bên trái, nội dung là bảng tra cứu rộng có cuộn ngang và cột cố định hai bên. |

## Quy tắc
- Dùng thành phần shadcn/ui có sẵn, không tự làm lại. Icon Lucide, không emoji.
- Tình trạng **chỉ** thể hiện bằng nhãn (`badge`) có chữ: không tô nền dòng hay thẻ, không thêm vạch màu ở mép.
- Mục không có giá trị thì không hiện (thẻ, danh sách) hoặc để trống (bảng); không viết "Ngày trả: —".
- Màu nhãn: đạt `bg-green-100 text-green-800`, cảnh báo `bg-amber-100 text-amber-900`, lỗi `bg-red-100 text-red-800`.
- Mỗi trang một nút hành động chính. Xóa thì hỏi lại.
- Có trạng thái đang tải, chưa có dữ liệu, báo lỗi.
- Tiếng Việt, không thuật ngữ. Ngày `dd/mm/yyyy`, số kiểu `1.234,5`.
- Không tải gì từ mạng khi ứng dụng chạy.
