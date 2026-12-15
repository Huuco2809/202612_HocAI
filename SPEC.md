---
status: draft
---
# Sổ kiểm định thiết bị đo đếm

## Mục tiêu
Cán bộ kỹ thuật Công ty Thủy điện Đồng Nai quản lý công tơ, TU, TI đo đếm đầu nguồn của NMTĐ Đồng Nai 3 và Đồng Nai 4. Có 116 vị trí cố định: mỗi nhà máy 10 công tơ, 18 TU, 30 TI.

Cách dùng hằng ngày: đẩy giấy chứng nhận kiểm định (GCN) hoặc kết quả kiểm định lên. Claude AI đọc, ứng dụng tự nhận ra đúng vị trí và **tự cập nhật thông số**. Ứng dụng cũng cảnh báo hạn, phát hiện chỗ ghi lệch và so sánh sai số qua các năm.

## Chức năng
- F1. **Sổ vị trí đo đếm, nạp sẵn** từ "Bangtheodoithietbidodem.pdf" khi cài đặt, gồm 116 vị trí. Mỗi vị trí có nhà máy, loại, vị trí lắp đặt, tên thiết bị, pha, **tính chất**, cùng thiết bị đang lắp và lần kiểm định gần nhất. Danh sách vị trí cố định: không thêm, không xóa trong ứng dụng.
- F2. **Danh sách theo nhóm:** chọn nhà máy, rồi chia 3 nhóm Công tơ, TU, TI, mỗi nhóm có số lượng. Trong nhóm TU và TI, 3 pha cùng tên (ví dụ TI 271) gộp thành một bộ.
- F3. **Đẩy file lên:** PDF (kể cả bản scan) hoặc Word, một hay nhiều file, hoặc cả một thư mục. AI tách từng giấy và nhận ra loại giấy:
  - **GCN đầy đủ**: có số GCN, ngày cấp, hiệu lực;
  - **Chỉ trang kết quả** của một GCN;
  - **Biên bản kiểm định** (như thư mục 2026): có ngày thực hiện, tem, hạng mục, sai số, kết luận nhưng **không có số GCN và hiệu lực**.

  Sau đó AI đọc thông tin chung, hạng mục kiểm tra và bảng sai số. Biên bản làm việc hiện trường, biên bản nghiệm thu, file cài đặt công tơ, biên bản thông mạch thì chỉ lưu kèm làm file gốc, không đọc sai số.
- F4. **Tự nhận ra vị trí:**
  1. Tìm theo loại + số chế tạo.
  2. Không thấy thì tìm theo "Nơi sử dụng" trên giấy. Ví dụ "TI 271 – Pha C – Nhà máy Thủy Điện Đồng Nai 3" là vị trí Đồng Nai 3 / TI 271 / pha C. Khi đó coi là **thay thế thiết bị**.
  3. File chỉ có trang kết quả thì tìm theo số GCN hoặc số sản xuất ghi trên trang.
- F5. **Tự cập nhật phiếu sạch.** Phiếu không có ô cần xem được cập nhật ngay vào vị trí, gồm thông số trên giấy, lần kiểm định mới, hạng mục, sai số và kế hoạch. Phiếu có ô cần xem (R2–R10) nằm ở mục **Chờ bạn xem**: bạn sửa rồi bấm Cập nhật hoặc Bỏ qua.
- F6. **Hiện rõ thay đổi.** Mỗi phiếu liệt kê những gì sẽ đổi hoặc đã đổi, theo dạng *giá trị cũ → giá trị mới*. Ví dụ: Hiệu lực đến 30/04/2024 → 30/04/2029.
- F7. **Nhật ký cập nhật và hoàn tác.** Mỗi lần cập nhật được ghi lại gồm thời điểm, file, vị trí và các thay đổi. Bấm **Hoàn tác** thì vị trí trở về đúng như trước lần đó.
- F8. **Thay thế thiết bị.** Khi một vị trí nhận số chế tạo mới, thiết bị cũ chuyển vào *Lịch sử thay thế* của vị trí, kèm số chế tạo, kiểu và khoảng thời gian lắp. Thay thế luôn vào mục Chờ bạn xem (R11).
- F9. **Chi tiết vị trí**, gồm 3 thẻ:
  - *Thông tin*: thiết bị đang lắp, hạn, kế hoạch, lịch sử kiểm định, lịch sử thay thế. Nút **Sửa** để nhập hệ số nhân, CT ratio, PT ratio, hạn PDM, số QĐ PDM, kế hoạch PDM.
  - *Kết quả kiểm định*: chọn một lần, xem hạng mục và bảng sai số.
  - *So sánh qua các năm* (xem F14).
- F10. **Trạng thái hạn** gồm Quá hạn, Gấp, Sắp hết hạn, Còn hạn, Chưa có hạn. Có ô đếm; bấm vào ô nào thì danh sách lọc đúng các vị trí đó. Thêm nhãn "PDM hết hạn" và "Không đạt".
- F11. **Tìm và lọc:** tìm theo tên thiết bị, số chế tạo, số tem, số GCN; lọc theo nhóm, trạng thái hạn và tính chất.
- F12. **Xuất Excel, 2 nút:**
  - *Báo cáo đúng mẫu*: 3 sheet Công tơ, TU, TI; đúng cột và thứ tự của bảng tổng hợp hiện tại; mục I. NMTĐ Đồng Nai 3, II. NMTĐ Đồng Nai 4.
  - *Theo bộ lọc đang xem*.
