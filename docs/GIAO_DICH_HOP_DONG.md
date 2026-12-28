# Tra cứu giao dịch hợp đồng

CRM giúp nhân viên hỗ trợ giải thích giao dịch cho khách. Hệ thống nghiệp vụ bên ngoài chịu trách nhiệm thực hiện, tính số dư và thay đổi trạng thái. Hiện chỉ có dữ liệu mẫu, chưa kết nối hệ thống bên ngoài.

## Xem thông tin

Mở **Khác → Giao dịch** hoặc tab **Giao dịch** trong Hợp đồng và Khách hàng. Chọn hợp đồng để xem dư gốc tại giao dịch gần nhất. Tìm theo tên khách hàng được phép xem, số hợp đồng, mã giao dịch hoặc mã ngân hàng. Lọc theo loại, trạng thái và ngày phát sinh theo giờ Việt Nam.

Mở từng dòng để kiểm tra gốc, lãi, thuế, phí, thực chi, dư gốc và ghi chú từ nguồn. Với yêu cầu đang xử lý hoặc không thành công, số tiền yêu cầu có thể khác thực chi. Khi trả lời khách, kiểm tra thời điểm phát sinh, thời điểm cập nhật tại nguồn và thời điểm CRM ghi nhận. Nút **Tải lại** đọc dữ liệu đã lưu ở backend.

## Thử trên máy cá nhân

Khởi động lại backend để áp dụng migration 009. Chỉ dùng SEED_DEMO trên database thử nghiệm. Trên PGlite thử nghiệm, chế độ này bật mặc định. App cần EXPO_PUBLIC_API_URL trỏ tới backend.

Trên hợp đồng mẫu **HD-001/2024 · KSInvest**, dữ liệu mẫu có năm dòng.

| Mã | Trạng thái | Diễn giải |
|---|---|---|
| GD-MAU-001 | Thành công | Rút 200 triệu, dư gốc 1 tỷ |
| GD-MAU-002 | Thành công | Lãi 15 triệu, thực chi 14,25 triệu |
| GD-MAU-003 | Không thành công | Rút 100 triệu bị từ chối, thực chi 0 |
| GD-MAU-004 | Thành công | Lãi 12 triệu, thực chi 11,4 triệu |
| GD-MAU-005 | Đang xử lý | Yêu cầu rút 50 triệu, thực chi 0 |

## Quyền và dữ liệu

- CRM chỉ cung cấp API đọc giao dịch. Quản trị viên vẫn quản lý **Quyền xem giao dịch** theo hợp đồng. Gỡ quyền bổ sung vẫn giữ phạm vi xem theo bản ghi gốc. Quyền tài chính cũ chuyển thành quyền xem. Quyền xem tên và hồ sơ khách hàng được kiểm tra riêng.
- Database giữ lịch sử nội bộ cũ ở bảng contract_transactions. Màn hình chỉ đọc bảng transaction_feed để tránh nhầm yêu cầu cũ với kết quả do nguồn xác nhận. Không xóa database khi nâng cấp.
- Trên database thử nghiệm mới, hapt, hunglv, hongpt và tuanvm có quyền xem giao dịch mẫu. lanht không có quyền bổ sung. Khi nâng cấp database đã có giao dịch, hệ thống giữ phạm vi hiện có.
- Khóa chống trùng là cặp nguồn và mã giao dịch ngoài. Khi bên quản lý nguồn cung cấp định dạng, cần thống nhất mã hợp đồng, cách đồng bộ thay đổi, số tiền và thời điểm cập nhật trước khi nhập dữ liệu thật.
