# Loại app (App Types): bản nháp để thống nhất

Thuật ngữ: **app** = một nghiệp vụ có màn danh sách + chi tiết (Khách hàng, Case, Task, Giấy tờ, Người dùng, Bộ phận...). **Loại app** = khuôn mẫu quyết định trường mặc định, thứ tự khung, nút và tab mặc định. **Bản ghi** = một dòng dữ liệu của app. **Trường quan hệ** = trường liên kết sang app khác (1-n).

Quyết định đã chốt: tên loại bằng tiếng Việt; Khách hàng là một app loại Hồ sơ với trường "Loại khách hàng" (Cá nhân/Doanh nghiệp); Phiếu việc (Case và Task) đều có Gọi/Email tới khách hàng liên quan; trường quan hệ không tách khung riêng.

## Tham khảo
- EspoCRM chia entity thành 5 loại khi tạo: Base (Tên, Người phụ trách, Teams, Mô tả), Base Plus (Base + panel Activities, History, Tasks), Event (Date Start/End, Duration, Parent, Status, hiện trên lịch), Person (họ tên, email, phone, địa chỉ + Activities/History/Tasks), Company (email, phone, địa chỉ + Activities/History/Tasks). Loại quyết định trường và panel mặc định; layout từng màn chỉnh thêm bằng Layout Manager.
- ERPNext/Frappe dùng một khái niệm DocType, kèm các cờ: Submittable (Nháp → Đã gửi → Đã hủy, đã gửi thì không sửa), Single (một bản ghi duy nhất, dùng cho cài đặt), Child Table (bảng con nằm trong bản ghi cha), Tree, Virtual; mỗi DocType có Title Field, kiểu đặt tên (naming series như `LMS.#####`) và phân quyền theo vai trò. Cách phân loại Master (đối tượng) và Transaction (sự kiện/chứng từ) cũng rất hữu ích.
- Áp dụng cho 1P CRM: lấy ý "loại quyết định khung mặc định" từ EspoCRM, lấy ý "cờ hành vi" (trạng thái vòng đời, đặt tên, quyền) từ ERPNext.

## 5 loại app (đã chốt tên tiếng Việt)
| Loại | Tên gốc | App hiện có / dự kiến | Gần với |
|---|---|---|---|
| Hồ sơ | Profile | Khách hàng, Người dùng, (Đối tác, Nhà cung cấp) | Person + Company |
| Phiếu việc | Work item | Case, Task, (Yêu cầu, Lịch hẹn) | Base Plus + Event |
| Chứng từ | Record | Giấy tờ, (Hợp đồng, Hóa đơn) | Transaction/Submittable |
| Danh mục | Catalog | Bộ phận, Sản phẩm, Nguồn tiếp nhận | Master / Base |
| Cài đặt | Setting | Cấu hình hệ thống, Phân quyền | Single |

Loại "Sự kiện" (Email, Cuộc gọi ghi nhận) không có màn riêng: là bản ghi con hiển thị trong tab của bản ghi cha (giống Child Table).

### 1. Hồ sơ (Profile)
- Trường mặc định: Họ tên/Tên, Điện thoại, Email, Địa chỉ, Trạng thái (Hoạt động/Ngừng), Ngày tạo.
- Loại phụ (như Person/Company): `Cá nhân` hoặc `Doanh nghiệp` (Khách hàng); Người dùng luôn là cá nhân.
- Danh sách: Avatar + Tên + dòng phụ (SĐT hoặc chức vụ) + badge số việc đang mở/trạng thái.
- Chi tiết, thứ tự khung:
  1. Khung định danh: avatar, tên, badge loại/trạng thái, mã định danh (CIF/tên đăng nhập), ngày tạo.
  2. Hàng hành động: [Gọi] [Email] [⋯].
  3. Tabs: Thông tin | Hoạt động | các tab quan hệ (Giấy tờ, Case, Task...), tối đa 3 hiện cùng lúc.
  4. Thanh dưới ghim: Sửa (hoặc ô bình luận + Sửa).
- Có Gọi/Email: bắt buộc nếu có SĐT/email; ⋯ chứa Xóa (Người dùng: ưu tiên tắt "Hoạt động").

