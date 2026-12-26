import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SHARED_SUPPORT_EMAIL, type CaseEmailRecord } from '../data/mock';
import { useStore } from '../data/store';
import { C } from '../theme';
import { Icon } from './Icon';
import { BottomSheet, ConfirmDialog, Card, Empty, T } from './ui';

export function EmailThreads({ emails }: { emails: CaseEmailRecord[] }) {
  const { composeEmail, deleteEmail, canDeleteRecords, canWriteRecords, cases } = useStore();
  const [opened, setOpened] = useState<string>();
  const [menu, setMenu] = useState<string>();
  const [deleting, setDeleting] = useState<CaseEmailRecord>();
  const [error, setError] = useState('');
  const close = () => {
    setOpened(undefined);
    setMenu(undefined);
    setError('');
  };
  const remove = async () => {
    if (!deleting) return;
    setDeleting(undefined);
    try {
      await deleteEmail(deleting);
      if (selected?.length === 1) close();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không xóa được thư.');
    }
  };
  const threads = new Map<string, CaseEmailRecord[]>();
  for (const e of emails) {
    const key = e.threadId ?? e.id;
    if (!threads.has(key)) threads.set(key, []);
    threads.get(key)!.push(e);
  }
  const selected = threads.get(opened ?? '');
  const reply = (e: CaseEmailRecord, replyAll = false) => {
    const item = cases.find((c) => c.num === e.parentCaseNum);
    const outbound =
      e.from === SHARED_SUPPORT_EMAIL || ['sent', 'pending', 'local', 'failed'].includes(e.delivery ?? '');
    const to = outbound ? e.to : e.from;
    close();
    composeEmail({
      caseNum: e.parentCaseNum,
      reply: e,
      replyAll,
      to,
      subject: 'Re: ' + e.subject.replace(/^(re:\s*)+/i, ''),
      vars: {
        'customer.name': item?.customer ?? '',
        'customer.email': to,
        'case.num': e.parentCaseNum,
        'case.title': item?.title ?? '',
      },
    });
  };
  if (!emails.length) return <Empty text="Chưa có email." />;
  return (
    <View style={{ gap: 10 }}>
      {[...threads].map(([id, items]) => {
        const e = items[0];
        return (
          <Card key={id} onPress={() => setOpened(id)} style={{ gap: 6 }}>
            <T w={700} size={14}>
              {e.subject}
            </T>
            <T size={12} color={C.sub}>
              Case {e.parentCaseNum} · {items.length} thư · {e.sentAt}
            </T>
            <T size={12} color={C.sub}>
              {e.from} → {e.to}
            </T>
            <T size={13} numberOfLines={2}>
              {e.body}
            </T>
          </Card>
        );
      })}
      <BottomSheet visible={!!selected} onClose={close} maxHeight="86%" padding={18}>
        <T size={17} w={700}>
          {selected?.[0].subject}
        </T>
        {!!error && <T color={C.red}>{error}</T>}
        <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 12, paddingVertical: 14 }}>
          {selected?.map((e) => (
            <View key={e.id} style={{ gap: 6, borderTopWidth: 1, borderColor: C.line, paddingTop: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                <View style={{ flex: 1, gap: 5 }}>
                  <T w={600} size={13}>
                    Từ: {e.from}
                  </T>
                  <T size={12}>Đến: {e.to}</T>
                  {!!e.cc?.length && <T size={12}>Cc: {e.cc.join(', ')}</T>}
                </View>
                {canWriteRecords && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Tùy chọn email"
                    accessibilityState={{ expanded: menu === e.id }}
                    onPress={() => setMenu(menu === e.id ? undefined : e.id)}
                    style={{ padding: 8 }}
                  >
                    <Icon name="more" size={20} color={C.ink} />
                  </Pressable>
                )}
              </View>
              {menu === e.id && canWriteRecords && (
                <View
                  style={{
                    alignSelf: 'flex-end',
                    borderWidth: 1,
                    borderColor: C.line,
                    borderRadius: 12,
                    minWidth: 170,
                  }}
                >
                  <Pressable accessibilityRole="button" onPress={() => reply(e)} style={{ padding: 12 }}>
                    <T>Trả lời</T>
                  </Pressable>
                  {!!e.cc?.length && (
                    <Pressable accessibilityRole="button" onPress={() => reply(e, true)} style={{ padding: 12 }}>
                      <T>Trả lời tất cả</T>
                    </Pressable>
                  )}
                  {canDeleteRecords && (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        setMenu(undefined);
                        setDeleting(e);
                      }}
                      style={{ padding: 12 }}
                    >
                      <T color={C.red}>Xóa</T>
                    </Pressable>
                  )}
                </View>
              )}
              <T size={12} color={C.sub}>
                {e.sentAt} ·{' '}
                {
                  {
                    local: 'Chỉ lưu CRM',
                    pending: 'Chờ xác nhận',
                    failed: 'Gửi lỗi',
                    sent: 'Đã gửi',
                    received: 'Đã nhận',
                    demo: 'Mẫu',
                  }[e.delivery ?? 'demo']
                }
              </T>
              <T size={14} style={{ lineHeight: 21 }}>
                {e.body}
              </T>
            </View>
          ))}
        </ScrollView>
        <ConfirmDialog
          visible={!!deleting}
          title="Xóa email này khỏi CRM?"
          message="Thư sẽ bị ẩn với mọi người trong CRM. Các thư khác trong luồng vẫn được giữ. Thao tác này không thu hồi email đã gửi."
          onCancel={() => setDeleting(undefined)}
          onConfirm={remove}
        />
      </BottomSheet>
    </View>
  );
}
