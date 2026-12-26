// Dữ liệu demo (SEED_DEMO): bộ phận, người dùng, app Hợp đồng với 20 hợp đồng gắn với 7 khách hàng.
// Khách hàng hiện là dữ liệu mẫu trong app (id '1'..'7' trong src/data/mock.ts của app), nên liên kết dùng đúng các id đó.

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
  { id: '1', name: 'Công ty An Phát', type: 'Doanh nghiệp', phone: '028 3822 1111', email: 'cskh@anphat.vn', createdAt: '15/03/2026', birthDate: null, cif: '312784350', region: 'TP. Hồ Chí Minh', permanentAddress: '12 Nguyễn Huệ, Quận 1', contactAddress: '12 Nguyễn Huệ, Quận 1' },
  { id: '2', name: 'Nhà Phố Xanh', type: 'Doanh nghiệp', phone: '028 3911 2233', email: 'lienhe@nhaphoxanh.vn', createdAt: '20/05/2026', birthDate: null, cif: '175930226', region: 'TP. Hồ Chí Minh', permanentAddress: '88 Nguyễn Văn Linh, Quận 7', contactAddress: '88 Nguyễn Văn Linh, Quận 7' },
  { id: '3', name: 'Công ty Hoàng Long', type: 'Doanh nghiệp', phone: '024 3755 8899', email: 'info@hoanglong.vn', createdAt: '02/04/2026', birthDate: null, cif: '734385998', region: 'Hà Nội', permanentAddress: '25 Trần Hưng Đạo, Hoàn Kiếm', contactAddress: '25 Trần Hưng Đạo, Hoàn Kiếm' },
  { id: '4', name: 'Công ty Minh Khang', type: 'Doanh nghiệp', phone: '028 3636 4545', email: 'ketoan@minhkhang.vn', createdAt: '11/01/2026', birthDate: null, cif: '721680182', region: 'TP. Hồ Chí Minh', permanentAddress: '6 Lê Lợi, Quận 1', contactAddress: '6 Lê Lợi, Quận 1' },
  { id: '5', name: 'Nguyễn Văn Khánh', type: 'Cá nhân', phone: '0901 234 567', email: 'khanhnv@gmail.com', createdAt: '07/12/2026', birthDate: '16/08/1990', cif: '451585624', region: 'Đà Nẵng', permanentAddress: '15 Hải Phòng, Hải Châu', contactAddress: '15 Hải Phòng, Hải Châu' },
  { id: '6', name: 'Trần Thị Mai Anh', type: 'Cá nhân', phone: '0902 345 678', email: 'anhttm@gmail.com', createdAt: '08/12/2026', birthDate: '02/11/1985', cif: '967278651', region: 'Hà Nội', permanentAddress: '22 Kim Mã, Ba Đình', contactAddress: '22 Kim Mã, Ba Đình' },
  { id: '7', name: 'Lê Quang Huy', type: 'Cá nhân', phone: '0903 456 789', email: 'huylq@gmail.com', createdAt: '08/12/2026', birthDate: '25/03/1992', cif: '170605606', region: 'Cần Thơ', permanentAddress: '31 Hòa Bình, Ninh Kiều', contactAddress: '31 Hòa Bình, Ninh Kiều' },
];
