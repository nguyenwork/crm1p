# Nguyên tắc thiết kế 1P CRM (bản nháp để thống nhất)
Thuật ngữ: Khách hàng, Case, Task, Giấy tờ, Người dùng, Bộ phận... gọi là **app**; mỗi app thuộc một **loại app** (xem `docs/APP_TYPES.md`), loại app quyết định thứ tự khung và nút mặc định của màn danh sách/chi tiết.

Mục tiêu: mọi app mới (danh sách + chi tiết) chỉ cần "lắp" từ các thành phần có sẵn, nhìn và hoạt động giống nhau.
Ngoại lệ được phép, nhưng phải đặt trong file riêng của app (xem mục 9).

## 1. Cấu trúc module
- Mỗi app là một thư mục `src/app/<app>/`: `index.tsx` (danh sách) và `[id].tsx` (chi tiết).
- Form thêm/sửa đặt trong `src/components/forms.tsx` (hoặc `src/modules/<app>/forms.tsx` khi lớn), dùng chung cho danh sách (thêm) và chi tiết (sửa tại chỗ).
- Không điều hướng sang màn danh sách để sửa. Sửa/xóa luôn xảy ra ngay trên màn chi tiết; sau khi xóa mới `router.dismissTo('/<app>')`.
- Mọi thành phần giao diện lấy từ `src/components/ui.tsx`; màu, bo góc, cỡ chữ lấy từ `theme.ts`; lề từ `layout.ts`. Không viết màu/số cứng trong màn hình.

## 2. Token
- Màu: chỉ dùng `C.*` và `tones.*`. Trạng thái dùng màu ngữ nghĩa + chấm tròn (không chỉ dựa vào màu).
- Chữ: Be Vietnam Pro, tối thiểu 12px, hỗ trợ phóng chữ hệ thống đến 130%. Tiêu đề trang 20/700, tiêu đề mục 15/700, nội dung 13–14, chú thích 12.
- Kích thước theo %: lề ngang `GUTTER` (5.5%), cột nhãn `LABEL_COL` (36%), nội dung tối đa 720px khi màn rộng. Chỉ cố định px cho icon, avatar, vùng chạm (≥ 34, nên 44).
- Viền ≥ 3:1 với nền; chữ ≥ 4.5:1.
- Chuyển động: nhấn thu nhỏ 0.96–0.97, skeleton khi tải, sheet vuốt để đóng; tôn trọng "giảm chuyển động".

## 3. Màn danh sách
Thứ tự từ trên xuống:
1. `ListHeader`: nút quay lại, tên module, số bản ghi, chuông, avatar.
2. Ô tìm kiếm + nút lọc nâng cao (`SearchWithFilter`).
3. (Tùy module) `FilterBar`: chip trạng thái có đếm + lọc ngày.
4. Danh sách `Card` (một thẻ = một bản ghi, bấm để vào chi tiết). Thẻ gồm: dòng 1 tên/tiêu đề + Badge trạng thái; dòng 2–3 thông tin phụ (mờ); dòng cuối thời gian.
5. Trạng thái rỗng (`Empty`) và đang tải (`SkeletonList`).
6. `Fab` nút tròn chỉ có dấu +, góc phải trên thanh điều hướng. Chỉ hiện khi người dùng có quyền tạo bản ghi.
- Bấm Fab mở `BottomSheet` form thêm; Hủy/Lưu nằm cuối sheet.

## 4. Màn chi tiết (thứ tự khung trong body)
1. `DetailHeader`: nút quay lại + tên loại bản ghi ("Case", "Task", "Khách hàng"...). Không lặp mã/tên bản ghi ở đây.
2. Khung định danh:
   - Loại "Phiếu việc" (Case, Task): tiêu đề (bấm để sửa) → khung nhỏ "Thời gian tạo / Tạo bởi" → khung "Trạng thái / Người xử lý" chỉ có giá trị, không nhãn.
   - Loại "Hồ sơ" (Khách hàng, Người dùng): avatar + tên + badge loại/trạng thái.
