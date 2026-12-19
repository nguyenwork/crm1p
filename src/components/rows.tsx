// Dòng danh sách theo loại app (xem docs/APP_TYPES.md, mục Khung danh sách).
// Hồ sơ: avatar + tên + dòng phụ + badge. Phiếu việc: mã + tiêu đề + badge + khách hàng + ngày/người tạo.
// Chứng từ: loại + badge hiệu lực + chủ sở hữu + số + ngày. Danh mục: tên + mô tả + số liệu liên quan.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { avatarTones, C, type Tone } from '../theme';
import { Avatar, Badge, Card, initials, T } from './ui';

type BadgeDef = { label: string; tone: Tone };

export function ProfileRow({ name, index, subline, detail, badge, onPress }: {
  name: string; index: number; subline?: string; detail?: string; badge?: BadgeDef; onPress: () => void;
}) {
  return (
    <Card onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
      <Avatar text={initials(name)} tone={avatarTones[index % avatarTones.length]} size={44} />
      <View style={{ flex: 1, gap: 2 }}>
        <T w={600} numberOfLines={1}>{name}</T>
        {!!subline && <T size={12.5} color={C.muted} numberOfLines={1}>{subline}</T>}
        {!!detail && <T size={12} color={C.sub} numberOfLines={1}>{detail}</T>}
      </View>
      {badge && <Badge label={badge.label} tone={badge.tone} />}
    </Card>
  );
}

export function WorkItemRow({ code, title, badge, related, createdAt, createdBy, byLabel = 'Tạo bởi', dateLabel = 'Tạo', dateTone, trailing, onPress }: {
  code?: string; title: string; badge: BadgeDef; related: string; createdAt: string; createdBy: string;
  byLabel?: string; dateLabel?: string; dateTone?: { color: string; bold?: boolean }; trailing?: ReactNode; onPress: () => void;
}) {
  return (
    <Card onPress={onPress}>
      <View style={s.row}>
        <T w={600} numberOfLines={1} style={{ flex: 1 }}>{title}</T>
        {trailing ?? (code ? <T w={600}>{code}</T> : null)}
      </View>
      <View style={[s.row, { marginTop: 6 }]}>
        <T size={12.5} color={C.muted} numberOfLines={1} style={{ flex: 1 }}>{related}</T>
        <Badge label={badge.label} tone={badge.tone} />
      </View>
      <View style={s.foot}>
        <T size={12} w={dateTone?.bold ? 600 : 400} color={dateTone?.color ?? C.muted}>{dateLabel}: {createdAt}</T>
        <T size={12} color={C.muted}>{byLabel}: <T size={12} w={500} color={C.sub}>{createdBy}</T></T>
      </View>
    </Card>
  );
}

export function RecordRow({ type, badge, owner, number, dates, note, onPress }: {
  type: string; badge: BadgeDef; owner: string; number: string; dates: string; note?: string; onPress: () => void;
}) {
  return (
    <Card onPress={onPress} style={{ gap: 5 }}>
      <View style={s.row}>
        <T w={600} style={{ flex: 1 }} numberOfLines={1}>{type}</T>
        <Badge label={badge.label} tone={badge.tone} />
      </View>
      <T size={12.5} color={C.sub}>{owner}</T>
      <T size={12.5} color={C.muted}>Số giấy tờ: {number}</T>
      <T size={12} color={C.muted}>{dates}</T>
      {!!note && <T size={12} color={C.muted}>{note}</T>}
    </Card>
  );
}

/** Dòng chung cho app tùy chỉnh loại Chứng từ: tiêu đề + badge tùy chọn + vài dòng "nhãn: giá trị". */
export function FieldsRow({ title, badge, lines, onPress }: { title: string; badge?: BadgeDef; lines: { label: string; value: string }[]; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={{ gap: 5 }}>
      <View style={s.row}>
        <T w={600} style={{ flex: 1 }} numberOfLines={1}>{title}</T>
        {badge && <Badge label={badge.label} tone={badge.tone} />}
      </View>
      {lines.filter((l) => l.value).map((l) => <T key={l.label} size={12.5} color={C.muted} numberOfLines={1}>{l.label}: <T size={12.5} w={500} color={C.sub}>{l.value}</T></T>)}
    </Card>
  );
}

export function CatalogRow({ name, description, meta, onPress }: { name: string; description: string; meta: string; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={{ gap: 6 }}>
      <T w={600}>{name}</T>
      <T size={12.5} color={C.muted} style={{ lineHeight: 18 }}>{description || 'Chưa có mô tả.'}</T>
      <T size={12} color={C.sub}>{meta}</T>
    </Card>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  foot: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: C.lineSoft },
});
