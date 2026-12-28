import { useFocusEffect } from 'expo-router';
import { useState, useCallback, useRef } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { API_ENABLED, api } from '../api/client';
import { useStore } from '../data/store';
import { C } from '../theme';
import { BottomSheet, Button, Card, Empty, SearchBox, T } from './ui';
import { CalendarDateField, SearchableDropdown } from './FieldControls';

const kinds = { withdraw: 'Rút vốn', interest: 'Thanh toán lãi', close: 'Tất toán', reverse: 'Đảo giao dịch' };
const states = {
  completed: 'Thành công',
  pending: 'Đang xử lý',
  failed: 'Không thành công',
  cancelled: 'Đã hủy',
  reversed: 'Đã hoàn',
};
const roles = { read: 'Chỉ xem', none: 'Gỡ quyền bổ sung' };
type Contract = { id: string; name: string; customer?: string; status: string; amount: number | null };
type Entry = {
  source: string;
  id: string;
  contract_id: string;
  kind: keyof typeof kinds;
  status: keyof typeof states;
  principal: string;
  interest: string;
  tax: string;
  fee: string;
  net: string;
  balance: string | null;
  period?: string;
  day: string;
  occurred_at: string;
  source_updated_at: string;
  received_at: string;
  bank_ref?: string;
  note?: string;
};
type Ledger = {
  contracts: Contract[];
  items: Entry[];
  roles: { contract_id: string; user_id: string; role: keyof typeof roles }[];
};
const options = (obj: Record<string, string>) => Object.entries(obj).map(([value, label]) => ({ value, label }));
const money = (v: number | string | null) =>
  v == null ? 'Chưa có dữ liệu' : String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' ₫';
const time = (v: string) => new Date(v).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
const source = (t: Entry) => (t.source === 'demo' ? 'Dữ liệu mẫu' : t.source);

const date = (v: string) => v.split('-').reverse().join('/');
const iso = (v: string) => v.split('/').reverse().join('-');
const message = (err: unknown) => (err instanceof Error ? err.message : 'Không tải được giao dịch.');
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
  if (!API_ENABLED) return <Empty text="Kết nối backend để tra cứu giao dịch." />;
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
  const latest = data.items.find((t) => t.contract_id === selected);
  const open = (mode: 'detail' | 'access', t?: Entry) => {
    setItem(t);
    setSheet(mode);
    warn('');
    setFields({});
  };
  const target = item ? contractMap.get(item.contract_id) : c;
  const field = (k: string, v: string) => setFields((old) => ({ ...old, [k]: v }));
  const saveAccess = async () => {
    if (!c || busy || !isAdmin) return;
    if (!fields.userId || !fields.role) return warn('Chọn tài khoản và quyền.');
    setBusy(true);
    try {
      await api('POST', '/transactions/' + encodeURIComponent(c.id) + '/access', fields);
      setSheet('');
      await load();
    } catch (e) {
      warn(message(e));
    } finally {
      setBusy(false);
    }
  };
  const title = sheet === 'access' ? 'Quyền xem giao dịch' : 'Chi tiết giao dịch';
  return (
    <View style={{ gap: 12, paddingVertical: 12 }}>
      <T size={12} color={C.sub}>
        Chỉ tra cứu ·{' '}
        {data.items.some((t) => t.source === 'demo')
          ? 'Đang hiển thị dữ liệu mẫu.'
          : 'Giao dịch được xử lý trên hệ thống nguồn.'}
      </T>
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
              Chọn hợp đồng để tra cứu lịch sử và số dư do nguồn cung cấp.
            </T>
          )}
        </>
      )}
      {c && (
        <View style={{ gap: 10 }}>
          <View style={{ backgroundColor: C.accentSoft, padding: 14, borderRadius: 18, gap: 8 }}>
            <T w={600} size={13}>
              {c.name} · {c.status}
            </T>
            {!!c.customer && <T size={13}>{c.customer}</T>}
            <Line name="Vốn ban đầu" value={money(c.amount)} />
            {latest && (
              <>
                <T size={12} color={C.sub}>
                  Dư gốc tại lần ghi nhận gần nhất
                </T>
                <T size={22} color={C.accentInk} w={700} adjustsFontSizeToFit numberOfLines={1}>
                  {money(latest.balance)}
                </T>
                <T size={12}>
                  {source(latest)} · {time(latest.occurred_at)}
                </T>
              </>
            )}
          </View>
          {isAdmin && <Action label="Quyền xem giao dịch" onPress={() => open('access')} />}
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
          <SearchBox value={query} onChangeText={setQuery} placeholder="Khách hàng, hợp đồng, mã giao dịch" />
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
        <Card key={t.source + t.id} onPress={() => open('detail', t)} style={{ gap: 6 }}>
          <Line name={date(t.day)} value={states[t.status]} />
          <T w={700}>
            {kinds[t.kind]} ·{' '}
            {t.status === 'completed' ? money(t.net) : money(t.kind === 'interest' ? t.interest : t.principal)}
          </T>
          {!contractId && <T size={13}>{contractMap.get(t.contract_id)?.name}</T>}
          <T size={12} color={C.sub}>
            {source(t)} · {t.id}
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
              <Line name="Nguồn" value={source(item)} />
              <Line name="Mã giao dịch" value={item.id} />
              <Line name={kinds[item.kind]} value={states[item.status]} />
              <Line name="Phát sinh" value={time(item.occurred_at)} />
              <Line name="Cập nhật tại nguồn" value={time(item.source_updated_at)} />
              <Line name="CRM ghi nhận" value={time(item.received_at)} />
              <Line name="Gốc" value={money(item.principal)} />
              <Line name={'Lãi ' + (item.period ?? '')} value={money(item.interest)} />
              <Line name="Thuế" value={money(item.tax)} />
              <Line name="Phí" value={money(item.fee)} />
              <Line name="Thực chi" value={money(item.net)} />
              <Line name="Dư gốc tại thời điểm này" value={money(item.balance)} />
              {!!item.bank_ref && <Line name="Mã ngân hàng" value={item.bank_ref} />}
              {!!item.note && <T size={13}>{item.note}</T>}
            </>
          )}
          {!!warning && <T color={C.red}>{warning}</T>}
          {sheet === 'access' && isAdmin && (
            <Action primary label={busy ? 'Đang lưu…' : 'Lưu quyền'} onPress={saveAccess} />
          )}
        </ScrollView>
      </BottomSheet>
    </View>
  );
}
