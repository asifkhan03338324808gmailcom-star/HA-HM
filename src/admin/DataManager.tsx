import { useMemo, useState, type FormEvent } from 'react';
import { Download, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { adminCreateDoc, adminDeleteDoc, adminUpdateDoc } from '../services/firestoreService';
import { exportToCsv, generateDocId } from '../utils/format';
import { useLanguage } from '../context/LanguageContext';

export interface FieldConfig {
  name: string;
  label: string;
  type: 'text' | 'number' | 'textarea' | 'select' | 'date' | 'checkbox';
  required?: boolean;
  defaultValue?: string | number | boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
}

export interface ColumnConfig<T> {
  key: keyof T | string;
  label: string;
  align?: 'left' | 'right';
  render?: (item: T) => React.ReactNode;
}

interface DataManagerProps<T extends { id: string }> {
  title: string;
  collectionName: string;
  idPrefix: string;
  items: T[];
  fields: FieldConfig[];
  columns: ColumnConfig<T>[];
  hasUpdatedAt?: boolean;
  onRefresh: () => Promise<void>;
  computePayload?: (raw: Record<string, unknown>) => Record<string, unknown>;
  extraActions?: (item: T) => React.ReactNode;
}

export function DataManager<T extends { id: string }>({
  title,
  collectionName,
  idPrefix,
  items,
  fields,
  columns,
  hasUpdatedAt = true,
  onRefresh,
  computePayload,
  extraActions,
}: DataManagerProps<T>) {
  const { t, dir } = useLanguage();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [formState, setFormState] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => JSON.stringify(item).toLowerCase().includes(q));
  }, [items, search]);

  const openCreate = () => {
    const initial: Record<string, unknown> = {};
    fields.forEach((f) => {
      if (f.defaultValue !== undefined) initial[f.name] = f.defaultValue;
      else if (f.type === 'number') initial[f.name] = 0;
      else if (f.type === 'checkbox') initial[f.name] = true;
      else if (f.type === 'select' && f.options?.length) initial[f.name] = f.options[0].value;
      else initial[f.name] = '';
    });
    setEditing(null);
    setFormState(initial);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (item: T) => {
    const initial: Record<string, unknown> = {};
    fields.forEach((f) => {
      const val = (item as Record<string, unknown>)[f.name];
      if (val !== undefined && val !== null) initial[f.name] = val;
      else if (f.type === 'number') initial[f.name] = 0;
      else if (f.type === 'checkbox') initial[f.name] = false;
      else initial[f.name] = '';
    });
    setEditing(item);
    setFormState(initial);
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const base: Record<string, unknown> = {};
      fields.forEach((f) => {
        const val = formState[f.name];
        if (f.type === 'number') {
          base[f.name] = Number(val || 0);
        } else if (f.type === 'checkbox') {
          base[f.name] = Boolean(val);
        } else {
          const s = String(val ?? '').trim();
          if (s.length > 0 || f.required) base[f.name] = s;
        }
      });

      const payload = computePayload ? computePayload(base) : base;

      if (editing) {
        await adminUpdateDoc(collectionName, editing.id, payload, hasUpdatedAt);
      } else {
        await adminCreateDoc(collectionName, generateDocId(idPrefix), payload, hasUpdatedAt);
      }
      await onRefresh();
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t.common.confirmDelete)) return;
    try {
      await adminDeleteDoc(collectionName, id);
      await onRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleExport = () => {
    const headers = columns.map((c) => c.label);
    const rows = filtered.map((item) =>
      columns.map((c) => {
        const v = (item as Record<string, unknown>)[String(c.key)];
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return v;
        return '';
      }),
    );
    exportToCsv(`${collectionName}.csv`, headers, rows);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-[#0C2E20]">{title}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-[#6B7A72] absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.search}
              className="w-full ps-9 pe-3 py-1.5 text-sm bg-white border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
            />
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-[#2A3F34] border border-[#DCD4C2] rounded-md hover:border-[#115E3F] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#0C2E20] text-white rounded-md hover:bg-[#115E3F] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.common.add}</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#E3DDD0] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F7F5EF] border-b border-[#E3DDD0] text-xs text-[#43564C]">
              <tr>
                {columns.map((col) => (
                  <th
                    key={String(col.key)}
                    className={`px-4 py-2.5 font-semibold whitespace-nowrap ${
                      col.align === 'right' ? 'text-end' : 'text-start'
                    }`}
                  >
                    {col.label}
                  </th>
                ))}
                <th className="px-4 py-2.5 font-semibold text-end whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE3]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 1} className="px-4 py-10 text-center text-sm text-[#6B7A72]">
                    {t.common.empty}
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FCFBF7]">
                    {columns.map((col) => (
                      <td
                        key={String(col.key)}
                        className={`px-4 py-2.5 whitespace-nowrap ${
                          col.align === 'right' ? 'text-end tabular-nums font-mono' : 'text-start'
                        }`}
                      >
                        {col.render
                          ? col.render(item)
                          : String((item as Record<string, unknown>)[String(col.key)] ?? '—')}
                      </td>
                    ))}
                    <td className="px-4 py-2.5 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {extraActions ? extraActions(item) : null}
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="p-1.5 text-[#115E3F] hover:bg-[#EAF3EE] rounded cursor-pointer"
                          aria-label={t.common.edit}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id)}
                          className="p-1.5 text-[#9E2A2B] hover:bg-[#FBEAEA] rounded cursor-pointer"
                          aria-label={t.common.delete}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" dir={dir}>
          <div className="max-w-lg w-full max-h-[90vh] overflow-y-auto bg-[#FCFBF7] border border-[#DCD4C2] rounded-xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E3DDD0] pb-3 mb-4">
              <h3 className="text-base font-semibold text-[#0C2E20]">
                {editing ? `${t.common.edit}: ${title}` : `${t.common.add}: ${title}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded hover:bg-[#EDE8DC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              {fields.map((f) => (
                <div key={f.name}>
                  {f.type === 'checkbox' ? (
                    <label className="inline-flex items-center gap-2 text-sm text-[#2A3F34] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formState[f.name])}
                        onChange={(e) => setFormState((prev) => ({ ...prev, [f.name]: e.target.checked }))}
                        className="accent-[#115E3F]"
                      />
                      <span>{f.label}</span>
                    </label>
                  ) : (
                    <>
                      <label className="block text-xs font-medium text-[#2A3F34] mb-1">
                        {f.label} {f.required ? '*' : ''}
                      </label>
                      {f.type === 'textarea' ? (
                        <textarea
                          rows={3}
                          required={f.required}
                          value={String(formState[f.name] ?? '')}
                          onChange={(e) => setFormState((prev) => ({ ...prev, [f.name]: e.target.value }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
                        />
                      ) : f.type === 'select' ? (
                        <select
                          required={f.required}
                          value={String(formState[f.name] ?? '')}
                          onChange={(e) => setFormState((prev) => ({ ...prev, [f.name]: e.target.value }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
                        >
                          {(f.options || []).map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={f.type}
                          step={f.type === 'number' ? 'any' : undefined}
                          required={f.required}
                          placeholder={f.placeholder}
                          value={String(formState[f.name] ?? '')}
                          onChange={(e) => setFormState((prev) => ({ ...prev, [f.name]: e.target.value }))}
                          className="w-full px-3 py-2 text-sm bg-white border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
                        />
                      )}
                    </>
                  )}
                </div>
              ))}

              {error ? <p className="text-xs text-[#9E2A2B] bg-[#FBEAEA] p-2.5 rounded">{error}</p> : null}

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E3DDD0]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-[#395246] border border-[#DCD4C2] rounded-md hover:bg-[#EDE8DC] cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold bg-[#0C2E20] text-white rounded-md hover:bg-[#115E3F] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? t.common.loading : t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
