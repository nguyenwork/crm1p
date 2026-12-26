// Trường quan hệ ở màn chi tiết bản ghi và form tạo/sửa quan hệ giữa hai app.
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { FIELD_NAME_RE, isMany, RELATION_TYPES, toFieldName, type CustomField, type CustomRelation, type RelationType } from '../apps/custom';
import { useAppDirectory } from '../apps/recordOptions';
import { APPS } from '../apps/registry';
import { orderedIds, useFieldsOf } from '../apps/useAppFields';
import { router } from 'expo-router';
import { useStore } from '../data/store';
import { C, R } from '../theme';
import { Field, SheetFooter } from './forms';
import { Icon } from './Icon';
import { FieldsRow } from './rows';
import { BottomSheet, Button, Chip, EditDialog, Empty, SearchBox, T, type DetailFieldItem } from './ui';

/** Dòng trường quan hệ cho bảng chi tiết + hộp thoại chọn bản ghi liên kết. */
export function useRelationRows(recordId: string) {
  const { canWriteRecords, relations, relationLinks, setRelationLinks } = useStore();
  const { optionsOf } = useAppDirectory();
  const [editing, setEditing] = useState<{ field: CustomField; rel: CustomRelation } | null>(null);
  const [draft, setDraft] = useState<string[]>([]);
  const [query, setQuery] = useState('');

  const linked = (rel: CustomRelation, side: 'a' | 'b') =>
    relationLinks.filter((l) => l.relId === rel.id && (side === 'a' ? l.aId : l.bId) === recordId).map((l) => (side === 'a' ? l.bId : l.aId));

  const rowFor = (f: CustomField): DetailFieldItem => {
    const rel = relations.find((r) => r.id === f.relationId);
    if (!rel || !f.side) return { key: f.id, label: f.label, value: '—', locked: true };
    const opts = optionsOf(f.side === 'a' ? rel.appB : rel.appA);
    const ids = linked(rel, f.side);
    return {
      key: f.id, label: f.label, editable: canWriteRecords,
      value: ids.map((id) => opts.find((o) => o.id === id)?.label ?? '(đã xóa)').join(', '),
      onPress: !canWriteRecords ? undefined : () => { setEditing({ field: f, rel }); setDraft(ids); setQuery(''); },
    };
  };

  const side = editing?.field.side;
  const many = editing && side ? isMany(editing.rel.type, side) : false;
  const options = editing && side ? optionsOf(side === 'a' ? editing.rel.appB : editing.rel.appA) : [];
  const shown = options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 60);
  const toggle = (id: string) => setDraft((d) => (many ? (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]) : d.includes(id) ? [] : [id]));

  const dialog = (
    <EditDialog visible={editing !== null} title={editing?.field.label ?? ''} onCancel={() => setEditing(null)}
      onSave={() => { if (editing && side) setRelationLinks(editing.rel.id, side, recordId, draft); setEditing(null); }}>
      <T size={12} color={C.muted}>{many ? 'Chọn một hoặc nhiều bản ghi.' : 'Chọn một bản ghi. Bấm lại để bỏ liên kết.'}</T>
      <SearchBox value={query} onChangeText={setQuery} placeholder="Tìm bản ghi" />
      <View style={{ gap: 4 }}>
        {shown.length === 0 && <T size={13} color={C.muted}>Không có bản ghi nào.</T>}
        {shown.map((o) => {
          const on = draft.includes(o.id);
          return (
            <Pressable key={o.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => toggle(o.id)}
              style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, borderRadius: R.control, backgroundColor: on ? C.mintSoft : 'transparent' }}>
              <View style={{ width: 20, height: 20, borderRadius: many ? R.control : 10, borderWidth: 1.5, borderColor: on ? C.mint : C.line, backgroundColor: on ? C.mint : C.white, alignItems: 'center', justifyContent: 'center' }}>
                {on && <Icon name="check" size={14} color={C.greenInk} width={2.4} />}
              </View>
              <T size={13} w={on ? 600 : 400} style={{ flex: 1 }} numberOfLines={2}>{o.label}</T>
            </Pressable>
          );
        })}
      </View>
    </EditDialog>
  );
  return { rowFor, dialog };
}

