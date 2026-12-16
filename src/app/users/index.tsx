import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { FlatList, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { BottomNav } from '../../components/BottomNav';
import { Avatar, Card, Empty, initials, ListHeader, Screen, SearchBox, T, font } from '../../components/ui';
import { useStore } from '../../data/store';
import type { User } from '../../data/mock';
import { avatarTones, C } from '../../theme';

type UserForm = Omit<User, 'id'>;
const emptyForm: UserForm = { name: '', email: '', phone: '', departmentId: '' };

export default function Users() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const { users, departments, addUser, updateUser, deleteUser } = useStore();
  const fromDetail = useRef(false);
  const [query, setQuery] = useState('');
  const [form, setForm] = useState<UserForm | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const closeForm = () => {
    if (fromDetail.current) { fromDetail.current = false; router.back(); }
    setForm(null);
    setEditingId(null);
    setError('');
    setConfirmDelete(false);
  };
  const openNew = () => {
    setEditingId(null);
    setForm({ ...emptyForm, departmentId: departments[0]?.id ?? '' });
    setError('');
    setConfirmDelete(false);
  };
  const openEdit = (user: User) => {
    setEditingId(user.id);
    setForm({ name: user.name, email: user.email, phone: user.phone, departmentId: user.departmentId });
    setError('');
    setConfirmDelete(false);
  };
  useEffect(() => {
    const user = edit ? users.find((u) => u.id === edit) : undefined;
    if (user && !fromDetail.current) { fromDetail.current = true; openEdit(user); }
  }, [edit]);
  const setField = (key: keyof UserForm, value: string) =>
    setForm((current) => current ? { ...current, [key]: value } : current);

  const save = () => {
    if (!form) return;
    const name = form.name.trim();
    const email = form.email.trim();
    if (!name || !email || !form.departmentId) {
      setError('Vui lòng nhập họ tên, email và chọn bộ phận.');
      return;
    }
    if (users.some((user) => user.id !== editingId && user.email.toLowerCase() === email.toLowerCase())) {
      setError('Email này đã được sử dụng.');
      return;
    }
    const values = { ...form, name, email, phone: form.phone.trim() };
    if (editingId) updateUser(editingId, values);
    else addUser(values);
    closeForm();
  };

  const remove = () => {
    if (editingId) deleteUser(editingId);
    if (fromDetail.current) { fromDetail.current = false; router.dismissTo('/users'); }
    closeForm();
  };

  const q = query.trim().toLowerCase();
  const list = users.filter((user) => {
    const departmentName = departments.find((department) => department.id === user.departmentId)?.name ?? '';
    return `${user.name} ${user.email} ${user.phone} ${departmentName}`.toLowerCase().includes(q);
  });

  return (
    <Screen>
      <ListHeader title="Người dùng" subtitle={`${list.length} người dùng`} addLabel="Thêm người dùng" onAdd={openNew} />
      <View style={{ paddingHorizontal: 20, paddingTop: 14 }}>
        <SearchBox value={query} onChangeText={setQuery} placeholder="Tìm tên, email, bộ phận" />
      </View>
      <FlatList
        data={list}
        keyExtractor={(user) => user.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 130, gap: 10 }}
        ListEmptyComponent={<Empty text="Không tìm thấy người dùng nào." />}
        renderItem={({ item: user, index }) => (
          <Card onPress={() => router.push(`/users/${user.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar text={initials(user.name)} tone={avatarTones[index % avatarTones.length]} size={44} />
            <View style={{ flex: 1, gap: 3 }}>
              <T w={600} numberOfLines={1}>{user.name}</T>
              <T size={12.5} color={C.muted} numberOfLines={1}>{user.email}</T>
              <T size={12} color={C.sub} numberOfLines={1}>
                {departments.find((department) => department.id === user.departmentId)?.name ?? 'Chưa có bộ phận'}
                {user.phone ? ` · ${user.phone}` : ''}
              </T>
            </View>
          </Card>
        )}
      />
      <BottomNav />

      <Modal visible={form !== null} transparent animationType="slide" onRequestClose={closeForm}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' }}>
          <View style={{ maxHeight: '90%', backgroundColor: C.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 }}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
              <T size={20} w={700}>{editingId ? 'Sửa người dùng' : 'Thêm người dùng'}</T>
              <Field label="Họ và tên *" value={form?.name ?? ''} onChangeText={(value) => setField('name', value)} placeholder="Nhập họ và tên" />
              <Field label="Email *" value={form?.email ?? ''} onChangeText={(value) => setField('email', value)} placeholder="name@company.com" keyboardType="email-address" autoCapitalize="none" />
              <Field label="Số điện thoại" value={form?.phone ?? ''} onChangeText={(value) => setField('phone', value)} placeholder="Nhập số điện thoại" keyboardType="phone-pad" />
              <View style={{ gap: 8 }}>
                <T size={13} w={600}>Bộ phận *</T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {departments.map((department) => (
                    <Pressable key={department.id} onPress={() => setField('departmentId', department.id)}
                      style={{ paddingHorizontal: 12, paddingVertical: 9, borderRadius: 18, backgroundColor: form?.departmentId === department.id ? C.mint : C.soft }}>
                      <T size={12.5} w={600} color={form?.departmentId === department.id ? C.greenInk : C.sub}>{department.name}</T>
                    </Pressable>
                  ))}
                  {departments.length === 0 && <T size={12.5} color={C.muted}>Hãy tạo bộ phận trước.</T>}
                </View>
              </View>
              {error !== '' && <T size={12.5} color={C.red}>{error}</T>}
              {confirmDelete ? (
                <View style={{ gap: 10, padding: 12, borderRadius: 12, backgroundColor: C.redSoft }}>
                  <T size={13} color={C.red}>Xóa người dùng này? Thao tác không thể hoàn tác.</T>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <ActionButton label="Hủy" onPress={() => setConfirmDelete(false)} />
                    <ActionButton label="Xác nhận xóa" destructive onPress={remove} />
                  </View>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                  {editingId && <ActionButton label="Xóa" destructive onPress={() => setConfirmDelete(true)} />}
                  <ActionButton label="Hủy" onPress={closeForm} />
                  <ActionButton label="Lưu" primary onPress={save} />
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function Field(props: { label: string; value: string; onChangeText: (value: string) => void } & ComponentProps<typeof TextInput>) {
  const { label, ...inputProps } = props;
  return (
    <View style={{ gap: 7 }}>
      <T size={13} w={600}>{label}</T>
      <TextInput {...inputProps} placeholderTextColor={C.muted}
        style={[font(), { minHeight: 46, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, color: C.ink }]} />
    </View>
  );
}

function ActionButton({ label, onPress, primary, destructive }: { label: string; onPress: () => void; primary?: boolean; destructive?: boolean }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: primary ? C.mint : destructive ? C.redSoft : C.soft }}>
      <T size={13.5} w={600} color={primary ? C.greenInk : destructive ? C.red : C.sub}>{label}</T>
    </Pressable>
  );
}
