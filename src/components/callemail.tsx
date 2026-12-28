import { SearchableDropdown } from './FieldControls';
// Cuộc gọi đang diễn ra (ghim trên cùng, người dùng vẫn thao tác app bình thường) và soạn email ngay trong app.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { EMAIL_TEMPLATES, renderTemplate } from '../data/emailTemplates';
import { useStore } from '../data/store';
import { C, R } from '../theme';
import { Field, SheetFooter } from './forms';
import { Icon } from './Icon';
import { BottomSheet, Button, T, font } from './ui';

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

const BAR_H = 54; // chiều cao phần nội dung của thanh cuộc gọi, chưa tính vùng tai thỏ

/** Hiệu ứng vào/ra: giữ thanh gắn trong lúc chạy hiệu ứng thoát rồi mới gỡ. p chạy 0 → 1. */
function useTransition(visible: boolean, duration = 260) {
  const p = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);
  useEffect(() => {
    if (visible) setMounted(true);
    Animated.timing(p, { toValue: visible ? 1 : 0, duration: visible ? duration : 200, easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic), useNativeDriver: false })
      .start(({ finished }) => { if (finished && !visible) setMounted(false); });
  }, [visible, p, duration]);
  return { mounted, p };
}

function CallBar({ call, p }: { call: NonNullable<ReturnType<typeof useStore>['activeCall']>; p: Animated.Value }) {
  const { endCall, activeCall } = useStore();
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!activeCall) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [activeCall]);
  // Phần tai thỏ luôn chiếm chỗ; thanh trượt xuống từ đó. Nền xanh hiện dần để không lộ vệt khi chưa có cuộc gọi.
  return (
    <Animated.View accessibilityRole="alert" style={{ height: p.interpolate({ inputRange: [0, 1], outputRange: [insets.top, insets.top + BAR_H] }), overflow: 'hidden' }}>
      <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: C.greenDark, opacity: p }} />
      <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: BAR_H, paddingHorizontal: '4%', flexDirection: 'row', alignItems: 'center', gap: 10, opacity: p, transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [-14, 0] }) }] }}>
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="phone" size={16} color={C.white} />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <T size={13.5} w={700} color={C.white} numberOfLines={1}>{call.name || call.phone}</T>
          <T size={12} color="rgba(255,255,255,0.85)" numberOfLines={1}>{call.phone} · Đang gọi · {clock(Math.max(0, Math.floor((now - call.startedAt) / 1000)))}</T>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Kết thúc cuộc gọi" onPress={endCall}
          style={{ height: 34, paddingHorizontal: 14, borderRadius: R.pill, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' }}>
          <T size={12.5} w={700} color={C.white}>Kết thúc</T>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

/** Khung ngoài cùng: hiện thanh cuộc gọi ở trên; phần còn lại của app không cần cộng thêm vùng tai thỏ vì thanh đã chiếm. */
export function CallShell({ children }: { children: ReactNode }) {
  const { activeCall,simulation } = useStore();
  const insets = useSafeAreaInsets();
  const { mounted, p } = useTransition(activeCall !== null);
  const last = useRef(activeCall);
  if (activeCall) last.current = activeCall;
  return (
    <View style={{ flex: 1 }}>
      <Modal transparent visible={simulation.ringing} animationType="fade" onRequestClose={()=>simulation.answer(false)}>
       <View style={{flex:1,justifyContent:'center',padding:20,backgroundColor:'rgba(0,0,0,0.36)'}}>
        <View style={{width:'100%',maxWidth:400,alignSelf:'center',backgroundColor:C.white,borderRadius:20,padding:20,gap:12}}>
         <T size={13} color={C.sub}>Cuộc gọi đến · Mô phỏng</T>
         <T w={700} size={20}>Khách thử nghiệm</T><T>000 000 0000</T>
         <View style={{flexDirection:'row',gap:8}}>
          <Button label="Từ chối" variant="danger" onPress={()=>simulation.answer(false)}/>
          <Button label="Nghe máy" variant="primary" onPress={()=>simulation.answer(true)}/>
         </View>
        </View>
       </View>
      </Modal>
      {mounted && last.current ? <CallBar call={last.current} p={p} /> : null}
      <SafeAreaInsetsContext.Provider value={mounted ? { ...insets, top: 0 } : insets}>
        <View style={{ flex: 1 }}>{children}</View>
      </SafeAreaInsetsContext.Provider>
    </View>
  );
}

/** Soạn email ở nửa dưới màn hình: chọn mẫu thì tự điền tiêu đề, nội dung và thay các placeholder bằng dữ liệu bản ghi. */
export function EmailComposerHost() {
  const { cases, smtpEnabled, emailDraft, closeEmail, sendEmail, currentUser, canWriteRecords } = useStore();
  const [ccText,setCcText]=useState('');
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [error, setError] = useState('');
  const [caseNum,setCaseNum]=useState('');
  const [saving,setSaving]=useState(false);
  const reply = emailDraft?.reply;
  const deliver = smtpEnabled && (!reply || reply.delivery==='received' || reply.delivery==='sent');
  const open = emailDraft !== null;

  useEffect(() => {
    if (!emailDraft) return;
    setCaseNum(emailDraft.caseNum ?? '');
    setCcText(emailDraft.replyAll ? emailDraft.reply?.cc?.join(', ') ?? '' : '');
    setTo(emailDraft.to); setSubject(emailDraft.subject ?? ''); setBody(''); setTemplateId(''); setError('');
  }, [emailDraft]);

  const vars = { 'user.name': currentUser?.name ?? '', ...(emailDraft?.vars ?? {}) };
  const pick = (id: string) => {
    const t = EMAIL_TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    setTemplateId(id);
    if (!reply) setSubject(renderTemplate(t.subject, vars));
    setBody(renderTemplate(t.body, vars));
  };
  const send = async () => {
    if(saving || !canWriteRecords) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.trim())) return setError('Địa chỉ người nhận không hợp lệ.');
    if (!subject.trim()) return setError('Vui lòng nhập tiêu đề.');
    if (!body.trim()) return setError('Vui lòng nhập nội dung.');
    const cc = [...new Set(ccText.split(/[,;]/).map(s=>s.trim().toLowerCase()).filter(s=>s && s!==to.trim().toLowerCase()))];
    if(cc.length>50 || cc.some(s=>!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s))) return setError('Kiểm tra địa chỉ Cc (tối đa 50).');
    setSaving(true);
    try { await sendEmail({cc,caseNum,to:to.trim(),subject:subject.trim(),body:body.trim(),deliver}); }
    catch(e){setError(e instanceof Error?e.message:'Không lưu được email.');}
    finally {setSaving(false);}
  };

  return (
    <BottomSheet visible={open} onClose={closeEmail} maxHeight="88%" padding={20}>
      <T size={20} w={700} style={{ marginBottom: 12 }}>{emailDraft?.replyAll?'Trả lời tất cả':reply?'Trả lời email':'Soạn email'}</T>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 14, paddingBottom: 14 }}>
        <View style={{ gap: 7 }}>
          <T size={13} w={600}>Mẫu email</T>
          <SearchableDropdown value={templateId} onChange={pick} placeholder="Chọn mẫu email" searchPlaceholder="Tìm mẫu email"
            options={EMAIL_TEMPLATES.map(t=>({value:t.id,label:t.name}))}/>
        </View>
        {!emailDraft?.caseNum && <SearchableDropdown value={caseNum} onChange={setCaseNum}
          placeholder="Chọn Case để lưu email" searchPlaceholder="Tìm mã hoặc tiêu đề Case"
          options={cases.map(c=>({value:c.num,label:c.num+' · '+c.title}))}/>}
        <Field label="Đến *"  editable={!reply} value={to} onChangeText={setTo} autoCapitalize="none" keyboardType="email-address" />
        {(!reply || emailDraft?.replyAll) && <Field label="Cc" editable={!reply} value={ccText} onChangeText={setCcText}
          placeholder="Phân cách địa chỉ bằng dấu phẩy" autoCapitalize="none" keyboardType="email-address" />}
        {reply && <T size={12} color={C.sub} numberOfLines={3}>Đang trả lời thư lúc {reply.sentAt} trong cùng luồng · {reply.body}</T>}
        <Field label="Tiêu đề *" editable={!reply} value={subject} onChangeText={setSubject} />
        <View style={{ gap: 7 }}>
          <T size={13} w={600}>Nội dung *</T>
          <TextInput value={body} onChangeText={setBody} multiline textAlignVertical="top" placeholder="Nhập nội dung hoặc chọn một mẫu ở trên" placeholderTextColor={C.muted}
            style={[font(), { minHeight: 180, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, color: C.ink }]} />
        </View>
        <T size={12} color={C.muted}>{deliver?'Thư sẽ được gửi qua SMTP.':'Chỉ lưu trong CRM, không gửi tới hộp thư người nhận.'}</T>
        {error !== '' && <T size={12.5} color={C.red}>{error}</T>}
      </ScrollView>
      <SheetFooter onCancel={closeEmail} onSave={send} saveLabel={saving?'Đang xử lý…':deliver?'Gửi email':'Lưu vào CRM'} />
    </BottomSheet>
  );
}