/** Thêm quan hệ mới giữa app hiện tại (bên A) và một app khác (bên B), hoặc sửa nhãn hai bên. */
export function RelationFormSheet({ visible, appKey, relation, fieldsOf, onClose }: {
  visible: boolean; appKey: string; relation?: CustomRelation; fieldsOf: (key: string) => CustomField[]; onClose: () => void;
}) {
  const { addRelation, updateRelationLabels } = useStore();
  const { apps, labelOf } = useAppDirectory();
  const [other, setOther] = useState('');
  const [type, setType] = useState<RelationType>('1-n');
  const [labelA, setLabelA] = useState('');
  const [labelB, setLabelB] = useState('');
  const [nameA, setNameA] = useState('');
  const [nameB, setNameB] = useState('');
  const [touchedA, setTouchedA] = useState(false);
  const [touchedB, setTouchedB] = useState(false);
  const [error, setError] = useState('');
  const { relations } = useStore();

  useEffect(() => {
    if (!visible) return;
    if (relation) {
      const a = fieldsOf(relation.appA).find((f) => f.relationId === relation.id);
      const b = fieldsOf(relation.appB).find((f) => f.relationId === relation.id);
      setOther(relation.appB); setType(relation.type); setLabelA(a?.label ?? ''); setLabelB(b?.label ?? '');
      setNameA(relation.nameA); setNameB(relation.nameB); setTouchedA(true); setTouchedB(true);
    } else {
      setOther(''); setType('1-n'); setLabelA(''); setLabelB(''); setNameA(''); setNameB(''); setTouchedA(false); setTouchedB(false);
    }
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, relation]);

  const here = relation ? labelOf(relation.appA) : labelOf(appKey);
  const there = other ? labelOf(other) : 'app kia';
  const pickOther = (key: string) => {
    setOther(key);
    // Gợi ý nhãn: bên này (A) hiển thị tên app kia và ngược lại.
    if (!touchedA) { setLabelA(labelOf(key)); setNameA(toFieldName(labelOf(key))); }
    if (!touchedB) { setLabelB(labelOf(appKey)); setNameB(toFieldName(labelOf(appKey))); }
  };

  const save = () => {
    const la = labelA.trim(); const lb = labelB.trim();
    if (!la || !lb) return setError('Vui lòng nhập nhãn cho cả hai bên.');
    if (relation) { updateRelationLabels(relation.id, la, lb); onClose(); return; }
    if (!other) return setError('Hãy chọn app muốn liên kết.');
    const na = nameA.trim(); const nb = nameB.trim();
    if (!FIELD_NAME_RE.test(na) || !FIELD_NAME_RE.test(nb)) return setError('Tên trường (API) chỉ gồm chữ thường không dấu, số và dấu _, bắt đầu bằng chữ cái.');
    if (fieldsOf(appKey).some((f) => f.id === na) || (other === appKey && na === nb)) return setError(`Tên trường "${na}" đã tồn tại trong ${labelOf(appKey)}.`);
    if (fieldsOf(other).some((f) => f.id === nb)) return setError(`Tên trường "${nb}" đã tồn tại trong ${labelOf(other)}.`);
    if (relations.some((r) => r.appA === appKey && r.appB === other && r.type === type && r.nameA === na)) return setError('Quan hệ này đã tồn tại.');
    addRelation({ appA: appKey, appB: other, type, nameA: na, nameB: nb, labelA: la, labelB: lb });
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} maxHeight="94%" padding={20}>
      <T size={20} w={700} style={{ marginBottom: 12 }}>{relation ? 'Sửa quan hệ' : 'Thêm quan hệ'}</T>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 16, paddingBottom: 14 }}>
        <View style={{ gap: 8 }}>
          <T size={13} w={600}>Liên kết {here} với *</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {apps.map((a) => (
              <View key={a.key} style={relation && relation.appB !== a.key ? { opacity: 0.4 } : undefined} pointerEvents={relation ? 'none' : 'auto'}>
                <Chip label={a.label} active={other === a.key} onPress={() => pickOther(a.key)} />
              </View>
            ))}
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <T size={13} w={600}>Loại quan hệ *</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {RELATION_TYPES.map((t) => (
              <View key={t.key} style={relation && relation.type !== t.key ? { opacity: 0.4 } : undefined} pointerEvents={relation ? 'none' : 'auto'}>
                <Chip label={t.label} active={type === t.key} onPress={() => setType(t.key)} />
              </View>
            ))}
          </View>
          <T size={12} color={C.muted}>{RELATION_TYPES.find((t) => t.key === type)!.hint(here, there)}</T>
          {relation && <T size={12} color={C.muted}>Không đổi được app và loại quan hệ sau khi tạo.</T>}
        </View>
        <Field label={`Nhãn hiển thị ở ${here} *`} value={labelA} onChangeText={(v) => { setLabelA(v); setTouchedA(true); if (!relation) setNameA(toFieldName(v)); }} placeholder={`Ví dụ: ${there}`} />
        <Field label={`Nhãn hiển thị ở ${there} *`} value={labelB} onChangeText={(v) => { setLabelB(v); setTouchedB(true); if (!relation) setNameB(toFieldName(v)); }} placeholder={`Ví dụ: ${here}`} />
        <Field label={`Tên trường (API) ở ${here} *`} value={nameA} editable={!relation} onChangeText={(v) => { setNameA(v); setTouchedA(true); }} autoCapitalize="none" autoCorrect={false} />
        <Field label={`Tên trường (API) ở ${there} *`} value={nameB} editable={!relation} onChangeText={(v) => { setNameB(v); setTouchedB(true); }} autoCapitalize="none" autoCorrect={false} />
        {error !== '' && <T size={12.5} color={C.red}>{error}</T>}
      </ScrollView>
      <SheetFooter onCancel={onClose} onSave={save} saveLabel={relation ? 'Lưu' : 'Tạo quan hệ'} />
    </BottomSheet>
  );
}

