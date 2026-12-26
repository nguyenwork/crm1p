// Dữ liệu demo (SEED_DEMO): bộ phận, người dùng, app Hợp đồng với 20 hợp đồng gắn với 7 khách hàng.


export const DEMO_DEPARTMENTS = [
  { name: 'Dịch vụ khách hàng', description: 'Tiếp nhận và xử lý yêu cầu hỗ trợ khách hàng.' },
  { name: 'Dịch vụ vận hành', description: 'Hỗ trợ tài khoản và các nghiệp vụ vận hành.' },
  { name: 'Đơn vị kinh doanh', description: 'Tư vấn, phát triển và chăm sóc khách hàng đầu tư.' },
  { name: 'Pháp chế', description: 'Soạn thảo, rà soát hợp đồng và tuân thủ pháp lý.' },
  { name: 'Kế toán', description: 'Hạch toán, hóa đơn, sao kê và đối soát giao dịch.' },
];

type DemoUser = { name: string; username: string; position: string; access: 'Quản trị viên' | 'Quản lý' | 'Nhân viên' | 'Chỉ xem'; department: string };
export const DEMO_USERS: DemoUser[] = [
  { name: 'Lê Văn Hùng', username: 'hunglv', position: 'Trưởng nhóm CSKH', access: 'Quản lý', department: 'Dịch vụ khách hàng' },
  { name: 'Phạm Thu Hà', username: 'hapt', position: 'Chuyên viên CSKH', access: 'Nhân viên', department: 'Dịch vụ khách hàng' },
  { name: 'Đỗ Quang Vinh', username: 'vinhdq', position: 'Chuyên viên CSKH', access: 'Nhân viên', department: 'Dịch vụ khách hàng' },
  { name: 'Ngô Bảo Châu', username: 'chaunb', position: 'Chuyên viên CSKH', access: 'Nhân viên', department: 'Dịch vụ khách hàng' },
  { name: 'Vũ Minh Tuấn', username: 'tuanvm', position: 'Chuyên viên CSKH', access: 'Chỉ xem', department: 'Dịch vụ khách hàng' },
  { name: 'Trần Văn Khoa', username: 'khoatv', position: 'Trưởng nhóm vận hành', access: 'Quản lý', department: 'Dịch vụ vận hành' },
  { name: 'Hoàng Thị Lan', username: 'lanht', position: 'Chuyên viên vận hành', access: 'Nhân viên', department: 'Dịch vụ vận hành' },
  { name: 'Nguyễn Đức Long', username: 'longnd', position: 'Giám đốc kinh doanh', access: 'Quản lý', department: 'Đơn vị kinh doanh' },
  { name: 'Bùi Thanh Tâm', username: 'tambt', position: 'Chuyên viên kinh doanh', access: 'Nhân viên', department: 'Đơn vị kinh doanh' },
  { name: 'Đặng Quốc Bảo', username: 'baodq', position: 'Trưởng phòng pháp chế', access: 'Quản lý', department: 'Pháp chế' },
  { name: 'Lý Ngọc Mai', username: 'mailn', position: 'Chuyên viên pháp chế', access: 'Nhân viên', department: 'Pháp chế' },
  { name: 'Lê Minh Anh', username: 'anhlm', position: 'Kế toán trưởng', access: 'Quản lý', department: 'Kế toán' },
  { name: 'Phan Thị Hồng', username: 'hongpt', position: 'Kế toán viên', access: 'Nhân viên', department: 'Kế toán' },
];
export const DEMO_PASSWORD = 'Demo#12345';

export const CONTRACT_TYPES = ['KSInvest', 'KSHPlus', 'KSCoop', 'Bond'];
export const CONTRACT_STATUSES = ['Nháp', 'Chờ ký', 'Đang hiệu lực', 'Đáo hạn', 'Đã thanh lý', 'Đã hủy'];

export type DemoContract = { name: string; type: string; value: number; signed: string; maturity: string; status: string; file: string; note: string; customerId: string };