### 2. Phiếu việc (Work item)
- Trường mặc định: Tiêu đề, Trạng thái, Người xử lý, Mức ưu tiên, Hạn (Task) hoặc Nguồn/Loại (Case), trường quan hệ (Khách hàng, Case liên quan, Bộ phận).
- Danh sách: tiêu đề + mã + badge trạng thái + dòng phụ (khách hàng) + thời gian/Tạo bởi; có FilterBar trạng thái + ngày.
- Chi tiết, thứ tự khung (đã chốt):
  1. Tiêu đề (bấm để sửa).
  2. Khung Trạng thái | Người xử lý (chỉ giá trị, bấm để đổi).
  4. (Task) khung nổi bật Hạn hoàn thành.
  5. Hàng hành động: [Gọi] [Email] [⋯] hướng tới khách hàng của bản ghi.
  6. Khung trường: tất cả trường nằm chung các khung theo nhóm nghĩa. Trường quan hệ (Khách hàng, Case liên quan, Bộ phận...) chỉ là một dòng như trường khác, có nút sửa icon bên cạnh; không tách khung riêng cho trường quan hệ. SĐT/Email của khách là dòng chỉ đọc ngay dưới trường Khách hàng.
  7. Tabs: Hoạt động | Email | Call | Task...
  8. Thanh dưới: ô bình luận + Sửa.
- Có vòng đời trạng thái chuẩn (Case: New → Assigned → In Progress → ... → Closed; Task: Not Started → Started → Completed).

### 3. Chứng từ (Record)
- Trường mặc định: Loại, Số hiệu (có kiểm tra định dạng), Nơi cấp, Ngày cấp, Ngày hiệu lực/hết hạn, Trạng thái hiệu lực, Tệp đính kèm, trường quan hệ chủ sở hữu (Khách hàng).
- Danh sách: Loại + badge hiệu lực, chủ sở hữu, số hiệu, ngày cấp/hết hạn.
- Chi tiết, thứ tự khung: (1) Loại + badge hiệu lực, nút ⋯ cùng hàng; (2) khung trường chính, trường quan hệ Khách hàng bấm để mở; (3) khung phụ (địa chỉ, tệp); (4) Tab Lịch sử nếu cần. Không có hàng Gọi/Email, chỉ có nút ⋯ cạnh tiêu đề (Xóa). Không có ô bình luận; thanh dưới chỉ có Sửa.
- Chỉ ghi theo trạng thái: giấy tờ cũ chuyển "Thay thế" thay vì sửa đè, dạng Submittable nhẹ.

### 4. Danh mục (Catalog)
- Trường mặc định: Tên, Mô tả, Trạng thái. Có thể có các trường riêng nhỏ.
- Danh sách: thẻ gọn (tên, mô tả, số lượng liên quan).
- Chi tiết: tên + ⋯; khung trường (mô tả, số lượng liên quan như "Số lượng case"); danh sách bản ghi con/thành viên với thêm/bỏ (Bộ phận ↔ Người dùng); thanh dưới Sửa. Xóa bản ghi đang được dùng phải chọn bản ghi thay thế.

### 5. Cài đặt (Setting)
- Một bản ghi duy nhất, không có danh sách, không Fab, không Xóa. Màn hình dạng các nhóm trường, nút Lưu ghim dưới.

## Hành vi mặc định theo loại
| | Hồ sơ | Phiếu việc | Chứng từ | Danh mục | Cài đặt |
|---|---|---|---|---|---|
| Gọi/Email | Có | Có (tới khách) | Không | Không | Không |
| Thanh dưới | Sửa | Bình luận + Sửa | Sửa | Sửa | Lưu |
| Tabs | Có | Có | Tùy chọn | Không | Không |
| Hoạt động/bình luận | Có | Có | Không | Không | Không |
| Trạng thái vòng đời | Hoạt động/Ngừng | Nhiều bước | Hiệu lực | Hoạt động/Ngừng | Không |
| Fab thêm ở danh sách | Có | Có | Có | Có | Không |
| Xóa | Có, qua ⋯ + xác nhận | Có | Có | Có, thay thế nếu đang dùng | Không |

## Khai báo cho mỗi app (định hướng, giống DocType)
Mỗi app có một file khai báo nhỏ, màn hình đọc từ đó để dựng khung mặc định theo loại:
```ts
export const customerApp = {
  id: 'customers',
  type: 'profile',            // profile | workItem | record | catalog | setting
  label: 'Khách hàng',
  titleField: 'name',         // như Title Field của ERPNext
  idField: 'cif',             // mã hiển thị cạnh tên
  contact: { phone: 'phone', email: 'email' },   // quyết định hàng Gọi/Email
  relations: [{ app: 'cases', tab: 'Case' }, { app: 'tasks', tab: 'Task' }],
  create: true,               // hiện Fab (sau này theo quyền)
};
```
Ngoại lệ chỉ cần ghi đè một phần (ví dụ thêm khung riêng) trong `src/app/<app>/custom.tsx` và ghi vào `docs/EXCEPTIONS.md`.

