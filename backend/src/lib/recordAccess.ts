import type { AuthUser } from '../build.js';
import type { Db } from '../db.js';
import { forbidden } from './errors.js';

type Data = Record<string, unknown>;

// Dùng cùng điều kiện trước khi đếm, phân trang, đọc chi tiết và đọc liên kết.
// Câu truy vấn phải dùng bảng records (không đặt bí danh).
export function recordScope(user: AuthUser, params: unknown[]): string {
  if (user.access === 'Quản trị viên') return 'true';
  const uid = '$' + params.push(user.id);
  // Trường tùy chỉnh trùng tên nhưng sai kiểu không được cấp quyền.
  const personal = `(case when records.data->>'assignee' is null
    then records.created_by = ${uid}
    else records.data->>'assignee' = ${uid} and (records.app_id in ('customers','cases','tasks','chats') or exists (
      select 1 from fields f where f.app_id = records.app_id and f.name = 'assignee' and f.kind = 'user'
    )) end)`;
  if (user.access !== 'Quản lý') return personal;
  return `(${personal} or exists (
    select 1 from user_departments ud
    left join fields f on f.app_id = records.app_id and f.name = 'department' and f.kind = 'department'
    where (f.name is not null or records.app_id in ('customers','cases','tasks')) and ud.user_id = ${uid}
    and ud.department_id = records.data->>'department'
  ))`;
}

// Phân công chỉ trong phòng ban quản lý. Không cho nhân viên tự chuyển quyền.
export async function checkAssignment(db: Db, user: AuthUser, next: Data, before?: Data) {
  if (user.access === 'Quản trị viên') return;
  const { department, assignee } = next;
  if (before && department === before.department && assignee === before.assignee) return;
  if (before && user.access !== 'Quản lý') throw forbidden();
  if (before && !department) throw forbidden('Cần chọn bộ phận để phân công.');
  if (department) {
    const member = async (id: unknown, dept = department) =>
      (await db.query('select 1 from user_departments where user_id = $1 and department_id = $2', [id, dept])).rows.length > 0;
    if (!(await member(user.id))) throw forbidden('Bộ phận ngoài phạm vi.');
    if (before && before.department && !(await member(user.id, before.department))) throw forbidden();
    if (assignee && assignee !== user.id && user.access === 'Quản lý' && (await member(assignee))) return;
  }
  if (assignee && assignee !== user.id) throw forbidden('Không thể giao cho người này.');
}