// [khách hàng, loại, giá trị (triệu), ngày ký, số tháng kỳ hạn, trạng thái, ghi chú]
const ROWS: [string, string, number, string, number, string, string][] = [
  ['1', 'KSInvest', 1200, '2024-03-15', 24, 'Đang hiệu lực', 'Kỳ hạn 24 tháng, trả lãi hằng quý.'],
  ['1', 'Bond', 3000, '2025-06-01', 36, 'Đang hiệu lực', ''],
  ['1', 'KSCoop', 500, '2026-11-20', 12, 'Chờ ký', 'Chờ pháp chế xác nhận điều khoản.'],
  ['2', 'KSHPlus', 800, '2025-01-10', 18, 'Đang hiệu lực', ''],
  ['3', 'KSInvest', 2500, '2023-09-05', 36, 'Đang hiệu lực', 'Đã tái tục một lần.'],
  ['3', 'KSCoop', 400, '2024-02-01', 12, 'Đáo hạn', 'Đáo hạn 01/02/2025, chờ tất toán.'],
  ['4', 'Bond', 5000, '2022-12-12', 48, 'Đang hiệu lực', ''],
  ['4', 'KSInvest', 1500, '2023-05-20', 24, 'Đã thanh lý', 'Thanh lý đúng hạn.'],
  ['4', 'KSHPlus', 650, '2025-08-18', 12, 'Đang hiệu lực', ''],
  ['4', 'KSCoop', 300, '2026-12-01', 12, 'Nháp', 'Đang soạn thảo.'],
  ['5', 'KSInvest', 200, '2025-10-02', 12, 'Đang hiệu lực', ''],
  ['6', 'KSInvest', 900, '2024-07-07', 24, 'Đang hiệu lực', ''],
  ['6', 'KSHPlus', 450, '2024-01-15', 12, 'Đã thanh lý', ''],
  ['6', 'Bond', 1800, '2025-03-30', 24, 'Đang hiệu lực', 'Lãi suất thả nổi theo quý.'],
  ['6', 'KSCoop', 350, '2023-11-11', 12, 'Đã hủy', 'Khách hàng hủy trước ngày hiệu lực.'],
  ['6', 'KSInvest', 700, '2026-02-14', 18, 'Đang hiệu lực', ''],
  ['7', 'KSHPlus', 1100, '2025-04-04', 24, 'Đang hiệu lực', ''],
  ['7', 'Bond', 2200, '2024-09-09', 24, 'Đang hiệu lực', ''],
  ['7', 'KSInvest', 600, '2023-12-25', 12, 'Đáo hạn', 'Khách hàng chưa nhận gốc.'],
  ['7', 'KSCoop', 250, '2026-12-10', 12, 'Chờ ký', ''],
];

const addMonths = (iso: string, m: number) => {
  const [y, mo, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, mo - 1 + m, d));
  return t.toISOString().slice(0, 10);
};

export const DEMO_CONTRACTS: DemoContract[] = ROWS.map(([customerId, type, million, signed, months, status, note], i) => {
  const seq = String(i + 1).padStart(3, '0');
  const year = signed.slice(0, 4);
  return {
    name: `HD-${seq}/${year} · ${type}`, type, value: million * 1_000_000, signed, maturity: addMonths(signed, months), status,
    file: `HD-${seq}-${year}-${type}.pdf`, note, customerId,
  };
});