- F13. **Cài đặt** (hộp thoại nhỏ): số ngày Sắp hết hạn (mặc định 60), số ngày Gấp (mặc định 30), chu kỳ kế hoạch (công tơ 3 năm, TU/TI 5 năm), ngưỡng thay đổi khi so sánh (sai số 0,10 %, góc δ 1,0 phút).
- F14. **So sánh sai số qua các năm** (thẻ trong chi tiết thiết bị). Mỗi lần đẩy thêm giấy của năm cũ (ví dụ 2020, 2021) thì lần đó tự vào so sánh, không cần làm gì thêm.
  - **Cách so:** *Hai lần* (chọn Lần gốc và So với lần) hoặc *Nhiều lần* (đánh dấu các năm cần xem, ít nhất 2).
  - **Đại lượng:** công tơ chọn Giao Wh, Giao Varh, Nhận Wh, Nhận Varh; TU/TI chọn cuộn, rồi F (%) hoặc δ (phút).
  - **Ô tóm tắt:** mỗi năm có sai số lớn nhất (trị tuyệt đối) và trung bình; số điểm thay đổi từ ngưỡng trở lên; điểm thay đổi nhiều nhất.
  - **Biểu đồ:** trục ngang là điểm đo (1, 2, 3…), mỗi năm một đường.
  - **Bảng:** mỗi điểm đo một dòng, mỗi năm một cột, cột Chênh lệch = năm sau cùng trừ năm đầu tiên được chọn; chênh từ ngưỡng trở lên thì tô vàng. Điểm không đo (ghi "/") để trống và bỏ qua.
  - **Xu hướng một điểm:** bấm một dòng thì thấy điểm đó qua mọi năm. Mặc định là điểm thay đổi nhiều nhất.
- F15. **Chatbot hỏi đáp** (mọi vai trò đều dùng được). Nút nổi góc phải dưới, mở khung chat trên mọi màn hình. Trả lời bằng tiếng Việt dựa trên dữ liệu sổ (vị trí, thiết bị đang lắp, hạn kiểm định, kết luận, sai số, lịch sử thay thế); Claude tra sổ qua các công cụ chỉ đọc nên con số lấy đúng từ sổ. Không sửa dữ liệu. Mỗi tài khoản một cuộc trò chuyện được lưu lại, có nút Xóa. Mỗi câu hỏi là một lần gọi AI (có tốn phí).
- F16. **Chi phí AI** (thẻ trong màn hình Đẩy file & cập nhật; từ Quản lý kỹ thuật trở lên). Mỗi lần gọi AI (đọc file, hỏi đáp) ghi số token vào, token ra và tiền theo bảng giá của mô hình; xem tổng, theo tính năng, theo file (kèm tiền mỗi trang) và từng lần gọi. Tiền đổi ra đồng theo tỷ giá đặt trong `.env`.

## Dữ liệu
| Loại thông tin | Các mục | Lấy từ đâu | Ví dụ thật |
|---|---|---|---|
| Vị trí đo đếm (cố định) | Nhà máy, Loại, Vị trí lắp đặt, Tên thiết bị, Pha, **Tính chất** | Bảng theo dõi (nạp sẵn) | Đồng Nai 3 · TU · TBA 220kV Đồng Nai 3 · TUC212 · A · Chính, Dự phòng 1 |
| Thiết bị đang lắp: trên giấy | Kiểu, Nhà sản xuất (hãng), Số chế tạo, Năm sản xuất, Tỷ số / định mức, Cấp chính xác, Dung lượng | Giấy (tự cập nhật); lúc đầu lấy từ bảng | TI 1901825: IOSK 245, Trench, 2013, 600/1-1-1-1 A, 0,2 – 5P20 – 5P20 – 5P20, 30 VA |
| Thiết bị đang lắp: nhập tay | Hệ số nhân, CT ratio, PT ratio, Hạn PDM, Số QĐ PDM, Kế hoạch PDM | Nút Sửa ở chi tiết; lúc đầu lấy từ bảng | Công tơ 231M Đồng Nai 3: hệ số nhân 1, 300/1A, 220/0.11, PDM 30/8/2029, 1811/QĐ-TĐC ngày 22/8/2019 |
| Lần kiểm định | Loại giấy (GCN / Biên bản), Số GCN, Đơn vị kiểm định, Phương pháp, Ngày thực hiện, Ngày cấp, Hiệu lực đến, Kết luận, Số tem, File gốc + trang | Giấy | 240500285/TNĐMN-ĐL · ĐLVN 329:2019 · 12/04/2024 · 10/10/2024 · 30/04/2029 · Đạt · C 45061 |
| Thông tin thêm trên biên bản công tơ | Năm sản xuất, Điện áp, Dòng điện, Cấp chính xác, Hằng số, Tỉ số cài đặt TU, TI, Hệ số nhân, Số lần lập trình, Ngày lập trình, Chì niêm, Nơi sử dụng, Người thực hiện | Biên bản | 20017051 (2026): 3x63.5/110 V · 3x1(1.2) A · TU 220000/110 · TI 600/1 · x1M · lập trình 26 lần, 27/10/2021 · tem VN/N508 – A03234 |
| Hạng mục kiểm tra | Tên, Kết quả | Trang kết quả | Công tơ 20017051: 10 hạng mục "Đạt"; TI/TU: bên ngoài, kỹ thuật, cực tính |
| Sai số công tơ | Stt, Pha, Tải (%In), Cos, Giao Wh, Giao Varh, Nhận Wh, Nhận Varh; dòng 30–33 là Umax/Umin | Trang kết quả / biên bản | 20017051 dòng 2 (ABC, 100, cos 1): 2024 −0,030 / −0,100 / −0,090 / −0,090; 2026 −0,02 / −0,05 / −0,06 / −0,07 |
| Sai số TU, TI | Cuộn (kèm cấp chính xác), Dung lượng, Mức (%In/%Un), F (%), δ (phút) | Trang kết quả / biên bản | TI 1901825 (2024), 1S1–1S2, 100%, 100% In: F −0,067, δ +3,4. TI 2101036 (2026), 1S1–1S2, 30 VA, 100% In: F −0,081, δ +0,9 |
| Kế hoạch kiểm định | Ngày | **Tự tính** = Hiệu lực đến + 3 năm (công tơ) hoặc + 5 năm (TU/TI); sửa được | TU 13004525: 30/04/2029 + 5 năm = 30/04/2034 (xem Cần xác nhận) |
| Lịch sử thay thế | Số chế tạo cũ, Kiểu cũ, Từ ngày – đến ngày | Tự ghi khi thay thế | |
| Nhật ký cập nhật | Thời điểm, File, Vị trí, Danh sách thay đổi (cũ → mới), Cách cập nhật (tự động / bạn duyệt), Đã hoàn tác chưa | Tự ghi | |

