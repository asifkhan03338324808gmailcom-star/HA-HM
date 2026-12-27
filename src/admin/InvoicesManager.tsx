import { useState, type FormEvent } from 'react';
import { Printer, Plus, Trash2 } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { COMPANY } from '../constants/company';
import { adminCreateDoc, adminDeleteDoc } from '../services/firestoreService';
import type { Invoice } from '../types/models';
import { formatPKR, generateDocId, todayISO } from '../utils/format';

export function InvoicesManager({
  invoices,
  onRefresh,
}: {
  invoices: Invoice[];
  onRefresh: () => Promise<void>;
}) {
  const [selected, setSelected] = useState<Invoice | null>(null);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    invoiceNumber: `INV-${Date.now().toString().slice(-5)}`,
    invoiceType: 'agriculture' as 'agriculture' | 'transport',
    partyName: '',
    partyPhone: '',
    partyAddress: '',
    invoiceDate: todayISO(),
    itemsSummary: '',
    subtotal: 0,
    discount: 0,
    paidAmount: 0,
    notes: '',
  });

  const totalAmount = Math.max(0, Number(form.subtotal || 0) - Number(form.discount || 0));
  const remainingBalance = totalAmount - Number(form.paidAmount || 0);

  const filtered = invoices.filter((i) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      i.invoiceNumber.toLowerCase().includes(q) ||
      i.partyName.toLowerCase().includes(q) ||
      i.itemsSummary.toLowerCase().includes(q)
    );
  });

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const id = generateDocId('inv');
      const payload = {
        invoiceNumber: form.invoiceNumber.trim(),
        invoiceType: form.invoiceType,
        partyName: form.partyName.trim(),
        partyPhone: form.partyPhone.trim() || undefined,
        partyAddress: form.partyAddress.trim() || undefined,
        invoiceDate: form.invoiceDate,
        subtotal: Number(form.subtotal || 0),
        discount: Number(form.discount || 0),
        totalAmount,
        paidAmount: Number(form.paidAmount || 0),
        remainingBalance,
        itemsSummary: form.itemsSummary.trim(),
        notes: form.notes.trim() || undefined,
      };
      await adminCreateDoc('invoices', id, payload, false);
      await onRefresh();
      setSelected({ id, ...payload });
      setForm({
        invoiceNumber: `INV-${Date.now().toString().slice(-5)}`,
        invoiceType: form.invoiceType,
        partyName: '',
        partyPhone: '',
        partyAddress: '',
        invoiceDate: todayISO(),
        itemsSummary: '',
        subtotal: 0,
        discount: 0,
        paidAmount: 0,
        notes: '',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this invoice?')) return;
    await adminDeleteDoc('invoices', id);
    if (selected?.id === id) setSelected(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-[#0C2E20]">Invoices & Printable Receipts</h2>
        {selected ? (
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#115E3F] text-white text-sm font-semibold rounded-md hover:bg-[#0C2E20] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save as PDF</span>
          </button>
        ) : null}
      </div>

      {/* Create Invoice Form */}
      <form
        onSubmit={handleSave}
        className="no-print bg-white border border-[#E3DDD0] rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 gap-3"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Invoice # *</label>
          <input
            required
            value={form.invoiceNumber}
            onChange={(e) => setForm((f) => ({ ...f, invoiceNumber: e.target.value }))}
            className="w-full px-3 py-2 text-sm font-mono bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Template Type *</label>
          <select
            value={form.invoiceType}
            onChange={(e) =>
              setForm((f) => ({ ...f, invoiceType: e.target.value as 'agriculture' | 'transport' }))
            }
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          >
            <option value="agriculture">Agricultural Center Sale Invoice</option>
            <option value="transport">Goods Transport Receipt / Bilty</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Date *</label>
          <input
            type="date"
            required
            value={form.invoiceDate}
            onChange={(e) => setForm((f) => ({ ...f, invoiceDate: e.target.value }))}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Customer / Sender Name *</label>
          <input
            required
            value={form.partyName}
            onChange={(e) => setForm((f) => ({ ...f, partyName: e.target.value }))}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Phone</label>
          <input
            dir="ltr"
            value={form.partyPhone}
            onChange={(e) => setForm((f) => ({ ...f, partyPhone: e.target.value }))}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Address / Route</label>
          <input
            value={form.partyAddress}
            onChange={(e) => setForm((f) => ({ ...f, partyAddress: e.target.value }))}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="block text-xs font-medium mb-1">
            Line Items / Goods Description (one per line) *
          </label>
          <textarea
            rows={3}
            required
            placeholder="e.g., Urea 50kg × 10 = PKR 46,500"
            value={form.itemsSummary}
            onChange={(e) => setForm((f) => ({ ...f, itemsSummary: e.target.value }))}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Subtotal (PKR) *</label>
          <input
            type="number"
            min={0}
            required
            value={form.subtotal}
            onChange={(e) => setForm((f) => ({ ...f, subtotal: Number(e.target.value) }))}
            className="w-full px-3 py-2 text-sm font-mono bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Discount (PKR)</label>
          <input
            type="number"
            min={0}
            value={form.discount}
            onChange={(e) => setForm((f) => ({ ...f, discount: Number(e.target.value) }))}
            className="w-full px-3 py-2 text-sm font-mono bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Paid / Advance (PKR)</label>
          <input
            type="number"
            min={0}
            value={form.paidAmount}
            onChange={(e) => setForm((f) => ({ ...f, paidAmount: Number(e.target.value) }))}
            className="w-full px-3 py-2 text-sm font-mono bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium mb-1">Notes</label>
          <input
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0C2E20] text-white text-sm font-semibold rounded-md hover:bg-[#115E3F] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save & Preview'}</span>
          </button>
        </div>
      </form>

      {/* Printable Preview */}
      {selected ? (
        <div className="print-area bg-white border border-[#DCD4C2] rounded-xl p-8 max-w-3xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row justify-between gap-4 border-b-2 border-[#0C2E20] pb-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 mb-2">
                <BrandMark className="w-10 h-10" />
                <span className="text-xs font-semibold text-[#115E3F]">
                  {selected.invoiceType === 'transport'
                    ? 'GOODS TRANSPORT RECEIPT / بلٹی رسید'
                    : 'AGRICULTURAL SALE INVOICE / زرعی مرکز انوائس'}
                </span>
              </div>
              <h3 className="text-lg font-bold text-[#0C2E20] urdu-text leading-relaxed">
                {COMPANY.nameUr}
              </h3>
              <p className="text-xs font-medium text-[#2A3F34]">{COMPANY.nameEn}</p>
              <p className="text-xs text-[#596D62] urdu-text">{COMPANY.addressUr}</p>
              <p className="text-xs text-[#596D62]">{COMPANY.addressEn}</p>
              <p className="text-xs font-mono text-[#0C2E20]" dir="ltr">
                WhatsApp: {COMPANY.whatsappDisplay}
              </p>
            </div>
            <div className="sm:text-end space-y-1 text-xs shrink-0">
              <p className="font-mono font-bold text-base text-[#0C2E20]">
                {selected.invoiceNumber}
              </p>
              <p className="text-[#596D62]">Date: {selected.invoiceDate}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-[#6B7A72]">
                {selected.invoiceType === 'transport' ? 'Sender / Party' : 'Customer'}
              </p>
              <p className="font-semibold text-[#0C2E20]">{selected.partyName}</p>
              {selected.partyPhone ? (
                <p className="text-xs font-mono text-[#43564C]" dir="ltr">
                  {selected.partyPhone}
                </p>
              ) : null}
              {selected.partyAddress ? (
                <p className="text-xs text-[#43564C]">{selected.partyAddress}</p>
              ) : null}
            </div>
          </div>

          <div className="border border-[#E3DDD0] rounded-lg p-4 bg-[#FCFBF7]">
            <p className="text-xs font-semibold text-[#43564C] mb-2">
              {selected.invoiceType === 'transport'
                ? 'Goods & Freight Details'
                : 'Items & Description'}
            </p>
            <p className="text-sm text-[#0C2E20] whitespace-pre-line leading-relaxed">
              {selected.itemsSummary}
            </p>
          </div>

          <div className="flex justify-end">
            <div className="w-full sm:w-72 space-y-1.5 text-sm">
              <div className="flex justify-between text-[#43564C]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatPKR(selected.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#43564C]">
                <span>Discount</span>
                <span className="font-mono tabular-nums">{formatPKR(selected.discount)}</span>
              </div>
              <div className="flex justify-between font-bold text-[#0C2E20] border-t border-[#DCD4C2] pt-2">
                <span>Total Amount</span>
                <span className="font-mono tabular-nums">{formatPKR(selected.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-[#115E3F]">
                <span>Paid Amount</span>
                <span className="font-mono tabular-nums">{formatPKR(selected.paidAmount)}</span>
              </div>
              <div className="flex justify-between font-semibold text-[#9E2A2B] border-t border-[#EFECE3] pt-1.5">
                <span>Remaining Balance</span>
                <span className="font-mono tabular-nums">
                  {formatPKR(selected.remainingBalance)}
                </span>
              </div>
            </div>
          </div>

          {selected.notes ? (
            <p className="text-xs text-[#596D62] border-t border-[#EFECE3] pt-3">
              Notes: {selected.notes}
            </p>
          ) : null}

          <div className="pt-8 border-t border-[#EFECE3] flex justify-between text-[11px] text-[#6B7A72]">
            <span>Authorized Signature</span>
            <span>{COMPANY.developerCredit}</span>
          </div>
        </div>
      ) : null}

      {/* Saved Invoices Table */}
      <div className="no-print bg-white border border-[#E3DDD0] rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-[#F7F5EF] border-b border-[#E3DDD0] flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-[#43564C]">Saved Invoices</span>
          <input
            type="text"
            placeholder="Search invoice..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-3 py-1 text-xs bg-white border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-[#EFECE3] text-xs text-[#596D62]">
              <tr>
                <th className="px-4 py-2 text-start">Invoice #</th>
                <th className="px-4 py-2 text-start">Type</th>
                <th className="px-4 py-2 text-start">Date</th>
                <th className="px-4 py-2 text-start">Party</th>
                <th className="px-4 py-2 text-end">Total</th>
                <th className="px-4 py-2 text-end">Balance</th>
                <th className="px-4 py-2 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE3]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#6B7A72]">
                    No saved invoices yet.
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[#FCFBF7]">
                    <td className="px-4 py-2 font-mono text-xs">{inv.invoiceNumber}</td>
                    <td className="px-4 py-2 text-xs">{inv.invoiceType}</td>
                    <td className="px-4 py-2 font-mono text-xs">{inv.invoiceDate}</td>
                    <td className="px-4 py-2">{inv.partyName}</td>
                    <td className="px-4 py-2 text-end font-mono tabular-nums">
                      {formatPKR(inv.totalAmount)}
                    </td>
                    <td className="px-4 py-2 text-end font-mono tabular-nums text-[#9E2A2B]">
                      {formatPKR(inv.remainingBalance)}
                    </td>
                    <td className="px-4 py-2 text-end whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelected(inv)}
                        className="px-2.5 py-1 text-xs font-medium text-[#115E3F] bg-[#EAF3EE] rounded me-1.5 cursor-pointer"
                      >
                        View / Print
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(inv.id)}
                        className="p-1 text-[#9E2A2B] hover:bg-[#FBEAEA] rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
