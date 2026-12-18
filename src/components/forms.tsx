// Các form thêm/sửa dùng chung cho danh sách (thêm) và màn chi tiết (sửa tại chỗ),
// để sau khi lưu người dùng vẫn ở nguyên màn hình đang xem thay vì bị đẩy về danh sách.
import { useEffect, useState, type ComponentProps } from 'react';
import { Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { CalendarDateField, SearchableDropdown } from './FieldControls';
import { Icon } from './Icon';
import { Badge, BottomSheet, Button, Chip, T, font } from './ui';
import {
  ACCESS_ROLES, type AccessRole, type Customer, type CustomerDocument, type CustomerDocumentStatus,
  type Department, type IdentityDocumentType, type User,
} from '../data/mock';
import { useStore } from '../data/store';
import { parseDay } from '../dates';
import { C, tones } from '../theme';

function Field(props: { label: string; value: string; onChangeText: (value: string) => void } & ComponentProps<typeof TextInput>) {
  const { label, ...inputProps } = props;
  return (
    <View style={{ gap: 7 }}>
      <T size={13} w={600}>{label}</T>
      <TextInput placeholder={`Nhập ${label.toLowerCase().replace(' *', '')}`} {...inputProps} placeholderTextColor={C.muted}
        style={[font(), { minHeight: 46, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, color: C.ink }]} />
    </View>
  );
}

function SheetFooter({ onCancel, onSave, saveLabel = 'Lưu' }: { onCancel: () => void; onSave: () => void; saveLabel?: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Button label="Hủy" onPress={onCancel} />
      <Button variant="primary" label={saveLabel} onPress={onSave} />
    </View>
  );
}

// ======================= NGƯỜI DÙNG =======================
type UserForm = Omit<User, 'id'>;
const emptyUser: UserForm = { name: '', email: '', phone: '', position: '', username: '', password: '', access: 'Nhân viên', departmentIds: [], active: true };

export function UserFormSheet({ visible, user, onClose, onSaved }: { visible: boolean; user?: User; onClose: () => void; onSaved?: (id: string) => void }) {
  const { users, departments, addUser, updateUser } = useStore();
  const [form, setForm] = useState<UserForm>(emptyUser);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    const { id: _id, ...rest } = user ?? { id: '', ...emptyUser };
    setForm({ ...rest, password: user ? '' : rest.password, departmentIds: [...rest.departmentIds] });
    setError('');
  }, [visible, user]);

  const set = <K extends keyof UserForm>(key: K, value: UserForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const toggleDepartment = (id: string) =>
    set('departmentIds', form.departmentIds.includes(id) ? form.departmentIds.filter((x) => x !== id) : [...form.departmentIds, id]);

  const save = () => {
    const name = form.name.trim();
    const email = form.email.trim();
    const username = form.username.trim();
    if (!name || !email || !username) return setError('Vui lòng nhập họ tên, email và tên đăng nhập.');
    if (!user && !form.password) return setError('Vui lòng nhập mật khẩu cho người dùng mới.');
    if (form.departmentIds.length === 0) return setError('Hãy chọn ít nhất một bộ phận.');
    if (users.some((u) => u.id !== user?.id && u.email.toLowerCase() === email.toLowerCase())) return setError('Email này đã được sử dụng.');
    if (users.some((u) => u.id !== user?.id && u.username.toLowerCase() === username.toLowerCase())) return setError('Tên đăng nhập này đã tồn tại.');
    const { password, ...rest } = form;
    const values = { ...rest, name, email, username, phone: form.phone.trim(), position: form.position.trim(), ...(user && !password ? {} : { password }) };
    if (user) { updateUser(user.id, values); onSaved?.(user.id); }
    else addUser(values as UserForm);
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} maxHeight="92%" padding={20}>
      <T size={20} w={700} style={{ marginBottom: 12 }}>{user ? 'Sửa người dùng' : 'Thêm người dùng'}</T>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 14, paddingBottom: 14 }}>
        <Field label="Họ và tên *" value={form.name} onChangeText={(v) => set('name', v)} />
        <Field label="Chức vụ" value={form.position} onChangeText={(v) => set('position', v)} />
        <Field label="Email *" value={form.email} onChangeText={(v) => set('email', v)} placeholder="name@company.com" keyboardType="email-address" autoCapitalize="none" />
        <Field label="Số điện thoại" value={form.phone} onChangeText={(v) => set('phone', v)} keyboardType="phone-pad" />
        <Field label="Tên đăng nhập *" value={form.username} onChangeText={(v) => set('username', v)} autoCapitalize="none" autoCorrect={false} />
        <Field label={user ? 'Mật khẩu (để trống nếu không đổi)' : 'Mật khẩu *'} value={form.password}
          onChangeText={(v) => set('password', v)} secureTextEntry autoCapitalize="none" placeholder={user ? 'Giữ nguyên mật khẩu hiện tại' : 'Nhập mật khẩu'} />
        <View style={{ gap: 8 }}>
          <T size={13} w={600}>Bộ phận * (chọn một hoặc nhiều)</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {departments.map((d) => <Chip key={d.id} label={d.name} active={form.departmentIds.includes(d.id)} onPress={() => toggleDepartment(d.id)} />)}
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <T size={13} w={600}>Quyền truy cập</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ACCESS_ROLES.map((r) => <Chip key={r} label={r} active={form.access === r} onPress={() => set('access', r as AccessRole)} />)}
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <T size={13} w={600}>Hoạt động</T>
            <T size={12} color={C.muted}>Tắt khi nhân sự nghỉ việc để vô hiệu hóa đăng nhập.</T>
          </View>
          <Switch value={form.active} onValueChange={(v) => set('active', v)} trackColor={{ true: C.ink, false: C.line }} thumbColor={C.white} />
        </View>
        {error !== '' && <T size={12.5} color={C.red}>{error}</T>}
      </ScrollView>
      <SheetFooter onCancel={onClose} onSave={save} />
    </BottomSheet>
  );
}

