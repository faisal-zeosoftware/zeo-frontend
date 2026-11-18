import { DesignerAdapter } from './field-types';
import { ZApi } from './z-api';

/**
 * v1.70.7 – the Document Center's form designers:
 *  - fields of every document / of every folder (ZeoDocs DocField, zeo-apps/dms/fields/<scope>/);
 *  - a category's own fields (kept in the category; saved with the category).
 * Server shape: {id, key, label, field_type, options, required, section, order, help_text, placeholder, default, hidden, read_only, rules}.
 */
const P = 'zeo-apps/dms/';

export function dmsToDesign(f: any): any {
  return { ...f, name: f.key, active: !f.hidden, rules: { ...(f.rules || {}) }, default: f.default ?? '' };
}

function toServer(f: any): any {
  return { key: f.key || f.name || undefined, label: String(f.label || '').trim(), field_type: f.field_type || 'text', options: (f.options || []).filter((o: string) => o),
    required: !!f.required, section: f.section || '', order: f.order ?? 0, help_text: f.help_text || '', placeholder: f.placeholder || '',
    default: f.default ?? '', hidden: f.active === false, read_only: !!f.read_only, rules: f.rules || {} };
}

const msg = (e: any) => { throw { error: { detail: e?.error?.detail || e?.error?.problems?.label || 'Not saved.' } }; };

export function dmsFieldAdapter(api: ZApi, scope: 'document' | 'folder'): DesignerAdapter {
  return {
    title: scope === 'document' ? 'Fields of every document' : 'Folder fields',
    subtitle: scope === 'document'
      ? 'Shown on every document of the Document Center, whatever its category – upload form, document window, search and the Excel export'
      : 'Shown on every folder of the Document Center – the folder’s details',
    rich: false, allTypes: true, flags: true,
    load: async () => ((await api.get(P + `fields/${scope}/`)) as any[] || []).map(dmsToDesign),
    add: (f) => api.post(P + `fields/${scope}/`, toServer(f)).catch(msg),
    save: (f) => api.patch(P + `fields/${scope}/${f.id}/`, toServer(f)).catch(msg),
    remove: (f) => api.del(P + `fields/${scope}/${f.id}/`).catch(msg),
    reorder: (fields) => api.post(P + `fields/${scope}/order/`, { ids: fields.map(f => f.id) }).catch(msg),
  };
}

/** a category's own fields, edited in the category window (`holder.fields`) and saved with the category */
export function dmsCategoryAdapter(holder: { fields: any[]; name?: string }): DesignerAdapter {
  let seq = 0;
  const tag = (f: any) => (f._id ??= 'c' + (++seq));
  return {
    title: `Fields of the category${holder.name ? ' ' + holder.name : ''}`,
    subtitle: 'Only on documents of this category – saved when you save the category',
    rich: false, allTypes: true, flags: true,
    load: async () => (holder.fields || []).map(f => ({ ...dmsToDesign(f), id: tag(f) })).sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0)),
    add: async (f) => {
      const lab = String(f.label || '').trim().toLowerCase();
      if ((holder.fields || []).some(x => String(x.label).trim().toLowerCase() === lab)) { throw { error: { detail: 'A field with this label is there already.' } }; }
      holder.fields = [...(holder.fields || []), { ...toServer(f), key: undefined, order: ((holder.fields || []).length + 1) * 10 }];
    },
    save: async (f) => { holder.fields = (holder.fields || []).map(x => x._id === f.id ? { ...toServer(f), key: x.key, _id: x._id } : x); },
    remove: async (f) => { holder.fields = (holder.fields || []).filter(x => x._id !== f.id); },
    reorder: async (fields) => {
      const order = new Map(fields.map((f, i) => [f.id, (i + 1) * 10]));
      holder.fields = (holder.fields || []).map(x => ({ ...x, order: order.get(x._id) ?? x.order })).sort((a, b) => a.order - b.order);
    },
  };
}
