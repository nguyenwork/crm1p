import * as LocalAuthentication from 'expo-local-authentication';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, API_ENABLED, apiLogin, hasSession } from '../api/client';
import { Icon } from '../components/Icon';
import { font, Screen, T } from '../components/ui';
import { useStore } from '../data/store';
import { C, R } from '../theme';

// Đổi thành địa chỉ thật của công ty
const IT_EMAIL = 'it@congty.example';
const ADMIN_EMAIL = 'admin@congty.example';

// TODO: thay bằng API đăng nhập thật. Đây chỉ là tài khoản demo như trong thiết kế.
const checkLogin = (user: string, pass: string) => user.trim().toLowerCase() === 'nguyenth' && pass === '1';
const enter = () => router.replace('/home');

export default function Login() {
  const { bottom } = useSafeAreaInsets();
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(false);
  const [dialog, setDialog] = useState<'error' | 'bio' | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const { signIn, signedIn } = useStore();

  const submit = async () => {
    if (!API_ENABLED) return checkLogin(user, pass) ? enter() : setDialog('error');
    if (busy) return;
    setBusy(true);
    try {
      signIn(await apiLogin(user.trim(), pass));
      enter();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '');
      setDialog('error');
    } finally {
      setBusy(false);
    }
  };

  const biometric = async () => {
    if (Platform.OS !== 'web' && (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync())) {
      const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Đăng nhập 1P CRM', cancelLabel: 'Hủy' });
      if (result.success) {
        if (!API_ENABLED || signedIn) enter();
        else setDialog('bio'); // cần đăng nhập bằng mật khẩu ít nhất một lần
      }
      return;
    }
    setDialog('bio'); // máy ảo / web: không có cảm biến
  };

  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content, { paddingBottom: Math.max(bottom, 16) + 8 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <T size={40} w={700} style={{ letterSpacing: -1.5 }}>1P</T>
            <View style={s.logoTag}><T size={12} w={700} color={C.greenDark}>CRM</T></View>
          </View>
          <T size={12} w={500} color={C.green} style={{ marginTop: 34, letterSpacing: 0.4 }}>KHÔNG GIAN CỦA NHỮNG KẾT NỐI</T>
          <T size={34} w={700} style={{ marginTop: 8, lineHeight: 39, letterSpacing: -0.5 }}>{'Chào mừng\ntrở lại'}</T>
          <T size={15} color={C.muted} style={{ marginTop: 12, lineHeight: 22 }}>Đăng nhập để tiếp tục chăm sóc khách hàng và theo dõi công việc.</T>

          <View style={{ marginTop: 32, gap: 18 }}>
            <View style={{ gap: 8 }}>
              <T w={500}>Tên đăng nhập</T>
              <TextInput value={user} onChangeText={setUser} placeholder="example@domain.com" placeholderTextColor={C.muted}
                autoCapitalize="none" autoCorrect={false} autoComplete="username" style={[font(), s.input]} />
            </View>
            <View style={{ gap: 8 }}>
              <T w={500}>Mật khẩu</T>
              <View>
                <TextInput value={pass} onChangeText={setPass} onSubmitEditing={submit} placeholder="password" placeholderTextColor={C.muted}
                  secureTextEntry={!showPw} autoCapitalize="none" autoComplete="current-password" style={[font(), s.input, { paddingRight: 52 }]} />
                {pass !== '' && (
                  <Pressable accessibilityLabel="Hiện hoặc ẩn mật khẩu" onPress={() => setShowPw(!showPw)} style={s.eye}>
                    <Icon name={showPw ? 'eyeOff' : 'eye'} color={C.muted} />
                  </Pressable>
                )}
              </View>
            </View>
          </View>

          <View style={s.options}>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: remember }} onPress={() => setRemember(!remember)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[s.check, remember && { backgroundColor: C.accent, borderColor: C.accent }]}>
                {remember && <Icon name="check" size={14} color={C.white} width={2.4} />}
              </View>
              <T size={13}>Ghi nhớ đăng nhập</T>
            </Pressable>
            <T size={13} w={600} color={C.green}>Quên mật khẩu?</T>
          </View>

          <View style={{ flexDirection: 'row', gap: 12, marginTop: 22 }}>
            <Pressable accessibilityRole="button" onPress={submit} style={s.primary}>
              <T size={16} w={600} color={C.white}>Đăng nhập</T>
              <Icon name="arrow" size={18} color={C.white} width={2} />
            </Pressable>
            <Pressable accessibilityLabel="Đăng nhập bằng sinh trắc học" onPress={biometric} style={s.bioButton}>
              <Icon name="finger" size={24} color={C.greenDark} />
            </Pressable>
          </View>

          <View style={{ flex: 1, minHeight: 32 }} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {([['headset', 'Liên hệ IT', IT_EMAIL, 'Cần hỗ trợ đăng nhập'], ['shield', 'Liên hệ Admin', ADMIN_EMAIL, 'Yêu cầu cấp/khôi phục tài khoản']] as const).map(([icon, label, email, subject]) => (
              <Pressable key={label} onPress={() => Linking.openURL(`mailto:${email}?subject=${encodeURIComponent('[1P CRM] ' + subject)}`)} style={s.contact}>
                <Icon name={icon} size={18} color={C.greenDark} />
                <T size={13} w={600} color={C.greenDark}>{label}</T>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 12 }}>
            <Icon name="lock" size={12} color={C.muted} width={2} />
            <T size={12} color={C.muted}>Kết nối an toàn · Dữ liệu của bạn được bảo vệ</T>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Dialog visible={dialog === 'error'} onClose={() => setDialog(null)}>
        <View style={[s.dialogIcon, { backgroundColor: C.redSoft }]}><Icon name="alert" size={28} color={C.red} /></View>
        <T size={18} w={700} style={s.dialogTitle}>{message && API_ENABLED ? 'Không đăng nhập được' : 'Sai tên đăng nhập hoặc mật khẩu'}</T>
        <T color={C.muted} style={s.dialogText}>{message && API_ENABLED ? message : 'Vui lòng kiểm tra lại thông tin. Nếu quên mật khẩu, hãy liên hệ IT hoặc Admin.'}</T>
        <Pressable onPress={() => { setDialog(null); setMessage(''); }} style={[s.dialogButton, { backgroundColor: C.accent }]}><T size={15} w={600} color={C.white}>Thử lại</T></Pressable>
      </Dialog>

      <Dialog visible={dialog === 'bio'} onClose={() => setDialog(null)}>
        <View style={[s.dialogIcon, { backgroundColor: C.mintSoft }]}><Icon name="finger" size={32} color={C.green} /></View>
        <T size={18} w={700} style={s.dialogTitle}>Xác thực sinh trắc học</T>
        <T color={C.muted} style={s.dialogText}>Quét Face ID hoặc đặt ngón tay lên cảm biến vân tay để đăng nhập.</T>
        {__DEV__ && <T size={12.5} w={600} color={C.green} onPress={() => { setDialog(null); enter(); }} style={{ marginTop: 16 }}>Giả lập xác thực thành công</T>}
        <Pressable onPress={() => setDialog(null)} style={[s.dialogButton, { borderWidth: 1, borderColor: C.line }]}><T size={15} w={600}>Hủy</T></Pressable>
      </Dialog>
    </Screen>
  );
}

