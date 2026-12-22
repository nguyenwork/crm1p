// Bảng trường của màn chi tiết app hệ thống: áp thứ tự layout, nhãn đã đổi, trường ẩn, trường bổ sung và trường quan hệ.
import { useState } from 'react';
import { isMany, type CustomField } from '../apps/custom';
import type { AppId } from '../apps/registry';
import { useAppFields } from '../apps/useAppFields';
import { useStore } from '../data/store';
import { FieldControl } from './customforms';
import { useRelationRows } from './relations';
import { DetailFieldTable, EditDialog, type DetailFieldItem } from './ui';

export function LayoutTable({ app, recordId, rows }: { app: AppId; recordId: string; rows: DetailFieldItem[] }) {
  const { extraValues, setExtraValue } = useStore();
  const config = useAppFields(app);
  const relation = useRelationRows(recordId);
  const [editing, setEditing] = useState<CustomField | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const values = extraValues[`${app}:${recordId}`] ?? {};
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const { relations } = useStore();
  const isTabbed = (f: CustomField) => { const rel = relations.find((r) => r.id === f.relationId); return !!rel && !!f.side && isMany(rel.type, f.side); };

  const extraRow = (f: CustomField): DetailFieldItem => ({
    key: f.id, label: f.label, editable: true,
    value: f.kind === 'number' ? (values[f.id] ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, '.') : values[f.id] ?? '',
    onPress: () => { setEditing(f); setDraft(values[f.id] ?? ''); setError(''); },
  });

  const ordered = config.movable.flatMap((f): DetailFieldItem[] => {
    if (f.hidden) return [];
    if (f.kind === 'relation') return f.showTab && !f.hidden && isTabbed(f) ? [] : [relation.rowFor(f)];
    if (f.system) { const r = byKey.get(f.id); return r ? [{ ...r, label: f.label }] : []; }
    return [extraRow(f)];
  });
  // Dòng màn hình có nhưng chưa khai báo trong systemFields vẫn hiện ở cuối, để không mất dữ liệu.
  const known = new Set(config.movable.map((f) => f.id));
  const leftovers = rows.filter((r) => !known.has(r.key));

  return (
    <>
      <DetailFieldTable rows={[...ordered, ...leftovers]} />
      {relation.dialog}
      <EditDialog visible={editing !== null} title={editing?.label ?? ''} error={error} onCancel={() => setEditing(null)}
        onSave={() => {
          if (!editing) return;
          if (editing.required && !draft.trim()) return setError(`Vui lòng nhập ${editing.label.toLowerCase()}.`);
          setExtraValue(app, recordId, editing.id, draft.trim());
          setEditing(null);
        }}>
        {editing && <FieldControl field={editing} value={draft} onChange={setDraft} />}
      </EditDialog>
    </>
  );
}
