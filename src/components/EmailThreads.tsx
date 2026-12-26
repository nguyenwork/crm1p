import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SHARED_SUPPORT_EMAIL, type CaseEmailRecord } from '../data/mock';
import { useStore } from '../data/store';
import { C } from '../theme';
import { BottomSheet, Button, Card, Empty, T } from './ui';

export function EmailThreads({ emails }: { emails: CaseEmailRecord[] }) {
  const { composeEmail, canWriteRecords, cases } = useStore();
  const [opened, setOpened] = useState<string>();
  const threads = new Map<string, CaseEmailRecord[]>();
  for (const e of emails) {
    const key = e.threadId ?? e.id;
    if (!threads.has(key)) threads.set(key, []);
    threads.get(key)!.push(e);
  }
  const selected = threads.get(opened ?? '');
  const reply = (e: CaseEmailRecord) => {
    const item = cases.find((c) => c.num === e.parentCaseNum);
    const outbound = e.from === SHARED_SUPPORT_EMAIL || ['sent', 'pending', 'local', 'failed'].includes(e.delivery ?? '');
    const to = outbound ? e.to : e.from;
    setOpened(undefined);
    composeEmail({
      caseNum: e.parentCaseNum,
      reply: e,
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
      <BottomSheet visible={!!selected} onClose={() => setOpened(undefined)} maxHeight="86%" padding={18}>
        <T size={17} w={700}>
          {selected?.[0].subject}
        </T>
        <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 12, paddingVertical: 14 }}>
          {selected?.map((e) => (
            <View key={e.id} style={{ gap: 6, borderTopWidth: 1, borderColor: C.line, paddingTop: 12 }}>
              <T w={600} size={13}>
                Từ: {e.from}
              </T>
              <T size={12}>Đến: {e.to}</T>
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
              {canWriteRecords && <Button variant="secondary" label="Trả lời" onPress={() => reply(e)} />}
            </View>
          ))}
        </ScrollView>
      </BottomSheet>
    </View>
  );
}
