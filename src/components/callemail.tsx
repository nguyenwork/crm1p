// Cuộc gọi đang diễn ra (ghim trên cùng, người dùng vẫn thao tác app bình thường) và soạn email ngay trong app.
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { EMAIL_TEMPLATES, renderTemplate } from '../data/emailTemplates';
import { useStore } from '../data/store';
import { C, R } from '../theme';
import { Field, SheetFooter } from './forms';
import { Icon } from './Icon';
import { BottomSheet, Chip, T, font } from './ui';

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

function CallBar() {
  const { activeCall, endCall } = useStore();
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!activeCall) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [activeCall]);
  if (!activeCall) return null;
  return (
    <View accessibilityRole="alert" style={{ paddingTop: insets.top + 6, paddingBottom: 8, paddingHorizontal: '4%', backgroundColor: C.greenDark, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="phone" size={16} color={C.white} />
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <T size={13.5} w={700} color={C.white} numberOfLines={1}>{activeCall.name || activeCall.phone}</T>
        <T size={12} color="rgba(255,255,255,0.85)" numberOfLines={1}>{activeCall.phone} · Đang gọi · {clock(Math.max(0, Math.floor((now - activeCall.startedAt) / 1000)))}</T>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Kết thúc cuộc gọi" onPress={endCall}
        style={{ height: 34, paddingHorizontal: 14, borderRadius: R.pill, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' }}>
        <T size={12.5} w={700} color={C.white}>Kết thúc</T>
      </Pressable>
    </View>
  );
}

/** Khung ngoài cùng: hiện thanh cuộc gọi ở trên; phần còn lại của app không cần cộng thêm vùng tai thỏ vì thanh đã chiếm. */
export function CallShell({ children }: { children: ReactNode }) {
  const { activeCall } = useStore();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      <CallBar />
      <SafeAreaInsetsContext.Provider value={activeCall ? { ...insets, top: 0 } : insets}>
        <View style={{ flex: 1 }}>{children}</View>
      </SafeAreaInsetsContext.Provider>
    </View>
  );
}

/** Soạn email ở nửa dưới màn hình: chọn mẫu thì tự điền tiêu đề, nội dung và thay các placeholder bằng dữ liệu bản ghi. */
export function EmailComposerHost() {
  const { emailDraft, closeEmail, sendEmail, currentUser } = useStore();
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [error, setError] = useState('');
  const open = emailDraft !== null;

  useEffect(() => {
    if (!emailDraft) return;
    setTo(emailDraft.to); setSubject(emailDraft.subject ?? ''); setBody(''); setTemplateId(''); setError('');
  }, [emailDraft]);

  const vars = { 'user.name': currentUser?.name ?? '', ...(emailDraft?.vars ?? {}) };
  const pick = (id: string) => {
    const t = EMAIL_TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    setTemplateId(id);
    setSubject(renderTemplate(t.subject, vars));
    setBody(renderTemplate(t.body, vars));
  };
  const send = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.trim())) return setError('Địa chỉ người nhận không hợp lệ.');
    if (!subject.trim()) return setError('Vui lòng nhập tiêu đề.');
    if (!body.trim()) return setError('Vui lòng nhập nội dung.');
    sendEmail({ to: to.trim(), subject: subject.trim(), body: body.trim() });
  };

  return (
    <BottomSheet visible={open} onClose={closeEmail} maxHeight="88%" padding={20}>
      <T size={20} w={700} style={{ marginBottom: 12 }}>Soạn email</T>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 14, paddingBottom: 14 }}>
        <View style={{ gap: 7 }}>
          <T size={13} w={600}>Mẫu email</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {EMAIL_TEMPLATES.map((t) => <Chip key={t.id} label={t.name} active={templateId === t.id} onPress={() => pick(t.id)} />)}
          </ScrollView>
        </View>
        <Field label="Đến *" value={to} onChangeText={setTo} autoCapitalize="none" keyboardType="email-address" />
        <Field label="Tiêu đề *" value={subject} onChangeText={setSubject} />
        <View style={{ gap: 7 }}>
          <T size={13} w={600}>Nội dung *</T>
          <TextInput value={body} onChangeText={setBody} multiline textAlignVertical="top" placeholder="Nhập nội dung hoặc chọn một mẫu ở trên" placeholderTextColor={C.muted}
            style={[font(), { minHeight: 180, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, color: C.ink }]} />
        </View>
        <T size={12} color={C.muted}>Email được ghi nhận trong app. Gửi thật qua máy chủ thư sẽ bổ sung khi kết nối SMTP.</T>
        {error !== '' && <T size={12.5} color={C.red}>{error}</T>}
      </ScrollView>
      <SheetFooter onCancel={closeEmail} onSave={send} />
    </BottomSheet>
  );
}
