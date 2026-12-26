import { api, type ApiUser } from './client';
import type { Case, Customer, Task, CaseCallRecord, CaseEmailRecord } from '../data/mock';

type Row = { id: string; created_by: string; created_at: string } & (
  | { app_id: 'customers'; data: Customer }
  | { app_id: 'cases'; data: Case & { department?: string; customerId: string } }
  | { app_id: 'tasks'; data: Task }
  | { app_id: 'calls'; data: CaseCallRecord }
);
export const fetchBusiness = () =>
  api<{ items: Row[]; emails: CaseEmailRecord[]; smtpEnabled:boolean; comments: { record_id: string; app_id: string; user_id: string; created_at: string; text: string }[] }>(
    'GET',
    '/business',
  );

export function stamp(iso: string) {
  const s = new Date(Date.parse(iso) + 7 * 3600000).toISOString();
  return s.slice(11, 16) + ' · ' + s.slice(0, 10).split('-').reverse().join('/');
}

export function businessLists(rows: Row[], users: ApiUser[]) {
  const names = new Map(users.map((u) => [u.id, u.name]));
  const customers = new Map<string, Customer>();
  const cases = new Map<string, Case>();
  const tasks: Task[] = [];
  const calls: CaseCallRecord[] = [];
  for (const r of rows) {
    if (r.app_id === 'customers') customers.set(r.id, { ...r.data, id: r.id, createdAt: stamp(r.created_at).slice(-10) });
    if (r.app_id === 'calls')
      calls.push({
        ...r.data,
        id: r.id,
        callerId: r.created_by,
        caller: names.get(r.created_by) ?? '',
        calledAt: stamp(r.created_at),
      });
  }
  for (const r of rows)
    if (r.app_id === 'cases') {
      const assigneeId = r.data.assignee ?? r.created_by;
      cases.set(r.id, {
        ...r.data,
        num: r.id,
        created: stamp(r.created_at),
        by: names.get(r.created_by) ?? '',
        departmentId: r.data.department ?? '',
        assigneeId,
        assignee: names.get(assigneeId),
        customer: customers.get(r.data.customerId)?.name ?? 'Không có quyền xem',
      });
    }
  for (const r of rows)
    if (r.app_id === 'tasks') {
      const assigneeId = r.data.assignee ?? r.created_by;
      const parent = cases.get(r.data.caseNum);
      tasks.push({
        ...r.data,
        id: r.id,
        createdAt: stamp(r.created_at),
        by: names.get(r.created_by) ?? '',
        assigneeId,
        assignee: names.get(assigneeId),
        customerId: parent?.customerId,
        customer: parent?.customer ?? 'Không có quyền xem',
      });
    }
  return { customers: [...customers.values()], cases: [...cases.values()], tasks, calls };
}
