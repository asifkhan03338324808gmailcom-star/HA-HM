import { useState } from 'react';
import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Expense, Purchase, Sale, TransportBooking } from '../types/models';
import { exportToCsv, formatPKR, todayISO } from '../utils/format';

export function AccountingReports({
  sales,
  purchases,
  expenses,
  bookings,
}: {
  sales: Sale[];
  purchases: Purchase[];
  expenses: Expense[];
  bookings: TransportBooking[];
}) {
  const [period, setPeriod] = useState<'all' | 'today' | 'month' | 'year'>('all');
  const today = todayISO();
  const monthPrefix = today.slice(0, 7);
  const yearPrefix = today.slice(0, 4);

  const matchPeriod = (dateStr?: string) => {
    if (period === 'all' || !dateStr) return true;
    if (period === 'today') return dateStr === today;
    if (period === 'month') return dateStr.startsWith(monthPrefix);
    return dateStr.startsWith(yearPrefix);
  };

  const pSales = sales.filter((s) => matchPeriod(s.saleDate));
  const pPurchases = purchases.filter((p) => matchPeriod(p.purchaseDate));
  const pExpenses = expenses.filter((e) => matchPeriod(e.expenseDate));
  const pBookings = bookings.filter((b) => matchPeriod(b.bookingDate));

  const agriIncome = pSales.reduce((s, r) => s + (r.isReturn ? -r.totalAmount : r.totalAmount), 0);
  const agriExpense =
    pExpenses.filter((e) => e.department === 'agriculture').reduce((s, r) => s + r.amount, 0) +
    pPurchases.reduce((s, r) => s + (r.isReturn ? -r.totalAmount : r.totalAmount), 0);

  const transportIncome = pBookings.reduce((s, b) => s + b.charges, 0);
  const transportExpense = pExpenses
    .filter((e) => e.department === 'transport')
    .reduce((s, r) => s + r.amount, 0);

  const generalExpense = pExpenses
    .filter((e) => e.department === 'general')
    .reduce((s, r) => s + r.amount, 0);

  const totalRevenue = agriIncome + transportIncome;
  const totalOutflow = agriExpense + transportExpense + generalExpense;
  const netProfit = totalRevenue - totalOutflow;

  const chartData = [
    { name: 'Agriculture', Income: agriIncome, Outflow: agriExpense },
    { name: 'Transport', Income: transportIncome, Outflow: transportExpense },
    { name: 'Combined', Income: totalRevenue, Outflow: totalOutflow },
  ];

  const downloadSummary = () => {
    exportToCsv(
      `financial_report_${period}_${today}.csv`,
      ['Department', 'Income (PKR)', 'Expenses/Purchases (PKR)', 'Net (PKR)'],
      [
        ['Agricultural Center', agriIncome, agriExpense, agriIncome - agriExpense],
        ['Goods Transport', transportIncome, transportExpense, transportIncome - transportExpense],
        ['General Expenses', 0, generalExpense, -generalExpense],
        ['Combined Total', totalRevenue, totalOutflow, netProfit],
      ],
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-[#0C2E20]">Accounting & Financial Reports</h2>
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'today', 'month', 'year'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md border capitalize cursor-pointer ${
                period === p
                  ? 'bg-[#0C2E20] text-white border-[#0C2E20]'
                  : 'bg-white text-[#33483D] border-[#DCD4C2]'
              }`}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            onClick={downloadSummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#115E3F] text-white rounded-md hover:bg-[#0C2E20] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E3DDD0] rounded-lg p-5">
          <p className="text-xs text-[#596D62]">Agricultural Income</p>
          <p className="text-xl font-mono tabular-nums font-semibold text-[#0C2E20] mt-1">
            {formatPKR(agriIncome)}
          </p>
          <p className="text-xs text-[#6B7A72] mt-1">
            Net: <span className="font-mono">{formatPKR(agriIncome - agriExpense)}</span>
          </p>
        </div>
        <div className="bg-white border border-[#E3DDD0] rounded-lg p-5">
          <p className="text-xs text-[#596D62]">Transport Income</p>
          <p className="text-xl font-mono tabular-nums font-semibold text-[#0C2E20] mt-1">
            {formatPKR(transportIncome)}
          </p>
          <p className="text-xs text-[#6B7A72] mt-1">
            Net: <span className="font-mono">{formatPKR(transportIncome - transportExpense)}</span>
          </p>
        </div>
        <div className="bg-white border border-[#E3DDD0] rounded-lg p-5">
          <p className="text-xs text-[#596D62]">Total Purchases & Expenses</p>
          <p className="text-xl font-mono tabular-nums font-semibold text-[#9E2A2B] mt-1">
            {formatPKR(totalOutflow)}
          </p>
          <p className="text-xs text-[#6B7A72] mt-1">General: {formatPKR(generalExpense)}</p>
        </div>
        <div className="bg-[#0C2E20] text-white rounded-lg p-5">
          <p className="text-xs text-[#C7D2CC]">Combined Net Profit / Loss</p>
          <p
            className={`text-xl font-mono tabular-nums font-semibold mt-1 ${
              netProfit >= 0 ? 'text-[#CFA953]' : 'text-[#F4A2A2]'
            }`}
          >
            {formatPKR(netProfit)}
          </p>
          <p className="text-xs text-[#A6BBB0] mt-1">Revenue: {formatPKR(totalRevenue)}</p>
        </div>
      </div>

      <div className="bg-white border border-[#E3DDD0] rounded-lg p-5">
        <h3 className="text-sm font-semibold text-[#0C2E20] mb-4">
          Department Income vs Outflow (PKR)
        </h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EAE4D7" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#33483D' }} />
              <YAxis tick={{ fontSize: 11, fill: '#596D62' }} />
              <Tooltip formatter={(value) => formatPKR(Number(value ?? 0))} />
              <Bar dataKey="Income" fill="#115E3F" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Outflow" fill="#CFA953" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
