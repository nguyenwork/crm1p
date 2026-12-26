// Form của app tùy chỉnh: tạo/sửa app, tạo/sửa trường, tạo/sửa bản ghi.
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import {
  APP_ICONS, CUSTOM_APP_TYPES, defaultFields, FIELD_KINDS, isMany, isSearchable, isSortable, SORT_ORDERS, toFieldName, FIELD_NAME_RE,
  type CustomApp, type CustomAppType, type CustomField, type CustomRecord, type FieldKind,
} from '../apps/custom';
import { useStore } from '../data/store';
import { C, R } from '../theme';
import { CalendarDateField, SearchableDropdown } from './FieldControls';
import { Field, SheetFooter } from './forms';
import { Icon } from './Icon';
import { BottomSheet, Chip, T, font } from './ui';

const Row = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <View style={{ gap: 8 }}>
    <View style={{ gap: 2 }}>
      <T size={13} w={600}>{title}</T>
      {!!hint && <T size={12} color={C.muted}>{hint}</T>}
    </View>
    {children}
  </View>
);
const Chips = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
const Toggle = ({ title, hint, value, onChange }: { title: string; hint: string; value: boolean; onChange: (v: boolean) => void }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
    <View style={{ flex: 1 }}>
      <T size={13} w={600}>{title}</T>
      <T size={12} color={C.muted}>{hint}</T>
    </View>
    <Switch value={value} onValueChange={onChange} trackColor={{ true: C.ink, false: C.line }} thumbColor={C.white} />
  </View>
);

// ======================= TẠO / SỬA APP =======================
export function AppFormSheet({ visible, app, onClose, onSaved }: { visible: boolean; app?: CustomApp; onClose: () => void; onSaved?: (id: string) => void }) {
  const { customApps, addCustomApp, updateCustomApp } = useStore();
  const [name, setName] = useState('');
  const [type, setType] = useState<CustomAppType>('record');
  const [icon, setIcon] = useState(APP_ICONS[0]);
  const [comments, setComments] = useState(false);
  const [active, setActive] = useState(true);
  const [sortFieldId, setSortFieldId] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [searchFieldIds, setSearchFieldIds] = useState<string[]>(['name']);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setName(app?.name ?? ''); setType(app?.type ?? 'record'); setIcon(app?.icon ?? APP_ICONS[0]);
    setComments(app?.comments ?? false); setActive(app?.active ?? true);
    setSortFieldId(app?.sortFieldId ?? 'createdAt'); setSortOrder(app?.sortOrder ?? 'desc');
    setSearchFieldIds(app?.searchFieldIds ?? ['name']); setError('');
  }, [visible, app]);

  const fields = app?.fields ?? defaultFields(type);
  const toggleSearch = (id: string) => setSearchFieldIds((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));

  const save = () => {
    const n = name.trim();
    if (!n) return setError('Vui lòng nhập tên app.');
    if (customApps.some((a) => a.id !== app?.id && a.name.toLowerCase() === n.toLowerCase())) return setError('Tên app này đã tồn tại.');
    if (searchFieldIds.length === 0) return setError('Chọn ít nhất một trường lọc cho thanh tìm kiếm.');
    const values = { name: n, icon, comments, active, sortFieldId, sortOrder, searchFieldIds };
    if (app) { updateCustomApp(app.id, values); onSaved?.(app.id); }
    else onSaved?.(addCustomApp({ ...values, type, fields }));
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} maxHeight="94%" padding={20}>
      <T size={20} w={700} style={{ marginBottom: 12 }}>{app ? 'Sửa app' : 'Thêm app mới'}</T>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 16, paddingBottom: 14 }}>
        <Field label="Tên app *" value={name} onChangeText={setName} placeholder="Ví dụ: Hợp đồng" />
        <Row title="Loại app *" hint={app ? 'Không đổi được loại sau khi tạo.' : CUSTOM_APP_TYPES.find((t) => t.key === type)?.hint}>
          <Chips>
            {CUSTOM_APP_TYPES.map((t) => (
              <View key={t.key} style={app && app.type !== t.key ? { opacity: 0.4 } : undefined} pointerEvents={app ? 'none' : 'auto'}>
                <Chip label={t.label} active={type === t.key} onPress={() => { setType(t.key); setSortFieldId('createdAt'); setSearchFieldIds(['name']); }} />
              </View>
            ))}
          </Chips>
        </Row>
        <Row title="Icon">
          <Chips>
            {APP_ICONS.map((i) => (
              <Pressable key={i} accessibilityRole="button" accessibilityLabel={`Icon ${i}`} onPress={() => setIcon(i)}
                style={{ width: 44, height: 44, borderRadius: R.control, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: icon === i ? C.ink : C.line, backgroundColor: icon === i ? C.mintSoft : C.white }}>
                <Icon name={i} size={20} color={C.ink} />
              </Pressable>
            ))}
          </Chips>
        </Row>
        <Toggle title="Cho phép bình luận" hint="Bật thì bản ghi chi tiết có thêm tab Hoạt động." value={comments} onChange={setComments} />
        <Toggle title="Hoạt động" hint="Tắt khi không dùng app này nữa: app sẽ ẩn khỏi menu và dữ liệu vẫn được giữ." value={active} onChange={setActive} />
        <Row title="Sắp xếp theo" hint="Trường ngày tháng quyết định thứ tự của danh sách.">
          <Chips>{fields.filter(isSortable).map((f) => <Chip key={f.id} label={f.label} active={sortFieldId === f.id} onPress={() => setSortFieldId(f.id)} />)}</Chips>
        </Row>
        <Row title="Thứ tự sắp xếp">
          <Chips>{SORT_ORDERS.map((o) => <Chip key={o.key} label={o.label} active={sortOrder === o.key} onPress={() => setSortOrder(o.key)} />)}</Chips>
        </Row>
        <Row title="Trường lọc ở thanh tìm kiếm *" hint="Chọn nhiều trường: người dùng nhập một giá trị là tìm được theo bất kỳ trường nào đã chọn.">
          <Chips>{fields.filter(isSearchable).map((f) => <Chip key={f.id} label={f.label} active={searchFieldIds.includes(f.id)} onPress={() => toggleSearch(f.id)} />)}</Chips>
        </Row>
        {error !== '' && <T size={12.5} color={C.red}>{error}</T>}
      </ScrollView>
      <SheetFooter onCancel={onClose} onSave={save} saveLabel={app ? 'Lưu' : 'Tạo app'} />
    </BottomSheet>
  );
}