const routeOf = (app: string, id: string) => (app in APPS ? `${APPS[app as keyof typeof APPS].route}/${id}` : `/apps/${app}/${id}`);

/** Tab cho các trường quan hệ phía "nhiều" đã bật "Hiển thị dạng tab": mỗi trường một tab liệt kê bản ghi liên kết. */
export function useRelationTabs(appKey: string, recordId: string) {
  const { canWriteRecords, relations, relationLinks, customApps, customRecords, chats, caseCalls } = useStore();
  const fieldsOf = useFieldsOf();
  const { optionsOf } = useAppDirectory();
  const relation = useRelationRows(recordId);

  const { appConfigs } = useStore();
  // Thứ tự tab = thứ tự các trường này ở màn Layout.
  const all = fieldsOf(appKey);
  const ordered = appKey in APPS ? orderedIds(all, appConfigs[appKey]?.layout ?? []).map((id) => all.find((x) => x.id === id)!) : all;
  const fields = ordered.filter((f) => {
    // Ẩn trường chỉ ẩn khỏi khung thông tin; tab vẫn hiển thị.
    if (f.kind !== 'relation' || !f.showTab || !f.side) return false;
    const rel = relations.find((r) => r.id === f.relationId);
    return !!rel && isMany(rel.type, f.side);
  });
  const idsOf = (f: CustomField) => {
    const rel = relations.find((r) => r.id === f.relationId)!;
    return relationLinks.filter((l) => l.relId === rel.id && (f.side === 'a' ? l.aId : l.bId) === recordId).map((l) => (f.side === 'a' ? l.bId : l.aId));
  };
  const tabs = fields.map((f): [string, string, number] => [`rel:${f.id}`, f.label, idsOf(f).length]);

  /** Vài dòng phụ cho bản ghi của app tùy chỉnh: các trường văn bản/số/ngày đang hiện, bỏ tên và trường tự điền. */
  const linesFor = (app: string, id: string) => {
    if (app === 'chats') { const c = chats.find((x) => x.id === id); return c ? [{ label: 'Trạng thái', value: c.status }, { label: 'Agent', value: c.agent || '—' }] : []; }
    if (app === 'calls') { const c = caseCalls.find((x) => x.id === id); return c ? [{ label: 'Người gọi', value: c.caller }, { label: 'Thời lượng', value: c.duration }] : []; }
    const a = customApps.find((x) => x.id === app);
    const r = customRecords.find((x) => x.id === id);
    if (!a || !r) return [];
    return a.fields
      .filter((f) => !f.hidden && !f.auto && f.id !== 'name' && ['text', 'number', 'date', 'select', 'phone', 'email'].includes(f.kind) && r.values[f.id])
      .slice(0, 2).map((f) => ({ label: f.label, value: f.kind === 'number' ? r.values[f.id].replace(/\B(?=(\d{3})+(?!\d))/g, '.') : r.values[f.id] }));
  };

  const render = (key: string) => {
    const f = fields.find((x) => `rel:${x.id}` === key);
    if (!f) return null;
    const rel = relations.find((r) => r.id === f.relationId)!;
    const otherApp = f.side === 'a' ? rel.appB : rel.appA;
    const opts = optionsOf(otherApp);
    const ids = idsOf(f);
    return (
      <View style={{ gap: 12 }}>
        {canWriteRecords && <Button variant="secondary" label={`Chọn ${f.label.toLowerCase()} liên kết`} onPress={() => relation.rowFor(f).onPress?.()} />}
        {ids.length === 0 ? <Empty text={`Chưa có ${f.label.toLowerCase()} nào liên kết.`} /> : ids.map((id) => (
          <FieldsRow key={id} title={opts.find((o) => o.id === id)?.label ?? '(đã xóa)'} lines={linesFor(otherApp, id)}
            onPress={() => router.push(routeOf(otherApp, id) as never)} />
        ))}
      </View>
    );
  };
  return { tabs, render, dialog: relation.dialog, hiddenKeys: new Set(fields.map((f) => f.id)) };
}