**Giấy mới không ghi đè** các mục nhập tay (hệ số nhân, CT/PT, PDM) và tính chất.

**Hạn của vị trí** (theo hiệu lực trên giấy):
- Lấy Hiệu lực đến trên GCN của lần kiểm định mới nhất.
- Lần mới nhất là biên bản (không có hiệu lực) thì giữ hạn đang có, tức kế hoạch của bảng, cho đến khi có GCN (xem Cần xác nhận).
- Vị trí chưa có giấy nào thì tạm lấy cột Kế hoạch của bảng theo dõi lúc nạp sẵn, ghi "(theo bảng theo dõi)".
- Không có cả hai thì là "Chưa có hạn".

**Trạng thái hạn**, tính theo số ngày từ hôm nay đến hạn:
- **Quá hạn:** nhỏ hơn 0.
- **Gấp:** từ 0 đến 30.
- **Sắp hết hạn:** từ 31 đến 60.
- **Còn hạn:** hơn 60.
- **Chưa có hạn:** không có hạn.

Năm trạng thái không chồng lên nhau.

**Khóa so sánh sai số** (ghép điểm giữa các năm):
- Công tơ: Pha + Tải (%In) + Cos. Dòng Umax/Umin ghép riêng. "0.5L" và "0,5L" là một. Cột Wh, Varh, Wh (2), Varh (2) của GCN 2024 được hiểu là Giao Wh, Giao Varh, Nhận Wh, Nhận Varh của biên bản 2026.
- TU, TI: Cuộn + Dung lượng quy về % định mức + Mức. Giấy 2024 ghi 100 % / 25 %, biên bản 2026 ghi 30 VA / 7,5 VA (TI) hoặc 150 VA / 37,5 VA (TU), nên quy cùng về 100 % / 25 % theo dung lượng lớn nhất của cuộn.
- Số đọc đưa về cùng một cách ghi: dấu chấm hay dấu phẩy, có hay không dấu "+".

Chỉ so các lần kiểm định của **cùng một thiết bị** (cùng số chế tạo). Sau khi thay thế, việc so sánh bắt đầu lại từ thiết bị mới.

## Màn hình
- **Đăng nhập (mọi màn hình):** cần đăng nhập bằng tên đăng nhập và mật khẩu (mật khẩu lưu dạng băm, không lưu chữ thật). Ở lại đăng nhập 7 ngày, không khóa khi nhập sai. Ba vai trò:
  - **Chỉ xem:** xem sổ, Tổng quan, Lịch, Cảnh báo, Báo cáo; xuất Excel; mở file gốc. Không có mục Đẩy file & cập nhật, không có nút Sửa.
  - **Quản lý kỹ thuật:** như Chỉ xem, thêm đẩy file, duyệt phiếu, hoàn tác, sửa thông số tay (Hệ số nhân, CT/PT, PDM).
  - **Quản trị:** toàn quyền, thêm Cài đặt và màn hình Tài khoản.
  - Lần đầu bật ứng dụng có sẵn tài khoản **admin** (mật khẩu ban đầu Admin@123); đăng nhập lần đầu bị buộc đổi mật khẩu. Người mới tạo, hoặc vừa được đặt lại mật khẩu, cũng bị buộc đổi.
  - Menu người dùng ở thanh trên cùng: đổi mật khẩu, đăng xuất. Nhật ký cập nhật ghi thêm người làm (và người hoàn tác).
