import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { CaseStatus, TaskStatus } from '../theme';
import {
  CASES, CASE_CALLS, CASE_EMAILS, CASE_EXTRA, CUSTOMERS, CUSTOMER_ACTIVITY, CUSTOMER_DOCUMENTS,
  DEPARTMENTS, ME, SHARED_SUPPORT_EMAIL, TASKS, TODAY, TASK_EXTRA, USERS,
  type Activity, type Case, type CaseCallRecord, type CaseEmailRecord, type Customer, type CustomerDocument,
  type CustomerFieldChange, type CustomerHistoryEntry, type Department, type Task, type User,
} from './mock';
import { getLatestCustomerDocument } from './customerDocuments';
import { isMany, slugify, type CustomApp, type CustomField, type CustomRecord, type CustomRelation, type RelationLink } from '../apps/custom';
import { APPS } from '../apps/registry';

/** Cấu hình của app hệ thống do quản trị viên đặt: trường bổ sung và thứ tự layout (id trường hệ thống + trường bổ sung). */
export type FieldOverride = { label?: string; hidden?: boolean };
export type SystemAppConfig = { extraFields: CustomField[]; layout: string[]; overrides: Record<string, FieldOverride> };
import { SEED_CUSTOM_APPS, SEED_CUSTOM_RECORDS } from './customApps';

const CUSTOMER_FIELD_LABELS: Partial<Record<keyof Customer, string>> = {
  name: 'Tên khách hàng',
  type: 'Loại khách hàng',
  cif: 'Mã CIF',
  phone: 'Điện thoại',
  email: 'Email',
  birthDate: 'Ngày sinh',
  region: 'Khu vực',
  documentType: 'Loại giấy tờ tùy thân',
  documentNumber: 'Số giấy tờ tùy thân',
  documentIssuingPlace: 'Nơi cấp',
  documentIssueDate: 'Ngày cấp',
  documentExpiryDate: 'Ngày hết hạn',
  permanentAddress: 'Địa chỉ thường trú',
  contactAddress: 'Địa chỉ liên hệ',
};

const DOCUMENT_FIELD_LABELS: [keyof CustomerDocument, string][] = [
  ['documentType', 'Loại giấy tờ tùy thân'],
  ['number', 'Số giấy tờ tùy thân'],
  ['issuingPlace', 'Nơi cấp'],
  ['issueDate', 'Ngày cấp'],
  ['expiryDate', 'Ngày hết hạn'],
  ['permanentAddress', 'Địa chỉ thường trú'],
  ['contactAddress', 'Địa chỉ liên hệ'],
  ['status', 'Trạng thái'],
];

const compareDocuments = (before?: CustomerDocument, after?: CustomerDocument, customer?: Customer): CustomerFieldChange[] =>
  DOCUMENT_FIELD_LABELS.flatMap(([key, field]) => {
    const oldValue = key === 'permanentAddress' ? before?.permanentAddress || customer?.permanentAddress || ''
      : key === 'contactAddress' ? before?.contactAddress || customer?.contactAddress || ''
        : before?.[key] ?? '';
    const newValue = key === 'permanentAddress' ? after?.permanentAddress || customer?.permanentAddress || ''
      : key === 'contactAddress' ? after?.contactAddress || customer?.contactAddress || ''
        : after?.[key] ?? '';
    return oldValue === newValue ? [] : [{ field, oldValue, newValue }];
  });