export const DEMO_CUSTOMERS = [
  {"id":"1","name":"Công ty An Phát","type":"Doanh nghiệp","phone":"028 3822 1111","email":"cskh@anphat.vn","createdAt":"15/03/2026","birthDate":null,"cif":"312784350","region":"TP. Hồ Chí Minh","permanentAddress":"12 Nguyễn Huệ, Quận 1","contactAddress":"12 Nguyễn Huệ, Quận 1"},
  {"id":"2","name":"Nhà Phố Xanh","type":"Doanh nghiệp","phone":"028 3911 2233","email":"lienhe@nhaphoxanh.vn","createdAt":"20/05/2026","birthDate":null,"cif":"175930226","region":"TP. Hồ Chí Minh","permanentAddress":"88 Nguyễn Văn Linh, Quận 7","contactAddress":"88 Nguyễn Văn Linh, Quận 7"},
  {"id":"3","name":"Công ty Hoàng Long","type":"Doanh nghiệp","phone":"024 3755 8899","email":"info@hoanglong.vn","createdAt":"02/04/2026","birthDate":null,"cif":"734385998","region":"Hà Nội","permanentAddress":"25 Trần Hưng Đạo, Hoàn Kiếm","contactAddress":"25 Trần Hưng Đạo, Hoàn Kiếm"},
  {"id":"4","name":"Công ty Minh Khang","type":"Doanh nghiệp","phone":"028 3636 4545","email":"ketoan@minhkhang.vn","createdAt":"11/01/2026","birthDate":null,"cif":"721680182","region":"TP. Hồ Chí Minh","permanentAddress":"6 Lê Lợi, Quận 1","contactAddress":"6 Lê Lợi, Quận 1"},
  {"id":"5","name":"Nguyễn Văn Khánh","type":"Cá nhân","phone":"0901 234 567","email":"khanhnv@gmail.com","createdAt":"07/12/2026","birthDate":"16/08/1990","cif":"451585624","region":"Đà Nẵng","permanentAddress":"15 Hải Phòng, Hải Châu","contactAddress":"15 Hải Phòng, Hải Châu"},
  {"id":"6","name":"Trần Thị Mai Anh","type":"Cá nhân","phone":"0902 345 678","email":"anhttm@gmail.com","createdAt":"08/12/2026","birthDate":"02/11/1985","cif":"967278651","region":"Hà Nội","permanentAddress":"22 Kim Mã, Ba Đình","contactAddress":"22 Kim Mã, Ba Đình"},
  {"id":"7","name":"Lê Quang Huy","type":"Cá nhân","phone":"0903 456 789","email":"huylq@gmail.com","createdAt":"08/12/2026","birthDate":"25/03/1992","cif":"170605606","region":"Cần Thơ","permanentAddress":"31 Hòa Bình, Ninh Kiều","contactAddress":"31 Hòa Bình, Ninh Kiều"},
  {"id":"8","name":"Phạm Ngọc Diệp","type":"Cá nhân","phone":"0904 567 890","email":"dieppn@gmail.com","createdAt":"06/12/2026","birthDate":"14/01/1998","cif":"203233622","region":"Đồng Nai","permanentAddress":"9 Phạm Văn Thuận, Biên Hòa","contactAddress":"9 Phạm Văn Thuận, Biên Hòa"},
  {"id":"9","name":"Hoàng Đức Thịnh","type":"Cá nhân","phone":"0905 678 901","email":"thinhhd@gmail.com","createdAt":"04/12/2026","birthDate":"30/09/1988","cif":"863612899","region":"Nghệ An","permanentAddress":"40 Lê Lợi, Vinh","contactAddress":"40 Lê Lợi, Vinh"},
  {"id":"10","name":"Vũ Thị Hồng Nhung","type":"Cá nhân","phone":"0906 789 012","email":"nhungvth@gmail.com","createdAt":"04/12/2026","birthDate":"17/04/2001","cif":"705252260","region":"Khánh Hòa","permanentAddress":"7 Trần Phú, Nha Trang","contactAddress":"7 Trần Phú, Nha Trang"},
  {"id":"11","name":"Đặng Quốc Bảo","type":"Cá nhân","phone":"0907 890 123","email":"baodq@gmail.com","createdAt":"02/12/2026","birthDate":"05/06/1980","cif":"604470585","region":"Lâm Đồng","permanentAddress":"12 Hùng Vương, Đà Lạt","contactAddress":"12 Hùng Vương, Đà Lạt"},
  {"id":"12","name":"Bùi Thanh Tâm","type":"Cá nhân","phone":"0908 901 234","email":"tambt@gmail.com","createdAt":"01/12/2026","birthDate":"27/12/1991","cif":"870580827","region":"Tây Ninh","permanentAddress":"18 Cách Mạng Tháng Tám, Tây Ninh","contactAddress":"18 Cách Mạng Tháng Tám, Tây Ninh"},
  {"id":"13","name":"Đỗ Thị Lan Phương","type":"Cá nhân","phone":"0989 583 918","email":"phuongdtl@gmail.com","createdAt":"28/11/2026","birthDate":"11/02/1995","cif":"910988055","region":"TP. Hồ Chí Minh","permanentAddress":"210 Nguyễn Thị Minh Khai, Quận 3","contactAddress":"210 Nguyễn Thị Minh Khai, Quận 3"},
  {"id":"14","name":"Ngô Gia Hưng","type":"Cá nhân","phone":"0985 898 318","email":"hungng@gmail.com","createdAt":"26/11/2026","birthDate":"23/07/1987","cif":"790683500","region":"Hải Phòng","permanentAddress":"5 Lạch Tray, Ngô Quyền","contactAddress":"5 Lạch Tray, Ngô Quyền"},
  {"id":"15","name":"Dương Minh Châu","type":"Cá nhân","phone":"0947 703 990","email":"chaudm@gmail.com","createdAt":"24/11/2026","birthDate":"09/10/2002","cif":"700406834","region":"Huế","permanentAddress":"33 Lê Lợi, Phú Hội","contactAddress":"33 Lê Lợi, Phú Hội"},
  {"id":"16","name":"Phan Thị Kim Ngân","type":"Cá nhân","phone":"0928 388 252","email":"nganptk@gmail.com","createdAt":"20/11/2026","birthDate":"19/05/1993","cif":"246407062","region":"Thanh Hóa","permanentAddress":"14 Hạc Thành, Thanh Hóa","contactAddress":"14 Hạc Thành, Thanh Hóa"},
  {"id":"17","name":"Võ Anh Kiệt","type":"Cá nhân","phone":"0931 304 807","email":"kietva@gmail.com","createdAt":"18/11/2026","birthDate":"03/03/1984","cif":"992907816","region":"Quảng Ninh","permanentAddress":"27 Lê Thánh Tông, Hạ Long","contactAddress":"27 Lê Thánh Tông, Hạ Long"},
  {"id":"18","name":"Lý Thanh Bình","type":"Cá nhân","phone":"0972 327 400","email":"binhlt@gmail.com","createdAt":"15/11/2026","birthDate":"21/09/1996","cif":"448094145","region":"Bắc Ninh","permanentAddress":"8 Ngô Gia Tự, Từ Sơn","contactAddress":"8 Ngô Gia Tự, Từ Sơn"},
  {"id":"19","name":"Trịnh Hoài Nam","type":"Cá nhân","phone":"0914 878 137","email":"namth@gmail.com","createdAt":"12/11/2026","birthDate":"12/12/1979","cif":"328069319","region":"Gia Lai","permanentAddress":"60 Quang Trung, Pleiku","contactAddress":"60 Quang Trung, Pleiku"},
  {"id":"20","name":"Đinh Thu Trang","type":"Cá nhân","phone":"0961 514 315","email":"trangdt@gmail.com","createdAt":"10/11/2026","birthDate":"06/01/2000","cif":"246712001","region":"Đồng Tháp","permanentAddress":"4 Nguyễn Huệ, Cao Lãnh","contactAddress":"4 Nguyễn Huệ, Cao Lãnh"},];
