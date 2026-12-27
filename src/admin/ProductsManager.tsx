import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { PRODUCT_CATEGORIES, getCategoryLabel } from '../constants/company';
import {
  adminCreateDoc,
  adminDeleteDoc,
  adminUpdateDoc,
  uploadImageFile,
} from '../services/firestoreService';
import type { Product } from '../types/models';
import { formatPKR, generateDocId } from '../utils/format';
import { useLanguage } from '../context/LanguageContext';
import { SafeImage } from '../components/SafeImage';

export function ProductsManager({
  products,
  onRefresh,
}: {
  products: Product[];
  onRefresh: () => Promise<void>;
}) {
  const { lang, dir, t } = useLanguage();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    sku: '',
    nameEn: '',
    nameUr: '',
    category: 'agricultural-medicines',
    brand: '',
    descriptionEn: '',
    descriptionUr: '',
    purchasePrice: 0,
    sellingPrice: 0,
    discountPrice: 0,
    stock: 0,
    lowStockThreshold: 10,
    unit: 'unit',
    expiryDate: '',
    imageUrlsText: '',
    featured: false,
    available: true,
    published: true,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.category !== catFilter) return false;
      if (!q) return true;
      return (
        p.nameEn.toLowerCase().includes(q) ||
        p.nameUr.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
      );
    });
  }, [products, search, catFilter]);

  const openNew = () => {
    setEditing(null);
    setForm({
      sku: `PRD-${Math.floor(1000 + Math.random() * 9000)}`,
      nameEn: '',
      nameUr: '',
      category: 'agricultural-medicines',
      brand: '',
      descriptionEn: '',
      descriptionUr: '',
      purchasePrice: 0,
      sellingPrice: 0,
      discountPrice: 0,
      stock: 0,
      lowStockThreshold: 10,
      unit: 'unit',
      expiryDate: '',
      imageUrlsText: '',
      featured: false,
      available: true,
      published: true,
    });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      sku: p.sku,
      nameEn: p.nameEn,
      nameUr: p.nameUr,
      category: p.category,
      brand: p.brand,
      descriptionEn: p.descriptionEn || '',
      descriptionUr: p.descriptionUr || '',
      purchasePrice: p.purchasePrice,
      sellingPrice: p.sellingPrice,
      discountPrice: p.discountPrice || 0,
      stock: p.stock,
      lowStockThreshold: p.lowStockThreshold ?? 10,
      unit: p.unit || 'unit',
      expiryDate: p.expiryDate || '',
      imageUrlsText: (p.images || []).join('\n'),
      featured: Boolean(p.featured),
      available: Boolean(p.available),
      published: Boolean(p.published),
    });
    setError('');
    setModalOpen(true);
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    setError('');
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        const url = await uploadImageFile(file, 'products');
        urls.push(url);
      }
      setForm((prev) => ({
        ...prev,
        imageUrlsText: [prev.imageUrlsText.trim(), ...urls].filter(Boolean).join('\n'),
      }));
    } catch (err) {
      setError(
        err instanceof Error
          ? `Image upload error: ${err.message}. You can also paste an image URL.`
          : 'Upload failed. Ensure Firebase Storage rules are enabled.',
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const images = form.imageUrlsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 8);

      const payload: Record<string, unknown> = {
        sku: form.sku.trim(),
        nameEn: form.nameEn.trim(),
        nameUr: form.nameUr.trim(),
        category: form.category,
        brand: form.brand.trim(),
        descriptionEn: form.descriptionEn.trim() || undefined,
        descriptionUr: form.descriptionUr.trim() || undefined,
        purchasePrice: Math.max(0, Number(form.purchasePrice || 0)),
        sellingPrice: Math.max(0, Number(form.sellingPrice || 0)),
        discountPrice: Number(form.discountPrice) > 0 ? Number(form.discountPrice) : undefined,
        stock: Math.max(0, Number(form.stock || 0)),
        lowStockThreshold: Math.max(0, Number(form.lowStockThreshold || 0)),
        unit: form.unit.trim() || undefined,
        expiryDate: form.expiryDate.trim() || undefined,
        images: images.length > 0 ? images : undefined,
        featured: Boolean(form.featured),
        available: Boolean(form.available),
        published: Boolean(form.published),
      };

      if (editing) {
        await adminUpdateDoc('products', editing.id, payload, true);
      } else {
        await adminCreateDoc('products', generateDocId('prod'), payload, true);
      }
      await onRefresh();
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t.common.confirmDelete)) return;
    await adminDeleteDoc('products', id);
    await onRefresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-[#0C2E20]">
          {lang === 'ur' ? 'پروڈکٹ مینجمنٹ' : 'Products Management'}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-[#6B7A72] absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.search}
              className="w-full ps-9 pe-3 py-1.5 text-sm bg-white border border-[#DCD4C2] rounded-md"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-1.5 text-sm bg-white border border-[#DCD4C2] rounded-md"
          >
            <option value="all">{t.store.allCategories}</option>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {lang === 'ur' ? c.nameUr : c.nameEn}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={openNew}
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
                <th className="px-4 py-2.5 text-start">Product</th>
                <th className="px-4 py-2.5 text-start">SKU</th>
                <th className="px-4 py-2.5 text-start">Category</th>
                <th className="px-4 py-2.5 text-end">Cost</th>
                <th className="px-4 py-2.5 text-end">Price</th>
                <th className="px-4 py-2.5 text-end">Stock</th>
                <th className="px-4 py-2.5 text-start">Visibility</th>
                <th className="px-4 py-2.5 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE3]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#6B7A72]">
                    {t.common.empty}
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const low = p.stock <= (p.lowStockThreshold ?? 10);
                  return (
                    <tr key={p.id} className="hover:bg-[#FCFBF7]">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded overflow-hidden bg-[#EDE8DC] shrink-0">
                            <SafeImage src={p.images?.[0]} alt={p.nameEn} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-[#0C2E20] truncate max-w-[200px]">
                              {lang === 'ur' ? p.nameUr : p.nameEn}
                            </p>
                            <p className="text-xs text-[#6B7A72] truncate">{p.brand}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs">{p.sku}</td>
                      <td className="px-4 py-2.5 text-xs">{getCategoryLabel(p.category, lang)}</td>
                      <td className="px-4 py-2.5 text-end font-mono tabular-nums text-xs">
                        {formatPKR(p.purchasePrice)}
                      </td>
                      <td className="px-4 py-2.5 text-end font-mono tabular-nums font-medium">
                        {formatPKR(p.discountPrice || p.sellingPrice)}
                      </td>
                      <td
                        className={`px-4 py-2.5 text-end font-mono tabular-nums font-semibold ${
                          low ? 'text-[#B45309]' : 'text-[#0C2E20]'
                        }`}
                      >
                        {p.stock}
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        {p.published ? 'Published' : 'Draft'}
                        {p.featured ? ' · Featured' : ''}
                      </td>
                      <td className="px-4 py-2.5 text-end whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="p-1.5 text-[#115E3F] hover:bg-[#EAF3EE] rounded cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(p.id)}
                          className="p-1.5 text-[#9E2A2B] hover:bg-[#FBEAEA] rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" dir={dir}>
          <div className="max-w-2xl w-full max-h-[90vh] overflow-y-auto bg-[#FCFBF7] border border-[#DCD4C2] rounded-xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E3DDD0] pb-3 mb-4">
              <h3 className="text-base font-semibold text-[#0C2E20]">
                {editing ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded hover:bg-[#EDE8DC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium mb-1">Product Name (English) *</label>
                <input
                  required
                  value={form.nameEn}
                  onChange={(e) => setForm((f) => ({ ...f, nameEn: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCD4C2] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">پروڈکٹ کا نام (اردو) *</label>
                <input
                  required
                  dir="rtl"
                  value={form.nameUr}
                  onChange={(e) => setForm((f) => ({ ...f, nameUr: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCD4C2] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">SKU / Product Code *</label>
                <input
                  required
                  value={form.sku}
                  onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#DCD4C2] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Brand / Company *</label>
                <input
                  required
                  value={form.brand}
                  onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCD4C2] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCD4C2] rounded-md"
                >
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.nameEn} / {c.nameUr}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Unit (e.g., 50 kg bag, 1 L)</label>
                <input
                  value={form.unit}
                  onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCD4C2] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Purchase Price (PKR) *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.purchasePrice}
                  onChange={(e) => setForm((f) => ({ ...f, purchasePrice: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#DCD4C2] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Selling Price (PKR) *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.sellingPrice}
                  onChange={(e) => setForm((f) => ({ ...f, sellingPrice: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#DCD4C2] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Discount Price (optional)</label>
                <input
                  type="number"
                  min={0}
                  value={form.discountPrice}
                  onChange={(e) => setForm((f) => ({ ...f, discountPrice: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#DCD4C2] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Available Stock *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.stock}
                  onChange={(e) => setForm((f) => ({ ...f, stock: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#DCD4C2] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Low Stock Alert Threshold</label>
                <input
                  type="number"
                  min={0}
                  value={form.lowStockThreshold}
                  onChange={(e) => setForm((f) => ({ ...f, lowStockThreshold: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#DCD4C2] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={form.expiryDate}
                  onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCD4C2] rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Description (English)</label>
                <textarea
                  rows={2}
                  value={form.descriptionEn}
                  onChange={(e) => setForm((f) => ({ ...f, descriptionEn: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCD4C2] rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">تفصیل (اردو)</label>
                <textarea
                  rows={2}
                  dir="rtl"
                  value={form.descriptionUr}
                  onChange={(e) => setForm((f) => ({ ...f, descriptionUr: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCD4C2] rounded-md"
                />
              </div>
              <div className="sm:col-span-2 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium">Product Images (one URL per line)</label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-[#115E3F] bg-[#EAF3EE] border border-[#B8D7C5] rounded cursor-pointer hover:bg-[#DCECE3]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <textarea
                  rows={2}
                  dir="ltr"
                  placeholder="https://... or upload using button above"
                  value={form.imageUrlsText}
                  onChange={(e) => setForm((f) => ({ ...f, imageUrlsText: e.target.value }))}
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#DCD4C2] rounded-md"
                />
              </div>

              <div className="sm:col-span-2 flex flex-wrap gap-5 pt-1 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.published}
                    onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
                    className="accent-[#115E3F]"
                  />
                  <span>Published on Store</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.available}
                    onChange={(e) => setForm((f) => ({ ...f, available: e.target.checked }))}
                    className="accent-[#115E3F]"
                  />
                  <span>Available</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                    className="accent-[#115E3F]"
                  />
                  <span>Featured</span>
                </label>
              </div>

              {error ? (
                <p className="sm:col-span-2 text-xs text-[#9E2A2B] bg-[#FBEAEA] p-2.5 rounded">
                  {error}
                </p>
              ) : null}

              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-[#E3DDD0]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium border border-[#DCD4C2] rounded-md cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold bg-[#0C2E20] text-white rounded-md hover:bg-[#115E3F] disabled:opacity-50 cursor-pointer"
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
