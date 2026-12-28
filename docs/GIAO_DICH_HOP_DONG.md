# Giao dịch hợp đồng

## Kiểm tra trên máy cá nhân

Dùng backend có kết nối API. Khi khởi động, backend tự áp dụng migration 008. Nếu đang dùng PGlite thử nghiệm với dữ liệu mẫu, giữ nguyên thư mục dữ liệu. Không bật SEED_DEMO trên database thật.

Mở **Khác → Giao dịch**, chọn **HD-001/2024 · KSInvest**. Cũng có thể mở tab **Giao dịch** trong Hợp đồng hoặc Khách hàng. Bộ lọc hỗ trợ tìm theo hợp đồng, tên khách hàng được phép xem, mã giao dịch, mã ngân hàng, ghi chú, ngày hiệu lực, trạng thái và loại giao dịch.

Bản mẫu có 5 giao dịch. Khởi động lại không tạo trùng. Nếu hợp đồng đầu tiên đã đổi thông tin nhận diện hoặc đã có lịch sử, hệ thống bỏ qua việc thêm mẫu.

| Giao dịch | Trạng thái | Ảnh hưởng |
|---|---|---|
| Rút 200 triệu | Đã đối soát | Vốn 1,2 tỷ còn 1 tỷ |
| Lãi tháng 02/2025, 15 triệu | Đã đối soát | Dư gốc giữ nguyên |
| Rút 100 triệu | Chờ chi | Giữ 100 triệu, còn 900 triệu có thể rút |
| Lãi tháng 04/2025, 15 triệu | Chờ duyệt | Chưa cộng vào lãi đã trả |
| Rút 50 triệu | Nháp | Chưa giữ gốc |

## Quyền theo hợp đồng

| Tài khoản mẫu | Thao tác thử trên HD-001 |
|---|---|
| hapt | Tạo, gửi duyệt hoặc hủy yêu cầu của mình trước khi duyệt |
| hunglv | Phê duyệt, từ chối, hủy yêu cầu đã duyệt trước khi chi |
| hongpt | Nhập mã ngân hàng, thời điểm thực hiện và mã hoặc liên kết chứng từ để đối soát |
| tuanvm | Chỉ xem |
| lanht | Không thấy giao dịch trên hợp đồng này |

Quản trị viên chọn hợp đồng rồi bấm **Phân quyền giao dịch**. Một tài khoản có thể nhận một vai trò bổ sung trên mỗi hợp đồng. Quyền này cho phép xem thông tin tài chính trong app Giao dịch. Quyền xem chi tiết hợp đồng và hồ sơ khách hàng vẫn theo phân quyền gốc. Gỡ quyền bổ sung khôi phục quyền theo bản ghi. Tài khoản chỉ xem không thể ghi.

Nếu không có vai trò bổ sung, người có quyền ghi và thấy hợp đồng có thể tạo yêu cầu. Quản lý được duyệt trong phạm vi của mình. Quản trị viên xem tất cả, cấp quyền, lập và duyệt. Chỉ người được cấp quyền kế toán riêng mới đối soát. Người lập, người duyệt và người đối soát phải là ba tài khoản khác nhau, kể cả quản trị viên.

## Quy tắc ghi sổ

- Hợp đồng phải thuộc app `hop-dong`, liên kết một khách hàng qua `contracts/customer`, có vốn nguyên dương và trạng thái Đang hiệu lực hoặc Đáo hạn. Ngày hiệu lực giao dịch không trước ngày ký.
- Khi gửi duyệt, hệ thống khóa bản ghi hợp đồng và kiểm tra số dư. Yêu cầu chờ duyệt, chờ chi hoặc chờ xác minh giữ phần gốc. Từ chối hoặc hủy giải phóng số giữ. Không dùng lại mã yêu cầu hoặc mã ngân hàng. Mỗi kỳ lãi YYYY-MM chỉ có một khoản lãi đang xử lý hoặc đã ghi sổ.
- Chỉ khoản đã đối soát được tính vào số dư. Tất toán ghi riêng phần gốc còn lại và lãi trên cùng chứng từ. Xử lý hết yêu cầu đang chờ trước khi tất toán. Trạng thái tất toán hiển thị trong sổ giao dịch, không ghi đè trường trạng thái của hồ sơ hợp đồng.
- Nếu chưa biết kết quả chi, kế toán chọn **Chờ xác minh**. Khi có chứng từ, chọn **Xác nhận đối soát** hoặc **Xác nhận chưa chi**. Trường hợp chưa chi cần lý do và chứng từ để giải phóng số giữ.
- Giao dịch đã đối soát cần bút toán đảo toàn phần có lý do, duyệt và đối soát riêng. Sổ giữ cả hai chứng từ. Không xóa hợp đồng, đổi liên kết khách hàng, số hợp đồng, ngày ký hoặc vốn gốc khi đã có lịch sử.
- Thực chi bằng gốc cộng lãi trước thuế, trừ thuế khấu trừ và phí. Nhập thủ công số tiền nguyên VND theo điều khoản hợp đồng. CRM không tự tính lãi, tải tệp chứng từ lên ngân hàng hay chuyển tiền.