export const DEMO_CASES = [
  {"num":"12335","title":"Thay đổi tài khoản nhận gốc/lãi","status":"In Progress","created":"08:15 · 07/12/2026","by":"Lê Văn Hùng","assignee":"Trần Hải Nguyên","source":"Email","kind":"Yêu cầu","priority":"High","product":"Tài khoản thanh toán","contactReason":"Khách hàng đề nghị thay đổi tài khoản ngân hàng nhận gốc và lãi từ tài khoản cũ sang tài khoản mới.","resolution":"Đã tiếp nhận giấy đề nghị có chữ ký, đang đối chiếu thông tin chủ tài khoản để cập nhật trên hệ thống.","notes":"Cần xác nhận lại bản scan CCCD với khách hàng trước khi đóng case.","attachmentName":"giay-de-nghi-doi-tk.pdf","customerId":"5","department":"Dịch vụ vận hành"},
  {"num":"12331","title":"Yêu cầu xuất hóa đơn điều chỉnh","status":"Waiting with customer","created":"16:30 · 06/12/2026","by":"System","assignee":"Trần Hải Nguyên","source":"Hotline","kind":"Khiếu nại","priority":"Normal","product":"Tiết kiệm","contactReason":"Yêu cầu xuất hóa đơn điều chỉnh","resolution":"","notes":"","attachmentName":null,"customerId":"2","department":"Kế toán"},
  {"num":"12325","title":"Lỗi đăng nhập tài khoản khách hàng","status":"On Hold","created":"14:05 · 05/12/2026","by":"Admin","assignee":"Trần Hải Nguyên","source":"Chat","kind":"Hỗ trợ kỹ thuật","priority":"Low","product":"Thẻ tín dụng","contactReason":"Lỗi đăng nhập tài khoản khách hàng","resolution":"","notes":"","attachmentName":null,"customerId":"3","department":"Dịch vụ khách hàng"},
  {"num":"12353","title":"Không nhận được email xác nhận","status":"Assigned","created":"09:02 · 09/12/2026","by":"System","assignee":"Trần Hải Nguyên","source":"Trực tiếp","kind":"Tư vấn","priority":"High","product":"Hợp đồng dịch vụ","contactReason":"Không nhận được email xác nhận","resolution":"","notes":"","attachmentName":null,"customerId":"1","department":"Dịch vụ khách hàng"},
  {"num":"12349","title":"Cập nhật thông tin người đại diện","status":"New","created":"15:40 · 08/12/2026","by":"Lê Văn Hùng","assignee":"Trần Hải Nguyên","source":"Cổng khách hàng","kind":"Yêu cầu","priority":"Normal","product":"Cổng khách hàng","contactReason":"Cập nhật thông tin người đại diện","resolution":"","notes":"","attachmentName":null,"customerId":"6","department":"Dịch vụ vận hành"},
  {"num":"12347","title":"Tra cứu lịch sử thanh toán tháng 11","status":"Assigned","created":"10:20 · 08/12/2026","by":"System","assignee":"Trần Hải Nguyên","source":"Email","kind":"Khiếu nại","priority":"Low","product":"Tài khoản thanh toán","contactReason":"Tra cứu lịch sử thanh toán tháng 11","resolution":"","notes":"","attachmentName":null,"customerId":"4","department":"Kế toán"},
  {"num":"12343","title":"Khiếu nại phí dịch vụ phát sinh","status":"In Progress","created":"08:45 · 08/12/2026","by":"Admin","assignee":"Trần Hải Nguyên","source":"Hotline","kind":"Hỗ trợ kỹ thuật","priority":"High","product":"Tiết kiệm","contactReason":"Khiếu nại phí dịch vụ phát sinh","resolution":"","notes":"","attachmentName":null,"customerId":"7","department":"Kế toán"},
  {"num":"12341","title":"Hỗ trợ kích hoạt tài khoản mới","status":"In Progress","created":"11:10 · 07/12/2026","by":"Phạm Thu Hà","assignee":"Trần Hải Nguyên","source":"Chat","kind":"Tư vấn","priority":"Normal","product":"Thẻ tín dụng","contactReason":"Hỗ trợ kích hoạt tài khoản mới","resolution":"","notes":"","attachmentName":null,"customerId":"2","department":"Dịch vụ vận hành"},
  {"num":"12337","title":"Yêu cầu sao kê chi tiết","status":"In Progress","created":"09:30 · 07/12/2026","by":"System","assignee":"Trần Hải Nguyên","source":"Trực tiếp","kind":"Yêu cầu","priority":"Low","product":"Hợp đồng dịch vụ","contactReason":"Yêu cầu sao kê chi tiết","resolution":"","notes":"","attachmentName":null,"customerId":"1","department":"Kế toán"},
  {"num":"12329","title":"Đổi số điện thoại nhận OTP","status":"In Progress","created":"14:15 · 06/12/2026","by":"Admin","assignee":"Trần Hải Nguyên","source":"Cổng khách hàng","kind":"Khiếu nại","priority":"High","product":"Cổng khách hàng","contactReason":"Đổi số điện thoại nhận OTP","resolution":"","notes":"","attachmentName":null,"customerId":"8","department":"Dịch vụ vận hành"},
  {"num":"12323","title":"Xác nhận hợp đồng chuyển nhượng","status":"Waiting with customer","created":"10:00 · 05/12/2026","by":"Lê Văn Hùng","assignee":"Trần Hải Nguyên","source":"Email","kind":"Hỗ trợ kỹ thuật","priority":"Normal","product":"Tài khoản thanh toán","contactReason":"Xác nhận hợp đồng chuyển nhượng","resolution":"","notes":"","attachmentName":null,"customerId":"3","department":"Dịch vụ vận hành"},
  {"num":"12319","title":"Bổ sung giấy tờ pháp lý còn thiếu","status":"Waiting with customer","created":"16:20 · 04/12/2026","by":"System","assignee":"Trần Hải Nguyên","source":"Hotline","kind":"Tư vấn","priority":"Low","product":"Tiết kiệm","contactReason":"Bổ sung giấy tờ pháp lý còn thiếu","resolution":"","notes":"","attachmentName":null,"customerId":"9","department":"Dịch vụ vận hành"},
  {"num":"12317","title":"Hoàn tiền giao dịch lỗi","status":"Closed","created":"09:10 · 04/12/2026","by":"Admin","assignee":"Trần Hải Nguyên","source":"Chat","kind":"Yêu cầu","priority":"High","product":"Thẻ tín dụng","contactReason":"Hoàn tiền giao dịch lỗi","resolution":"Đã xử lý xong và thông báo kết quả cho khách hàng.","notes":"","attachmentName":null,"customerId":"10","department":"Kế toán"},
  {"num":"12313","title":"Điều chỉnh hạn mức giao dịch","status":"Closed","created":"13:25 · 03/12/2026","by":"System","assignee":"Trần Hải Nguyên","source":"Trực tiếp","kind":"Khiếu nại","priority":"Normal","product":"Hợp đồng dịch vụ","contactReason":"Điều chỉnh hạn mức giao dịch","resolution":"Đã xử lý xong và thông báo kết quả cho khách hàng.","notes":"","attachmentName":null,"customerId":"4","department":"Dịch vụ vận hành"},
  {"num":"12311","title":"Hướng dẫn sử dụng cổng khách hàng","status":"Closed","created":"10:05 · 02/12/2026","by":"Phạm Thu Hà","assignee":"Trần Hải Nguyên","source":"Cổng khách hàng","kind":"Hỗ trợ kỹ thuật","priority":"Low","product":"Cổng khách hàng","contactReason":"Hướng dẫn sử dụng cổng khách hàng","resolution":"Đã xử lý xong và thông báo kết quả cho khách hàng.","notes":"","attachmentName":null,"customerId":"11","department":"Dịch vụ khách hàng"},
  {"num":"12307","title":"Gửi lại hóa đơn điện tử","status":"Closed","created":"08:50 · 02/12/2026","by":"System","assignee":"Trần Hải Nguyên","source":"Email","kind":"Tư vấn","priority":"High","product":"Tài khoản thanh toán","contactReason":"Gửi lại hóa đơn điện tử","resolution":"Đã xử lý xong và thông báo kết quả cho khách hàng.","notes":"","attachmentName":null,"customerId":"2","department":"Kế toán"},
  {"num":"12305","title":"Cập nhật địa chỉ liên hệ","status":"Closed","created":"15:15 · 01/12/2026","by":"Admin","assignee":"Trần Hải Nguyên","source":"Hotline","kind":"Yêu cầu","priority":"Normal","product":"Tiết kiệm","contactReason":"Cập nhật địa chỉ liên hệ","resolution":"Đã xử lý xong và thông báo kết quả cho khách hàng.","notes":"","attachmentName":null,"customerId":"1","department":"Dịch vụ vận hành"},
  {"num":"12301","title":"Yêu cầu hủy dịch vụ gia hạn","status":"Cancelled","created":"11:00 · 01/12/2026","by":"Lê Văn Hùng","assignee":"Trần Hải Nguyên","source":"Chat","kind":"Khiếu nại","priority":"Low","product":"Thẻ tín dụng","contactReason":"Yêu cầu hủy dịch vụ gia hạn","resolution":"","notes":"","attachmentName":null,"customerId":"12","department":"Dịch vụ khách hàng"},];