3. Hàng hành động: [Gọi] [Email] [⋯]. Gọi/Email giãn đều, ⋯ cố định 34×34 chứa thao tác phụ (Xóa...). App không có liên hệ thì chỉ có ⋯.
4. Khung trường chính (`DetailFieldTable`): nhãn trái (36%), giá trị phải, căn trái.
5. Các khung trường phụ khác (nhóm theo nghĩa).
6. `Tabs` (tối đa 3 tab hiện cùng lúc, vuốt ngang, không thanh cuộn, số đếm nhỏ trong ngoặc): Hoạt động, Email, Call, Task...
7. Thanh dưới ghim cố định (`BottomBar`): nút "Sửa" chính; với bản ghi có hoạt động thì là ô bình luận + nút Sửa/Gửi.
- Sửa nhanh từng trường: chạm giá trị → `EditDialog`. Sửa toàn bộ: bấm Sửa → form.
- Trường quan hệ (1-n: Khách hàng, Case liên quan, Bộ phận...) chỉ là một dòng trong khung trường chung, không tách khung riêng: chạm giá trị mở bản ghi liên quan; bên cạnh có nút sửa dạng icon bút chì (`RelationEditButton`) để đổi liên kết.
- Trường khóa (không cho sửa) hiện icon khóa.

## 5. Nút
Dạng viên thuốc giống thanh điều hướng.
- Chính: nền đen `C.ink`, chữ trắng (Lưu, Sửa, Gửi).
- Phụ: nền trắng, viền đen 1.5 (Hủy).
- Nguy hiểm: đỏ đặc (xác nhận xóa) / viền đỏ.
- Icon-only: `Fab` (56), `RelationEditButton` (30), ⋯ (34), nút tròn ở header (40–44).
- Mỗi hành động một nút riêng (Sửa, Xóa tách nhau) để dễ gắn logic và phân quyền.

## 6. Pill / Badge / Chip
- Badge trạng thái: nền nhạt + chấm màu + chữ đậm; màu theo `caseStatus`, `taskStatus`, `documentStatusDots`.
- Pill bấm được (đổi trạng thái, người xử lý): cao 34, có mũi tên xuống, mở `Popover`.
- Chip lọc/chọn: nền mint khi chọn, xám khi không.

## 7. Form (BottomSheet / EditDialog)
- Tiêu đề, các trường theo thứ tự trong màn chi tiết, thông báo lỗi đỏ ngay trên nút, nút Hủy/Lưu cuối form.
- Bắt buộc đánh dấu `*`. Chọn từ danh sách dài dùng `SearchableDropdown`; nhóm nhỏ dùng `Chip`; ngày dùng `CalendarDateField`.
- Dữ liệu định danh có chuẩn (CIF 9 số, CCCD 12 số, CMND 9 số, hộ chiếu chữ + 7 số, MST 10 số) phải kiểm tra khi lưu.

## 8. Điều hướng và dashboard
- Thanh điều hướng dưới (SlideTabs): tối đa 4 mục (Trang chủ, Khách hàng, Case, Khác); app còn lại vào "Khác".
- Trang chủ/dashboard: lời chào → thẻ KPI (số lớn + nhãn, có xu hướng) → biểu đồ → danh sách việc cần xử lý. Mỗi thẻ KPI bấm vào ra danh sách đã lọc.
- Màn rộng (gập, iPad, laptop): giới hạn bề rộng nội dung, sau đó chuyển danh sách + chi tiết thành 2 cột.

## 9. Ngoại lệ có kiểm soát
- App cần giao diện riêng: tạo `src/app/<app>/custom.tsx` hoặc `src/modules/<app>/` chứa thành phần riêng, vẫn dùng token và nút chung.
- Mọi ngoại lệ ghi một dòng vào `docs/EXCEPTIONS.md` (app, lý do) để sau này xem xét đưa lên thành phần chung.

## 10. Checklist khi thêm app mới
- [ ] Có `index.tsx` + `[id].tsx` đúng thứ tự khung ở mục 3 và 4
- [ ] Form dùng chung cho thêm (list) và sửa (detail)
- [ ] Fab chỉ có dấu +, ẩn khi không có quyền tạo
- [ ] Trường quan hệ có nút sửa icon
- [ ] Không màu/px cứng ngoài token, chữ ≥ 12, vùng chạm ≥ 34
- [ ] Đã chạy `npx tsc --noEmit`, đã cập nhật artifact thiết kế