- **Khung chung (mọi màn hình):**
  - **Thanh trên cùng:** bên trái logo và tên "Hệ thống Giám sát Thiết bị Đo đếm Điện năng"; ở giữa bộ lọc nhanh **Nhà máy** (Tất cả / Đồng Nai 3 / Đồng Nai 4) và **Nhóm** (Công tơ, TU, TI), áp dụng cho mọi màn hình; bên phải menu người dùng, chuông cảnh báo kèm số thiết bị đang có cảnh báo (Quá hạn, Gấp, Sắp hết hạn, Không đạt; đếm trên toàn sổ, bấm vào mở màn hình Cảnh báo) và giờ cập nhật dữ liệu gần nhất.
  - **Menu bên trái:** Tổng quan; Danh mục thiết bị; Lịch & Kế hoạch kiểm định; Cảnh báo; Báo cáo & Pháp lý; và Đẩy file & cập nhật (giữ lại vì là việc làm hằng ngày).
- M0. **Tổng quan:** 5 ô đếm trạng thái hạn (bấm vào mở Danh mục thiết bị đã lọc đúng trạng thái đó); bảng "Việc sắp đến hạn" (Quá hạn, Gấp, Sắp hết hạn, gần nhất trước, tối đa 12 dòng); khung "Cần chú ý" đếm Không đạt; nút chính "Đẩy file lên".
- M4. **Lịch & Kế hoạch kiểm định:** hai cách xem, theo Hạn kiểm định hoặc theo Kế hoạch; thiết bị gom theo tháng, mỗi dòng có hạn, còn bao nhiêu ngày, kế hoạch, trạng thái. Thiết bị chưa có ngày được đếm ở cuối trang. Nút Cài đặt để đổi chu kỳ kế hoạch.
- M5. **Cảnh báo:** danh sách thiết bị có cảnh báo, lọc theo loại (Quá hạn, Gấp, Sắp hết hạn, Không đạt), mỗi loại có số đếm; mức đỏ xếp trước. Chỉ dựa trên giấy kiểm định đã đẩy lên.
- M6. **Báo cáo & Pháp lý:** hai nút xuất Excel (đúng mẫu; theo bộ lọc trên cùng) và bảng "Giấy kiểm định gốc" (loại giấy, ngày, số GCN, số tem, hiệu lực, nút Mở file gốc), có ô tìm.
- M7. **Tài khoản (chỉ Quản trị):** bảng tài khoản (tên đăng nhập, họ tên, vai trò, tình trạng); thêm người dùng kèm mật khẩu tạm; đổi vai trò; đặt lại mật khẩu; khóa hoặc mở khóa. Không xóa tài khoản. Luôn còn ít nhất một quản trị đang hoạt động; không tự khóa mình.
- M1. **Danh mục thiết bị** (trước gọi là Thiết bị; nhà máy và nhóm chọn ở thanh trên cùng, không còn thẻ chọn nhà máy riêng):
  - Đầu trang có nút chính "Đẩy file lên", nút Xuất báo cáo đúng mẫu, nút Xuất theo bộ lọc và nút Cài đặt.
  - 5 ô đếm, một hàng tìm kiếm và nút Bộ lọc (trạng thái, tính chất).
  - Danh sách chia 3 nhóm, mỗi dòng hiện **đủ thông tin như bảng theo dõi**. Bảng rộng thì cuộn ngang; cột Tên thiết bị (bên trái), cột **Kết quả kiểm định** và cột Trạng thái (bên phải) luôn đứng yên.
    - Kết quả kiểm định lấy từ giấy mới nhất: Kết luận (Đạt / Không đạt), số hạng mục đạt (ví dụ 10/10), sai số lớn nhất (công tơ: lớn nhất trong các cột Wh, Varh; TU/TI: lớn nhất của F). Bấm vào để mở chi tiết ở thẻ Kết quả kiểm định. Vị trí chưa có giấy ghi "Chưa có giấy".
    - Công tơ: Tên thiết bị, Nhà máy, Vị trí lắp đặt, Tính chất, Loại công tơ, Kiểu công tơ, Số chế tạo, Hệ số nhân, CT ratio, PT ratio, Cấp chính xác, Ngày kiểm định gần nhất, Số tem, Hạn kiểm định · còn N ngày, Kế hoạch kiểm định, Hạn PDM, Số QĐ PDM, Trạng thái.
    - TU, TI: Tên thiết bị · Pha, Nhà máy, Vị trí lắp đặt, Tính chất, Kiểu, Nhà sản xuất, Số chế tạo, Tỷ số biến, Dung lượng, Cấp chính xác, rồi các cột hạn như công tơ. Mỗi bộ 3 pha có một dòng tiêu đề (trạng thái xấu nhất của bộ), bấm để thu gọn.