export const DEMO_TASKS = [
  {"id":"1","title":"Gọi lại xác nhận hợp đồng","status":"Not Started","prio":"High","due":"17:00 · 10/12/2026","caseNum":"12331","by":"Lê Văn Hùng","assignee":"Trần Hải Nguyên","createdAt":"16:45 · 08/12/2026","description":"Gọi lại cho khách hàng để xác nhận nội dung hợp đồng điều chỉnh và thống nhất thời gian ký. Ghi lại kết quả cuộc gọi vào case liên quan."},
  {"id":"2","title":"Gửi hóa đơn điều chỉnh cho khách","status":"Started","prio":"Normal","due":"12:00 · 10/12/2026","caseNum":"12331","by":"System","assignee":"Trần Hải Nguyên","createdAt":"12:00 · 10/12/2026","description":""},
  {"id":"3","title":"Kiểm tra log email bị trả về","status":"Started","prio":"High","due":"15:00 · 08/12/2026","caseNum":"12353","by":"System","assignee":"Trần Hải Nguyên","createdAt":"15:00 · 08/12/2026","description":""},
  {"id":"4","title":"Xác minh tài khoản nhận gốc/lãi","status":"Started","prio":"Normal","due":"10:00 · 10/12/2026","caseNum":"12335","by":"Lê Văn Hùng","assignee":"Trần Hải Nguyên","createdAt":"10:00 · 10/12/2026","description":""},
  {"id":"5","title":"Liên hệ khách bổ sung giấy tờ","status":"Not Started","prio":"Normal","due":"09:00 · 11/12/2026","caseNum":"12319","by":"Admin","assignee":"Trần Hải Nguyên","createdAt":"09:00 · 11/12/2026","description":""},
  {"id":"6","title":"Cập nhật thông tin đại diện pháp lý","status":"Not Started","prio":"Low","due":"17:00 · 12/12/2026","caseNum":"12349","by":"Lê Văn Hùng","assignee":"Trần Hải Nguyên","createdAt":"17:00 · 12/12/2026","description":""},
  {"id":"7","title":"Phản hồi khiếu nại phí dịch vụ","status":"Started","prio":"High","due":"11:00 · 09/12/2026","caseNum":"12343","by":"Admin","assignee":"Trần Hải Nguyên","createdAt":"11:00 · 09/12/2026","description":""},
  {"id":"8","title":"Chuẩn bị hồ sơ chuyển nhượng","status":"Deferred","prio":"Low","due":"17:00 · 15/12/2026","caseNum":"12323","by":"Phạm Thu Hà","assignee":"Trần Hải Nguyên","createdAt":"17:00 · 15/12/2026","description":""},
  {"id":"9","title":"Gửi bảng sao kê tháng 11","status":"Completed","prio":"Normal","due":"16:00 · 07/12/2026","caseNum":"12337","by":"System","assignee":"Trần Hải Nguyên","createdAt":"16:00 · 07/12/2026","description":""},
  {"id":"10","title":"Đổi số điện thoại OTP cho khách","status":"Completed","prio":"High","due":"14:00 · 07/12/2026","caseNum":"12329","by":"Admin","assignee":"Trần Hải Nguyên","createdAt":"14:00 · 07/12/2026","description":""},
  {"id":"11","title":"Hướng dẫn cài app cho khách","status":"Completed","prio":"Low","due":"10:00 · 06/12/2026","caseNum":"12341","by":"Phạm Thu Hà","assignee":"Trần Hải Nguyên","createdAt":"10:00 · 06/12/2026","description":""},
  {"id":"12","title":"Xác nhận hạn mức giao dịch","status":"Completed","prio":"Normal","due":"09:00 · 04/12/2026","caseNum":"12313","by":"System","assignee":"Trần Hải Nguyên","createdAt":"09:00 · 04/12/2026","description":""},
  {"id":"13","title":"Hoàn tiền giao dịch lỗi","status":"Completed","prio":"High","due":"17:00 · 04/12/2026","caseNum":"12317","by":"Admin","assignee":"Trần Hải Nguyên","createdAt":"17:00 · 04/12/2026","description":""},
  {"id":"14","title":"Gửi lại hóa đơn điện tử","status":"Completed","prio":"Normal","due":"09:00 · 02/12/2026","caseNum":"12307","by":"System","assignee":"Trần Hải Nguyên","createdAt":"09:00 · 02/12/2026","description":""},
  {"id":"15","title":"Cập nhật địa chỉ liên hệ","status":"Completed","prio":"Low","due":"10:00 · 02/12/2026","caseNum":"12305","by":"Admin","assignee":"Trần Hải Nguyên","createdAt":"10:00 · 02/12/2026","description":""},
  {"id":"16","title":"Gia hạn dịch vụ cho khách","status":"Canceled","prio":"Low","due":"17:00 · 02/12/2026","caseNum":"12301","by":"Lê Văn Hùng","assignee":"Trần Hải Nguyên","createdAt":"17:00 · 02/12/2026","description":""},
  {"id":"17","title":"Gọi xác nhận với khách hàng","status":"Not Started","prio":"Normal","due":"15:00 · 10/12/2026","caseNum":"12335","by":"Lê Văn Hùng","assignee":"Trần Hải Nguyên","createdAt":"15:00 · 10/12/2026","description":""},];
