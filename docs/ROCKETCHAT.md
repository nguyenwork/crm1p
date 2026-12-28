# Chat trong CRM

Khi thiếu `EXPO_PUBLIC_API_URL`, ứng dụng dùng hội thoại mẫu trong bộ nhớ. Khi bật API, màn hình Chat lấy dữ liệu từ Rocket.Chat qua backend. Nếu chưa cấu hình tích hợp, CRM vẫn dùng được và màn hình Chat báo lý do.

## Cấu hình máy chủ

Đặt `ROCKETCHAT_URL` (URL gốc HTTPS), `ROCKETCHAT_ADMIN_USER_ID` và `ROCKETCHAT_ADMIN_TOKEN` trong môi trường backend. Tài khoản tích hợp cần quyền đọc thông tin người dùng, đọc phòng Omnichannel và cấp phiên agent. Đồng bộ username CRM với username Rocket.Chat. Không đưa token quản trị vào Expo.

## Kiểm tra trên bản Rocket.Chat đang dùng

1. Đăng nhập bằng hai agent thử nghiệm, mỗi người có username riêng. Kiểm tra danh sách đang mở và đã đóng khớp với người phụ trách.
2. Đưa một hội thoại vào hàng chờ. Hai agent cùng nhận thì Rocket.Chat quyết định người nhận thành công. Xác nhận trạng thái ở cả hai máy.
3. Gửi tin, tải lại, kiểm tra số tin chưa đọc và đóng phòng. Thao tác sử dụng phiên agent. Các quyền cụ thể tùy phiên bản và vai trò Omnichannel.
4. Mở một chat có số điện thoại và email khớp hai khách khác nhau. CRM yêu cầu chọn khách khi tạo Case. Nếu đã có liên kết, phải xử lý chênh lệch trước khi lưu Case cho khách khác.

## Giới hạn

CRM lấy tối đa 50 mục mỗi nhóm, làm mới hộp thư mỗi 15 giây và tải tối đa 50 tin mỗi 5 giây trong màn hình chi tiết. Tin nhắn nằm ở Rocket.Chat. CRM lưu mã phòng và người phụ trách để kiểm soát liên kết. Kiểm thử tự động mô phỏng Rocket.Chat. Cần kiểm tra phiên bản triển khai và quyền agent thực tế trước khi vận hành.

## Thử chat và cuộc gọi đến ngay trong CRM

Dùng bản phát triển Expo trên máy cá nhân và tài khoản có quyền ghi. Hai nút thử chỉ xuất hiện trong bản phát triển. Có thể thử khi chưa cấu hình Rocket.Chat hoặc tổng đài.

- **Khác → Chat → Thử chat đến** tự chuyển sang Hàng chờ. Mở Khách thử nghiệm, chọn Nhận chat, nhập câu trả lời và gửi. Khách giả lập sẽ nhắn lại. Có thể rời màn hình, mở lại từ bong bóng chat và đóng chat. Không thể tạo Case từ hội thoại thử.
- **Khác → Cuộc gọi → Thử cuộc gọi đến** mở màn hình nhận cuộc gọi. Chọn Nghe máy, xem bộ đếm thời gian và Kết thúc. Thử lần nữa và chọn Từ chối. Hai kết quả xuất hiện trong danh sách cuộc gọi của phiên.
- Tải lại app để xóa dữ liệu thử. Mô phỏng không phát âm thanh cuộc gọi, không liên lạc với khách, không gọi API nghiệp vụ và không ghi dữ liệu thử vào backend. Khi API đang bật, tiến trình lấy hộp thư thật vẫn chạy độc lập theo lịch.
