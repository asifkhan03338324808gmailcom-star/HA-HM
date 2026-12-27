import { useState, type FormEvent } from 'react';
import { AlertTriangle, Plus } from 'lucide-react';
import {
  adminCreateDoc,
  adminUpdateDoc,
  recordAtomicPurchase,
  recordAtomicSale,
} from '../services/firestoreService';
import type {
  Customer,
  InventoryTransaction,
  Product,
  Purchase,
  Sale,
  Supplier,
} from '../types/models';
import { formatPKR, generateDocId, todayISO } from '../utils/format';

export function InventoryView({
  products,
  transactions,
  onRefresh,
}: {
  products: Product[];
  transactions: InventoryTransaction[];
  onRefresh: () => Promise<void>;
}) {
  const [selectedProdId, setSelectedProdId] = useState('');
  const [newStock, setNewStock] = useState(0);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const lowStock = products.filter((p) => p.stock <= (p.lowStockThreshold ?? 10));
  const today = new Date();
  const soon = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000);
  const expiring = products.filter((p) => {
    if (!p.expiryDate) return false;
    const d = new Date(p.expiryDate);
    return !Number.isNaN(d.getTime()) && d <= soon;
  });

  const handleAdjust = async (e: FormEvent) => {
    e.preventDefault();
    const product = products.find((p) => p.id === selectedProdId);
    if (!product) return;
    setSaving(true);
    try {
      const target = Math.max(0, Number(newStock));
      const delta = target - product.stock;
      await adminUpdateDoc('products', product.id, {
        stock: target,
        available: target > 0,
      });
      await adminCreateDoc(
        'inventoryTransactions',
        generateDocId('invtx'),
        {
          productId: product.id,
          productName: product.nameEn,
          type: 'adjustment',
          quantityChange: delta,
          previousStock: product.stock,
          newStock: target,
          referenceNo: `ADJ-${Date.now().toString().slice(-5)}`,
          notes: notes.trim() || 'Manual stock adjustment',
        },
        false,
      );
      setNotes('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-[#0C2E20]">Inventory & Stock Control</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E3DDD0] rounded-lg p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#B45309] mb-2">
            <AlertTriangle className="w-4 h-4" />
            <span>Low-Stock Alerts ({lowStock.length})</span>
          </div>
          {lowStock.length === 0 ? (
            <p className="text-xs text-[#596D62]">All products are above alert thresholds.</p>
          ) : (
            <ul className="divide-y divide-[#EFECE3] text-xs">
              {lowStock.slice(0, 8).map((p) => (
                <li key={p.id} className="py-2 flex justify-between">
                  <span className="font-medium text-[#0C2E20]">{p.nameEn}</span>
                  <span className="font-mono tabular-nums text-[#B45309] font-semibold">
                    {p.stock} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-[#E3DDD0] rounded-lg p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#9E2A2B] mb-2">
            <AlertTriangle className="w-4 h-4" />
            <span>Expiring Within 60 Days ({expiring.length})</span>
          </div>
          {expiring.length === 0 ? (
            <p className="text-xs text-[#596D62]">No products expiring soon.</p>
          ) : (
            <ul className="divide-y divide-[#EFECE3] text-xs">
              {expiring.slice(0, 8).map((p) => (
                <li key={p.id} className="py-2 flex justify-between">
                  <span className="font-medium text-[#0C2E20]">{p.nameEn}</span>
                  <span className="font-mono text-[#9E2A2B]">{p.expiryDate}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <form
        onSubmit={handleAdjust}
        className="bg-white border border-[#E3DDD0] rounded-lg p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div className="sm:col-span-1">
          <label className="block text-xs font-medium mb-1">Product</label>
          <select
            required
            value={selectedProdId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedProdId(id);
              const found = products.find((p) => p.id === id);
              if (found) setNewStock(found.stock);
            }}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          >
            <option value="">Select product...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nameEn} ({p.stock})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">New Stock Count</label>
          <input
            type="number"
            min={0}
            required
            value={newStock}
            onChange={(e) => setNewStock(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm font-mono bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Reason / Notes</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Physical count correction"
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 bg-[#0C2E20] text-white text-sm font-semibold rounded-md hover:bg-[#115E3F] disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Updating...' : 'Adjust Stock'}
        </button>
      </form>

      <div className="bg-white border border-[#E3DDD0] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E3DDD0] bg-[#F7F5EF] text-xs font-semibold text-[#43564C]">
          Immutable Inventory Movement Log
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-[#EFECE3] text-xs text-[#596D62]">
              <tr>
                <th className="px-4 py-2 text-start">Product</th>
                <th className="px-4 py-2 text-start">Type</th>
                <th className="px-4 py-2 text-start">Ref</th>
                <th className="px-4 py-2 text-end">Previous</th>
                <th className="px-4 py-2 text-end">Change</th>
                <th className="px-4 py-2 text-end">New</th>
                <th className="px-4 py-2 text-start">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE3]">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#6B7A72]">
                    No stock movements recorded yet.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="px-4 py-2 font-medium text-[#0C2E20]">{tx.productName}</td>
                    <td className="px-4 py-2 text-xs">{tx.type}</td>
                    <td className="px-4 py-2 font-mono text-xs">{tx.referenceNo || '—'}</td>
                    <td className="px-4 py-2 text-end font-mono tabular-nums">{tx.previousStock}</td>
                    <td
                      className={`px-4 py-2 text-end font-mono tabular-nums font-semibold ${
                        tx.quantityChange >= 0 ? 'text-[#115E3F]' : 'text-[#9E2A2B]'
                      }`}
                    >
                      {tx.quantityChange >= 0 ? `+${tx.quantityChange}` : tx.quantityChange}
                    </td>
                    <td className="px-4 py-2 text-end font-mono tabular-nums font-semibold">
                      {tx.newStock}
                    </td>
                    <td className="px-4 py-2 text-xs text-[#596D62]">{tx.notes || '—'}</td>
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

export function SalesManager({
  sales,
  products,
  customers,
  onRefresh,
}: {
  sales: Sale[];
  products: Product[];
  customers: Customer[];
  onRefresh: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    invoiceNumber: `SAL-${Date.now().toString().slice(-5)}`,
    customerId: '',
    customerName: 'Walk-in Customer',
    productId: '',
    productName: '',
    quantity: 1,
    unitPrice: 0,
    discount: 0,
    paidAmount: 0,
    saleDate: todayISO(),
    paymentMethod: 'cash' as 'cash' | 'credit' | 'bank',
    isReturn: false,
  });
  const [saving, setSaving] = useState(false);

  const totalAmount = Math.max(0, form.quantity * form.unitPrice - form.discount);
  const remainingBalance = totalAmount - form.paidAmount;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await recordAtomicSale({
        invoiceNumber: form.invoiceNumber.trim(),
        customerId: form.customerId || undefined,
        customerName: form.customerName.trim(),
        productId: form.productId || undefined,
        productName: form.productName.trim(),
        quantity: Number(form.quantity),
        unitPrice: Number(form.unitPrice),
        discount: Number(form.discount || 0),
        totalAmount,
        paidAmount: Number(form.paidAmount),
        remainingBalance,
        saleDate: form.saleDate,
        paymentMethod: form.paymentMethod,
        isReturn: form.isReturn,
      });
      setForm((prev) => ({
        ...prev,
        invoiceNumber: `SAL-${Date.now().toString().slice(-5)}`,
        quantity: 1,
        discount: 0,
        paidAmount: 0,
        isReturn: false,
      }));
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-[#0C2E20]">Sales & Stock Deduction</h2>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E3DDD0] rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3"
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
          <label className="block text-xs font-medium mb-1">Customer (Optional Ledger Link)</label>
          <select
            value={form.customerId}
            onChange={(e) => {
              const id = e.target.value;
              const found = customers.find((c) => c.id === id);
              setForm((f) => ({
                ...f,
                customerId: id,
                customerName: found ? found.name : f.customerName,
              }));
            }}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          >
            <option value="">Walk-in / Custom</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Customer Name *</label>
          <input
            required
            value={form.customerName}
            onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Product</label>
          <select
            value={form.productId}
            onChange={(e) => {
              const id = e.target.value;
              const p = products.find((item) => item.id === id);
              if (p) {
                const price = p.discountPrice && p.discountPrice > 0 ? p.discountPrice : p.sellingPrice;
                setForm((f) => ({
                  ...f,
                  productId: id,
                  productName: p.nameEn,
                  unitPrice: price,
                  paidAmount: price * f.quantity - f.discount,
                }));
              } else {
                setForm((f) => ({ ...f, productId: '' }));
              }
            }}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          >
            <option value="">Select from inventory...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nameEn} (Stock: {p.stock})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Product Name *</label>
          <input
            required
            value={form.productName}
            onChange={(e) => setForm((f) => ({ ...f, productName: e.target.value }))}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Quantity *</label>
          <input
            type="number"
            min={1}
            required
            value={form.quantity}
            onChange={(e) => {
              const q = Number(e.target.value);
              setForm((f) => ({ ...f, quantity: q }));
            }}
            className="w-full px-3 py-2 text-sm font-mono bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Unit Price (PKR) *</label>
          <input
            type="number"
            min={0}
            required
            value={form.unitPrice}
            onChange={(e) => setForm((f) => ({ ...f, unitPrice: Number(e.target.value) }))}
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
          <label className="block text-xs font-medium mb-1">Paid Amount (PKR)</label>
          <input
            type="number"
            min={0}
            value={form.paidAmount}
            onChange={(e) => setForm((f) => ({ ...f, paidAmount: Number(e.target.value) }))}
            className="w-full px-3 py-2 text-sm font-mono bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Payment Method</label>
          <select
            value={form.paymentMethod}
            onChange={(e) =>
              setForm((f) => ({ ...f, paymentMethod: e.target.value as 'cash' | 'credit' | 'bank' }))
            }
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          >
            <option value="cash">Cash</option>
            <option value="credit">Credit (Udhaar)</option>
            <option value="bank">Bank Transfer</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Sale Date</label>
          <input
            type="date"
            value={form.saleDate}
            onChange={(e) => setForm((f) => ({ ...f, saleDate: e.target.value }))}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div className="flex flex-col justify-end gap-2">
          <label className="inline-flex items-center gap-2 text-xs text-[#2A3F34] cursor-pointer">
            <input
              type="checkbox"
              checked={form.isReturn}
              onChange={(e) => setForm((f) => ({ ...f, isReturn: e.target.checked }))}
              className="accent-[#115E3F]"
            />
            <span>Mark as Sales Return</span>
          </label>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0C2E20] text-white text-sm font-semibold rounded-md hover:bg-[#115E3F] disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Recording...' : `Record (${formatPKR(totalAmount)})`}</span>
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#E3DDD0] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F7F5EF] border-b border-[#E3DDD0] text-xs text-[#43564C]">
              <tr>
                <th className="px-4 py-2.5 text-start">Invoice</th>
                <th className="px-4 py-2.5 text-start">Date</th>
                <th className="px-4 py-2.5 text-start">Customer</th>
                <th className="px-4 py-2.5 text-start">Product</th>
                <th className="px-4 py-2.5 text-end">Qty</th>
                <th className="px-4 py-2.5 text-end">Total</th>
                <th className="px-4 py-2.5 text-end">Paid</th>
                <th className="px-4 py-2.5 text-end">Balance</th>
                <th className="px-4 py-2.5 text-start">Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE3]">
              {sales.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-[#6B7A72]">
                    No sales recorded yet.
                  </td>
                </tr>
              ) : (
                sales.map((s) => (
                  <tr key={s.id} className="hover:bg-[#FCFBF7]">
                    <td className="px-4 py-2.5 font-mono text-xs">{s.invoiceNumber}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">{s.saleDate}</td>
                    <td className="px-4 py-2.5">{s.customerName}</td>
                    <td className="px-4 py-2.5">{s.productName}</td>
                    <td className="px-4 py-2.5 text-end font-mono tabular-nums">{s.quantity}</td>
                    <td className="px-4 py-2.5 text-end font-mono tabular-nums font-medium">
                      {formatPKR(s.totalAmount)}
                    </td>
                    <td className="px-4 py-2.5 text-end font-mono tabular-nums text-[#115E3F]">
                      {formatPKR(s.paidAmount)}
                    </td>
                    <td className="px-4 py-2.5 text-end font-mono tabular-nums text-[#9E2A2B]">
                      {formatPKR(s.remainingBalance)}
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {s.isReturn ? 'Return' : s.paymentMethod}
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

export function PurchasesManager({
  purchases,
  products,
  suppliers,
  onRefresh,
}: {
  purchases: Purchase[];
  products: Product[];
  suppliers: Supplier[];
  onRefresh: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    referenceNo: `PUR-${Date.now().toString().slice(-5)}`,
    supplierId: '',
    supplierName: '',
    productId: '',
    productName: '',
    quantity: 1,
    unitCost: 0,
    paidAmount: 0,
    purchaseDate: todayISO(),
    isReturn: false,
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const totalAmount = form.quantity * form.unitCost;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await recordAtomicPurchase({
        referenceNo: form.referenceNo.trim(),
        supplierId: form.supplierId || undefined,
        supplierName: form.supplierName.trim(),
        productId: form.productId || undefined,
        productName: form.productName.trim(),
        quantity: Number(form.quantity),
        unitCost: Number(form.unitCost),
        totalAmount,
        paidAmount: Number(form.paidAmount),
        purchaseDate: form.purchaseDate,
        isReturn: form.isReturn,
        notes: form.notes.trim() || undefined,
      });
      setForm((prev) => ({
        ...prev,
        referenceNo: `PUR-${Date.now().toString().slice(-5)}`,
        quantity: 1,
        notes: '',
        isReturn: false,
      }));
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-[#0C2E20]">Stock Purchases & Returns</h2>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E3DDD0] rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Reference # *</label>
          <input
            required
            value={form.referenceNo}
            onChange={(e) => setForm((f) => ({ ...f, referenceNo: e.target.value }))}
            className="w-full px-3 py-2 text-sm font-mono bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Supplier</label>
          <select
            value={form.supplierId}
            onChange={(e) => {
              const id = e.target.value;
              const s = suppliers.find((x) => x.id === id);
              setForm((f) => ({
                ...f,
                supplierId: id,
                supplierName: s ? s.name : f.supplierName,
              }));
            }}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          >
            <option value="">Select or type below...</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Supplier Name *</label>
          <input
            required
            value={form.supplierName}
            onChange={(e) => setForm((f) => ({ ...f, supplierName: e.target.value }))}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Product</label>
          <select
            value={form.productId}
            onChange={(e) => {
              const id = e.target.value;
              const p = products.find((x) => x.id === id);
              if (p) {
                setForm((f) => ({
                  ...f,
                  productId: id,
                  productName: p.nameEn,
                  unitCost: p.purchasePrice,
                }));
              } else {
                setForm((f) => ({ ...f, productId: '' }));
              }
            }}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          >
            <option value="">Select product...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nameEn}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Product Name *</label>
          <input
            required
            value={form.productName}
            onChange={(e) => setForm((f) => ({ ...f, productName: e.target.value }))}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Quantity *</label>
          <input
            type="number"
            min={1}
            required
            value={form.quantity}
            onChange={(e) => setForm((f) => ({ ...f, quantity: Number(e.target.value) }))}
            className="w-full px-3 py-2 text-sm font-mono bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Unit Cost (PKR) *</label>
          <input
            type="number"
            min={0}
            required
            value={form.unitCost}
            onChange={(e) => setForm((f) => ({ ...f, unitCost: Number(e.target.value) }))}
            className="w-full px-3 py-2 text-sm font-mono bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Paid Amount (PKR)</label>
          <input
            type="number"
            min={0}
            value={form.paidAmount}
            onChange={(e) => setForm((f) => ({ ...f, paidAmount: Number(e.target.value) }))}
            className="w-full px-3 py-2 text-sm font-mono bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Date</label>
          <input
            type="date"
            value={form.purchaseDate}
            onChange={(e) => setForm((f) => ({ ...f, purchaseDate: e.target.value }))}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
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
        <div className="flex flex-col justify-end gap-2">
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={form.isReturn}
              onChange={(e) => setForm((f) => ({ ...f, isReturn: e.target.checked }))}
              className="accent-[#115E3F]"
            />
            <span>Purchase Return</span>
          </label>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-[#0C2E20] text-white text-sm font-semibold rounded-md hover:bg-[#115E3F] disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : `Save (${formatPKR(totalAmount)})`}
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#E3DDD0] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F7F5EF] border-b border-[#E3DDD0] text-xs text-[#43564C]">
              <tr>
                <th className="px-4 py-2.5 text-start">Ref</th>
                <th className="px-4 py-2.5 text-start">Date</th>
                <th className="px-4 py-2.5 text-start">Supplier</th>
                <th className="px-4 py-2.5 text-start">Product</th>
                <th className="px-4 py-2.5 text-end">Qty</th>
                <th className="px-4 py-2.5 text-end">Total</th>
                <th className="px-4 py-2.5 text-end">Paid</th>
                <th className="px-4 py-2.5 text-start">Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE3]">
              {purchases.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-[#6B7A72]">
                    No purchases recorded yet.
                  </td>
                </tr>
              ) : (
                purchases.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-mono text-xs">{p.referenceNo}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">{p.purchaseDate}</td>
                    <td className="px-4 py-2.5">{p.supplierName}</td>
                    <td className="px-4 py-2.5">{p.productName}</td>
                    <td className="px-4 py-2.5 text-end font-mono tabular-nums">{p.quantity}</td>
                    <td className="px-4 py-2.5 text-end font-mono tabular-nums font-medium">
                      {formatPKR(p.totalAmount)}
                    </td>
                    <td className="px-4 py-2.5 text-end font-mono tabular-nums text-[#115E3F]">
                      {formatPKR(p.paidAmount)}
                    </td>
                    <td className="px-4 py-2.5 text-xs">{p.isReturn ? 'Return' : 'Purchase'}</td>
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
