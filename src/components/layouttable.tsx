// Bảng trường của màn chi tiết app hệ thống: áp thứ tự layout và nối thêm các trường bổ sung do quản trị viên thêm.
import { useState } from 'react';
import { orderedIds } from '../apps/useAppFields';
import type { CustomField } from '../apps/custom';
import { SYSTEM_FIELDS } from '../apps/systemFields';
import type { AppId } from '../apps/registry';
import { useStore } from '../data/store';
import { FieldControl } from './customforms';
import { DetailFieldTable, EditDialog, type DetailFieldItem } from './ui';

export function LayoutTable({ app, recordId, rows }: { app: AppId; recordId: string; rows: DetailFieldItem[] }) {
  const { appConfigs, extraValues, setExtraValue } = useStore();
  const [editing, setEditing] = useState<CustomField | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const cfg = appConfigs[app] ?? { extraFields: [], layout: [] };
  const values = extraValues[`${app}:${recordId}`] ?? {};

  const extraRows: DetailFieldItem[] = cfg.extraFields.map((f) => ({
    key: f.id, label: f.label, value: f.kind === 'number' ? (values[f.id] ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, '.') : values[f.id] ?? '', editable: true,
    onPress: () => { setEditing(f); setDraft(values[f.id] ?? ''); setError(''); },
  }));
  const all = [...rows, ...extraRows];
  const order = orderedIds([...SYSTEM_FIELDS[app], ...cfg.extraFields], cfg.layout);
  const rank = (key: string) => { const i = order.indexOf(key); return i < 0 ? 999 : i; };
  const sorted = [...all].sort((a, b) => rank(a.key) - rank(b.key));

  return (
    <>
      <DetailFieldTable rows={sorted} />
      <EditDialog visible={editing !== null} title={editing?.label ?? ''} error={error} onCancel={() => setEditing(null)}
        onSave={() => {
          if (!editing) return;
          if (editing.required && !draft.trim()) return setError(`Vui lòng nhập ${editing.label.toLowerCase()}.`);
          setExtraValue(app, recordId, editing.id, draft.trim());
          setEditing(null);
        }}>
        {editing && <FieldControl field={{ ...editing, required: editing.required }} value={draft} onChange={setDraft} />}
      </EditDialog>
    </>
  );
}
