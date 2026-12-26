import { expect, it } from 'vitest';
import { matchCustomer } from '../../src/data/chats';

const a = { id: 'a', phone: '0901 234 567', email: 'a@example.org' };
const b = { id: 'b', phone: '0901 234 568', email: 'b@example.org' };
it('chuẩn hóa +84 và email, không ghép nhầm số quốc tế', () => {
  expect(matchCustomer([a, b], { phone: '+84 901 234 567', email: '' })).toBe(a);
  expect(matchCustomer([a, b], { phone: '', email: ' B@example.org ' })).toBe(b);
  expect(matchCustomer([a, b], { phone: '+1 901 234 567', email: '' })).toBeUndefined();
});
it('từ chối kết quả trùng hoặc xung đột bất kể thứ tự', () => {
  for (const list of [
    [a, b],
    [b, a],
  ]) {
    expect(matchCustomer(list, { phone: a.phone, email: b.email })).toBeUndefined();
  }
  expect(matchCustomer([a, { ...b, phone: a.phone }], a)).toBeUndefined();
});