- M2. **Đẩy file & cập nhật:**
  - Vùng kéo thả.
  - Kết quả lần đẩy gồm 2 mục:
    - **Đã tự cập nhật (n):** mỗi phiếu ghi vị trí và các thay đổi cũ → mới, có nút Hoàn tác.
    - **Chờ bạn xem (n):** ảnh trang gốc, các ô AI đọc được (ô cần xem tô vàng kèm lý do), các thay đổi sẽ áp dụng, hạng mục và sai số; có nút Cập nhật và Bỏ qua.
  - Thẻ **Nhật ký** liệt kê các lần cập nhật trước, có nút Hoàn tác.
- M3. **Chi tiết vị trí** (mở từ M1, không lên menu): 3 thẻ như F9, cùng hộp thoại Sửa. Thẻ Thông tin có ô "Kết quả kiểm định gần nhất" (kết luận, hạng mục đạt, sai số lớn nhất, số GCN) và nút "Xem đầy đủ kết quả".
- Cài đặt: hộp thoại mở từ M1.

## Quy tắc kiểm tra
Mỗi quy tắc dưới đây làm phiếu vào mục **Chờ bạn xem**, trừ R1 là chặn hẳn, R9 và R10 không làm phiếu phải chờ.
- R1 (`thieu_bat_buoc`). Thiếu Số chế tạo, Số GCN, Hiệu lực đến hoặc Kết luận, hoặc không xác định được vị trí. Khi đó **không cập nhật được** và báo ô còn thiếu. Với biên bản kiểm định thì không bắt buộc Số GCN và Hiệu lực đến.
- R2 (`lech_so_gcn`). Số GCN ở trang GCN khác số ở trang kết quả.
- R3 (`lech_so_che_tao`). Số chế tạo ở trang GCN khác "Số sản xuất" ở trang kết quả.
- R4 (`ngay_sai`). Hiệu lực đến không sau Ngày cấp, hoặc Ngày thực hiện sau Ngày cấp.
- R5 (`ai_khong_chac`). AI đọc không chắc, ví dụ dấu đỏ đè lên chữ.
- R6 (`trung_gcn`). Số GCN đã có trong sổ. Hỏi bỏ qua hay ghi đè.
- R7 (`khong_dat`). Kết luận hoặc một hạng mục "Không đạt". Phiếu vẫn cập nhật được và gắn nhãn đỏ.
- R8 (`lech_voi_so`). Ngày thực hiện hoặc số tem trên giấy khác giá trị trong sổ của **cùng lần kiểm định**. Nếu chỉ do đảo ngày và tháng thì ghi "nghi đảo ngày/tháng".
  - Ví dụ: TU 13004525 có giấy ghi 12/04/2024, sổ (nạp từ bảng) ghi 4/12/2024. TI 1901825 cũng vậy.
- R9 (`giay_cu_hon`). Ngày trên giấy cũ hơn lần mới nhất trong sổ. Giấy **tự vào lịch sử** theo đúng thứ tự ngày, không đổi hạn, không phải chờ. Đây chính là cách bổ sung kết quả các năm 2020, 2021 để so sánh.
  - Ví dụ: công tơ 20017051 có GCN 2024, sổ đã có biên bản 03/04/2026.
- R10 (`pdm_het_han`). Hạn PDM trước hôm nay thì gắn nhãn vàng "PDM hết hạn". Nhãn này chỉ hiện trong danh sách, không làm phiếu phải chờ.
- R11 (`thay_the`). Số chế tạo trên giấy khác thiết bị đang lắp tại vị trí tìm được theo "Nơi sử dụng". Hiện "Thay thế: số cũ → số mới" và chờ bạn xác nhận. Nếu giấy là của **thiết bị đã tháo** (ngày cũ hơn ngày thay, hoặc kết luận Không đạt, cùng ngày với giấy "công tơ mới") thì đưa vào Lịch sử thay thế, không thay thiết bị đang lắp.
- R12 (`trung_noi_dung`). Cùng số chế tạo, cùng ngày thực hiện và cùng bảng sai số với một lần đã có thì bỏ qua, ghi "trùng với …". Ví dụ: "Thong so kiem dinh cac cong to.pdf" (26 trang) là 13 biên bản công tơ Đồng Nai 3, trùng với các file lẻ cùng thư mục.
- R13 (`thieu_dau`). Trong bảng F/δ, một số không có dấu + hoặc − trong khi các số khác đều có dấu. Tô vàng để bạn xem. Ví dụ: TI 271 pha A Đồng Nai 3 (2101036), cuộn 2S1–2S2, 30 VA, 120% In ghi "0,062", các mức khác của dòng đó đều âm.
- R14 (`pdm_thiet_bi_cu`). Sau khi thay thiết bị, hạn PDM và số QĐ PDM vẫn là của thiết bị cũ thì nhắc nhập lại bằng nút Sửa.

**Thử trên số liệu thật** (hôm nay 12/12/2026, sổ nạp từ bảng theo dõi): đẩy 3 GCN mẫu lên thì **2 phiếu vào mục Chờ bạn xem**, 1 phiếu tự vào lịch sử.
- Công tơ 20017051 bị R9 (giấy 2024 cũ hơn lần 3/4/2026 trong sổ): tự vào lịch sử, không đổi hạn (người dùng chọn ngày 14/12/2026).
- TI 1901825 và TU 13004525 bị R8 (nghi đảo ngày/tháng).