## Khung danh sách (`ListView`)
Tham khảo EspoCRM (List view: Primary filter, search, Field filter) và ERPNext (List View: filter, sort, đếm kết quả, đổi chế độ xem). Thứ tự cố định cho mọi app:
1. Header (tên app + tổng số).
2. Ô tìm kiếm + nút bộ lọc nâng cao (lọc theo trường, khai báo bằng `fields`).
3. Hàng chip lọc nhanh một lựa chọn, có số đếm (Primary filter), ví dụ trạng thái. Bấm lại chip để bỏ chọn.
4. Dòng "N kết quả" + lọc ngày (chỉ Phiếu việc) + sắp xếp.
5. Các dòng theo loại app. 6. Nút + (qua `canCreate`).

Khai báo: phần tĩnh (đơn vị đếm, placeholder tìm kiếm, text rỗng, nhãn nút +) nằm ở `list` trong `registry.ts`; phần cần dữ liệu (`fields`, `quick`, `date`, `sorts`, `renderRow`) truyền vào `ListView` ở `src/app/<app>/index.tsx`. Số đếm trên chip tính sau tìm kiếm, bộ lọc nâng cao và lọc ngày.

| Loại | Dòng | Chip lọc nhanh | Lọc ngày |
|---|---|---|---|
| Hồ sơ | Avatar + tên + dòng phụ (SĐT/email) + badge | Khách hàng: có/không case mở; Người dùng: hoạt động/ngừng | Không |
| Phiếu việc | Tiêu đề + mã/ưu tiên + badge + khách hàng + ngày/người tạo | Trạng thái | Có (Case: ngày tạo; Task: hạn, có "Quá hạn") |
| Chứng từ | Loại + badge hiệu lực + chủ sở hữu + số + ngày | Hiệu lực | Không |
| Danh mục | Tên + mô tả + số liệu liên quan | Không | Không |

Hướng phát triển (chưa làm): lưu bộ lọc thành preset theo người dùng; chế độ Kanban theo trạng thái cho Phiếu việc; chọn nhiều để thao tác hàng loạt.

## Cài đặt → Quản lý app (app tùy chỉnh)
Dành cho quản trị viên: menu **Khác → Quản trị viên → Cài đặt → Quản lý app** (`src/app/settings/`). Cài đặt là màn gom các chức năng tùy chỉnh hệ thống; Quản lý app là chức năng đầu tiên.
- **Tạo app** (`AppFormSheet`): Tên, Loại (Hồ sơ/Phiếu việc/Chứng từ/Danh mục), Icon, Cho phép bình luận (có thì chi tiết có tab Hoạt động), Hoạt động (tắt thì ẩn khỏi menu, giữ dữ liệu), Sắp xếp theo (trường ngày tháng), Thứ tự (Giảm dần/Tăng dần), Trường lọc (các trường mà ô tìm kiếm tìm trên đó, chọn nhiều thì khớp bất kỳ trường nào).
- **Trường mặc định**: Tên, Bộ phận, Ghi chú, Ngày tạo, Tạo bởi, Chỉnh sửa lúc, Chỉnh sửa bởi; Phiếu việc có thêm Trạng thái và Người xử lý. Trường mặc định không xóa được, chỉ đổi vị trí. Trường tự điền (ngày tạo, chỉnh sửa...) bị khóa khi nhập.
- **Màn tùy chọn của app** (bấm một app trong Quản lý app, giống Administrator → Entity Manager của EspoCRM): Thông tin chung, rồi hai tùy chọn **Trường** và **Layout**.
- **Trường** (`settings/apps/[id]/fields.tsx`): thêm, sửa, xóa trường (Văn bản ngắn/dài, Số, Ngày, Điện thoại, Email, Danh sách chọn; tùy chọn Bắt buộc). Trường hệ thống có khóa, không xóa được.
- **Nhãn và tên trường (API)**: mỗi trường có *nhãn* (chữ hiển thị trên app, đổi được) và *tên trường* (`id`, dùng cho backend, API, workflow; chữ thường không dấu, số, `_`; tự gợi ý từ nhãn khi tạo; không đổi được sau khi tạo). Tất cả trường kể cả trường hệ thống đổi được nhãn và ẩn được (ẩn khỏi chi tiết, form và danh sách của app tùy chỉnh; dữ liệu vẫn giữ). Với app hệ thống, nhãn đã đổi và trạng thái ẩn lưu ở `appConfigs[app].overrides`. Trường khung đầu (Tên...) không ẩn được.
- **Quan hệ** (`settings/apps/[id]/relations.tsx`): thêm, sửa nhãn, xóa quan hệ 1-1, 1-n, n-1 giữa hai app bất kỳ (hệ thống hoặc tùy chỉnh). Mỗi quan hệ tạo một trường kiểu `relation` ở cả hai bên (có nhãn, tên API, ẩn/đổi vị trí như trường thường). Ở màn chi tiết bản ghi, bấm dòng quan hệ để chọn bản ghi liên kết; ràng buộc 1-1, 1-n, n-1 được giữ khi lưu (`setRelationLinks`). Loại quan hệ và app không đổi được sau khi tạo.
- **Layout** (`settings/apps/[id]/layout.tsx`): sắp xếp thứ tự trường ở khung trường của màn chi tiết bằng nút lên/xuống. Trường nằm ở khung đầu (Tên; Phiếu việc thêm Trạng thái, Người xử lý, Ngày tạo, Tạo bởi) được cố định.
- **App hệ thống** (Khách hàng, Case, Task, Giấy tờ, Người dùng, Bộ phận) cũng dùng được Trường và Layout: trường dựng sẵn khai báo ở `src/apps/systemFields.ts` (id trùng `key` dòng ở màn chi tiết), trường bổ sung và thứ tự lưu ở store (`appConfigs`, `extraValues`). Màn chi tiết dùng `LayoutTable` để áp thứ tự và nối trường bổ sung; nhập giá trị trường bổ sung bằng cách bấm vào dòng ở màn chi tiết. Hook `useAppFields` là giao diện chung cho cả app hệ thống lẫn app tùy chỉnh.
- App tạo xong có ngay danh sách và chi tiết (`src/app/apps/[app]/`), dùng chung `ListView` và khung chi tiết theo loại. Khai báo lưu dạng dữ liệu (`CustomApp` trong `src/apps/custom.ts`) và đổi thành `AppDef` bằng `toAppDef`.
- Giới hạn: form tạo mới của app hệ thống chưa có ô cho trường bổ sung và chưa áp trạng thái ẩn (nhập ở chi tiết); xóa một bản ghi chưa dọn các liên kết quan hệ của nó; dữ liệu đang lưu trong bộ nhớ (chưa có backend); quyền admin lấy từ `access` của người dùng hiện tại.