// ======================= TẠO / SỬA TRƯỜNG =======================
export function FieldFormSheet({ visible, app, field, canHide = true, onClose, onSave }: {
  visible: boolean; app: Pick<CustomApp, 'fields'>; field?: CustomField; canHide?: boolean; onClose: () => void; onSave: (field: CustomField) => void;
}) {
  const [label, setLabel] = useState('');
  const [name, setName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [kind, setKind] = useState<FieldKind>('text');
  const [options, setOptions] = useState('');
  const [required, setRequired] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [showTab, setShowTab] = useState(false);
  const { relations } = useStore();
  const [error, setError] = useState('');
  // Trường hệ thống và trường quan hệ chỉ đổi được nhãn và ẩn/hiện.
  const labelOnly = !!field && (!!field.system || field.kind === 'relation');

  useEffect(() => {
    if (!visible) return;
    setLabel(field?.label ?? ''); setName(field?.id ?? ''); setNameTouched(!!field); setKind(field?.kind ?? 'text');
    setOptions((field?.options ?? []).join('\n')); setRequired(field?.required ?? false); setHidden(field?.hidden ?? false); setShowTab(field?.showTab ?? false); setError('');
  }, [visible, field]);

  // Trường quan hệ phía "nhiều" (1-n từ bên 1, n-1 từ bên n) được hiển thị thành tab.
  const rel = field?.kind === 'relation' ? relations.find((r) => r.id === field.relationId) : undefined;
  const canTab = !!rel && !!field?.side && isMany(rel.type, field.side);
  const changeLabel = (v: string) => { setLabel(v); if (!nameTouched) setName(toFieldName(v)); };

  const save = () => {
    const l = label.trim();
    const n = name.trim();
    const opts = options.split('\n').map((o) => o.trim()).filter(Boolean);
    if (!l) return setError('Vui lòng nhập nhãn trường.');
    if (app.fields.some((f) => f.id !== field?.id && f.label.toLowerCase() === l.toLowerCase())) return setError('Nhãn này đã được dùng cho trường khác trong app.');
    if (!field) {
      if ((n === 'assignee') !== (kind === 'user') || (n === 'department') !== (kind === 'department')) {
        return setError('Dùng assignee cho Người xử lý và department cho Bộ phận.');
      }
      if (!FIELD_NAME_RE.test(n)) return setError('Tên trường chỉ gồm chữ thường không dấu, số và dấu _, bắt đầu bằng chữ cái, tối đa 40 ký tự.');
      if (app.fields.some((f) => f.id === n)) return setError('Tên trường này đã tồn tại trong app.');
    }
    if (!labelOnly && kind === 'select' && opts.length < 2) return setError('Danh sách chọn cần ít nhất 2 giá trị, mỗi giá trị một dòng.');
    if (labelOnly) onSave({ ...field!, label: l, hidden, ...(canTab ? { showTab } : {}) });
    else onSave({ ...field, id: field?.id ?? n, label: l, kind, required, hidden, ...(kind === 'select' ? { options: opts } : {}) });
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} maxHeight="92%" padding={20}>
      <T size={20} w={700} style={{ marginBottom: 12 }}>{field ? 'Sửa trường' : 'Thêm trường'}</T>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 16, paddingBottom: 14 }}>
        <Field label="Nhãn *" value={label} onChangeText={changeLabel} placeholder="Ví dụ: Số điện thoại" />
        <View style={{ gap: 7 }}>
          <T size={13} w={600}>Tên trường (API) *</T>
          <TextInput value={name} onChangeText={(v) => { setNameTouched(true); setName(v); }} editable={!field} autoCapitalize="none" autoCorrect={false}
            placeholder="so_dien_thoai" placeholderTextColor={C.muted}
            style={[font(), { minHeight: 46, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, color: C.ink, backgroundColor: field ? C.soft : C.white }]} />
          <T size={12} color={C.muted}>{field ? 'Không đổi được sau khi tạo.' : 'Dùng khi gọi API hoặc viết workflow. Tự gợi ý từ nhãn, không đổi được sau khi tạo.'}</T>
        </View>
        {!labelOnly && (
          <Row title="Kiểu dữ liệu *" hint={field ? 'Không đổi được kiểu sau khi tạo trường.' : undefined}>
            <Chips>
              {!field && !app.fields.some(f => f.id === 'assignee') && (
                <Chip label="Người xử lý" active={kind === 'user'} onPress={() => {
                  setKind('user'); setName('assignee'); setNameTouched(true); setLabel('Người xử lý');
                }} />
              )}
              {!field && !app.fields.some(f => f.id === 'department') && (
                <Chip label="Bộ phận" active={kind === 'department'} onPress={() => {
                  setKind('department'); setName('department'); setNameTouched(true); setLabel('Bộ phận');
                }} />
              )}
              {FIELD_KINDS.map((k) => (
                <View key={k.key} style={field && field.kind !== k.key ? { opacity: 0.4 } : undefined} pointerEvents={field ? 'none' : 'auto'}>
                  <Chip label={k.label} active={kind === k.key} onPress={() => setKind(k.key)} />
                </View>
              ))}
            </Chips>
          </Row>
        )}
        {!labelOnly && kind === 'select' && (
          <Row title="Các giá trị *" hint="Mỗi giá trị một dòng.">
            <TextInput value={options} onChangeText={setOptions} multiline textAlignVertical="top" placeholder={'Mới\nĐang xử lý'} placeholderTextColor={C.muted}
              style={[font(), { minHeight: 96, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, color: C.ink }]} />
          </Row>
        )}
        {!labelOnly && <Toggle title="Bắt buộc nhập" hint="Không cho lưu bản ghi nếu để trống trường này." value={required} onChange={setRequired} />}
        {canTab && <Toggle title="Hiển thị dạng tab" hint="Hiện danh sách bản ghi liên kết thành một tab ở màn chi tiết, như tab Case của Khách hàng." value={showTab} onChange={setShowTab} />}
        {canHide && <Toggle title="Ẩn trường" hint="Ẩn khỏi màn chi tiết, form và danh sách. Dữ liệu vẫn được giữ." value={hidden} onChange={setHidden} />}
        {error !== '' && <T size={12.5} color={C.red}>{error}</T>}
      </ScrollView>
      <SheetFooter onCancel={onClose} onSave={save} />
    </BottomSheet>
  );
}

