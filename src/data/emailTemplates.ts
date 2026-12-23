// Mẫu email có placeholder dạng {{khoá}}. Khi chọn mẫu, app thay bằng dữ liệu của bản ghi đang mở.
// Sau này mẫu do người dùng tạo trong app và lưu ở backend; hàm renderTemplate giữ nguyên.
export type EmailTemplate = { id: string; name: string; subject: string; body: string };

export const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: 'greeting', name: 'Chào hỏi',
    subject: 'Kính gửi {{customer.name}}',
    body: 'Kính gửi {{customer.name}},\n\nCảm ơn Quý khách đã đồng hành cùng chúng tôi. Chúng tôi liên hệ để hỏi thăm và hỗ trợ Quý khách khi cần.\n\nTrân trọng,\n{{user.name}}',
  },
  {
    id: 'case-update', name: 'Cập nhật Case',
    subject: 'Cập nhật yêu cầu {{case.num}}: {{case.title}}',
    body: 'Kính gửi {{customer.name}},\n\nChúng tôi xin cập nhật tiến độ xử lý yêu cầu {{case.num}} ({{case.title}}). Hiện yêu cầu đang được xử lý, chúng tôi sẽ phản hồi ngay khi có kết quả.\n\nTrân trọng,\n{{user.name}}',
  },
  {
    id: 'contract', name: 'Thông tin hợp đồng',
    subject: 'Thông tin hợp đồng {{record.name}}',
    body: 'Kính gửi {{customer.name}},\n\nChúng tôi gửi Quý khách thông tin về hợp đồng {{record.name}}. Vui lòng liên hệ {{user.name}} nếu cần thêm thông tin.\n\nTrân trọng,\n{{user.name}}',
  },
];

/** Thay {{khoá}} bằng giá trị trong vars; khoá chưa có dữ liệu được giữ nguyên để người dùng nhìn thấy và tự điền. */
export const renderTemplate = (text: string, vars: Record<string, string>) =>
  text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, key: string) => (vars[key] ? vars[key] : m));