## Đã triển khai trong code
- `src/apps/types.ts`: kiểu `AppType`, `AppDef`.
- `src/apps/registry.ts`: khai báo từng app (loại, route, trường tiêu đề, có contact/bình luận không, quan hệ, có nút + không).
- `src/apps/permissions.ts`: `canCreate / canEdit / canDelete`, chỗ duy nhất để gắn phân quyền sau này (hiện đọc từ khai báo).
- `src/components/layouts.tsx`: `ProfileDetail`, `WorkItemDetail`, `RecordDetail`, `CatalogDetail`. Thứ tự khung cố định ở đây; app chỉ đưa nội dung vào.
- `src/components/listview.tsx`: `ListView`, khung danh sách chung (xem mục Khung danh sách). `src/components/rows.tsx`: `ProfileRow`, `WorkItemRow`, `RecordRow`, `CatalogRow`.
- Đã dùng: Khách hàng, Người dùng (Hồ sơ); Case, Task (Phiếu việc); Giấy tờ (Chứng từ); Bộ phận (Danh mục). Loại Cài đặt chưa có app nào nên chưa có khung.

### Thêm app mới
1. Thêm một dòng vào `APPS` trong `registry.ts`, chọn `type`.
2. Tạo `src/app/<app>/index.tsx` (danh sách, nút + theo `canCreate`) và `[id].tsx` (bọc bằng khung của loại app).
3. Form thêm/sửa đặt trong `components/forms.tsx`.

## Lộ trình đề xuất
1. (Xong) Chốt tên loại và thứ tự khung.
2. (Xong) Tách 4 khung chung và chuyển các app hiện có sang dùng.
3. (Xong một phần) File khai báo app; Fab đã đọc `canCreate`. Còn lại: Sửa/Xóa đọc `canEdit/canDelete`.
4. (Xong) Danh sách: `ListView` dùng chung + dòng theo loại + khai báo `list` trong registry.
5. (Hoãn) Bộ lọc đã lưu theo người dùng, chế độ Kanban cho Phiếu việc, chọn nhiều để thao tác hàng loạt (xem Khung danh sách).
6. Khi thêm app mới: chọn loại, thêm khai báo, chỉ viết phần riêng.


## Khung "Thông tin hệ thống" (mọi loại app)
Ngày tạo, Tạo bởi, Chỉnh sửa lúc, Chỉnh sửa bởi (chỉ đọc) nằm trong một khung riêng ở CUỐI nội dung chi tiết, do layout chung (`src/components/layouts.tsx`, prop `audit`) vẽ — app mới chỉ cần truyền `audit`, không tự vẽ các trường này. Tab nhiều nội dung thì dùng `auditVisible` để chỉ hiện ở tab Thông tin. Các trường này không đưa vào bảng trường, danh sách hay header.
