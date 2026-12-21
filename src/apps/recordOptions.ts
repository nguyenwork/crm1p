// Danh sách bản ghi của một app (id + nhãn) để chọn khi liên kết quan hệ giữa hai app.
import { API_ENABLED } from '../api/client';
import { useStore } from '../data/store';
import { APPS } from './registry';

export type RecordOption = { id: string; label: string };

export function useAppDirectory() {
  const s = useStore();
  const labelOf = (key: string) => (key in APPS ? APPS[key as keyof typeof APPS].label : s.customApps.find((a) => a.id === key)?.name ?? key);
  // Khi nối API, khách hàng/case/task/tài liệu vẫn là dữ liệu mẫu nên chưa liên kết được với bản ghi thật.
  const MOCK_ONLY = ['customers', 'cases', 'tasks', 'documents'];
  const apps = [
    ...Object.values(APPS).filter((a) => !API_ENABLED || !MOCK_ONLY.includes(a.id)).map((a) => ({ key: a.id as string, label: a.label })),
    ...s.customApps.map((a) => ({ key: a.id, label: a.name })),
  ];
  const optionsOf = (key: string): RecordOption[] => {
    switch (key) {
      case 'customers': return s.customers.map((c) => ({ id: c.id, label: c.name }));
      case 'cases': return s.cases.map((c) => ({ id: c.num, label: `Case ${c.num} · ${c.title}` }));
      case 'tasks': return s.tasks.map((t) => ({ id: t.id, label: t.title }));
      case 'users': return s.users.map((u) => ({ id: u.id, label: u.name }));
      case 'departments': return s.departments.map((d) => ({ id: d.id, label: d.name }));
      case 'documents': return s.customerDocuments.map((d) => ({ id: d.id, label: `${d.documentType} ${d.number}` }));
      default: return s.customRecords.filter((r) => r.appId === key).map((r) => ({ id: r.id, label: r.values.name || r.id }));
    }
  };
  return { apps, labelOf, optionsOf };
}