Không phiếu nào bị R2 đến R7 hoặc R11.

**Thử trên thư mục "ket qua kiem dinh cong to 2026"** (biên bản có lớp chữ, đọc được không cần ảnh):
- 23 biên bản công tơ, mỗi biên bản 33 dòng sai số: 20 công tơ đang lắp (khớp số chế tạo trong sổ, kết luận "Đạt yêu cầu kỹ thuật đo lường") và 3 công tơ cũ Đồng Nai 3 đã thay: 232M 17029749 (Không đạt cấp chính xác 0.2Wh), H1 13130609 và TD92 13130607 (Không đạt cấp chính xác 0.5Wh). Ba công tơ cũ vào Lịch sử thay thế (R11).
- Biên bản TU-TI (8 trang): TI 271 pha A, B Đồng Nai 3; TI 272 Đồng Nai 3 (3 pha); TI 272 Đồng Nai 4 (3 pha); TU 273 Đồng Nai 3 (3 pha). Có 1 chỗ R13.
- "Thong so kiem dinh cac cong to.pdf" trùng (R12).
- 3 file "Bien ban…" là bản scan biên bản làm việc, nghiệm thu: chỉ lưu kèm.
- Tem trên biên bản 2026 là VN/N508 – A032xx, khác tem VN/N14-A73xxx trong bảng theo dõi, nên số tem trong sổ được cập nhật theo biên bản.
- **So sánh 2024 ↔ 2026, công tơ 20017051 (231M Đồng Nai 4):** khớp 29 điểm (dòng 1–29); dòng 30–33 năm 2026 không đo. Giao Wh: lớn nhất 0,180 (2024) và 0,130 (2026); 4/29 điểm thay đổi từ 0,10 trở lên, nhiều nhất là B · 100% In · cos 1: −0,140 → +0,040 (+0,180). Xét cả 4 cột: lớn nhất 0,26 (2024), 0,38 (2026, Nhận Varh A · 50% · 0,5L).

## Cần xác nhận
- **Kế hoạch = ngày hết hạn trên giấy + chu kỳ.** Với TU 13004525: hiệu lực 30/04/2029, kế hoạch tính ra **30/04/2034**. Nếu ý bạn là kiểm định lại ngay khi giấy hết hạn, thì kế hoạch là 30/04/2029, hoặc ngày thực hiện 12/04/2024 + 5 năm = 12/04/2029. Bản đầu làm đúng như bạn nói và sửa được trong Cài đặt.
- **Hạn khi chỉ có biên bản:** biên bản 2026 không ghi hiệu lực. Công tơ 20017051 có GCN 2024 hiệu lực 30/04/2027, bảng ghi kế hoạch 03/04/2027 (ngày kiểm định + 1 năm). Đề xuất giữ hạn theo bảng cho đến khi đẩy GCN 2026 lên.
- **Giao/Nhận:** cột "Wh, Varh, Wh (2), Varh (2)" trên GCN 2024 được hiểu là Giao Wh, Giao Varh, Nhận Wh, Nhận Varh như biên bản 2026.
- **Ngưỡng thay đổi** khi so sánh: 0,10 % cho sai số, 1,0 phút cho góc δ. Với 20017051, 4/29 điểm Giao Wh bị tô vàng.
- **PDM của công tơ mới thay:** 232M, H1, TD92 Đồng Nai 3 đã thay công tơ năm 2026, nhưng bảng vẫn ghi PDM 2009 (30/12/2019) và 2008 (30/9/2018). Nhiều khả năng đây là PDM của công tơ cũ. Ứng dụng nhắc nhập lại (R14).
- **Thay thế luôn chờ xem** (R11), kể cả khi mọi ô khác đều sạch.
- **Mốc cảnh báo** 60 và 30 ngày, sửa được trong Cài đặt.

## Dùng AI
- **Đầu vào:** ảnh từng trang PDF, hoặc chữ trong file Word.
- **AI trả về:** danh sách giấy tìm thấy. Mỗi giấy gồm:
  - loại (GCN đầy đủ hay chỉ kết quả), trang bắt đầu và kết thúc;
  - các mục "trên giấy" trong bảng Dữ liệu, kèm Nơi sử dụng nguyên văn;
  - số GCN và số sản xuất ở trang kết quả;
  - hạng mục, bảng sai số;
  - mức tin cậy từng ô.
- **Ứng dụng làm tiếp:** tìm vị trí, so với sổ, áp quy tắc, tự cập nhật phiếu sạch.
- **Người duyệt:** phiếu chờ xem do bạn quyết định. Mọi lần cập nhật đều hoàn tác được.

## Ghi chú kỹ thuật
- **Thư mục kết quả 2026:** biên bản công tơ 2 trang, có lớp chữ; mỗi công tơ một file theo tên điểm đo ("232M cũ", "232M mới"…). Biên bản TU-TI 8 trang, mỗi trang 1–2 pha, bảng F/δ theo cuộn và dung lượng VA. Chữ tiếng Việt trong PDF cần chuẩn hóa dạng dấu (NFC) trước khi so.
- **GCN mẫu:**
  - 7 trang scan gồm 3 GCN: công tơ ở trang 1–3, TI ở trang 4–5, TU ở trang 6–7.
  - Bảng sai số công tơ có 33 dòng, kéo sang trang 3; dòng 30–33 chỉ có 2 cột.
  - TU/TI có một bảng F/δ cho mỗi cuộn đo lường, 2 mức dung lượng (100%, 25%) và 3 đến 4 mức dòng hoặc áp.
