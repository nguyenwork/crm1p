import { useFocusEffect } from 'expo-router';
import { useState, useCallback, useRef } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { API_ENABLED, api, uuid } from '../api/client';
import { useStore } from '../data/store';
import { C } from '../theme';
import { BottomSheet, Button, Card, Empty, SearchBox, T } from './ui';
import { CalendarDateField, SearchableDropdown } from './FieldControls';
import { Field } from './forms';

const kinds = { withdraw: 'Rút vốn', interest: 'Thanh toán lãi', close: 'Tất toán', reverse: 'Đảo giao dịch' };
const states = {
  draft: 'Nháp',
  submitted: 'Chờ duyệt',
  approved: 'Chờ chi',
  uncertain: 'Chờ xác minh',
  settled: 'Đã đối soát',
  rejected: 'Từ chối',
  cancelled: 'Đã hủy',
};
const roles = {
  maker: 'Lập yêu cầu',
  approver: 'Duyệt yêu cầu',
  accountant: 'Kế toán đối soát',
  read: 'Chỉ xem',
  none: 'Gỡ quyền bổ sung',
};
const actions = {
  submit: 'Gửi duyệt',
  approve: 'Phê duyệt',
  reject: 'Từ chối',
  cancel: 'Hủy yêu cầu',
  uncertain: 'Chờ xác minh',
  failed: 'Xác nhận chưa chi',
  settle: 'Xác nhận đối soát',
};
type Contract = {
  id: string;
  name: string;
  customer?: string;
  status: string;
  closing?: string;
  amount: number;
  remaining: number;
  available: number;
  held: number;
  paid: number;
  make: boolean;
  approve: boolean;
  settle: boolean;
};
type Entry = {
  id: string;
  contract_id: string;
  kind: keyof typeof kinds;
  status: keyof typeof states;
  principal: number;
  interest: number;
  tax: number;
  fee: number;
  period: string;
  day: string;
  note: string;
  maker: string;
  approver?: string;
  creator: string;
  reviewer?: string;
  cashier?: string;
  created_at: string;
  paid_at?: string;
  settled_at?: string;
  bank_ref?: string;
  evidence?: string;
  reason?: string;
  reversal_of?: string;
  reversed: boolean;
};
type Ledger = {
  contracts: Contract[];
  items: Entry[];
  roles: { contract_id: string; user_id: string; role: keyof typeof roles }[];
};
const options = (obj: Record<string, string>) => Object.entries(obj).map(([value, label]) => ({ value, label }));
const money = (v: number) => v.toLocaleString('vi-VN') + ' ₫';
const date = (v: string) => v.split('-').reverse().join('/');
const iso = (v: string) => v.split('/').reverse().join('-');
const today = () => date(new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10));
const message = (err: unknown) => (err instanceof Error ? err.message : 'Không tải được giao dịch.');
const net = (t: Entry) => t.principal + t.interest - t.tax - t.fee;
function Line({ name, value }: { name: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'space-between' }}>
      <T size={13} color={C.sub}>
        {name}
      </T>
      <T size={13} w={600} style={{ flexShrink: 1 }}>
        {value}
      </T>
    </View>
  );
}
function Action({ label, onPress, primary = false }: { label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Button
      label={label}
      variant={primary ? 'primary' : 'secondary'}
      style={{ flex: 0, minHeight: 44 }}
      onPress={onPress}
    />
  );
}

