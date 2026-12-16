import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { CaseStatus, TaskStatus } from '../theme';
import { CASES, CASE_EXTRA, CUSTOMERS, CUSTOMER_DOCUMENTS, DEPARTMENTS, ME, TASKS, TASK_EXTRA, USERS, type Activity, type Customer, type CustomerDocument, type CustomerFieldChange, type CustomerHistoryEntry, type Department, type User } from './mock';
import { getLatestCustomerDocument } from './customerDocuments';

const CUSTOMER_FIELD_LABELS: Partial<Record<keyof Customer, string>> = {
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

function useStoreValue() {
  const [cases, setCases] = useState(CASES);
  const [tasks, setTasks] = useState(TASKS);
  const [users, setUsers] = useState(USERS);
  const [departments, setDepartments] = useState(DEPARTMENTS);
  const [customers, setCustomers] = useState(CUSTOMERS);
  const [customerDocuments, setCustomerDocuments] = useState(CUSTOMER_DOCUMENTS);
  const [customerHistory, setCustomerHistory] = useState<Record<string, CustomerHistoryEntry[]>>({});
  const [comments, setComments] = useState<Record<string, Activity[]>>({});
  const [notifRead, setNotifRead] = useState(false);
  // Giả lập thời gian tải để hiện skeleton. Khi nối API thật, thay bằng trạng thái tải của request.
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLoading(false), 600); return () => clearTimeout(t); }, []);
  const nextId = useRef(0);
  const createId = (prefix: string) => `${prefix}-${Date.now()}-${nextId.current++}`;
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

  return {
    loading,
    cases,
    tasks,
    users,
    departments,
    customers,
    customerDocuments,
    customerHistory,
    notifRead,
    markNotifRead: () => setNotifRead(true),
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
    updateUser: (id: string, changes: Omit<User, 'id'>) =>
      setUsers((list) => list.map((user) => (user.id === id ? { ...user, ...changes } : user))),
    deleteUser: (id: string) => setUsers((list) => list.filter((user) => user.id !== id)),
    addDepartment: (department: Omit<Department, 'id'>) =>
      setDepartments((list) => [...list, { ...department, id: createId('department') }]),
    updateDepartment: (id: string, changes: Omit<Department, 'id'>) =>
      setDepartments((list) => list.map((department) => (department.id === id ? { ...department, ...changes } : department))),
    deleteDepartment: (id: string, replacementId?: string) => {
      const inUse = users.some((user) => user.departmentId === id) || cases.some((item) => item.departmentId === id);
      if (inUse && (!replacementId || replacementId === id || !departments.some((department) => department.id === replacementId))) return false;
      if (replacementId) {
        setUsers((list) => list.map((user) => user.departmentId === id ? { ...user, departmentId: replacementId } : user));
        setCases((list) => list.map((item) => item.departmentId === id ? { ...item, departmentId: replacementId } : item));
      }
      setDepartments((list) => list.filter((department) => department.id !== id));
      return true;
    },
    setCaseStatus: (num: string, status: CaseStatus) =>
      setCases((list) => list.map((c) => (c.num === num ? { ...c, status } : c))),
    setTaskStatus: (id: string, status: TaskStatus) =>
      setTasks((list) => list.map((t) => (t.id === id ? { ...t, status } : t))),
    addComment: (key: string, text: string) =>
      setComments((all) => ({ ...all, [key]: [{ name: ME, time: 'Vừa xong', text }, ...(all[key] ?? [])] })),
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