- **Bảng theo dõi:** chỉ dùng **một lần** để nạp sẵn 116 vị trí (Bảng 1: 20 công tơ, Bảng 2: 36 TU, Bảng 3: 60 TI) cùng tính chất và các mục nhập tay ban đầu. Không phải chức năng dùng hằng ngày.
  - Ngày ghi kiểu d/m/yyyy.
  - Ô trống thì giữ trống.
  - Các pha có thể khác nhau trong cùng một bộ, ví dụ TI 271 pha C của Đồng Nai 3.
- **Nhận ra vị trí từ "Nơi sử dụng":** chuẩn hóa chữ hoa/thường, dấu cách, "TU C212" và "TUC212", "NMTĐ" và "Nhà máy Thủy điện".
- **Hiển thị:** ngày dd/mm/yyyy; số kiểu −0,067.
- Nội dung file được gửi tới Anthropic để đọc. Khóa API để trong `.env`.

## Tiêu chí chấp nhận
- [ ] C1. Mở ứng dụng lần đầu, chọn Đồng Nai 3 thì thấy Công tơ (10), TU (18), TI (30). Bộ TUC212 có 3 pha với số chế tạo 13004525, 13004528, 13004529 và tính chất "Chính, Dự phòng 1".
- [ ] C2. Đẩy GCN mẫu 7 trang lên thì thấy 3 phiếu ghép đúng vị trí: TI 271 pha C Đồng Nai 3 (trang 4–5) và TUC212 pha A Đồng Nai 3 (trang 6–7) ở mục Chờ bạn xem; Công tơ 231M Đồng Nai 4 (trang 1–3) ở mục Đã tự cập nhật, vào lịch sử, hạn không đổi.
- [ ] C3. Phiếu TU có ô Ngày thực hiện tô vàng: "Giấy ghi 12/04/2024, sổ ghi 04/12/2024 – nghi đảo ngày/tháng". Mục Thay đổi gồm: Ngày kiểm định 04/12/2024 → 12/04/2024; Hạn 04/12/2029 (theo bảng) → 30/04/2029 (theo GCN); Kế hoạch 04/12/2029 → 30/04/2034.
- [ ] C4. Bấm Cập nhật phiếu TU thì chi tiết TUC212 pha A có hạn 30/04/2029 "theo GCN 240500286/TNĐMN-ĐL", có hạng mục và bảng sai số 2 cuộn. Nhật ký có thêm 1 dòng.
- [ ] C5. Bấm Hoàn tác dòng nhật ký đó thì TUC212 pha A trở về hạn 04/12/2029 (theo bảng theo dõi).
- [ ] C6. Đẩy lên một giấy sạch (dữ liệu thử, đúng số chế tạo, không lệch) thì phiếu vào mục Đã tự cập nhật luôn, không cần bấm gì.
- [ ] C7. Đẩy lên giấy cho vị trí TI 271 pha C Đồng Nai 3 nhưng số chế tạo mới (dữ liệu thử) thì phiếu chờ xem với "Thay thế: 1901825 → số mới". Cập nhật xong, thiết bị 1901825 nằm trong Lịch sử thay thế, và vị trí vẫn chỉ là 1 (TI Đồng Nai 3 vẫn 30).
- [ ] C8. Đẩy riêng trang kết quả kiểm định của TI (trang 5) thì phiếu ghép vào lần kiểm định 240500285/TNĐMN-ĐL theo số GCN, và bổ sung hạng mục, sai số.
- [ ] C9. Phiếu công tơ có 10 hạng mục "Đạt" và 33 dòng sai số; dòng 2 có Wh −0,030, Varh −0,100.
- [ ] C10. Ở chi tiết công tơ H1 Đồng Nai 3, sửa hạn PDM từ 30/09/2018 thành 30/09/2028; sau đó đẩy giấy mới của công tơ này lên thì hạn PDM vẫn là 30/09/2028.
- [ ] C11. Với dữ liệu thử có hạn 10/12/2026, 06/01/2027 và 31/01/2027: ngày 12/12/2026 lần lượt là Quá hạn, Gấp (25 ngày), Sắp hết hạn (50 ngày). Bấm ô "Gấp" thì chỉ còn vị trí Gấp.
- [ ] C12. Đẩy GCN 2024 và biên bản 2026 của công tơ 20017051 lên. Thẻ So sánh, Hai lần 2024 → 2026, Giao Wh: dòng ABC · 100% In · cos 1 có −0,030 → −0,020, chênh +0,010; ô tóm tắt ghi "4 / 29" điểm thay đổi từ 0,1 trở lên; nhiều nhất là B · 100% In · cos 1, +0,180 (tô vàng).
- [ ] C14. Đẩy cả thư mục "ket qua kiem dinh cong to 2026" lên thì 20 công tơ đang lắp có thêm lần 2026, tem VN/N508 – A032xx; 3 công tơ cũ (17029749, 13130609, 13130607) vào Lịch sử thay thế với kết luận Không đạt; file "Thong so kiem dinh cac cong to.pdf" báo trùng; TI 271 pha A có ô "0,062" tô vàng.
- [ ] C15. Sau khi đẩy thêm giấy năm 2021 của 20017051 (dữ liệu thử), chọn Nhiều lần thì thấy 3 cột 2021, 2024, 2026, biểu đồ 3 đường; Chênh lệch là 2026 trừ 2021. TI 271 pha A: dung lượng 100% (2021) và 30 VA (2026) ghép cùng một dòng.
- [ ] C16. Chưa đăng nhập thì mọi trang chỉ hiện màn hình đăng nhập. Đăng nhập admin / Admin@123 lần đầu thì bị buộc đổi mật khẩu; đổi xong mới vào được ứng dụng. Mật khẩu trong cơ sở dữ liệu là chuỗi băm, không đọc ra được.
- [ ] C17. Tài khoản Chỉ xem: không thấy mục Đẩy file & cập nhật, Tài khoản, nút Sửa, nút Cài đặt; gọi thẳng các chức năng cập nhật thì bị từ chối. Quản lý kỹ thuật: đẩy file, duyệt, hoàn tác, sửa thông số được nhưng không thấy Cài đặt và Tài khoản. Quản trị: thấy tất cả.
- [ ] C18. Quản trị thêm người dùng, đổi vai trò, đặt lại mật khẩu, khóa; người bị khóa hoặc bị đặt lại mật khẩu bị đăng xuất ngay. Không khóa hoặc hạ quyền được quản trị cuối cùng. Nhật ký cập nhật ghi đúng tên người đẩy file, duyệt và hoàn tác.
- [ ] C13. Xuất báo cáo đúng mẫu thì có 3 sheet, có mục I và II; "Số ngày hết hạn" của công tơ 231M Đồng Nai 3 là 110 khi xuất ngày 12/12/2026.

