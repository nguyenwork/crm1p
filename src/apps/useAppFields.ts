// Một giao diện chung để cấu hình trường và layout cho cả app hệ thống lẫn app tùy chỉnh (Cài đặt → Quản lý app → Trường / Layout).
import { useStore } from '../data/store';
import { headerFieldIds, type CustomApp, type CustomField } from './custom';
import { APPS, type AppId } from './registry';
import { SYSTEM_FIELDS } from './systemFields';

/** Thứ tự id theo layout đã lưu: id còn tồn tại giữ nguyên chỗ, id mới (chưa có trong layout) nối vào cuối. */
export function orderedIds(all: CustomField[], layout: string[]) {
  const ids = all.map((x) => x.id);
  return [...layout.filter((id) => ids.includes(id)), ...ids.filter((id) => !layout.includes(id))];
}

export type AppFields = {
  found: boolean;
  isSystem: boolean;
  title: string;
  custom?: CustomApp;
  /** Trường cố định ở khung đầu (chỉ app tùy chỉnh). */
  pinned: CustomField[];
  /** Trường nằm trong khung trường, theo thứ tự layout. */
  movable: CustomField[];
  all: CustomField[];
  saveField: (field: CustomField) => void;
  removeField: (field: CustomField) => void;
  move: (id: string, dir: -1 | 1) => void;
};

export function useAppFields(key: string): AppFields {
  const { customApps, appConfigs, updateCustomApp, updateSystemAppConfig } = useStore();
  const custom = customApps.find((a) => a.id === key);
  const isSystem = key in APPS;
  const swap = (ids: string[], id: string, dir: -1 | 1) => {
    const i = ids.indexOf(id); const j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return ids;
    const next = [...ids]; [next[i], next[j]] = [next[j], next[i]];
    return next;
  };

  if (isSystem) {
    const cfg = appConfigs[key] ?? { extraFields: [], layout: [] };
    const all = [...SYSTEM_FIELDS[key as AppId], ...cfg.extraFields];
    const ids = orderedIds(all, cfg.layout);
    const movable = ids.map((id) => all.find((x) => x.id === id)!);
    return {
      found: true, isSystem: true, title: APPS[key as AppId].label, pinned: [], movable, all,
      saveField: (field) => updateSystemAppConfig(key, {
        extraFields: cfg.extraFields.some((x) => x.id === field.id) ? cfg.extraFields.map((x) => (x.id === field.id ? field : x)) : [...cfg.extraFields, field],
      }),
      removeField: (field) => updateSystemAppConfig(key, { extraFields: cfg.extraFields.filter((x) => x.id !== field.id), layout: ids.filter((x) => x !== field.id) }),
      move: (id, dir) => updateSystemAppConfig(key, { layout: swap(ids, id, dir) }),
    };
  }

  if (!custom) {
    return { found: false, isSystem: false, title: '', pinned: [], movable: [], all: [], saveField: () => {}, removeField: () => {}, move: () => {} };
  }
  const pinnedIds = headerFieldIds(custom.type);
  const pinned = pinnedIds.map((id) => custom.fields.find((x) => x.id === id)).filter(Boolean) as CustomField[];
  const movable = custom.fields.filter((x) => !pinnedIds.includes(x.id));
  return {
    found: true, isSystem: false, title: custom.name, custom, pinned, movable, all: custom.fields,
    saveField: (field) => updateCustomApp(custom.id, {
      fields: custom.fields.some((x) => x.id === field.id) ? custom.fields.map((x) => (x.id === field.id ? field : x)) : [...custom.fields, field],
    }),
    removeField: (field) => {
      const searchFieldIds = custom.searchFieldIds.filter((x) => x !== field.id);
      updateCustomApp(custom.id, {
        fields: custom.fields.filter((x) => x.id !== field.id),
        searchFieldIds: searchFieldIds.length ? searchFieldIds : ['name'],
        sortFieldId: custom.sortFieldId === field.id ? 'createdAt' : custom.sortFieldId,
      });
    },
    move: (id, dir) => {
      const order = swap(movable.map((x) => x.id), id, dir);
      const byId = new Map(custom.fields.map((x) => [x.id, x]));
      updateCustomApp(custom.id, { fields: [...pinned, ...order.map((x) => byId.get(x)!)] });
    },
  };
}