/** Ô nhập cho một trường tùy chỉnh, theo kiểu dữ liệu. Dùng ở form bản ghi và hộp thoại sửa trường bổ sung. */
export function FieldControl({ field: f, value: v, onChange }: { field: CustomField; value: string; onChange: (v: string) => void }) {
  const { departments, users } = useStore();
  const label = f.required ? `${f.label} *` : f.label;
  switch (f.kind) {
    case 'date':
      return <Row title={label}><CalendarDateField value={v} onChangeText={onChange} /></Row>;
    case 'department':
      return <Row title={label}><SearchableDropdown value={v} options={departments.map((d) => ({ value: d.id, label: d.name }))} placeholder="Chọn bộ phận" searchPlaceholder="Tìm bộ phận" onChange={onChange} /></Row>;
    case 'user':
      return <Row title={label}><SearchableDropdown value={v} options={users.filter((u) => u.active).map((u) => ({ value: u.name, label: u.name, searchText: u.position }))} placeholder="Chọn người dùng" searchPlaceholder="Tìm người dùng" onChange={onChange} /></Row>;
    case 'select':
      return <Row title={label}><Chips>{(f.options ?? []).map((o) => <Chip key={o} label={o} active={v === o} onPress={() => onChange(v === o && !f.required ? '' : o)} />)}</Chips></Row>;
    case 'longtext':
      return (
        <Row title={label}>
          <TextInput value={v} onChangeText={onChange} multiline textAlignVertical="top" placeholder={`Nhập ${f.label.toLowerCase()}`} placeholderTextColor={C.muted}
            style={[font(), { minHeight: 84, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, color: C.ink }]} />
        </Row>
      );
    default:
      return (
        <Field label={label} value={v} onChangeText={(t) => onChange(f.kind === 'number' ? t.replace(/[^\d.,-]/g, '') : t)}
          keyboardType={f.kind === 'number' ? 'numeric' : f.kind === 'phone' ? 'phone-pad' : f.kind === 'email' ? 'email-address' : 'default'}
          autoCapitalize={f.kind === 'email' ? 'none' : 'sentences'} />
      );
  }
}