function Dialog({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={s.scrim}><View style={s.dialog}>{children}</View></View>
    </Modal>
  );
}

const s = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 14 },
  logoTag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: R.control, backgroundColor: C.soft },
  input: { height: 52, paddingHorizontal: 16, borderWidth: 1, borderColor: C.line, borderRadius: R.control, fontSize: 15, color: C.ink },
  eye: { position: 'absolute', right: 0, top: 0, width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  options: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  check: { width: 20, height: 20, borderRadius: R.control, borderWidth: 1.5, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  primary: { flex: 1, height: 52, borderRadius: R.button, backgroundColor: C.accent, boxShadow: '0 6px 16px rgba(47,95,216,0.28)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  bioButton: { width: 52, height: 52, borderRadius: R.button, borderWidth: 1, borderColor: C.line, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  contact: { flex: 1, height: 44, borderWidth: 1, borderColor: C.line, borderRadius: R.control, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  scrim: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.42)' },
  dialog: { width: '100%', maxWidth: 320, padding: 22, borderRadius: R.card, backgroundColor: C.white, alignItems: 'center' },
  dialogIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  dialogTitle: { marginTop: 16, textAlign: 'center' },
  dialogText: { marginTop: 8, textAlign: 'center', lineHeight: 21 },
  dialogButton: { marginTop: 20, alignSelf: 'stretch', height: 48, borderRadius: R.button, alignItems: 'center', justifyContent: 'center' },
});
