// Loại app và khai báo app. Xem docs/APP_TYPES.md.
export type AppType = 'profile' | 'workItem' | 'record' | 'catalog' | 'setting';

/** Khai báo khung danh sách của app (xem docs/APP_TYPES.md, mục Khung danh sách). */
export type ListDef = {
  /** Đơn vị đếm ở dòng phụ đề: "12 case". */
  unit: string;
  searchPlaceholder: string;
  emptyText: string;
  /** Nhãn truy cập của nút + (nút chỉ có icon). */
  addLabel: string;
  /** Tên bộ lọc nhanh (chip) nếu app có, ví dụ "Trạng thái". */
  quickLabel?: string;
};

export type AppDef = {
  id: string;
  /** Loại app quyết định khung mặc định của màn danh sách/chi tiết. */
  type: AppType;
  label: string;
  /** Đường dẫn danh sách, dùng khi xóa xong hoặc bấm quay lại. */
  route: '/customers' | '/users' | '/cases' | '/tasks' | '/documents' | '/departments';
  /** Trường dùng làm tiêu đề bản ghi (giống Title Field của ERPNext). */
  titleField: string;
  /** Mã hiển thị cạnh tên (CIF, tên đăng nhập, số case...). */
  idField?: string;
  /** Có hàng Gọi/Email ở màn chi tiết hay không. Chứng từ, Danh mục thì không. */
  contact: boolean;
  /** Có ô bình luận/hoạt động ở thanh dưới hay không. */
  comments: boolean;
  /** Các app liên quan hiển thị thành tab hoặc trường quan hệ. */
  relations?: string[];
  /** Hiện nút + ở danh sách. Sau này thay bằng kiểm tra quyền. */
  create: boolean;
  list: ListDef;
};
