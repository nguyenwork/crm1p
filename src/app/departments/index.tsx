import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { BottomNav } from '../../components/BottomNav';
import { Card, Empty, ListHeader, Screen, SearchBox, T, font } from '../../components/ui';
import { useStore } from '../../data/store';
import type { Department } from '../../data/mock';
import { C } from '../../theme';

type DepartmentForm = Omit<Department, 'id'>;
const emptyForm: DepartmentForm = { name: '', description: '' };

export default function Departments() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const fromDetail = useRef(false);
  const { departments, users, cases, addDepartment, updateDepartment, deleteDepartment } = useStore();
  const [query, setQuery] = useState('');
  const [form, setForm] = useState<DepartmentForm | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [replacementId, setReplacementId] = useState('');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const closeForm = () => {
    if (fromDetail.current) { fromDetail.current = false; router.back(); }
    setForm(null);
    setEditingId(null);
    setReplacementId('');
    setError('');
    setConfirmDelete(false);
  };
  const openNew = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError('');
    setConfirmDelete(false);
  };
  const openEdit = (department: Department) => {
    setEditingId(department.id);
    setForm({ name: department.name, description: department.description });
    setReplacementId(departments.find((item) => item.id !== department.id)?.id ?? '');
    setError('');
    setConfirmDelete(false);
  };
  useEffect(() => {
    const department = edit ? departments.find((d) => d.id === edit) : undefined;
    if (department && !fromDetail.current) { fromDetail.current = true; openEdit(department); }
  }, [edit]);
  const setField = (key: keyof DepartmentForm, value: string) =>
    setForm((current) => current ? { ...current, [key]: value } : current);

  const save = () => {
    if (!form) return;
    const name = form.name.trim();
    if (!name) {
      setError('Vui lòng nhập tên bộ phận.');
      return;
    }
    if (departments.some((department) => department.id !== editingId && department.name.toLowerCase() === name.toLowerCase())) {
      setError('Tên bộ phận này đã tồn tại.');
      return;
    }
    const values = { ...form, name, description: form.description.trim() };
    if (editingId) updateDepartment(editingId, values);
    else addDepartment(values);
    closeForm();
  };

  const remove = () => {
    if (!editingId) return;
    const removed = deleteDepartment(editingId, replacementId || undefined);
    if (!removed) {
      setError('Không thể xóa bộ phận này. Hãy chọn bộ phận nhận dữ liệu chuyển sang.');
      return;
    }
    if (fromDetail.current) { fromDetail.current = false; router.dismissTo('/departments'); }
    closeForm();
  };

  const q = query.trim().toLowerCase();
  const list = departments.filter((department) => `${department.name} ${department.description}`.toLowerCase().includes(q));
  const linkedUsers = editingId ? users.filter((user) => user.departmentId === editingId).length : 0;
  const linkedCases = editingId ? cases.filter((item) => item.departmentId === editingId).length : 0;
  const hasReferences = linkedUsers + linkedCases > 0;
  const replacementDepartments = departments.filter((department) => department.id !== editingId);

  return (
    <Screen>
      <ListHeader title="Bộ phận" subtitle={`${list.length} bộ phận`} addLabel="Thêm bộ phận" onAdd={openNew} />
      <View style={{ paddingHorizontal: 20, paddingTop: 14 }}>
        <SearchBox value={query} onChangeText={setQuery} placeholder="Tìm tên hoặc mô tả bộ phận" />
      </View>
      <FlatList
        data={list}
        keyExtractor={(department) => department.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 130, gap: 10 }}
        ListEmptyComponent={<Empty text="Không tìm thấy bộ phận nào." />}
        renderItem={({ item: department }) => {
          const memberCount = users.filter((user) => user.departmentId === department.id).length;
          const caseCount = cases.filter((item) => item.departmentId === department.id).length;
          return (
            <Card onPress={() => router.push(`/departments/${department.id}`)} style={{ gap: 6 }}>
              <T w={600}>{department.name}</T>
              <T size={12.5} color={C.muted} style={{ lineHeight: 18 }}>{department.description || 'Chưa có mô tả.'}</T>
              <T size={12} color={C.sub}>{memberCount} người dùng · {caseCount} case</T>
            </Card>
          );
        }}
      />
      <BottomNav />

      <Modal visible={form !== null} transparent animationType="slide" onRequestClose={closeForm}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' }}>
          <View style={{ maxHeight: '90%', backgroundColor: C.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 }}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
              <T size={20} w={700}>{editingId ? 'Sửa bộ phận' : 'Thêm bộ phận'}</T>
              <View style={{ gap: 7 }}>
                <T size={13} w={600}>Tên bộ phận *</T>
                <TextInput value={form?.name ?? ''} onChangeText={(value) => setField('name', value)} placeholder="Nhập tên bộ phận" placeholderTextColor={C.muted}
                  style={[font(), { minHeight: 46, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, color: C.ink }]} />
              </View>
              <View style={{ gap: 7 }}>
                <T size={13} w={600}>Mô tả</T>
                <TextInput value={form?.description ?? ''} onChangeText={(value) => setField('description', value)} placeholder="Mô tả chức năng bộ phận" placeholderTextColor={C.muted}
                  multiline textAlignVertical="top" style={[font(), { minHeight: 84, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, color: C.ink }]} />
              </View>
              {error !== '' && <T size={12.5} color={C.red}>{error}</T>}
              {confirmDelete ? (
                <View style={{ gap: 10, padding: 12, borderRadius: 12, backgroundColor: C.redSoft }}>
                  <T size={13} color={C.red}>
                    {hasReferences
                      ? `Bộ phận đang có ${linkedUsers} người dùng và ${linkedCases} case. Chọn bộ phận nhận dữ liệu trước khi xóa.`
                      : 'Xóa bộ phận này? Thao tác không thể hoàn tác.'}
                  </T>
                  {hasReferences && (
                    <View style={{ gap: 8 }}>
                      {replacementDepartments.map((department) => (
                        <Pressable key={department.id} onPress={() => setReplacementId(department.id)}
                          style={{ padding: 10, borderRadius: 10, backgroundColor: replacementId === department.id ? C.mint : C.white }}>
                          <T size={12.5} w={600} color={replacementId === department.id ? C.greenInk : C.sub}>{department.name}</T>
                        </Pressable>
                      ))}
                    </View>
                  )}
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <ActionButton label="Hủy" onPress={() => setConfirmDelete(false)} />
                    <ActionButton label="Xác nhận xóa" destructive onPress={remove} />
                  </View>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                  {editingId && <ActionButton label="Xóa" destructive onPress={() => { setError(''); setConfirmDelete(true); }} />}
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

function ActionButton({ label, onPress, primary, destructive }: { label: string; onPress: () => void; primary?: boolean; destructive?: boolean }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: primary ? C.mint : destructive ? C.redSoft : C.soft }}>
      <T size={13.5} w={600} color={primary ? C.greenInk : destructive ? C.red : C.sub}>{label}</T>
    </Pressable>
  );
}
