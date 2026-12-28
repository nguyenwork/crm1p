import { useSimulation } from './simulation';
import { businessLists, fetchBusiness, stamp } from '../api/business';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { CaseStatus, TaskStatus } from '../theme';
import {
  CASES, CASE_CALLS, CASE_EMAILS, CASE_EXTRA, CUSTOMERS, CUSTOMER_ACTIVITY, CUSTOMER_DOCUMENTS,
  DEPARTMENTS, ME as demoName, SHARED_SUPPORT_EMAIL, TASKS, TODAY, TASK_EXTRA, USERS,
  type Activity, type Case, type CaseCallRecord, type CaseEmailRecord, type Customer, type CustomerDocument,
  type CustomerFieldChange, type CustomerHistoryEntry, type Department, type Task, type User,
} from './mock';
import { CHATS, matchCustomer, type ChatConversation } from './chats';
import { getLatestCustomerDocument } from './customerDocuments';
import { isMany, slugify, type CustomApp, type CustomField, type CustomRecord, type CustomRelation, type RelationLink } from '../apps/custom';
import { APPS } from '../apps/registry';
import { api, API_ENABLED, apiLogout, hasSession, newId, restoreSession, setSessionExpiredHandler, uuid, type ApiUser } from '../api/client';
import { fromApiApp, fromApiDepartment, fromApiRecord, fromApiUser, toApiValues, type ApiApp, type ApiRecord, type ApiRelation } from '../api/mapping';

