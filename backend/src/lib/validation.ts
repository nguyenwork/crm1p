// Kiểm tra và chuẩn hóa giá trị trường theo kiểu dữ liệu (ngày dùng ISO YYYY-MM-DD).
import { z } from 'zod';
import type { Db } from '../db.js';
import { badRequest } from './errors.js';
import type { FieldRow } from './meta.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[0-9 +().-]{6,20}$/;
const ID = /^[A-Za-z0-9_-]{1,64}$/;
/** Mã bản ghi: 15 ký tự chữ thường + số do hệ thống sinh (mã cũ dạng uuid vẫn hợp lệ). */
export const isId = (s: string) => ID.test(s);
export const idSchema = z.string().regex(ID, 'Mã không hợp lệ.');

function isIsoDate(v: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

const isEmpty = (v: unknown) => v === null || v === undefined || (typeof v === 'string' && v.trim() === '');

/** Trả về giá trị đã chuẩn hóa, hoặc undefined nếu để trống. Ném 400 nếu sai. */
async function coerce(db: Db, f: FieldRow, v: unknown): Promise<string | number | undefined> {
  if (isEmpty(v)) return undefined;
  const bad = (m: string) => badRequest(`Trường "${f.label}" (${f.name}): ${m}`);
  switch (f.kind) {
    // Tệp đính kèm: hiện lưu tên tệp; việc tải tệp lên kho lưu trữ sẽ bổ sung sau.
    case 'text': case 'longtext': case 'file': {
      if (typeof v !== 'string') throw bad('phải là chuỗi.');
      const s = v.trim();
      if (s.length > (f.kind === 'longtext' ? 10000 : 500)) throw bad('quá dài.');
      return s;
    }
    case 'phone': if (typeof v !== 'string' || !PHONE.test(v.trim())) throw bad('số điện thoại không hợp lệ.'); return v.trim();
    case 'email': if (typeof v !== 'string' || !EMAIL.test(v.trim())) throw bad('email không hợp lệ.'); return v.trim().toLowerCase();
    case 'number': {
      const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
      if (!Number.isFinite(n)) throw bad('phải là số.');
      return n;
    }
    case 'date': if (typeof v !== 'string' || !isIsoDate(v)) throw bad('ngày phải có dạng YYYY-MM-DD.'); return v;
    case 'select': if (typeof v !== 'string' || !(f.options ?? []).includes(v)) throw bad(`giá trị phải thuộc: ${(f.options ?? []).join(', ')}.`); return v;
    case 'department': {
      if (typeof v !== 'string' || !isId(v) || !(await db.query('select 1 from departments where id = $1', [v])).rows.length) throw bad('bộ phận không tồn tại.');
      return v;
    }
    case 'user': {
      if (typeof v !== 'string' || !isId(v) || !(await db.query('select 1 from users where id = $1', [v])).rows.length) throw bad('người dùng không tồn tại.');
      return v;
    }
    default: throw bad('không thể gán trực tiếp.');
  }
}

/** Kiểm tra dữ liệu bản ghi theo danh sách trường. `partial` = cập nhật một phần (PATCH). */
export async function validateRecord(db: Db, fields: FieldRow[], input: Record<string, unknown>, partial: boolean) {
  const byName = new Map(fields.map((f) => [f.name, f]));
  const out: Record<string, string | number | null> = {};
  for (const key of Object.keys(input)) {
    const f = byName.get(key);
    if (!f) throw badRequest(`Trường "${key}" không tồn tại trong app.`);
    if (f.auto) throw badRequest(`Trường "${f.label}" (${key}) do hệ thống tự điền.`);
    if (f.kind === 'relation') throw badRequest(`Trường quan hệ "${key}" được cập nhật qua /links/${key}.`);
    const value = await coerce(db, f, input[key]);
    if (value === undefined) {
      if (f.required) throw badRequest(`Trường "${f.label}" (${key}) là bắt buộc.`);
      out[key] = null; // xóa giá trị
    } else out[key] = value;
  }
  if (!partial) {
    for (const f of fields) {
      if (f.required && !f.auto && f.kind !== 'relation' && (out[f.name] === undefined || out[f.name] === null)) throw badRequest(`Trường "${f.label}" (${f.name}) là bắt buộc.`);
    }
  }
  return out;
}
