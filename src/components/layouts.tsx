// Khung màn hình chi tiết dùng chung theo LOẠI APP (docs/APP_TYPES.md).
// Thứ tự khung được cố định ở đây; app chỉ đưa nội dung vào chỗ trống.
import type { ComponentProps, ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import type { AppDef } from '../apps/types';
import { GUTTER } from '../layout';
import { C } from '../theme';
import type { AuditInfo } from '../data/store';
import { ActionRow, AuditFrame, BottomBar, DetailHeader, OverflowDeleteMenu, Screen, T } from './ui';

type Menu = ComponentProps<typeof OverflowDeleteMenu>;
/** Khung "Thông tin hệ thống" (ngày tạo, tạo bởi, chỉnh sửa lúc, chỉnh sửa bởi) luôn là khối nhỏ gọn ngay dưới thanh tiêu đề; mọi loại app đều có. */
type Audit = { audit?: AuditInfo; auditVisible?: boolean };
type Contact = { phone?: string; email?: string; onCall?: () => void; onEmail?: () => void };

/** Bộ khung chung: header, vùng cuộn, thanh dưới ghim, lớp phủ (popover, dialog). */
function Scaffold({ headerTitle, app, children, bottom, overlays, gap = 14, audit, auditVisible = true }: {
  headerTitle?: string; app: AppDef; children: ReactNode; bottom?: ReactNode; overlays?: ReactNode; gap?: number;
} & Audit) {
  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <DetailHeader title={headerTitle ?? app.label} fallback={app.route} />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 28, gap }}>
          {audit && auditVisible ? <AuditFrame {...audit} /> : null}
          {children}
        </ScrollView>
        {bottom && <BottomBar>{bottom}</BottomBar>}
      </KeyboardAvoidingView>
      {overlays}
    </Screen>
  );
}

/** Hàng Gọi/Email/⋯: chỉ hiện Gọi/Email khi app khai báo contact. */
function Actions({ app, contact, menu }: { app: AppDef; contact?: Contact; menu: Menu }) {
  return (
    <ActionRow
      phone={app.contact ? contact?.phone : undefined} email={app.contact ? contact?.email : undefined}
      onCall={contact?.onCall} onEmail={contact?.onEmail} menu={menu}
    />
  );
}

// ---------- HỒ SƠ: định danh → hành động → (tabs/nội dung) → thanh dưới ----------
export function ProfileDetail({ app, headerTitle, identity, contact, menu, children, bottom, overlays, audit, auditVisible }: {
  app: AppDef; headerTitle?: string; identity: ReactNode; contact?: Contact; menu: Menu;
  children?: ReactNode; bottom?: ReactNode; overlays?: ReactNode;
} & Audit) {
  return (
    <Scaffold app={app} headerTitle={headerTitle} bottom={bottom} overlays={overlays} gap={16} audit={audit} auditVisible={auditVisible}>
      <View style={{ padding: 14, borderWidth: 1, borderColor: C.line, borderRadius: 16, backgroundColor: C.white, gap: 10 }}>
        {identity}
        <Actions app={app} contact={contact} menu={menu} />
      </View>
      {children}
    </Scaffold>
  );
}

// ---------- PHIẾU VIỆC: tiêu đề → trạng thái/người xử lý → (nổi bật) → hành động → khung trường/tabs → thanh dưới ----------
export function WorkItemDetail({ app, headerTitle, title, audit, auditVisible, statusSlot, assigneeSlot, highlight, contact, menu, children, bottom, overlays }: {
  app: AppDef; headerTitle: string; title: ReactNode;
  statusSlot: ReactNode; assigneeSlot: ReactNode; highlight?: ReactNode; contact?: Contact; menu: Menu;
  children?: ReactNode; bottom?: ReactNode; overlays?: ReactNode;
} & Audit) {
  return (
    <Scaffold app={app} headerTitle={headerTitle} bottom={bottom} overlays={overlays} audit={audit} auditVisible={auditVisible}>
      {title}
      {/* Một hàng trên mobile: mỗi pill tối đa 60% bề rộng, dài hơn thì chữ rút gọn bằng "…" (không xuống dòng). */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: C.line, borderRadius: 14, backgroundColor: C.white }}>
        <View style={{ flexShrink: 1, maxWidth: '60%' }}>{statusSlot}</View>
        <View style={{ flexShrink: 1, maxWidth: '60%' }}>{assigneeSlot}</View>
      </View>
      {highlight}
      <Actions app={app} contact={contact} menu={menu} />
      {children}
    </Scaffold>
  );
}

// ---------- CHỨNG TỪ: tiêu đề + badge hiệu lực + ⋯ → khung trường → thanh dưới (không Gọi/Email, không bình luận) ----------
export function RecordDetail({ app, title, badge, menu, children, bottom, overlays, audit, auditVisible }: {
  app: AppDef; title: string; badge?: ReactNode; menu: Menu; children?: ReactNode; bottom?: ReactNode; overlays?: ReactNode;
} & Audit) {
  return (
    <Scaffold app={app} bottom={bottom} overlays={overlays} gap={16} audit={audit} auditVisible={auditVisible}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <View style={{ flex: 1, gap: 10, alignItems: 'flex-start' }}>
          <T size={20} w={700}>{title}</T>
          {badge}
        </View>
        <OverflowDeleteMenu {...menu} />
      </View>
      {children}
    </Scaffold>
  );
}

// ---------- DANH MỤC: tên + ⋯ → khung trường → danh sách bản ghi con → thanh dưới ----------
export function CatalogDetail({ app, title, menu, children, bottom, overlays, audit, auditVisible }: {
  app: AppDef; title: string; menu: Menu; children?: ReactNode; bottom?: ReactNode; overlays?: ReactNode;
} & Audit) {
  return (
    <Scaffold app={app} bottom={bottom} overlays={overlays} gap={16} audit={audit} auditVisible={auditVisible}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <T size={20} w={700} style={{ flex: 1 }}>{title}</T>
        <OverflowDeleteMenu {...menu} />
      </View>
      {children}
    </Scaffold>
  );
}