/** Cấu hình của app hệ thống do quản trị viên đặt: trường bổ sung và thứ tự layout (id trường hệ thống + trường bổ sung). */
export type FieldOverride = { label?: string; hidden?: boolean };
export type SystemAppConfig = { extraFields: CustomField[]; layout: string[]; overrides: Record<string, FieldOverride> };
import { SEED_CUSTOM_APPS, SEED_CUSTOM_RECORDS, SEED_RELATIONS, SEED_RELATION_FIELDS, SEED_RELATION_LINKS } from './customApps';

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
export type AuditInfo = { createdAt?: string; createdBy?: string; updatedAt?: string; updatedBy?: string };
const nowClock = () => { if (API_ENABLED) return stamp(new Date().toISOString()).slice(0,5); const n = new Date(); return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`; };

function useStoreValue() {
  const [cases, setCases] = useState(API_ENABLED ? [] : CASES);
  const [tasks, setTasks] = useState(API_ENABLED ? [] : TASKS);
  const [users, setUsers] = useState<User[]>(API_ENABLED ? [] : USERS);
  const [departments, setDepartments] = useState<Department[]>(API_ENABLED ? [] : DEPARTMENTS);
  const [customers, setCustomers] = useState(API_ENABLED ? [] : CUSTOMERS);
  const [customerDocuments, setCustomerDocuments] = useState(API_ENABLED ? [] : CUSTOMER_DOCUMENTS);
  const [customerHistory, setCustomerHistory] = useState<Record<string, CustomerHistoryEntry[]>>({});
  const [caseEmails, setCaseEmails] = useState<CaseEmailRecord[]>(API_ENABLED ? [] : CASE_EMAILS);
  const [caseCalls, setCaseCalls] = useState<CaseCallRecord[]>(API_ENABLED ? [] : CASE_CALLS);
  const [comments, setComments] = useState<Record<string, Activity[]>>({});
  const [customApps, setCustomApps] = useState<CustomApp[]>(API_ENABLED ? [] : SEED_CUSTOM_APPS);
  const [customRecords, setCustomRecords] = useState<CustomRecord[]>(API_ENABLED ? [] : SEED_CUSTOM_RECORDS);
  const [appConfigs, setAppConfigs] = useState<Record<string, SystemAppConfig>>(API_ENABLED ? {} : Object.fromEntries(Object.entries(SEED_RELATION_FIELDS).map(([k, extraFields]) => [k, { extraFields, layout: [], overrides: {} }])));
  const [extraValues, setExtraValues] = useState<Record<string, Record<string, string>>>({});
  const [relations, setRelations] = useState<CustomRelation[]>(API_ENABLED ? [] : SEED_RELATIONS);
  const [relationLinks, setRelationLinks] = useState<RelationLink[]>(API_ENABLED ? [] : SEED_RELATION_LINKS);
  const [notifRead, setNotifRead] = useState(false);
  const [chats, setChats] = useState<ChatConversation[]>(API_ENABLED ? [] : CHATS);
  /** "Thông tin hệ thống" của các app hệ thống (Case, Task, Khách hàng, Chứng từ, Người dùng, Bộ phận): ngày/người tạo, ngày/người sửa. */
  const [sysAudit, setSysAudit] = useState<Record<string, AuditInfo>>({});
  const [activeCall, setActiveCall] = useState<{ phone: string; name: string; startedAt: number; caseNum?: string; logId?: string; pending?: Promise<string> } | null>(null);
  const [smtpEnabled,setSmtpEnabled]=useState(false);
  const [emailDraft, setEmailDraft] = useState<{ to: string; vars: Record<string, string>; subject?: string; caseNum?: string; reply?:CaseEmailRecord; replyAll?:boolean } | null>(null);
  // Giả lập thời gian tải để hiện skeleton. Khi nối API thật, thay bằng trạng thái tải của request.
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (API_ENABLED) return;
    const t = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(t);
  }, []);

  // ---------- Kết nối backend (chỉ khi đặt EXPO_PUBLIC_API_URL) ----------
  // Bản ghi nghiệp vụ và app tùy chỉnh chỉ dùng dữ liệu mẫu khi không cấu hình API.
  const [session, setSession] = useState<ApiUser | null>(null);
  const ME = API_ENABLED ? session?.name ?? '' : demoName;
  const [authReady, setAuthReady] = useState(!API_ENABLED);
  const [syncError, setSyncError] = useState('');
  const latest = useRef({ users, customApps, customRecords, relations: [] as CustomRelation[] });
  latest.current = { users, customApps, customRecords, relations };
  const lookup = () => ({
    userName: (id: string) => latest.current.users.find((u) => u.id === id)?.name ?? '',
    userId: (name: string) => {
      const matches = latest.current.users.filter(u => u.name === name);
      if (matches.length !== 1) throw new Error('Không xác định được duy nhất người dùng. Vui lòng kiểm tra tên.');
      return matches[0].id;
    },
  });

  const sessionVersion = useRef(0);
  const generation = useRef(0);
  const writes = useRef(Promise.resolve());
  const demoNumber = useRef(Math.max(12300,...CASES.map(c=>Number(c.num)||0)));
  const clearPrivateData = () => {
    if (!API_ENABLED) return;
    simulation.reset();
    sessionVersion.current++;
    setSession(null); setSmtpEnabled(false);
    setAppConfigs({}); setNotifRead(false);
    setCustomers([]); setCases([]); setTasks([]); setCaseCalls([]); setChats([]);
    setCustomerDocuments([]); setCaseEmails([]); setComments({}); setExtraValues({});
    setCustomerHistory({}); setSysAudit({}); setActiveCall(null); setEmailDraft(null);
    autoLinkedChats.current.clear(); setChatError('');
    setCustomRecords([]);
    setCustomApps([]);
    setRelations([]);
    setUsers([]);
    setDepartments([]);
    setRelationLinks([]);

    setSyncError('');
  };
  const reload = async () => {
    const version = sessionVersion.current;
    const request = ++generation.current;
    const [business, meta, us, deps, allLinks] = await Promise.all([
      fetchBusiness(),
      api<{ apps: ApiApp[]; relations: ApiRelation[] }>('GET', '/apps'),
      api<{ items: ApiUser[] }>('GET', '/users'),
      api<{ items: { id: string; name: string; description: string }[] }>('GET', '/departments'),
      api<{ items: RelationLink[] }>('GET', '/relation-links'),
    ]);
    if (version !== sessionVersion.current || request !== generation.current) return;
    const nextUsers = us.items.map(fromApiUser);
    latest.current.users = nextUsers;
    const lk = lookup();
    const apps = meta.apps.filter((a) => !a.isSystem).map(fromApiApp);
    const records: CustomRecord[] = [];
    const links = new Map<string, RelationLink>();
    const newComments: Record<string, Activity[]> = {};
    await Promise.all(apps.map(async (app) => {
      const relFields = app.fields.filter((f) => f.kind === 'relation' && f.relationId);
      for (let page = 1; ; page++) {
        const res = await api<{ items: ApiRecord[]; total: number }>('GET', `/apps/${app.id}/records?limit=100&page=${page}`);
        for (const r of res.items) {
          records.push(fromApiRecord(app.id, r, app.fields, lk));
          for (const f of relFields) {
            for (const other of (r[f.id] as string[] | undefined) ?? []) {
              const link: RelationLink = f.side === 'a' ? { relId: f.relationId!, aId: r.id, bId: other } : { relId: f.relationId!, aId: other, bId: r.id };
              links.set(`${link.relId}|${link.aId}|${link.bId}`, link);
            }
          }
        }
        if (page * 100 >= res.total) break;
      }
    }));
    // Liên kết giữa các app hệ thống (Khách hàng - Cuộc gọi/Chat, Chat - Case...) chỉ có ở bảng liên kết của server.
    for (const l of allLinks.items) links.set(`${l.relId}|${l.aId}|${l.bId}`, l);
    // Quan hệ nối tới app hệ thống: trường quan hệ nằm ở extraFields của app đó.
    const sysRelFields: Record<string, CustomField[]> = {};
    for (const a of meta.apps.filter((x) => x.isSystem)) sysRelFields[a.id] = a.fields.filter((f) => f.kind === 'relation').map((f) => fromApiApp({ ...a, fields: [f] }).fields[0]);
    if (version !== sessionVersion.current || request !== generation.current) return;
    latest.current.customApps = apps;
    latest.current.customRecords = records;
    latest.current.relations = meta.relations;
    for (const c of business.comments) {
      const prefix = ['cases','tasks','customers'].includes(c.app_id) ? c.app_id.slice(0,-1) : 'custom';
      (newComments[prefix+':'+c.record_id] ??= []).push({name:lk.userName(c.user_id),time:stamp(c.created_at),text:c.text});
    }
    const lists = businessLists(business.items,us.items);
    setCaseEmails(business.emails); setSmtpEnabled(business.smtpEnabled);
    setCustomers(lists.customers); setCases(lists.cases); setTasks(lists.tasks); setCaseCalls(lists.calls);
    setUsers(nextUsers);
    setSession(old => old && (us.items.find(u=>u.id===old.id) ?? old));
    setDepartments(deps.items.map(fromApiDepartment));
    setCustomApps(apps);
    setCustomRecords(records);
    setRelations(meta.relations);
    setRelationLinks([...links.values()]);
    setComments(newComments);
    setAppConfigs((all) => {
      const next = { ...all };
      for (const key of Object.keys(APPS)) {
        const cfg: SystemAppConfig = next[key] ?? { extraFields: [], layout: [], overrides: {} };
        next[key] = { ...cfg, extraFields: [...cfg.extraFields.filter((f) => f.kind !== 'relation'), ...(sysRelFields[key] ?? [])] };
      }
      return next;
    });
  };

  const report = (e: unknown) => setSyncError(e instanceof Error ? e.message : 'Không đồng bộ được với máy chủ.');
  const sync = (fn: () => Promise<unknown>) => {
    const version = sessionVersion.current;
    const pending = writes.current.then(async () => {
      if (version === sessionVersion.current) await fn();
    }).catch(e => { if (version === sessionVersion.current) report(e); });
    writes.current = pending;
    pending.then(() => {
      if (version === sessionVersion.current && writes.current === pending) reload().catch(report);
    });
  };

  const createBusiness = async (key: string, body: object) => {
    const version = sessionVersion.current;
    const saved = await api<{id:string}>('POST','/business/' + key,body);
    if (version !== sessionVersion.current) throw new Error('Phiên đã thay đổi.');
    await reload().catch(report);
    return saved.id;
  };
  const editBusiness = (key: string, id: string, changes?: Record<string,unknown>) => {
    sync(async () => {
      const body = changes && { ...changes, department: changes.departmentId,
        assignee: changes.assigneeId };
      return api(changes ? 'PATCH' : 'DELETE','/business/' + key + '/' + id,body);
    });
  };

  const signIn = (user: ApiUser) => {
    clearPrivateData();
    setSession(user);
    setLoading(true);
    reload().catch((e) => setSyncError(e instanceof Error ? e.message : 'Không tải được dữ liệu.')).finally(() => setLoading(false));
  };
  const signOut = () => {
    clearPrivateData();
    apiLogout();
  };

  useEffect(() => {
    if (!API_ENABLED) return;
    setSessionExpiredHandler(clearPrivateData);
    (async () => {
      if (restoreSession()) {
        try {
          const me = await api<ApiUser>('GET', '/me');
          setSession(me);
          await reload();
        } catch { /* phiên hết hạn: về màn đăng nhập */ }
      }
    })().finally(() => { setAuthReady(true); setLoading(false); });
    return () => setSessionExpiredHandler(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const nextId = useRef(0);
  const stampText = () => `${nowClock()} · ${fmtDay(TODAY)}`;
  /** Ghi nhận tạo/sửa cho một bản ghi của app hệ thống. */
  const touch = (key: string, created = false) => setSysAudit((all) => ({
    ...all,
    [key]: { ...all[key], ...(created ? { createdAt: stampText(), createdBy: ME } : {}), updatedAt: stampText(), updatedBy: ME },
  }));
  const createId = (prefix: string) => `${prefix}-${Date.now()}-${nextId.current++}`;
  // Ngày lấy theo TODAY của dữ liệu mẫu, giờ phút lấy theo đồng hồ máy.
  const nowIso = () => { if (API_ENABLED) return new Date().toISOString(); const n = new Date(); const d = new Date(TODAY); d.setHours(n.getHours(), n.getMinutes(), 0, 0); return d.toISOString(); };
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
    if (API_ENABLED) sync(() => api('DELETE', `/relations/${id}`));
    mapAppFields(rel.appA, (f) => f.filter((x) => x.relationId !== id));
    mapAppFields(rel.appB, (f) => f.filter((x) => x.relationId !== id));
    setAppConfigs((all) => Object.fromEntries(Object.entries(all).map(([k, c]) => [k, { ...c, layout: c.layout.filter((x) => x !== rel.nameA && x !== rel.nameB) }])));
    setRelations((l) => l.filter((r) => r.id !== id));
    setRelationLinks((l) => l.filter((x) => x.relId !== id));
  };

  /** Đồng bộ thay đổi danh sách trường của app tùy chỉnh lên backend: thêm, xóa, đổi nhãn/ẩn, rồi thứ tự layout. */
  const syncFields = async (appId: string, before: CustomField[], after: CustomField[]) => {
    const old = new Map(before.map((f) => [f.id, f]));
    const now = new Map(after.map((f) => [f.id, f]));
    for (const f of before) if (!now.has(f.id) && f.kind !== 'relation') await api('DELETE', `/apps/${appId}/fields/${f.id}`);
    for (const f of after) {
      const o = old.get(f.id);
      if (!o) {
        if (f.kind !== 'relation') await api('POST', `/apps/${appId}/fields`, { name: f.id, label: f.label, kind: f.kind, options: f.kind === 'select' ? f.options : undefined, required: !!f.required, hidden: !!f.hidden });
      } else {
        const patch: Record<string, unknown> = {};
        if (o.label !== f.label) patch.label = f.label;
        if (!!o.hidden !== !!f.hidden) patch.hidden = !!f.hidden;
        if (o.kind === 'relation' && !!o.showTab !== !!f.showTab) patch.showTab = !!f.showTab;
        if (!o.system && f.kind !== 'relation') {
          if (!!o.required !== !!f.required) patch.required = !!f.required;
          if (f.kind === 'select' && JSON.stringify(o.options) !== JSON.stringify(f.options)) patch.options = f.options;
        }
        if (Object.keys(patch).length) await api('PATCH', `/apps/${appId}/fields/${f.id}`, patch);
      }
    }
    const kept = after.filter((f) => f.kind !== 'relation' || old.has(f.id));
    await api('PUT', `/apps/${appId}/layout`, { names: kept.map((f) => f.id) });
  };

  /** Đặt các bản ghi liên kết của một bản ghi theo một quan hệ; tự giữ đúng ràng buộc 1-1, 1-n, n-1. */
  const updateLinks = (relId: string, side: 'a' | 'b', recordId: string, otherIds: string[]) => {
    if (!canWriteRecords) return;
    const rel = relations.find((r) => r.id === relId);
    if (!rel) return;
    const other = side === 'a' ? 'b' : 'a';
    const ids = isMany(rel.type, side) ? otherIds : otherIds.slice(0, 1);
    if (API_ENABLED) sync(() => api('PUT', `/relations/${relId}/links`, { side, recordId, ids }));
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
  };
  /** Nối bản ghi của app này với bản ghi app kia theo quan hệ giữa hai app (tìm theo cặp app, không phụ thuộc id quan hệ). */
  const linkByApps = (appA: string, appB: string, side: 'a' | 'b', recordId: string, otherIds: string[], mode: 'replace' | 'add' = 'replace') => {
    const rel = relations.find((r) => r.appA === appA && r.appB === appB);
    if (!rel) return;
    const current = relationLinks.filter((l) => l.relId === rel.id && (side === 'a' ? l.aId : l.bId) === recordId).map((l) => (side === 'a' ? l.bId : l.aId));
    updateLinks(rel.id, side, recordId, mode === 'add' ? [...new Set([...current, ...otherIds])] : otherIds);
  };
  // Cuộc chat mới vào được nhận diện khách hàng theo SĐT/email và gắn ngay, agent không phải chọn.
  const [chatError,setChatError] = useState('');
  const chatRequest = useRef(0);
  const refreshInbox = async () => {
    const version = sessionVersion.current;
    const request = ++chatRequest.current;
    try {
      const {items} = await api<{items:ChatConversation[]}>('GET','/chat/inbox');
      if (version !== sessionVersion.current || request !== chatRequest.current) return;
      setChatError('');
      setChats(previous => items.map(room => ({
        ...room, startedAt:room.startedAt ? stamp(room.startedAt) : '',
        messages:previous.find(c=>c.id===room.id)?.messages ?? [],
      })));
    } catch(e) {
      if (version === sessionVersion.current && request === chatRequest.current) {
        setChatError(e instanceof Error ? e.message : 'Không tải được hội thoại.');
      }
    }
  };
  useEffect(() => {
    if (!API_ENABLED || !session) return;
    void refreshInbox();
    const timer = setInterval(refreshInbox,15000);
    return () => clearInterval(timer);
  },[session?.id]);

  const chatAction = async (id:string, action:object) => {
    const version = sessionVersion.current;
    try {
      await api('POST','/chat/'+encodeURIComponent(id)+'/action',action);
      if (version !== sessionVersion.current) return false;
      void refreshInbox();
      return true;
    } catch(e) {
      if (version === sessionVersion.current) report(e);
      return false;
    }
  };
  const autoLinkedChats = useRef(new Set<string>());
  useEffect(() => {
    if (loading || (API_ENABLED && (!session || session.access === 'Chỉ xem'))) return;
    const rel = relations.find((r) => r.appA === 'customers' && r.appB === 'chats');
    if (!rel) return;
    for (const chat of chats) {
      if (chat.status !== 'Đang mở' || autoLinkedChats.current.has(chat.id)) continue;

      if (relationLinks.some((l) => l.relId === rel.id && l.bId === chat.id)) continue;
      const customer = matchCustomer(customers, chat);
      if (customer) {
        autoLinkedChats.current.add(chat.id);
        if (API_ENABLED) {
          sync(()=>api('PUT','/relations/'+rel.id+'/links',{side:'b',recordId:chat.id,ids:[customer.id],onlyIfEmpty:true}));
        } else linkByApps('customers','chats','b',chat.id,[customer.id]);
      }
    }
  }, [chats, customers, relations, relationLinks, loading]); // eslint-disable-line react-hooks/exhaustive-deps
  const canWriteRecords = !API_ENABLED || (!!session && session.access !== 'Chỉ xem');
  const simulation = useSimulation(ME, session?.id, createId, __DEV__ && canWriteRecords);
  const canDeleteRecords = !API_ENABLED || session?.access === 'Quản trị viên';
  return {
    canWriteRecords,
    canDeleteRecords,
    canAssignRecords: canDeleteRecords || session?.access === 'Quản lý',
    loading,
    cases,
    tasks,
    users,
    departments,
    customers,
    customerDocuments,
    customerHistory,
    chats,
    /** Agent nhận cuộc chat đang ở hàng chờ. */
    chatError,
    takeChat: (id: string) => {
      const chat = chats.find((c) => c.id === id);
      if (API_ENABLED) return chatAction(id,{type:'take',inquiryId:chat?.inquiryId});
      const rel = relations.find(r => r.appA === 'customers' && r.appB === 'chats');
      const linked = relationLinks.some(l => l.relId === rel?.id && l.bId === id);
      const customer = chat?.status === 'Hàng chờ' && !linked ? matchCustomer(customers, chat) : undefined;
      if (customer) linkByApps('customers', 'chats', 'b', id, [customer.id]);
      setChats((list) => list.map((c) => c.id === id && c.status === 'Hàng chờ'
      ? { ...c, status: 'Đang mở', agent: ME, unread: 0, messages: [...c.messages, { id: createId('msg'), from: 'system', author: 'Hệ thống', text: `${ME} đã nhận cuộc chat.`, at: stampText() }] } : c));
    },
    sendChatMessage: async (id: string, text: string) => {
      if (API_ENABLED) return chatAction(id,{type:'send',text});
      setChats((list) => list.map((c) => c.id === id && c.status === 'Đang mở'
      ? { ...c, messages: [...c.messages, { id: createId('msg'), from: 'agent', author: ME, text, at: stampText() }] } : c));
      return true;
    },
    closeChat: (id: string) => API_ENABLED ? chatAction(id,{type:'close'}) : setChats((list) => list.map((c) => c.id === id && c.status !== 'Đã đóng'
      ? { ...c, status: 'Đã đóng', unread: 0, messages: [...c.messages, { id: createId('msg'), from: 'system', author: 'Hệ thống', text: 'Cuộc chat đã được đóng.', at: stampText() }] } : c)),
    markChatRead: (id: string) => API_ENABLED ? chatAction(id,{type:'read'}) : setChats((list) => list.some((c) => c.id === id && c.unread > 0) ? list.map((c) => c.id === id ? { ...c, unread: 0 } : c) : list),
    /** Thông tin hệ thống của app hệ thống: lấy từ dữ liệu có sẵn, bổ sung bằng lần tạo/sửa trong phiên. */
    auditOf: (kind: 'case' | 'task' | 'customer' | 'document' | 'user' | 'department', id: string): AuditInfo => {
      const a = sysAudit[`${kind}:${id}`] ?? {};
      const base: AuditInfo =
        kind === 'case' ? (() => { const c = cases.find((x) => x.num === id); return { createdAt: c?.created, createdBy: c?.by }; })()
        : kind === 'task' ? (() => { const t = tasks.find((x) => x.id === id); return { createdAt: t?.createdAt, createdBy: t?.by }; })()
        : kind === 'customer' ? { createdAt: customers.find((x) => x.id === id)?.createdAt }
        : kind === 'document' ? (() => { const d = customerDocuments.find((x) => x.id === id); return { createdAt: d ? new Date(d.createdAt).toLocaleDateString('vi-VN') : undefined }; })()
        : {};
      return { ...base, ...a };
    },
    caseEmails,
    caseCalls,
    currentUser: API_ENABLED ? (session ? users.find((u) => u.id === session.id) ?? fromApiUser(session) : undefined) : users.find((u) => u.name === ME),
    isAdmin: (API_ENABLED ? session?.access : users.find((u) => u.name === ME)?.access) === 'Quản trị viên',
    authReady,
    signedIn: !API_ENABLED || session !== null,
    signIn,
    signOut,
    syncError,
    clearSyncError: () => setSyncError(''),
    appConfigs,
    extraValues,
    updateSystemAppConfig: (appId: string, changes: Partial<SystemAppConfig>) => {
      // Trường quan hệ của app hệ thống nằm ở server: đồng bộ nhãn, ẩn và hiển thị dạng tab.
      if (API_ENABLED && changes.extraFields) {
        const before = appConfigs[appId]?.extraFields ?? [];
        const patches = changes.extraFields.flatMap((f) => {
          const o = before.find((x) => x.id === f.id);
          if (!o || f.kind !== 'relation') return [];
          const patch: Record<string, unknown> = {};
          if (o.label !== f.label) patch.label = f.label;
          if (!!o.hidden !== !!f.hidden) patch.hidden = !!f.hidden;
          if (!!o.showTab !== !!f.showTab) patch.showTab = !!f.showTab;
          return Object.keys(patch).length ? [{ name: f.id, patch }] : [];
        });
        if (patches.length) sync(async () => { for (const p of patches) await api('PATCH', `/apps/${appId}/fields/${p.name}`, p.patch); });
      }
      setAppConfigs((all) => ({ ...all, [appId]: { ...({ extraFields: [], layout: [], overrides: {} } as SystemAppConfig), ...all[appId], ...changes } }));
    },
    setExtraValue: (appId: string, recordId: string, fieldId: string, value: string) =>
      setExtraValues((all) => ({ ...all, [`${appId}:${recordId}`]: { ...all[`${appId}:${recordId}`], [fieldId]: value } })),
    relations,
    relationLinks,
    addRelation: (v: { appA: string; appB: string; type: CustomRelation['type']; nameA: string; nameB: string; labelA: string; labelB: string }) => {
      const id = API_ENABLED ? uuid() : createId('rel');
      if (API_ENABLED) sync(() => api('POST', '/relations', { id, ...v }));
      setRelations((l) => [...l, { id, appA: v.appA, appB: v.appB, type: v.type, nameA: v.nameA, nameB: v.nameB }]);
      mapAppFields(v.appA, (f) => [...f, { id: v.nameA, label: v.labelA, kind: 'relation', relationId: id, side: 'a' }]);
      mapAppFields(v.appB, (f) => [...f, { id: v.nameB, label: v.labelB, kind: 'relation', relationId: id, side: 'b' }]);
      return id;
    },
    updateRelationLabels: (id: string, labelA: string, labelB: string) => {
      const rel = relations.find((r) => r.id === id);
      if (!rel) return;
      if (API_ENABLED) sync(() => api('PATCH', `/relations/${id}`, { labelA, labelB }));
      mapAppFields(rel.appA, (f) => f.map((x) => (x.relationId === id && x.side === 'a' ? { ...x, label: labelA } : x)));
      mapAppFields(rel.appB, (f) => f.map((x) => (x.relationId === id && x.side === 'b' ? { ...x, label: labelB } : x)));
    },
    deleteRelation: removeRelation,
    setRelationLinks: updateLinks,
    linkByApps,
    customApps,
    customRecords,
    addCustomApp: (app: Omit<CustomApp, 'id'>) => {
      let id = slugify(app.name);
      const taken = new Set([...customApps.map((a) => a.id), ...Object.keys(APPS)]);
      for (let i = 2; taken.has(id); i++) id = `${slugify(app.name)}-${i}`;
      if (API_ENABLED) {
        sync(() => api('POST', '/apps', { name: app.name, type: app.type, icon: app.icon, comments: app.comments, active: app.active, sortField: app.sortFieldId, sortOrder: app.sortOrder, searchFields: app.searchFieldIds }));
      }
      setCustomApps((list) => [...list, { ...app, id }]);
      return id;
    },
    updateCustomApp: (id: string, changes: Partial<Omit<CustomApp, 'id' | 'type'>>) => {
      const old = customApps.find((a) => a.id === id);
      if (API_ENABLED && old) {
        sync(async () => {
          if (changes.fields) await syncFields(id, old.fields, changes.fields);
          const { fields: _f, sortFieldId, searchFieldIds, ...rest } = changes;
          const body: Record<string, unknown> = { ...rest };
          if (sortFieldId !== undefined) body.sortField = sortFieldId;
          if (searchFieldIds !== undefined) body.searchFields = searchFieldIds;
          if (Object.keys(body).length) await api('PATCH', `/apps/${id}`, body);
        });
      }
      setCustomApps((list) => list.map((a) => (a.id === id ? { ...a, ...changes } : a)));
    },
    deleteCustomApp: (id: string) => {
      if (API_ENABLED) sync(() => api('DELETE', `/apps/${id}`));
      relations.filter((r) => r.appA === id || r.appB === id).forEach((r) => removeRelation(r.id));
      setCustomApps((list) => list.filter((a) => a.id !== id));
      setCustomRecords((list) => list.filter((r) => r.appId !== id));
    },
    addCustomRecord: (appId: string, values: Record<string, string>) => {
      if (!canWriteRecords) return '';
      const id = newId();
      const now = nowIso();
      const target = customApps.find((a) => a.id === appId);
      if (API_ENABLED && target) sync(() => api('POST', `/apps/${appId}/records`, { id, ...toApiValues(values, target.fields, lookup()) }));
      setCustomRecords((list) => [{ id, appId, values, createdAt: now, createdBy: ME, updatedAt: now, updatedBy: ME }, ...list]);
      return id;
    },
    updateCustomRecord: (id: string, values: Record<string, string>) => {
      if (!canWriteRecords) return;
      const rec = customRecords.find((r) => r.id === id);
      const target = rec && customApps.find((a) => a.id === rec.appId);
      if (API_ENABLED && rec && target) {
        const changed = target.fields.filter(f => values[f.id] !== rec.values[f.id]);
        sync(() => api('PATCH', `/apps/${rec.appId}/records/${id}`, toApiValues(values, changed, lookup())));
      }
      setCustomRecords((list) => list.map((r) => (r.id === id ? { ...r, values, updatedAt: nowIso(), updatedBy: ME } : r)));
    },
    deleteCustomRecord: (id: string) => {
      if (!canDeleteRecords) return;
      const rec = customRecords.find((r) => r.id === id);
      if (API_ENABLED && rec) sync(() => api('DELETE', `/apps/${rec.appId}/records/${id}`));
      setCustomRecords((list) => list.filter((r) => r.id !== id));
      setRelationLinks((l) => l.filter((x) => x.aId !== id && x.bId !== id));
    },
    customActivity: (recordId: string) => comments[`custom:${recordId}`] ?? [],
    notifRead,
    markNotifRead: () => setNotifRead(true),
    addCustomer: async (customer: Omit<Customer, 'id' | 'createdAt'>) => {
      if (API_ENABLED) return createBusiness('customers',{...customer,department:session?.departmentIds[0]});
      const id = createId('customer');
      const d = TODAY;
      const createdAt = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
      setCustomers((list) => [{ ...customer, id, createdAt }, ...list]);
      touch(`customer:${id}`, true);
      return id;
    },
    addCase: async (values: {customerId:string; chatId?:string} & Pick<Case, 'title' | 'customer' | 'departmentId' | 'source' | 'kind' | 'priority' | 'product' | 'contactReason'>) => {
      if (API_ENABLED) return createBusiness('cases',{...values,department:values.departmentId});
      const next = String(++demoNumber.current);
      const created = `${nowClock()} · ${fmtDay(TODAY)}`;
      setCases((list) => [{ ...values, num: next, status: 'New', created, by: ME, assignee: ME, resolution: '', notes: '', attachmentName: null }, ...list]);
      touch(`case:${next}`, true);
      return next;
    },
    addTask: async (values: Pick<Task, 'title' | 'prio' | 'due' | 'caseNum' | 'customer' | 'description'>) => {
      if (API_ENABLED) return createBusiness('tasks',values);
      const id = createId('task');
      setTasks((list) => [{ ...values, id, status: 'Not Started', by: ME, assignee: ME, createdAt: `${nowClock()} · ${fmtDay(TODAY)}` }, ...list]);
      touch(`task:${id}`, true);
      return id;
    },
    deleteCustomer: (id: string) => API_ENABLED ? editBusiness('customers',id) : setCustomers((list) => list.filter((customer) => customer.id !== id)),
    updateCustomer: (id: string, changes: Partial<Customer>, relatedChanges: CustomerFieldChange[] = []) => {
      if (API_ENABLED) return editBusiness('customers',id,changes);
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
      touch(`customer:${id}`);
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
      touch(`document:${created.id}`, true);
      if (logChanges) recordCustomerChanges(document.customerId, compareDocuments(previousLatest ?? undefined, created, customers.find((customer) => customer.id === document.customerId)));
    },
    updateCustomerDocument: (id: string, changes: Omit<CustomerDocument, 'id' | 'createdAt'>, logChanges = true) => {
      const previous = customerDocuments.find((document) => document.id === id);
      if (!previous) return;
      const latest = getLatestCustomerDocument(customerDocuments, previous.customerId);
      const updated = { ...previous, ...changes };
      setCustomerDocuments((list) => list.map((document) => document.id === id ? updated : document));
      touch(`document:${id}`);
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
    addUser: (user: Omit<User, 'id'>) => {
      if (API_ENABLED) sync(() => api('POST', '/users', user));
      const uid = createId('user');
      setUsers((list) => [...list, { ...user, id: uid }]);
      touch(`user:${uid}`, true);
    },
    updateUser: (id: string, changes: Partial<Omit<User, 'id'>>) => {
      if (API_ENABLED) sync(() => api('PATCH', `/users/${id}`, Object.fromEntries(Object.entries(changes).filter(([k, v]) => k !== 'password' || v))));
      setUsers((list) => list.map((user) => (user.id === id ? { ...user, ...changes, password: '' } : user)));
      touch(`user:${id}`);
    },
    deleteUser: (id: string) => {
      if (API_ENABLED) sync(() => api('DELETE', `/users/${id}`));
      setUsers((list) => list.filter((user) => user.id !== id));
    },
    addDepartmentMember: (departmentId: string, userId: string) => {
      const u = users.find((x) => x.id === userId);
      if (API_ENABLED && u && !u.departmentIds.includes(departmentId)) sync(() => api('PATCH', `/users/${userId}`, { departmentIds: [...u.departmentIds, departmentId] }));
      setUsers((list) => list.map((user) => user.id === userId && !user.departmentIds.includes(departmentId)
        ? { ...user, departmentIds: [...user.departmentIds, departmentId] } : user));
    },
    removeDepartmentMember: (departmentId: string, userId: string) => {
      const u = users.find((x) => x.id === userId);
      if (API_ENABLED && u) sync(() => api('PATCH', `/users/${userId}`, { departmentIds: u.departmentIds.filter((x) => x !== departmentId) }));
      setUsers((list) => list.map((user) => user.id === userId
        ? { ...user, departmentIds: user.departmentIds.filter((item) => item !== departmentId) } : user));
    },
    addDepartment: (department: Omit<Department, 'id'>) => {
      if (API_ENABLED) sync(() => api('POST', '/departments', department));
      const did = createId('department');
      setDepartments((list) => [...list, { ...department, id: did }]);
      touch(`department:${did}`, true);
    },
    updateDepartment: (id: string, changes: Omit<Department, 'id'>) => {
      if (API_ENABLED) sync(() => api('PATCH', `/departments/${id}`, changes));
      setDepartments((list) => list.map((department) => (department.id === id ? { ...department, ...changes } : department)));
      touch(`department:${id}`);
    },
    deleteDepartment: (id: string, replacementId?: string) => {
      const inUse = users.some((user) => user.departmentIds.includes(id)) || cases.some((item) => item.departmentId === id);
      if (inUse && (!replacementId || replacementId === id || !departments.some((department) => department.id === replacementId))) return false;
      if (API_ENABLED) sync(() => api('DELETE', `/departments/${id}${replacementId ? `?replacementId=${replacementId}` : ''}`));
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
    setCaseStatus: (num: string, status: CaseStatus) => {
      if (API_ENABLED) return editBusiness('cases',num,{status});
      setCases((list) => list.map((c) => (c.num === num ? { ...c, status } : c)));
      touch(`case:${num}`);
    },
    updateCase: (num: string, changes: Partial<Case>) => {
      if (API_ENABLED) return editBusiness('cases',num,changes);
      setCases((list) => list.map((c) => (c.num === num ? { ...c, ...changes } : c)));
      touch(`case:${num}`);
    },
    deleteCase: (num: string) => API_ENABLED ? editBusiness('cases',num) : setCases((list) => list.filter((c) => c.num !== num)),
    logCaseEmail: (parentCaseNum: string, to: string, caseTitle: string) => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const sentAt = `${nowClock()} · ${fmtDay(TODAY)}`;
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
    simulation,
    activeCall: activeCall ?? simulation.active,
    /** Bắt đầu cuộc gọi: thanh cuộc gọi ghim trên cùng cho tới khi bấm Kết thúc. Gọi thật qua tổng đài (FreePBX) sẽ nối vào đây. */
    startCall: (phone: string, name: string, caseNum?: string) => {
      if (activeCall || simulation.active || simulation.ringing) return;
      const customer = matchCustomer(customers, { phone, email: '' });
      // Mọi cuộc gọi đều được ghi nhận (kể cả không gắn với case) để thống kê ở trang chủ.
      if (API_ENABLED) {
        const pending = createBusiness('calls',{phone,callee:name,parentCaseNum:caseNum,customerId:customer?.id});
        setActiveCall({phone,name,startedAt:Date.now(),caseNum,pending});
        pending.catch(e => { report(e); setActiveCall(null); });
        return;
      }
      const logId = createId('call');
      setCaseCalls((list) => [{ id: logId, parentCaseNum: caseNum ?? '', phone, caller: ME, callee: name, calledAt: `${nowClock()} · ${fmtDay(TODAY)}`, duration: 'Đang gọi', status: 'Đang gọi' }, ...list]);
      // Cuộc gọi thuộc về khách hàng (quan hệ n-1) để xem lịch sử tương tác ở bản ghi khách hàng.
      if (customer) linkByApps('customers', 'calls', 'b', logId, [customer.id]);
      setActiveCall({ phone, name, startedAt: Date.now(), caseNum, logId });
    },
    endCall: () => {
      if (simulation.active) return simulation.end();
      if (!activeCall) return;
      const secs = Math.max(0, Math.round((Date.now() - activeCall.startedAt) / 1000));
      const text = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
      if (activeCall.pending) sync(async () => api('PATCH','/business/calls/' + await activeCall.pending!,{duration:text,status:'Đã kết thúc'}));
      if (activeCall.logId) setCaseCalls((list) => list.map((c) => (c.id === activeCall.logId ? { ...c, duration: text, status: 'Đã kết thúc' } : c)));
      setActiveCall(null);
    },
    smtpEnabled, emailDraft,
    composeEmail: (draft: { to: string; vars: Record<string, string>; subject?: string; caseNum?: string; reply?:CaseEmailRecord; replyAll?:boolean }) => setEmailDraft(draft),
    closeEmail: () => setEmailDraft(null),
    deleteEmail: async (mail:CaseEmailRecord) => {
      if (!canDeleteRecords) return;
      const version = sessionVersion.current;
      if(API_ENABLED) await api('DELETE','/cases/'+encodeURIComponent(mail.parentCaseNum)+'/emails/'+encodeURIComponent(mail.id));
      if(version===sessionVersion.current) setCaseEmails(list=>list.filter(e=>e.id!==mail.id));
    },
    sendEmail: async (mail: { cc:string[]; to: string; subject: string; body: string; deliver:boolean; caseNum:string }) => {
      const num = emailDraft?.caseNum || mail.caseNum;
      const parent = emailDraft?.reply;
      if (!num) throw new Error('Vui lòng soạn thư từ Case để lưu vào lịch sử.');
      if (API_ENABLED) {
        const version = sessionVersion.current;
        await api('POST','/cases/'+num+'/emails',{...mail,replyAll:emailDraft?.replyAll,parentId:parent?.id});
        if (version !== sessionVersion.current) return;
        await reload().catch(report);
      } else {
        const id = createId('email');
        setCaseEmails(list=>[{...mail,id,parentCaseNum:num,from:SHARED_SUPPORT_EMAIL,sentAt:stampText(),
          threadId:parent?.threadId ?? parent?.id ?? id,parentId:parent?.id,delivery:'local'},...list]);
      }
      setEmailDraft(null);
    },
    logCaseCall: (parentCaseNum: string, phone: string, callee: string) => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      if (API_ENABLED) return sync(()=>api('POST','/business/calls',{phone,callee,parentCaseNum}));
      const calledAt = `${nowClock()} · ${fmtDay(TODAY)}`;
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
    setTaskStatus: (id: string, status: TaskStatus) => {
      if (API_ENABLED) return editBusiness('tasks',id,{status});
      setTasks((list) => list.map((t) => (t.id === id ? { ...t, status } : t)));
      touch(`task:${id}`);
    },
    updateTask: (id: string, changes: Partial<Task>) => {
      if (API_ENABLED) return editBusiness('tasks',id,changes);
      setTasks((list) => list.map((t) => (t.id === id ? { ...t, ...changes } : t)));
      touch(`task:${id}`);
    },
    deleteTask: (id: string) => API_ENABLED ? editBusiness('tasks',id) : setTasks((list) => list.filter((t) => t.id !== id)),
    addComment: (key: string, text: string) => {
      if (!canWriteRecords) return;
      const [prefix,id] = key.split(':');
      if (API_ENABLED && ['case','customer','task'].includes(prefix)) {
        return sync(()=>api('POST',`/apps/${prefix}s/records/${id}/comments`,{text}));
      }
      const rec = key.startsWith('custom:') ? customRecords.find((r) => r.id === key.slice(7)) : undefined;
      if (API_ENABLED && rec) sync(() => api('POST', `/apps/${rec.appId}/records/${rec.id}/comments`, { text }));
      setComments((all) => ({ ...all, [key]: [{ name: ME, time: 'Vừa xong', text }, ...(all[key] ?? [])] }));
    },
    customerComments: (customerId: string, customerName: string) => [
      ...(comments[`customer:${customerId}`] ?? []),
      ...(API_ENABLED ? [] : CUSTOMER_ACTIVITY[customerName] ?? []),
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