- C19. Bấm nút chat nổi ở góc phải mở khung chat. Hỏi "công tơ nào sắp hết hạn ở Đồng Nai 3?" thì chatbot trả lời đúng theo sổ, kể tên thiết bị và ngày hạn; hỏi thứ không có trong sổ thì nói rõ không có, không bịa. Chatbot không thêm, sửa, xóa được gì trong sổ.
- C20. Đóng trình duyệt mở lại vẫn thấy cuộc trò chuyện cũ của chính tài khoản đó; tài khoản khác không thấy. Có nút Xóa cuộc trò chuyện. AI lỗi hoặc hết tiền thì hiện thông báo tiếng Việt, tin nhắn đã gửi không mất. Chưa đăng nhập thì không gọi được chatbot.
- C21. Sau khi đọc một file, thẻ Chi phí AI hiện đúng số token vào/ra và tiền của lần đọc đó, gắn đúng tên file và người đẩy; tính được tiền mỗi trang. Mỗi câu hỏi chatbot cũng được ghi. Tài khoản Chỉ xem không xem được. Lần gọi bị cắt cụt (đã tốn tiền) vẫn được ghi.

## Giai đoạn
### GĐ1. Sổ vị trí và chi tiết
- Chức năng: F1, F2, F9 (thẻ Thông tin, nút Sửa)
- Hoàn thành khi: C1, C10 (phần sửa tay)

### GĐ2. Đẩy file, AI đọc, tự cập nhật
- Chức năng: F3, F4, F5, F6, F7, F8, F9 (thẻ Kết quả)
- Hoàn thành khi: C2, C3, C4, C5, C6, C7, C8, C9, C10

### GĐ3. Cảnh báo, tra cứu, xuất báo cáo
- Chức năng: F10, F11, F12, F13
- Hoàn thành khi: C11, C13

### GĐ4. So sánh sai số qua các năm
- Chức năng: F9 (thẻ So sánh), F14
- Hoàn thành khi: C12, C14, C15

### GĐ5. Đăng nhập và phân quyền
- Chức năng: đăng nhập, 3 vai trò, màn hình Tài khoản, ghi người làm vào Nhật ký (mô tả ở mục Màn hình)
- Hoàn thành khi: C16, C17, C18

### GĐ6. Chatbot hỏi đáp
- Chức năng: F15 Chatbot
- Hoàn thành khi: C19, C20, C21

## Để sau
- So với giới hạn cấp chính xác (ví dụ 0,2s: ±0,2 % ở cos 1), cần chuyên môn xác nhận từng điểm.
- So sánh toàn bộ thiết bị giữa 2 năm trên một bảng (mỗi thiết bị một dòng).
- Tổng hợp theo năm.
- Thêm hoặc bớt vị trí đo đếm trong ứng dụng.

- Cảnh báo mất áp, mất dòng, lệch sản lượng giữa công tơ chính và dự phòng (cần dữ liệu đo trực tiếp).
- Bộ lọc theo Tổ máy, Xuất tuyến, Điểm đo ranh giới (sổ chưa có các trường này).
- Lịch sử niêm phong kẹp chì.
- Khóa tạm sau nhiều lần nhập sai mật khẩu, email nhắc hạn, quên mật khẩu tự động.