// ======================= BỘ PHẬN =======================
export function DepartmentFormSheet({ visible, department, onClose, onSaved }: { visible: boolean; department?: Department; onClose: () => void; onSaved?: (id: string) => void }) {
  const { departments, addDepartment, updateDepartment } = useStore();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setName(department?.name ?? '');
    setDescription(department?.description ?? '');
    setError('');
  }, [visible, department]);

  const save = () => {
    const n = name.trim();
    if (!n) return setError('Vui lòng nhập tên bộ phận.');
    if (departments.some((d) => d.id !== department?.id && d.name.toLowerCase() === n.toLowerCase())) return setError('Tên bộ phận này đã tồn tại.');
    const values = { name: n, description: description.trim() };
    if (department) { updateDepartment(department.id, values); onSaved?.(department.id); }
    else addDepartment(values);
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} maxHeight="90%" padding={20}>
      <T size={20} w={700} style={{ marginBottom: 12 }}>{department ? 'Sửa bộ phận' : 'Thêm bộ phận'}</T>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 14, paddingBottom: 14 }}>
        <Field label="Tên bộ phận *" value={name} onChangeText={setName} />
        <View style={{ gap: 7 }}>
          <T size={13} w={600}>Mô tả</T>
          <TextInput value={description} onChangeText={setDescription} placeholder="Mô tả chức năng bộ phận" placeholderTextColor={C.muted}
            multiline textAlignVertical="top" style={[font(), { minHeight: 84, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, color: C.ink }]} />
        </View>
        {error !== '' && <T size={12.5} color={C.red}>{error}</T>}
      </ScrollView>
      <SheetFooter onCancel={onClose} onSave={save} />
    </BottomSheet>
  );
}