const fmtDay = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
const nowClock = () => { const n = new Date(); return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`; };

function useStoreValue() {
  const [cases, setCases] = useState(CASES);
  const [tasks, setTasks] = useState(TASKS);
  const [users, setUsers] = useState(USERS);
  const [departments, setDepartments] = useState(DEPARTMENTS);
  const [customers, setCustomers] = useState(CUSTOMERS);
  const [customerDocuments, setCustomerDocuments] = useState(CUSTOMER_DOCUMENTS);
  const [customerHistory, setCustomerHistory] = useState<Record<string, CustomerHistoryEntry[]>>({});
  const [caseEmails, setCaseEmails] = useState<CaseEmailRecord[]>(CASE_EMAILS);
  const [caseCalls, setCaseCalls] = useState<CaseCallRecord[]>(CASE_CALLS);
  const [comments, setComments] = useState<Record<string, Activity[]>>({});
  const [customApps, setCustomApps] = useState<CustomApp[]>(SEED_CUSTOM_APPS);
  const [customRecords, setCustomRecords] = useState<CustomRecord[]>(SEED_CUSTOM_RECORDS);
  const [appConfigs, setAppConfigs] = useState<Record<string, SystemAppConfig>>({});
  const [extraValues, setExtraValues] = useState<Record<string, Record<string, string>>>({});
  const [relations, setRelations] = useState<CustomRelation[]>([]);
  const [relationLinks, setRelationLinks] = useState<RelationLink[]>([]);
  const [notifRead, setNotifRead] = useState(false);
  // Giả lập thời gian tải để hiện skeleton. Khi nối API thật, thay bằng trạng thái tải của request.
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLoading(false), 600); return () => clearTimeout(t); }, []);
  const nextId = useRef(0);
  const createId = (prefix: string) => `${prefix}-${Date.now()}-${nextId.current++}`;
  // Ngày lấy theo TODAY của dữ liệu mẫu, giờ phút lấy theo đồng hồ máy.
  const nowIso = () => { const n = new Date(); const d = new Date(TODAY); d.setHours(n.getHours(), n.getMinutes(), 0, 0); return d.toISOString(); };
  const recordCustomerChanges = (customerId: string, changes: CustomerFieldChange[]) => {
    if (changes.length === 0) return;
    setCustomerHistory((history) => ({
      ...history,
      [customerId]: [{
        id: createId('customer-history'),
        customerId,
        user: ME,
        updatedAt: new Date().toISOString(),
        changes,
      }, ...(history[customerId] ?? [])],
    }));
  };

  // Trường quan hệ là một trường kiểu 'relation' ở mỗi bên: app hệ thống lưu ở extraFields, app tùy chỉnh lưu trong fields.
  const mapAppFields = (appKey: string, fn: (fields: CustomField[]) => CustomField[]) => {
    if (appKey in APPS) {
      setAppConfigs((all) => {
        const cfg: SystemAppConfig = all[appKey] ?? { extraFields: [], layout: [], overrides: {} };
        return { ...all, [appKey]: { ...cfg, extraFields: fn(cfg.extraFields) } };
      });
    } else setCustomApps((list) => list.map((a) => (a.id === appKey ? { ...a, fields: fn(a.fields) } : a)));
  };
  const removeRelation = (id: string) => {
    const rel = relations.find((r) => r.id === id);
    if (!rel) return;
    mapAppFields(rel.appA, (f) => f.filter((x) => x.relationId !== id));
    mapAppFields(rel.appB, (f) => f.filter((x) => x.relationId !== id));
    setAppConfigs((all) => Object.fromEntries(Object.entries(all).map(([k, c]) => [k, { ...c, layout: c.layout.filter((x) => x !== rel.nameA && x !== rel.nameB) }])));
    setRelations((l) => l.filter((r) => r.id !== id));
    setRelationLinks((l) => l.filter((x) => x.relId !== id));
  };

  return {
    loading,
    cases,
    tasks,
    users,
    departments,
    customers,
    customerDocuments,
    customerHistory,
    caseEmails,
    caseCalls,
    currentUser: users.find((u) => u.name === ME),
    isAdmin: users.find((u) => u.name === ME)?.access === 'Quản trị viên',
    appConfigs,
    extraValues,
    updateSystemAppConfig: (appId: string, changes: Partial<SystemAppConfig>) =>
      setAppConfigs((all) => ({ ...all, [appId]: { ...({ extraFields: [], layout: [], overrides: {} } as SystemAppConfig), ...all[appId], ...changes } })),
    setExtraValue: (appId: string, recordId: string, fieldId: string, value: string) =>
      setExtraValues((all) => ({ ...all, [`${appId}:${recordId}`]: { ...all[`${appId}:${recordId}`], [fieldId]: value } })),
    relations,
    relationLinks,
    addRelation: (v: { appA: string; appB: string; type: CustomRelation['type']; nameA: string; nameB: string; labelA: string; labelB: string }) => {
      const id = createId('rel');
      setRelations((l) => [...l, { id, appA: v.appA, appB: v.appB, type: v.type, nameA: v.nameA, nameB: v.nameB }]);
      mapAppFields(v.appA, (f) => [...f, { id: v.nameA, label: v.labelA, kind: 'relation', relationId: id, side: 'a' }]);
      mapAppFields(v.appB, (f) => [...f, { id: v.nameB, label: v.labelB, kind: 'relation', relationId: id, side: 'b' }]);
      return id;
    },
    updateRelationLabels: (id: string, labelA: string, labelB: string) => {
      const rel = relations.find((r) => r.id === id);
      if (!rel) return;
      mapAppFields(rel.appA, (f) => f.map((x) => (x.relationId === id && x.side === 'a' ? { ...x, label: labelA } : x)));
      mapAppFields(rel.appB, (f) => f.map((x) => (x.relationId === id && x.side === 'b' ? { ...x, label: labelB } : x)));
    },
    deleteRelation: removeRelation,
    /** Đặt các bản ghi liên kết của một bản ghi theo một quan hệ; tự giữ đúng ràng buộc 1-1, 1-n, n-1. */
    setRelationLinks: (relId: string, side: 'a' | 'b', recordId: string, otherIds: string[]) => {
      const rel = relations.find((r) => r.id === relId);
      if (!rel) return;
      const other = side === 'a' ? 'b' : 'a';
      const ids = isMany(rel.type, side) ? otherIds : otherIds.slice(0, 1);
      const key = (x: RelationLink, sd: 'a' | 'b') => (sd === 'a' ? x.aId : x.bId);
      setRelationLinks((all) => {
        let next = all.filter((x) => !(x.relId === relId && key(x, side) === recordId));
        for (const oid of ids) {
          // Bên kia chỉ được một liên kết thì gỡ liên kết cũ của bản ghi đó.
          if (!isMany(rel.type, other)) next = next.filter((x) => !(x.relId === relId && key(x, other) === oid));
          next.push(side === 'a' ? { relId, aId: recordId, bId: oid } : { relId, aId: oid, bId: recordId });
        }
        return next;
      });
    },
    customApps,
    customRecords,
    addCustomApp: (app: Omit<CustomApp, 'id'>) => {
      let id = slugify(app.name);
      const taken = new Set([...customApps.map((a) => a.id), ...Object.keys(APPS)]);
      for (let i = 2; taken.has(id); i++) id = `${slugify(app.name)}-${i}`;
      setCustomApps((list) => [...list, { ...app, id }]);
      return id;
    },
    updateCustomApp: (id: string, changes: Partial<Omit<CustomApp, 'id' | 'type'>>) =>
      setCustomApps((list) => list.map((a) => (a.id === id ? { ...a, ...changes } : a))),
    deleteCustomApp: (id: string) => {
      relations.filter((r) => r.appA === id || r.appB === id).forEach((r) => removeRelation(r.id));
      setCustomApps((list) => list.filter((a) => a.id !== id));
      setCustomRecords((list) => list.filter((r) => r.appId !== id));
    },
    addCustomRecord: (appId: string, values: Record<string, string>) => {
      const id = createId('record');
      const now = nowIso();
      setCustomRecords((list) => [{ id, appId, values, createdAt: now, createdBy: ME, updatedAt: now, updatedBy: ME }, ...list]);
      return id;
    },
    updateCustomRecord: (id: string, values: Record<string, string>) =>
      setCustomRecords((list) => list.map((r) => (r.id === id ? { ...r, values, updatedAt: nowIso(), updatedBy: ME } : r))),
    deleteCustomRecord: (id: string) => setCustomRecords((list) => list.filter((r) => r.id !== id)),
    customActivity: (recordId: string) => comments[`custom:${recordId}`] ?? [],
    notifRead,
    markNotifRead: () => setNotifRead(true),
    addCustomer: (customer: Omit<Customer, 'id' | 'createdAt'>) => {
      const id = createId('customer');
      const d = TODAY;
      const createdAt = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
      setCustomers((list) => [{ ...customer, id, createdAt }, ...list]);
      return id;
    },
    addCase: (values: Pick<Case, 'title' | 'customer' | 'departmentId' | 'source' | 'kind' | 'priority' | 'product' | 'contactReason'>) => {
      const next = String(Math.max(12300, ...cases.map((c) => Number(c.num) || 0)) + 1);
      const created = `${nowClock()} · ${fmtDay(TODAY)}`;
      setCases((list) => [{ ...values, num: next, status: 'New', created, by: ME, assignee: ME, resolution: '', notes: '', attachmentName: null }, ...list]);
      return next;
    },
    addTask: (values: Pick<Task, 'title' | 'prio' | 'due' | 'caseNum' | 'customer' | 'description'>) => {
      const id = createId('task');
      setTasks((list) => [{ ...values, id, status: 'Not Started', by: ME, assignee: ME, createdAt: `${nowClock()} · ${fmtDay(TODAY)}` }, ...list]);
      return id;
    },
    deleteCustomer: (id: string) => setCustomers((list) => list.filter((customer) => customer.id !== id)),
    updateCustomer: (id: string, changes: Partial<Customer>, relatedChanges: CustomerFieldChange[] = []) => {
      const current = customers.find((customer) => customer.id === id);
      if (!current) return;
      const customerChanges = (Object.keys(changes) as (keyof Customer)[]).flatMap((key) => {
        const field = CUSTOMER_FIELD_LABELS[key];
        const oldValue = current[key];
        const newValue = changes[key];
        if (!field || oldValue === newValue) return [];
        return [{ field, oldValue: oldValue == null ? '' : String(oldValue), newValue: newValue == null ? '' : String(newValue) }];
      });
      setCustomers((list) => list.map((customer) => customer.id === id ? { ...customer, ...changes } : customer));
      if (changes.name && changes.name !== current.name) {
        const nextName = changes.name;
        setCases((list) => list.map((item) => item.customer === current.name ? { ...item, customer: nextName } : item));
        setTasks((list) => list.map((item) => item.customer === current.name ? { ...item, customer: nextName } : item));
      }
      const uniqueChanges = [...relatedChanges, ...customerChanges].filter((change, index, list) =>
        list.findIndex((item) => item.field === change.field) === index,
      );
      recordCustomerChanges(id, uniqueChanges);
    },
    addCustomerDocument: (document: Omit<CustomerDocument, 'id' | 'createdAt'>, logChanges = true) => {
      const created = { ...document, id: createId('document'), createdAt: new Date().toISOString() };
      const previousLatest = getLatestCustomerDocument(customerDocuments, document.customerId);
      setCustomerDocuments((list) => [...list, created]);
      if (logChanges) recordCustomerChanges(document.customerId, compareDocuments(previousLatest ?? undefined, created, customers.find((customer) => customer.id === document.customerId)));
    },
    updateCustomerDocument: (id: string, changes: Omit<CustomerDocument, 'id' | 'createdAt'>, logChanges = true) => {
      const previous = customerDocuments.find((document) => document.id === id);
      if (!previous) return;
      const latest = getLatestCustomerDocument(customerDocuments, previous.customerId);
      const updated = { ...previous, ...changes };
      setCustomerDocuments((list) => list.map((document) => document.id === id ? updated : document));
      if (logChanges && latest?.id === id) recordCustomerChanges(previous.customerId, compareDocuments(previous, updated, customers.find((customer) => customer.id === previous.customerId)));
    },
    deleteCustomerDocument: (id: string) => {
      const removed = customerDocuments.find((document) => document.id === id);
      if (!removed) return;
      const latest = getLatestCustomerDocument(customerDocuments, removed.customerId);
      const remaining = customerDocuments.filter((document) => document.id !== id);
      setCustomerDocuments(remaining);
      if (latest?.id === id) {
        recordCustomerChanges(removed.customerId, compareDocuments(
          removed,
          getLatestCustomerDocument(remaining, removed.customerId) ?? undefined,
          customers.find((customer) => customer.id === removed.customerId),
        ));
      }
    },
    addUser: (user: Omit<User, 'id'>) => setUsers((list) => [...list, { ...user, id: createId('user') }]),
    updateUser: (id: string, changes: Partial<Omit<User, 'id'>>) =>
      setUsers((list) => list.map((user) => (user.id === id ? { ...user, ...changes } : user))),
    deleteUser: (id: string) => setUsers((list) => list.filter((user) => user.id !== id)),
    addDepartmentMember: (departmentId: string, userId: string) =>
      setUsers((list) => list.map((user) => user.id === userId && !user.departmentIds.includes(departmentId)
        ? { ...user, departmentIds: [...user.departmentIds, departmentId] } : user)),
    removeDepartmentMember: (departmentId: string, userId: string) =>
      setUsers((list) => list.map((user) => user.id === userId
        ? { ...user, departmentIds: user.departmentIds.filter((item) => item !== departmentId) } : user)),
    addDepartment: (department: Omit<Department, 'id'>) =>
      setDepartments((list) => [...list, { ...department, id: createId('department') }]),
    updateDepartment: (id: string, changes: Omit<Department, 'id'>) =>
      setDepartments((list) => list.map((department) => (department.id === id ? { ...department, ...changes } : department))),
    deleteDepartment: (id: string, replacementId?: string) => {
      const inUse = users.some((user) => user.departmentIds.includes(id)) || cases.some((item) => item.departmentId === id);
      if (inUse && (!replacementId || replacementId === id || !departments.some((department) => department.id === replacementId))) return false;
      if (replacementId) {
        setUsers((list) => list.map((user) => user.departmentIds.includes(id)
          ? { ...user, departmentIds: Array.from(new Set(user.departmentIds.map((item) => item === id ? replacementId : item))) } : user));
        setCases((list) => list.map((item) => item.departmentId === id ? { ...item, departmentId: replacementId } : item));
      }
      setUsers((list) => list.map((user) => user.departmentIds.includes(id)
        ? { ...user, departmentIds: user.departmentIds.filter((item) => item !== id) } : user));
      setDepartments((list) => list.filter((department) => department.id !== id));
      return true;
    },
    setCaseStatus: (num: string, status: CaseStatus) =>
      setCases((list) => list.map((c) => (c.num === num ? { ...c, status } : c))),
    updateCase: (num: string, changes: Partial<Case>) =>
      setCases((list) => list.map((c) => (c.num === num ? { ...c, ...changes } : c))),
    deleteCase: (num: string) => setCases((list) => list.filter((c) => c.num !== num)),
    logCaseEmail: (parentCaseNum: string, to: string, caseTitle: string) => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const sentAt = `${pad(now.getHours())}:${pad(now.getMinutes())} · ${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
      setCaseEmails((list) => [{
        id: createId('email'),
        parentCaseNum,
        from: SHARED_SUPPORT_EMAIL,
        to,
        subject: `Trao đổi về Case ${parentCaseNum}: ${caseTitle}`,
        sentAt,
        body: `Email được gửi từ Case ${parentCaseNum} (${caseTitle}) tới địa chỉ ${to} bởi ${ME}.`,
      }, ...list]);
    },
    logCaseCall: (parentCaseNum: string, phone: string, callee: string) => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const calledAt = `${pad(now.getHours())}:${pad(now.getMinutes())} · ${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
      setCaseCalls((list) => [{
        id: createId('call'),
        parentCaseNum,
        phone,
        caller: ME,
        callee,
        calledAt,
        duration: 'Đang gọi',
        status: 'Đã ghi nhận cuộc gọi',
      }, ...list]);
    },
    setTaskStatus: (id: string, status: TaskStatus) =>
      setTasks((list) => list.map((t) => (t.id === id ? { ...t, status } : t))),
    updateTask: (id: string, changes: Partial<Task>) =>
      setTasks((list) => list.map((t) => (t.id === id ? { ...t, ...changes } : t))),
    deleteTask: (id: string) => setTasks((list) => list.filter((t) => t.id !== id)),
    addComment: (key: string, text: string) =>
      setComments((all) => ({ ...all, [key]: [{ name: ME, time: 'Vừa xong', text }, ...(all[key] ?? [])] })),
    customerComments: (customerId: string, customerName: string) => [
      ...(comments[`customer:${customerId}`] ?? []),
      ...(CUSTOMER_ACTIVITY[customerName] ?? []),
    ],
    caseActivity: (num: string) => [...(comments[`case:${num}`] ?? []), ...(CASE_EXTRA[num]?.activity ?? [])],
    taskActivity: (id: string) => [...(comments[`task:${id}`] ?? []), ...(TASK_EXTRA[id]?.activity ?? [])],
  };
}

const Ctx = createContext<ReturnType<typeof useStoreValue> | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={useStoreValue()}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore phải nằm trong StoreProvider');
  return v;
}
