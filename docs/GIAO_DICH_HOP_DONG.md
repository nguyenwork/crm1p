# Đề xuất app Giao dịch hợp đồng

## Cách sử dụng

Một khách hàng có nhiều hợp đồng. Mỗi hợp đồng có nhiều giao dịch. Chọn hợp đồng trước, CRM lấy khách hàng từ quan hệ trên hợp đồng. Lưu ID hợp đồng cố định, không dùng tên hoặc số điện thoại làm khóa.

Trên hợp đồng, tab **Giao dịch** hiển thị vốn ban đầu, dư gốc, số gốc đang chờ chi, lãi đã trả và lịch sử theo ngày hiệu lực. Hai nút **Rút vốn** và **Thanh toán lãi** mở form đã chọn sẵn hợp đồng. App Giao dịch có danh sách riêng để kế toán lọc theo ngày, loại, trạng thái, khách hàng và mã đối soát. Trên khách hàng, tổng hợp qua các hợp đồng được phép xem.

## Hạch toán

| Sự kiện | Gốc còn lại | Lãi đã trả lũy kế |
|---|---:|---:|
| Hợp đồng ban đầu 1 tỷ đồng | 1.000.000.000 | 0 |
| Rút 200 triệu đã chi thành công | 800.000.000 | 0 |
| Trả lãi 15 triệu, chưa tính thuế | 800.000.000 | 15.000.000 |
| Yêu cầu rút thêm 100 triệu đang chờ chi | 800.000.000 | 15.000.000 |

Sau bước cuối chỉ còn 700 triệu có thể rút nếu không có hạn chế khác. Không sửa giá trị hợp đồng gốc. Nếu tất toán cùng lúc, tạo một chứng từ có hai dòng gốc và lãi, cùng mã đối soát. Tách lãi trước thuế, thuế khấu trừ, phí và thực chi. Số tiền VND lưu dạng số nguyên. Tính lãi theo từng khoảng dư gốc và điều khoản hợp đồng. Chưa tự động tính lãi khi chưa xác nhận quy tắc rút trước hạn, số ngày tính lãi, làm tròn và thuế.

## Kiểm soát

- Nhân viên lập yêu cầu. Quản lý khác người lập phê duyệt. Kế toán xác nhận đối soát. Cần bổ sung quyền nghiệp vụ kế toán, không suy diễn từ tên phòng ban.
- Các bước gồm Nháp → Chờ duyệt → Chờ chi → Đã đối soát. Từ chối hoặc hủy trước khi chi phải giải phóng phần đã giữ. Lỗi chưa rõ kết quả phải chờ đối soát trước khi thử lại.
- Chỉ giao dịch đã đối soát thay đổi số dư. Khóa hợp đồng trong transaction, kiểm tra dư khả dụng và mã yêu cầu duy nhất để tránh chi trùng. Không cho rút vượt dư gốc hay trả lãi trùng kỳ.
- Chứng từ đã đối soát chỉ sửa bằng bút toán đảo có lý do, liên kết chứng từ gốc và lưu người duyệt. Không xóa lịch sử. Ghi ngày yêu cầu, ngày hiệu lực, thời điểm thực chi, người lập, người duyệt, mã ngân hàng và chứng từ.
- Tận dụng giao diện app và quan hệ hiện có. Dùng bảng sổ giao dịch riêng trên PostgreSQL có khóa ngoại tới hợp đồng và API nghiệp vụ để kiểm tra quyền, trạng thái và số dư. Chặn xóa hợp đồng đã phát sinh giao dịch.
- Giai đoạn đầu chỉ ghi nhận và đối soát giao dịch. Tích hợp chuyển tiền ngân hàng là dự án riêng.