export function Transactions({ contractId, customerId }: { contractId?: string; customerId?: string }) {
  const { currentUser, isAdmin, users } = useStore();
  const uid = currentUser?.id;
  const [data, setData] = useState<Ledger>();
  const [error, setError] = useState('');
  const [selected, select] = useState(contractId ?? '');
  const [filter, setFilter] = useState('');
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const [day, setDay] = useState('');
  const [filters, toggle] = useState(false);
  const [sheet, setSheet] = useState('');
  const [item, setItem] = useState<Entry>();
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [warning, warn] = useState('');
  const version = useRef(0);
  const endpoint =
    '/transactions' +
    (contractId
      ? '?contractId=' + encodeURIComponent(contractId)
      : customerId
        ? '?customerId=' + encodeURIComponent(customerId)
        : '');
  const load = useCallback(async () => {
    const seq = ++version.current;
    if (!API_ENABLED || !uid) return;
    try {
      const result = await api<Ledger>('GET', endpoint);
      if (seq === version.current) {
        setData(result);
        setError('');
      }
    } catch (e) {
      if (seq === version.current) {
        setError(message(e));
        setData(undefined);
      }
    }
  }, [endpoint, uid]);
  useFocusEffect(
    useCallback(() => {
      setData(undefined);
      setSheet('');
      select(contractId ?? '');
      load();
      return () => {
        version.current++;
      };
    }, [load, contractId]),
  );
  if (!API_ENABLED) return <Empty text="Kết nối backend để xem và đối soát giao dịch." />;
  if (error)
    return (
      <View>
        <T color={C.red}>{error}</T>
        <Action label="Thử lại" onPress={load} />
      </View>
    );
  if (!data) return <T>Đang tải giao dịch…</T>;
  if (!data.contracts.length) return <Empty text="Chưa có hợp đồng liên kết khách hàng trong phạm vi được xem." />;
  const c = data.contracts.find((r) => r.id === selected);
  const contractMap = new Map(data.contracts.map((r) => [r.id, r]));
  const list = data.items.filter((t) => {
    const r = contractMap.get(t.contract_id);
    return (
      (!selected || selected === t.contract_id) &&
      (!filter || t.kind === filter) &&
      (!status || t.status === status) &&
      (!day || iso(day) === t.day) &&
      [r?.name, r?.customer, t.id, t.bank_ref, t.note].join(' ').toLowerCase().includes(query.trim().toLowerCase())
    );
  });
  const open = (mode: string, t?: Entry) => {
    setItem(t);
    setSheet(mode);
    warn('');
    setFields({
      effective: today(),
      paidDay: today(),
      paidTime: new Date(Date.now() + 7 * 3600000).toISOString().slice(11, 16),
      requestId: uuid(),
      principal: mode === 'close' ? String(c?.remaining) : '',
    });
  };
  const target = item ? contractMap.get(item.contract_id) : c;
  const field = (k: string, v: string) => setFields((old) => ({ ...old, [k]: v }));
  const input = (k: string, label: string, numeric = false) => (
    <Field
      label={label}
      value={fields[k] ?? ''}
      keyboardType={numeric ? 'number-pad' : 'default'}
      onChangeText={(v) => {
        if (!numeric || /^\d*$/.test(v)) field(k, v);
      }}
    />
  );
  const create = sheet in kinds;
  const send = async (draft = false) => {
    if (!target || busy) return;
    let path = '/transactions/' + target.id;
    let payload: object;
    if (create) {
      const amounts = {
        principal: Number(fields.principal || 0),
        interest: Number(fields.interest || 0),
        fee: Number(fields.fee || 0),
        tax: Number(fields.tax || 0),
      };
      if (sheet !== 'reverse' && amounts.principal + amounts.interest <= amounts.fee + amounts.tax)
        return warn('Số thực chi phải lớn hơn 0.');
      payload = {
        ...amounts,
        requestId: fields.requestId,
        kind: sheet,
        note: fields.note,
        period: fields.period,
        effective: iso(fields.effective),
        reversalOf: item?.id,
        draft,
      };
    } else if (sheet === 'access') {
      if (!fields.userId || !fields.role) return warn('Chọn tài khoản và quyền.');
      path += '/access';
      payload = { userId: fields.userId, role: fields.role };
    } else {
      const paidAt = sheet === 'settle' ? iso(fields.paidDay) + 'T' + fields.paidTime + ':00+07:00' : undefined;
      path += '/' + item?.id;
      payload = { action: sheet, paidAt, reason: fields.reason, bankRef: fields.bankRef, evidence: fields.evidence };
    }
    setBusy(true);
    warn('');
    try {
      await api('POST', path, payload);
      setSheet('');
      await load();
    } catch (e) {
      warn(message(e));
    } finally {
      setBusy(false);
    }
  };
  const permitted = (t: Entry, r: Contract) => {
    const own = t.maker === uid;
    const a: (keyof typeof actions)[] = [];
    if (own && r.make && t.status === 'draft') a.push('submit');
    if (own && r.make && ['draft', 'submitted'].includes(t.status)) a.push('cancel');
    if (!own && r.approve && t.status === 'submitted') a.push('approve', 'reject');
    if (!own && r.approve && t.status === 'approved') a.push('cancel');
    if (!own && t.approver !== uid && r.settle && ['approved', 'uncertain'].includes(t.status)) {
      a.push('settle');
      if (t.status === 'approved') a.push('uncertain');
      else a.push('failed');
    }
    return a;
  };
  const title =
    sheet === 'detail'
      ? 'Chi tiết giao dịch'
      : sheet === 'access'
        ? 'Phân quyền giao dịch'
        : { ...actions, ...kinds }[sheet as keyof typeof actions];
  return (
    <View style={{ gap: 12, paddingVertical: 12 }}>
      {!contractId && (
        <>
          <T w={600}>Hợp đồng</T>
          <SearchableDropdown
            value={selected}
            clearable
            options={data.contracts.map((r) => ({
              value: r.id,
              label: r.name + (r.customer ? ' · ' + r.customer : ''),
            }))}
            placeholder="Tất cả hợp đồng"
            searchPlaceholder="Tìm hợp đồng, khách hàng"
            onChange={select}
          />
          {!c && (
            <T size={12} color={C.sub}>
              Chọn hợp đồng để xem số dư và lập giao dịch.
            </T>
          )}
        </>
      )}
      {c && (
        <View style={{ gap: 10 }}>
          <View style={{ backgroundColor: C.accentSoft, padding: 14, borderRadius: 18, gap: 8 }}>
            <T w={600} size={13}>
              {c.name} · {c.closing === 'settled' ? 'Đã tất toán' : c.closing ? 'Đang tất toán' : c.status}
            </T>
            {!!c.customer && <T size={13}>{c.customer}</T>}
            <T size={12} color={C.sub}>
              Gốc có thể rút
            </T>
            <T size={22} color={C.accentInk} w={700} adjustsFontSizeToFit numberOfLines={1}>
              {money(c.available)}
            </T>
            <Line name="Vốn ban đầu" value={money(c.amount)} />
            <Line name="Dư gốc" value={money(c.remaining)} />
            <Line name="Gốc đang giữ" value={money(c.held)} />
            <Line name="Lãi đã trả trước thuế" value={money(c.paid)} />
          </View>
          {c.make && !c.closing && ['Đang hiệu lực', 'Đáo hạn'].includes(c.status) && c.amount > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {(['withdraw', 'interest', 'close'] as const).map((k) => (
                <Button
                  key={k}
                  label={kinds[k]}
                  style={{ minWidth: k === 'interest' ? 148 : 105 }}
                  variant={k === 'withdraw' ? 'primary' : 'secondary'}
                  onPress={() => open(k)}
                />
              ))}
            </View>
          )}
          {isAdmin && <Action label="Phân quyền giao dịch" onPress={() => open('access')} />}
        </View>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        <T w={700} style={{ flexShrink: 1 }}>
          Lịch sử ({list.length})
        </T>
        <Pressable accessibilityRole="button" style={{ paddingVertical: 10 }} onPress={() => toggle(!filters)}>
          <T w={600} color={C.accentInk}>
            {filters ? 'Ẩn lọc' : 'Bộ lọc'}
          </T>
        </Pressable>
        <Pressable accessibilityRole="button" style={{ paddingVertical: 10 }} onPress={load}>
          <T color={C.accentInk} w={600}>
            Tải lại
          </T>
        </Pressable>
      </View>
      {filters && (
        <>
          <SearchBox value={query} onChangeText={setQuery} placeholder="Khách hàng, hợp đồng, mã đối soát" />
          <SearchableDropdown
            clearable
            options={options(kinds)}
            value={filter}
            onChange={setFilter}
            placeholder="Loại giao dịch"
            searchPlaceholder="Tìm loại"
          />
          <SearchableDropdown
            clearable
            options={options(states)}
            value={status}
            onChange={setStatus}
            placeholder="Trạng thái"
            searchPlaceholder="Tìm trạng thái"
          />
          <CalendarDateField value={day} onChangeText={setDay} placeholder="Ngày hiệu lực" />
          <Action
            label="Xóa bộ lọc"
            onPress={() => {
              setQuery('');
              setFilter('');
              setStatus('');
              setDay('');
            }}
          />
        </>
      )}
      {!list.length && <Empty text="Chưa có giao dịch phù hợp." />}
      {list.map((t) => (
        <Card key={t.id} onPress={() => open('detail', t)} style={{ gap: 6 }}>
          <Line name={date(t.day)} value={t.reversed ? 'Đã đảo' : states[t.status]} />
          <T w={700}>
            {kinds[t.kind]} · {money(net(t))}
          </T>
          {!contractId && <T size={13}>{contractMap.get(t.contract_id)?.name}</T>}
          <T size={12} color={C.sub}>
            {t.creator} · {t.bank_ref || t.id}
          </T>
        </Card>
      ))}
      <BottomSheet
        visible={!!sheet}
        onClose={() => {
          if (!busy) setSheet('');
        }}
        maxHeight="92%"
        padding={16}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T size={18} w={700} style={{ flex: 1 }}>
            {title}
          </T>
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => setSheet('')} style={{ padding: 10 }}>
            <T>Đóng</T>
          </Pressable>
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={{ flexShrink: 1 }}
          contentContainerStyle={{ gap: 12, paddingVertical: 10 }}
        >
          <T w={600}>{target?.name}</T>
          {sheet === 'access' && (
            <>
              <T size={13}>
                Quyền bổ sung chỉ áp dụng cho giao dịch trên hợp đồng này. Gỡ quyền vẫn giữ quyền theo hồ sơ gốc.
              </T>
              {data.roles
                .filter((g) => g.contract_id === selected)
                .map((g) => (
                  <Line
                    key={g.user_id}
                    name={users.find((u) => u.id === g.user_id)?.name ?? g.user_id}
                    value={roles[g.role]}
                  />
                ))}
              <SearchableDropdown
                value={fields.userId || ''}
                onChange={(v) => field('userId', v)}
                placeholder="Chọn tài khoản"
                searchPlaceholder="Tìm tài khoản"
                options={users.map((u) => ({ value: u.id, label: u.name + ' · ' + u.username }))}
              />
              <SearchableDropdown
                value={fields.role || ''}
                onChange={(v) => field('role', v)}
                placeholder="Chọn quyền"
                searchPlaceholder="Tìm quyền"
                options={options(roles)}
              />
            </>
          )}
          {item && target && (
            <>
              <Line name="Mã giao dịch" value={item.id} />
              <Line name={kinds[item.kind]} value={item.reversed ? 'Đã đảo' : states[item.status]} />
              <Line name="Ngày hiệu lực" value={date(item.day)} />
              <Line name="Gốc" value={money(item.principal)} />
              <Line name={'Lãi ' + item.period} value={money(item.interest)} />
              <Line name="Thuế" value={money(item.tax)} />
              <Line name="Phí" value={money(item.fee)} />
              <Line
                name={item.kind === 'reverse' ? 'Hoàn lại' : item.status === 'settled' ? 'Thực chi' : 'Dự kiến chi'}
                value={money(net(item))}
              />
              <Line name="Người lập" value={item.creator} />
              <Line name="Ngày yêu cầu" value={new Date(item.created_at).toLocaleDateString('vi-VN')} />
              {!!item.reviewer && <Line name="Duyệt" value={item.reviewer} />}
              {!!item.cashier && <Line name="Đối soát" value={item.cashier} />}
              {!!item.paid_at && (
                <Line
                  name="Thời điểm thực hiện"
                  value={new Date(item.paid_at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
                />
              )}
              {!!item.settled_at && (
                <Line name="Thời điểm đối soát" value={new Date(item.settled_at).toLocaleString('vi-VN')} />
              )}
              {!!item.bank_ref && <Line name="Mã ngân hàng" value={item.bank_ref} />}
              {!!item.evidence && <Line name="Chứng từ" value={item.evidence} />}
              {!!item.reversal_of && <Line name="Đảo chứng từ" value={item.reversal_of} />}
              {!!item.note && <T size={13}>{item.note}</T>}
              {!!item.reason && <T size={13}>{item.reason}</T>}
              {sheet === 'detail' && (
                <>
                  {permitted(item, target).map((a) => (
                    <Action key={a} label={actions[a]} onPress={() => open(a, item)} />
                  ))}
                  {target.make &&
                    (!target.closing || item.kind === 'close') &&
                    item.status === 'settled' &&
                    !item.reversed &&
                    item.kind !== 'reverse' &&
                    !data.items.some(
                      (r) => r.reversal_of === item.id && !['cancelled', 'rejected'].includes(r.status),
                    ) && <Action label="Đảo giao dịch" onPress={() => open('reverse', item)} />}
                </>
              )}
            </>
          )}
          {create && (
            <>
              <T size={13}>Ngày hiệu lực</T>
              <CalendarDateField value={fields.effective} onChangeText={(v) => field('effective', v)} />
              {sheet === 'withdraw' && input('principal', 'Gốc rút (VND)', true)}
              {sheet === 'close' && <Line name="Tất toán toàn bộ gốc" value={money(Number(fields.principal))} />}
              {['interest', 'close'].includes(sheet) && (
                <>
                  {input('interest', 'Lãi trước thuế (VND)', true)}
                  {input('period', 'Kỳ lãi (YYYY-MM)')}
                  {input('tax', 'Thuế khấu trừ (VND)', true)}
                </>
              )}
              {sheet !== 'reverse' && (
                <>
                  {input('fee', 'Phí (VND)', true)}
                  <Line
                    name="Thực chi"
                    value={money(
                      Number(fields.principal || 0) +
                        Number(fields.interest || 0) -
                        Number(fields.tax || 0) -
                        Number(fields.fee || 0),
                    )}
                  />
                </>
              )}
              {input('note', sheet === 'reverse' ? 'Lý do đảo *' : 'Ghi chú')}
            </>
          )}
          {sheet === 'settle' && (
            <>
              <T size={13}>Ngày thực chi / hoàn tiền *</T>
              <CalendarDateField value={fields.paidDay} onChangeText={(v) => field('paidDay', v)} />
              {input('paidTime', 'Giờ thực hiện (HH:mm, giờ Việt Nam) *')}
              {input('bankRef', 'Mã ngân hàng *')}
              {input('evidence', 'Mã hoặc đường dẫn chứng từ *')}
            </>
          )}
          {sheet === 'failed' && input('evidence', 'Chứng từ xác nhận chưa chi *')}
          {['reject', 'cancel', 'uncertain', 'failed'].includes(sheet) && input('reason', 'Lý do *')}
          {!!warning && <T color={C.red}>{warning}</T>}
          {busy ? (
            <T>Đang lưu…</T>
          ) : (
            sheet !== 'detail' && (
              <>
                <Action
                  primary
                  label={create ? 'Gửi duyệt' : sheet === 'access' ? 'Lưu quyền' : 'Xác nhận'}
                  onPress={() => send()}
                />
                {create && <Action label="Lưu nháp" onPress={() => send(true)} />}
              </>
            )
          )}
        </ScrollView>
      </BottomSheet>
    </View>
  );
}