/** Chọn bộ phận nhận dữ liệu khi xóa bộ phận đang có người dùng / case. */
export function DepartmentReplaceSheet({ visible, department, onClose, onConfirm }: { visible: boolean; department: Department; onClose: () => void; onConfirm: (replacementId: string) => void }) {
  const { departments, users, cases } = useStore();
  const options = departments.filter((d) => d.id !== department.id);
  const [target, setTarget] = useState('');
  useEffect(() => { if (visible) setTarget(options[0]?.id ?? ''); }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  const members = users.filter((u) => u.departmentIds.includes(department.id)).length;
  const caseCount = cases.filter((c) => c.departmentId === department.id).length;
  return (
    <BottomSheet visible={visible} onClose={onClose} maxHeight="80%" padding={20}>
      <T size={20} w={700}>Xóa bộ phận {department.name}</T>
      <T size={13} color={C.sub} style={{ marginVertical: 10, lineHeight: 19 }}>
        Bộ phận đang có {members} người dùng và {caseCount} case. Chọn bộ phận nhận dữ liệu chuyển sang trước khi xóa.
      </T>
      <View style={{ gap: 8, marginBottom: 14 }}>
        {options.map((d) => <Chip key={d.id} label={d.name} active={target === d.id} onPress={() => setTarget(d.id)} />)}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label="Hủy" onPress={onClose} />
        <Button variant="danger" label="Xác nhận xóa" onPress={() => target && onConfirm(target)} />
      </View>
    </BottomSheet>
  );
}

/** Thêm người dùng đã có vào bộ phận. */
export function AddMemberSheet({ visible, department, onClose }: { visible: boolean; department: Department; onClose: () => void }) {
  const { users, addDepartmentMember } = useStore();
  const candidates = users.filter((u) => !u.departmentIds.includes(department.id));
  return (
    <BottomSheet visible={visible} onClose={onClose} maxHeight="80%" padding={20}>
      <T size={20} w={700} style={{ marginBottom: 10 }}>Thêm thành viên vào {department.name}</T>
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 8, paddingBottom: 14 }}>
        {candidates.length === 0 && <T size={13} color={C.muted}>Tất cả người dùng đều đã thuộc bộ phận này.</T>}
        {candidates.map((u) => (
          <Pressable key={u.id} accessibilityRole="button" onPress={() => { addDepartmentMember(department.id, u.id); onClose(); }}
            style={{ minHeight: 52, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: C.line, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <T size={13.5} w={600} numberOfLines={1}>{u.name}</T>
              <T size={12} color={C.muted} numberOfLines={1}>{u.position || u.email}</T>
            </View>
            <Icon name="plus" size={18} color={C.ink} />
          </Pressable>
        ))}
      </ScrollView>
      <Button label="Đóng" onPress={onClose} style={{ flex: 0 }} />
    </BottomSheet>
  );
}

// ======================= GIẤY TỜ =======================
const individualTypes: IdentityDocumentType[] = ['Hộ chiếu', 'Chứng minh thư', 'Căn cước công dân'];
const businessTypes: IdentityDocumentType[] = ['Giấy phép đăng ký kinh doanh'];
export const documentTypesFor = (customer?: Customer) => customer?.type === 'Doanh nghiệp' ? businessTypes : individualTypes;
const documentStatuses: CustomerDocumentStatus[] = ['Hết hạn', 'Thay thế', 'Đang hoạt động'];
type DocumentForm = Omit<CustomerDocument, 'id' | 'createdAt' | 'documentType'> & { documentType: IdentityDocumentType | '' };
const emptyDoc: DocumentForm = {
  customerId: '', documentType: '', number: '', issuingPlace: '', issueDate: '', expiryDate: '',
  permanentAddress: '', contactAddress: '', attachmentName: null, status: 'Đang hoạt động',
};

export function DocumentFormSheet({ visible, document, defaultCustomerId, onClose, onSaved }: {
  visible: boolean; document?: CustomerDocument; defaultCustomerId?: string; onClose: () => void; onSaved?: (id: string) => void;
}) {
  const { customers, addCustomerDocument, updateCustomerDocument } = useStore();
  const [form, setForm] = useState<DocumentForm>(emptyDoc);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setError('');
    if (document) {
      const { id: _id, createdAt: _c, ...rest } = document;
      setForm(rest);
      return;
    }
    const customer = customers.find((c) => c.id === defaultCustomerId) ?? customers[0];
    setForm(customer ? {
      ...emptyDoc, customerId: customer.id, documentType: documentTypesFor(customer)[0] ?? '',
      permanentAddress: customer.permanentAddress, contactAddress: customer.contactAddress,
    } : emptyDoc);
  }, [visible, document, defaultCustomerId]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof DocumentForm>(key: K, value: DocumentForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const selectedCustomer = customers.find((c) => c.id === form.customerId);

  const selectCustomer = (customer: Customer) => {
    const types = documentTypesFor(customer);
    setForm((f) => ({
      ...f, customerId: customer.id,
      documentType: f.documentType && types.includes(f.documentType) ? f.documentType : types[0] ?? '',
      permanentAddress: customer.permanentAddress, contactAddress: customer.contactAddress,
    }));
  };

  const save = () => {
    const customer = selectedCustomer;
    const documentType = form.documentType;
    const issueDate = form.issueDate.trim();
    const expiryDate = form.expiryDate.trim();
    const issue = issueDate ? parseDay(issueDate) : null;
    const expiry = expiryDate ? parseDay(expiryDate) : null;
    if (!customer || !documentType || !form.number.trim() || !form.issuingPlace.trim() || !issue)
      return setError('Vui lòng nhập khách hàng, loại giấy tờ, số giấy tờ, nơi cấp và ngày cấp hợp lệ.');
    if (!documentTypesFor(customer).includes(documentType)) return setError('Loại giấy tờ không phù hợp với loại khách hàng.');
    if (expiryDate && !expiry) return setError('Ngày hết hạn phải theo định dạng dd/mm/yyyy.');
    if (issue && expiry && expiry < issue) return setError('Ngày hết hạn không thể trước ngày cấp.');
    const values = {
      ...form, documentType, number: form.number.trim(), issuingPlace: form.issuingPlace.trim(), issueDate, expiryDate,
      permanentAddress: form.permanentAddress.trim(), contactAddress: form.contactAddress.trim(),
    };
    if (document) { updateCustomerDocument(document.id, values); onSaved?.(document.id); }
    else addCustomerDocument(values);
    onClose();
  };

  const previewTone = form.status === 'Đang hoạt động' ? tones.green : form.status === 'Hết hạn' ? tones.red : tones.gray;

  return (
    <BottomSheet visible={visible} onClose={onClose} maxHeight="92%" padding={16}>
      <T size={19} w={700} style={{ marginBottom: 10 }}>{document ? 'Sửa giấy tờ' : 'Thêm giấy tờ'}</T>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 14, paddingBottom: 14 }}>
        <View style={{ gap: 7 }}>
          <T size={13} w={600}>Khách hàng *</T>
          <SearchableDropdown value={form.customerId} placeholder="Tìm khách hàng theo số điện thoại"
            searchPlaceholder="Nhập số điện thoại hoặc tên khách hàng" emptyText="Không tìm thấy kết quả phù hợp"
            options={customers.map((c) => ({ value: c.id, label: `${c.name} · ${c.phone}`, searchText: `${c.phone} ${c.name} ${c.cif}` }))}
            onChange={(value) => { const c = customers.find((x) => x.id === value); if (c) selectCustomer(c); }} />
        </View>
        <View style={{ gap: 7 }}>
          <T size={13} w={600}>Loại giấy tờ tùy thân *</T>
          <SearchableDropdown value={form.documentType} placeholder="Chọn loại giấy tờ" searchPlaceholder="Tìm loại giấy tờ" emptyText="Không tìm thấy loại giấy tờ"
            options={documentTypesFor(selectedCustomer).map((t) => ({ value: t, label: t }))}
            onChange={(value) => { const t = documentTypesFor(selectedCustomer).find((x) => x === value); if (t) set('documentType', t); }} />
        </View>
        <Field label="Số giấy tờ tùy thân *" value={form.number} onChangeText={(v) => set('number', v)} />
        <Field label="Nơi cấp *" value={form.issuingPlace} onChangeText={(v) => set('issuingPlace', v)} />
        <View style={{ gap: 7 }}>
          <T size={13} w={600}>Ngày cấp *</T>
          <CalendarDateField value={form.issueDate} onChangeText={(v) => set('issueDate', v)} />
        </View>
        <View style={{ gap: 7 }}>
          <T size={13} w={600}>Ngày hết hạn</T>
          <CalendarDateField value={form.expiryDate} onChangeText={(v) => set('expiryDate', v)} />
        </View>
        <Field label="Địa chỉ thường trú" value={form.permanentAddress} onChangeText={(v) => set('permanentAddress', v)} />
        <Field label="Địa chỉ liên hệ" value={form.contactAddress} onChangeText={(v) => set('contactAddress', v)} />
        <View style={{ gap: 7 }}>
          <T size={13} w={600}>Trạng thái *</T>
          <SearchableDropdown value={form.status} placeholder="Chọn trạng thái" searchPlaceholder="Tìm trạng thái"
            options={documentStatuses.map((st) => ({ value: st, label: st }))}
            onChange={(value) => { const st = documentStatuses.find((x) => x === value); if (st) set('status', st); }} />
          <View style={{ alignSelf: 'flex-start' }}><Badge label={form.status} tone={previewTone} /></View>
        </View>
        {error !== '' && <T size={12.5} color={C.red}>{error}</T>}
      </ScrollView>
      <SheetFooter onCancel={onClose} onSave={save} />
    </BottomSheet>
  );
}