export const DEMO_EMAILS = [
  {"id":"email-1","parentCaseNum":"12335","from":"khanhnv@gmail.com","to":"cskh@congty.example","subject":"V/v thay đổi tài khoản nhận gốc/lãi - Case 12335","sentAt":"08:15 · 07/12/2026","body":"Kính gửi bộ phận CSKH 1P, tôi muốn đề nghị thay đổi tài khoản ngân hàng nhận gốc và lãi từ tài khoản cũ sang tài khoản mới tại ngân hàng ACB. Đính kèm giấy đề nghị có chữ ký xác nhận của tôi để bộ phận hỗ trợ kiểm tra và cập nhật sớm."},
  {"id":"email-2","parentCaseNum":"12335","from":"cskh@congty.example","to":"khanhnv@gmail.com","subject":"Re: V/v thay đổi tài khoản nhận gốc/lãi - Case 12335","sentAt":"10:50 · 07/12/2026","body":"Chào Quý khách, 1P CRM đã tiếp nhận yêu cầu thay đổi tài khoản nhận gốc/lãi theo Case 12335. Hiện tại hồ sơ đang được bộ phận Vận hành kiểm tra đối chiếu, vui lòng bổ sung thêm ảnh chụp CCCD còn hiệu lực để hoàn tất xác minh."},
  {"id":"email-3","parentCaseNum":"12353","from":"cskh@anphat.vn","to":"cskh@congty.example","subject":"Không nhận được email xác nhận giao dịch","sentAt":"09:02 · 09/12/2026","body":"Chào bộ phận hỗ trợ, Công ty An Phát chưa nhận được email xác nhận từ hệ thống sau khi thực hiện giao dịch sáng nay. Nhờ đội ngũ kiểm tra lại log gửi thư giúp chúng tôi."},];
export const DEMO_CALLS = [
  {"id":"call-1","parentCaseNum":"12335","phone":"0901 234 567","caller":"Lê Minh Anh","callee":"Nguyễn Văn Khánh","calledAt":"14:20 · 08/12/2026","duration":"03:45","status":"Đã kết nối"},];