// ======================= TẠO / SỬA BẢN GHI =======================
export function RecordFormSheet({ visible, app, record, onClose, onSaved }: {
  visible: boolean; app: CustomApp; record?: CustomRecord; onClose: () => void; onSaved?: (id: string) => void;
}) {
  const { canAssignRecords, addCustomRecord, updateCustomRecord } = useStore();
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const editable = app.fields.filter((f) => !f.auto && !f.hidden && f.kind !== 'relation' &&
    (canAssignRecords || (f.id !== 'assignee' && (!record || f.id !== 'department'))));

  useEffect(() => {
    if (!visible) return;
    const init: Record<string, string> = { ...(record?.values ?? {}) };
    if (!record) for (const f of editable) if (f.kind === 'select' && f.required && f.options?.[0]) init[f.id] = f.options[0];
    setValues(init); setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, record]);

  const set = (id: string, v: string) => setValues((x) => ({ ...x, [id]: v }));
  const save = () => {
    const missing = editable.find((f) => f.required && !(values[f.id] ?? '').trim());
    if (missing) return setError(`Vui lòng nhập ${missing.label.toLowerCase()}.`);
    const clean = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()]));
    if (record) { updateCustomRecord(record.id, clean); onSaved?.(record.id); }
    else onSaved?.(addCustomRecord(app.id, clean));
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} maxHeight="94%" padding={20}>
      <T size={20} w={700} style={{ marginBottom: 12 }}>{record ? `Sửa ${app.name.toLowerCase()}` : `Thêm ${app.name.toLowerCase()}`}</T>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 14, paddingBottom: 14 }}>
        {editable.map((f) => <FieldControl key={f.id} field={f} value={values[f.id] ?? ''} onChange={(v) => set(f.id, v)} />)}
        {error !== '' && <T size={12.5} color={C.red}>{error}</T>}
      </ScrollView>
      <SheetFooter onCancel={onClose} onSave={save} />
    </BottomSheet>
  );
}
