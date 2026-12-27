import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Boxes,
  Car,
  CreditCard,
  ExternalLink,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Receipt,
  RefreshCw,
  Settings,
  Shield,
  ShoppingCart,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BrandMark } from '../components/BrandMark';
import { COMPANY } from '../constants/company';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  adminListCollection,
  seedStarterBusinessData,
} from '../services/firestoreService';
import type {
  Announcement,
  CategoryItem,
  Customer,
  Driver,
  Expense,
  GalleryItem,
  InventoryTransaction,
  Invoice,
  OrderItem,
  Payment,
  Product,
  Purchase,
  Sale,
  Supplier,
  TransportBooking,
  Vehicle,
} from '../types/models';
import { formatPKR, todayISO } from '../utils/format';
import { AdminAuthGate } from './AdminAuthGate';
import { ChangePasswordModal } from './ChangePasswordModal';
import { DataManager } from './DataManager';
import { ProductsManager } from './ProductsManager';
import {
  InventoryView,
  PurchasesManager,
  SalesManager,
} from './InventorySalesPurchases';
import { InvoicesManager } from './InvoicesManager';
import { AccountingReports } from './AccountingReports';
import { AdminSettings } from './AdminSettings';

type SectionId =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'suppliers'
  | 'inventory'
  | 'purchases'
  | 'sales'
  | 'transport'
  | 'vehicles'
  | 'drivers'
  | 'accounting'
  | 'expenses'
  | 'invoices'
  | 'reports'
  | 'gallery'
  | 'announcements'
  | 'website_settings'
  | 'admin_settings';

const NAV_ITEMS: { id: SectionId; labelEn: string; labelUr: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', labelEn: 'Overview', labelUr: 'جائزہ', icon: LayoutDashboard },
  { id: 'products', labelEn: 'Products', labelUr: 'پروڈکٹس', icon: Package },
  { id: 'categories', labelEn: 'Categories', labelUr: 'اقسام', icon: FolderKanban },
  { id: 'orders', labelEn: 'Orders', labelUr: 'آرڈرز', icon: ShoppingCart },
  { id: 'customers', labelEn: 'Customers', labelUr: 'کسٹمرز', icon: Users },
  { id: 'suppliers', labelEn: 'Suppliers', labelUr: 'سپلائرز', icon: UserCheck },
  { id: 'inventory', labelEn: 'Inventory', labelUr: 'اسٹاک', icon: Boxes },
  { id: 'purchases', labelEn: 'Purchases', labelUr: 'خریداری', icon: Receipt },
  { id: 'sales', labelEn: 'Sales', labelUr: 'فروخت', icon: TrendingUp },
  { id: 'transport', labelEn: 'Transport', labelUr: 'ٹرانسپورٹ', icon: Truck },
  { id: 'vehicles', labelEn: 'Vehicles', labelUr: 'گاڑیاں', icon: Car },
  { id: 'drivers', labelEn: 'Drivers', labelUr: 'ڈرائیورز', icon: UserCheck },
  { id: 'accounting', labelEn: 'Accounting', labelUr: 'حساب کتاب', icon: Wallet },
  { id: 'expenses', labelEn: 'Expenses', labelUr: 'اخراجات', icon: CreditCard },
  { id: 'invoices', labelEn: 'Invoices', labelUr: 'انوائسز', icon: FileText },
  { id: 'reports', labelEn: 'Reports', labelUr: 'رپورٹس', icon: BarChart3 },
  { id: 'gallery', labelEn: 'Gallery', labelUr: 'گیلری', icon: ImageIcon },
  { id: 'announcements', labelEn: 'Announcements', labelUr: 'اعلانات', icon: Megaphone },
  { id: 'website_settings', labelEn: 'Website Settings', labelUr: 'ویب سائٹ سیٹنگز', icon: Settings },
  { id: 'admin_settings', labelEn: 'Admin Settings', labelUr: 'ایڈمن سیٹنگز', icon: Shield },
];

export function AdminDashboard() {
  const { passwordUnlocked, isFirebaseAdmin, authReady, adminRoleChecked, logoutAll } = useAuth();
  const { lang, dir, toggleLang, t } = useLanguage();

  const [section, setSection] = useState<SectionId>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedNote, setSeedNote] = useState('');

  // Live Firestore state
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [inventoryTx, setInventoryTx] = useState<InventoryTransaction[]>([]);
  const [bookings, setBookings] = useState<TransportBooking[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);

  const isAuthorized = passwordUnlocked && authReady && adminRoleChecked && isFirebaseAdmin;

  const refreshAll = useCallback(async () => {
    if (!isAuthorized) return;
    setLoading(true);
    try {
      const [
        pData,
        catData,
        ordData,
        custData,
        supData,
        purData,
        salData,
        invTxData,
        trData,
        vehData,
        drvData,
        expData,
        payData,
        invData,
        annData,
        galData,
      ] = await Promise.all([
        adminListCollection<Product>('products'),
        adminListCollection<CategoryItem>('categories'),
        adminListCollection<OrderItem>('orders'),
        adminListCollection<Customer>('customers'),
        adminListCollection<Supplier>('suppliers'),
        adminListCollection<Purchase>('purchases'),
        adminListCollection<Sale>('sales'),
        adminListCollection<InventoryTransaction>('inventoryTransactions'),
        adminListCollection<TransportBooking>('transportBookings'),
        adminListCollection<Vehicle>('vehicles'),
        adminListCollection<Driver>('drivers'),
        adminListCollection<Expense>('expenses'),
        adminListCollection<Payment>('payments'),
        adminListCollection<Invoice>('invoices'),
        adminListCollection<Announcement>('announcements'),
        adminListCollection<GalleryItem>('gallery'),
      ]);
      setProducts(pData);
      setCategories(catData);
      setOrders(ordData);
      setCustomers(custData);
      setSuppliers(supData);
      setPurchases(purData);
      setSales(salData);
      setInventoryTx(invTxData);
      setBookings(trData);
      setVehicles(vehData);
      setDrivers(drvData);
      setExpenses(expData);
      setPayments(payData);
      setInvoices(invData);
      setAnnouncements(annData);
      setGallery(galData);
    } finally {
      setLoading(false);
    }
  }, [isAuthorized]);

  useEffect(() => {
    if (isAuthorized) void refreshAll();
  }, [isAuthorized, refreshAll]);

  if (!isAuthorized) {
    return <AdminAuthGate />;
  }

  const today = todayISO();
  const monthPrefix = today.slice(0, 7);

  const totalStock = products.reduce((s, p) => s + Number(p.stock || 0), 0);
  const todaySales = sales
    .filter((s) => s.saleDate === today)
    .reduce((sum, s) => sum + (s.isReturn ? -s.totalAmount : s.totalAmount), 0);
  const monthlySales = sales
    .filter((s) => s.saleDate.startsWith(monthPrefix))
    .reduce((sum, s) => sum + (s.isReturn ? -s.totalAmount : s.totalAmount), 0);
  const totalPurchases = purchases.reduce((sum, p) => sum + (p.isReturn ? -p.totalAmount : p.totalAmount), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const outstandingCustBalance = customers.reduce((sum, c) => sum + Number(c.remainingBalance || 0), 0);
  const agriIncome = sales.reduce((sum, s) => sum + (s.isReturn ? -s.totalAmount : s.totalAmount), 0);
  const transportIncome = bookings.reduce((sum, b) => sum + Number(b.charges || 0), 0);
  const totalProfit = agriIncome + transportIncome - (totalPurchases + totalExpenses);

  const handleSeed = async () => {
    setSeeding(true);
    setSeedNote('');
    try {
      await seedStarterBusinessData();
      await refreshAll();
      setSeedNote(t.admin.seedSuccess);
    } catch (err) {
      setSeedNote(err instanceof Error ? err.message : 'Seed failed.');
    } finally {
      setSeeding(false);
    }
  };

  const overviewChart = [
    { name: 'Agri Income', Amount: agriIncome },
    { name: 'Transport', Amount: transportIncome },
    { name: 'Purchases', Amount: totalPurchases },
    { name: 'Expenses', Amount: totalExpenses },
  ];

  const kpiCards = [
    { label: 'Total Products', value: String(products.length) },
    { label: 'Total Customers', value: String(customers.length) },
    { label: 'Total Suppliers', value: String(suppliers.length) },
    { label: 'Total Stock Units', value: String(totalStock) },
    { label: "Today's Sales", value: formatPKR(todaySales) },
    { label: 'Monthly Sales', value: formatPKR(monthlySales) },
    { label: 'Total Purchases', value: formatPKR(totalPurchases) },
    { label: 'Total Expenses', value: formatPKR(totalExpenses) },
    { label: 'Customer Balances', value: formatPKR(outstandingCustBalance) },
    { label: 'Transport Bookings', value: String(bookings.length) },
    { label: 'Agricultural Income', value: formatPKR(agriIncome) },
    { label: 'Transport Income', value: formatPKR(transportIncome) },
    { label: 'Total Business Profit', value: formatPKR(totalProfit), highlight: true },
  ];

  const activeNav = NAV_ITEMS.find((n) => n.id === section);

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex" dir={dir}>
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen ? (
        <div
          className="fixed inset-0 z-40 bg-black/45 lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={`no-print fixed lg:static inset-y-0 start-0 z-50 w-64 bg-[#0C2E20] text-[#E9E4D8] flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : lang === 'ur' ? 'translate-x-full lg:translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-4 h-16 border-b border-[#1D4635] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandMark className="w-8 h-8 shrink-0" />
            <span className="text-xs font-semibold text-white truncate">
              {COMPANY.shortNameEn}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-[#C7D2CC] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#165A3E] text-white'
                    : 'text-[#C8D4CE] hover:bg-[#14402E] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{lang === 'ur' ? item.labelUr : item.labelEn}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#1D4635] space-y-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setPasswordModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-[#165A3E] text-[#F5EFE0] text-xs font-semibold rounded-md hover:bg-[#1C714E] transition-colors cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{t.admin.changePassword}</span>
          </button>
          <button
            type="button"
            onClick={() => void logoutAll()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-[#C8D4CE] hover:text-white hover:bg-[#14402E] text-xs font-medium rounded-md cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.admin.logout}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 h-16 bg-[#FCFBF7] border-b border-[#E3DDD0] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-[#0C2E20] hover:bg-[#EDE8DC] rounded-md cursor-pointer"
              aria-label="Open Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-[#0C2E20] truncate">
              {activeNav ? (lang === 'ur' ? activeNav.labelUr : activeNav.labelEn) : 'Dashboard'}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Prominent Change Password button right inside the admin header */}
            <button
              type="button"
              onClick={() => setPasswordModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0C2E20] text-white text-xs font-semibold rounded-md hover:bg-[#115E3F] transition-colors whitespace-nowrap cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.admin.changePassword}</span>
            </button>

            <button
              type="button"
              onClick={() => void refreshAll()}
              className="p-2 text-[#395246] border border-[#DCD4C2] bg-white rounded-md hover:border-[#115E3F] cursor-pointer"
              aria-label="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={toggleLang}
              className="px-2.5 py-1.5 text-xs font-semibold text-[#0C2E20] border border-[#DCD4C2] bg-white rounded-md hover:border-[#115E3F] cursor-pointer"
            >
              {t.nav.switchLang}
            </button>

            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#395246] border border-[#DCD4C2] bg-white rounded-md hover:border-[#115E3F]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{t.admin.backToSite}</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {section === 'overview' ? (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#115E3F] urdu-text">{COMPANY.nameUr}</p>
                  <p className="text-xs text-[#596D62]">Real-time Firebase business metrics</p>
                </div>
                {products.length === 0 ? (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={() => void handleSeed()}
                    className="px-4 py-2 bg-[#CFA953] text-[#071E15] text-xs font-semibold rounded-md hover:bg-[#DEC074] disabled:opacity-50 cursor-pointer"
                  >
                    {seeding ? t.admin.seeding : t.admin.seedBtn}
                  </button>
                ) : null}
              </div>

              {seedNote ? (
                <p className="text-xs bg-[#EAF3EE] border border-[#B8D7C5] text-[#115E3F] rounded-md p-3">
                  {seedNote}
                </p>
              ) : null}

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {kpiCards.map((kpi) => (
                  <div
                    key={kpi.label}
                    className={`rounded-lg p-4 border ${
                      kpi.highlight
                        ? 'bg-[#0C2E20] text-white border-[#0C2E20]'
                        : 'bg-white border-[#E3DDD0]'
                    }`}
                  >
                    <p
                      className={`text-[11px] font-medium ${
                        kpi.highlight ? 'text-[#C7D2CC]' : 'text-[#596D62]'
                      }`}
                    >
                      {kpi.label}
                    </p>
                    <p
                      className={`text-lg font-mono tabular-nums font-semibold mt-1 ${
                        kpi.highlight ? 'text-[#CFA953]' : 'text-[#0C2E20]'
                      }`}
                    >
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-[#E3DDD0] rounded-lg p-5">
                <h2 className="text-sm font-semibold text-[#0C2E20] mb-4">
                  Live Business Summary (PKR)
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overviewChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EAE4D7" />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#33483D' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#596D62' }} />
                      <Tooltip formatter={(value) => formatPKR(Number(value ?? 0))} />
                      <Bar dataKey="Amount" fill="#115E3F" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          ) : null}

          {section === 'products' ? (
            <ProductsManager products={products} onRefresh={refreshAll} />
          ) : null}

          {section === 'categories' ? (
            <DataManager<CategoryItem>
              title="Product Categories"
              collectionName="categories"
              idPrefix="cat"
              items={categories}
              onRefresh={refreshAll}
              fields={[
                { name: 'slug', label: 'Slug (lowercase-hyphen)', type: 'text', required: true, placeholder: 'fertilizers' },
                { name: 'nameEn', label: 'Name (English)', type: 'text', required: true },
                { name: 'nameUr', label: 'نام (اردو)', type: 'text', required: true },
                { name: 'descriptionEn', label: 'Description (English)', type: 'textarea' },
                { name: 'descriptionUr', label: 'تفصیل (اردو)', type: 'textarea' },
                { name: 'sortOrder', label: 'Sort Order', type: 'number', defaultValue: 1, required: true },
                { name: 'published', label: 'Published', type: 'checkbox', defaultValue: true },
              ]}
              columns={[
                { key: 'slug', label: 'Slug' },
                { key: 'nameEn', label: 'English Name' },
                { key: 'nameUr', label: 'Urdu Name' },
                { key: 'sortOrder', label: 'Order', align: 'right' },
                { key: 'published', label: 'Status', render: (c) => (c.published ? 'Published' : 'Hidden') },
              ]}
            />
          ) : null}

          {section === 'orders' ? (
            <DataManager<OrderItem>
              title="Orders"
              collectionName="orders"
              idPrefix="ord"
              items={orders}
              onRefresh={refreshAll}
              fields={[
                { name: 'orderNumber', label: 'Order #', type: 'text', required: true, defaultValue: `ORD-${Date.now().toString().slice(-5)}` },
                { name: 'customerName', label: 'Customer Name', type: 'text', required: true },
                { name: 'customerPhone', label: 'Phone', type: 'text', required: true },
                { name: 'deliveryAddress', label: 'Delivery Address', type: 'textarea', required: true },
                { name: 'itemsSummary', label: 'Items Summary', type: 'textarea' },
                { name: 'totalAmount', label: 'Total Amount (PKR)', type: 'number', required: true },
                {
                  name: 'status',
                  label: 'Status',
                  type: 'select',
                  required: true,
                  options: [
                    { value: 'pending', label: 'Pending' },
                    { value: 'confirmed', label: 'Confirmed' },
                    { value: 'dispatched', label: 'Dispatched' },
                    { value: 'completed', label: 'Completed' },
                    { value: 'cancelled', label: 'Cancelled' },
                  ],
                },
                { name: 'notes', label: 'Notes', type: 'textarea' },
              ]}
              columns={[
                { key: 'orderNumber', label: 'Order #' },
                { key: 'customerName', label: 'Customer' },
                { key: 'customerPhone', label: 'Phone' },
                { key: 'totalAmount', label: 'Total', align: 'right', render: (o) => formatPKR(o.totalAmount) },
                { key: 'status', label: 'Status' },
              ]}
            />
          ) : null}

          {section === 'customers' ? (
            <DataManager<Customer>
              title="Customers & Ledger Balances"
              collectionName="customers"
              idPrefix="cust"
              items={customers}
              onRefresh={refreshAll}
              computePayload={(raw) => {
                const prev = Number(raw.previousBalance || 0);
                const purch = Number(raw.totalPurchases || 0);
                const paid = Number(raw.totalPayments || 0);
                return { ...raw, remainingBalance: prev + purch - paid };
              }}
              fields={[
                { name: 'name', label: 'Customer Name', type: 'text', required: true },
                { name: 'phone', label: 'Mobile Number', type: 'text', required: true },
                { name: 'address', label: 'Address / Village', type: 'text', required: true },
                { name: 'previousBalance', label: 'Previous Balance (PKR)', type: 'number', defaultValue: 0, required: true },
                { name: 'totalPurchases', label: 'Total Purchases (PKR)', type: 'number', defaultValue: 0, required: true },
                { name: 'totalPayments', label: 'Total Payments (PKR)', type: 'number', defaultValue: 0, required: true },
                { name: 'notes', label: 'Notes', type: 'textarea' },
              ]}
              columns={[
                { key: 'name', label: 'Name' },
                { key: 'phone', label: 'Phone' },
                { key: 'totalPurchases', label: 'Purchases', align: 'right', render: (c) => formatPKR(c.totalPurchases) },
                { key: 'totalPayments', label: 'Paid', align: 'right', render: (c) => formatPKR(c.totalPayments) },
                { key: 'remainingBalance', label: 'Remaining', align: 'right', render: (c) => formatPKR(c.remainingBalance) },
              ]}
            />
          ) : null}

          {section === 'suppliers' ? (
            <DataManager<Supplier>
              title="Suppliers & Ledger"
              collectionName="suppliers"
              idPrefix="sup"
              items={suppliers}
              onRefresh={refreshAll}
              computePayload={(raw) => {
                const purch = Number(raw.totalPurchases || 0);
                const paid = Number(raw.totalPayments || 0);
                return { ...raw, outstandingBalance: purch - paid };
              }}
              fields={[
                { name: 'name', label: 'Supplier Name', type: 'text', required: true },
                { name: 'phone', label: 'Phone', type: 'text', required: true },
                { name: 'address', label: 'Address', type: 'text', required: true },
                { name: 'productsSupplied', label: 'Products Supplied', type: 'text' },
                { name: 'totalPurchases', label: 'Total Purchases (PKR)', type: 'number', defaultValue: 0, required: true },
                { name: 'totalPayments', label: 'Total Payments (PKR)', type: 'number', defaultValue: 0, required: true },
              ]}
              columns={[
                { key: 'name', label: 'Supplier' },
                { key: 'phone', label: 'Phone' },
                { key: 'totalPurchases', label: 'Purchases', align: 'right', render: (s) => formatPKR(s.totalPurchases) },
                { key: 'totalPayments', label: 'Paid', align: 'right', render: (s) => formatPKR(s.totalPayments) },
                { key: 'outstandingBalance', label: 'Balance', align: 'right', render: (s) => formatPKR(s.outstandingBalance) },
              ]}
            />
          ) : null}

          {section === 'inventory' ? (
            <InventoryView products={products} transactions={inventoryTx} onRefresh={refreshAll} />
          ) : null}

          {section === 'purchases' ? (
            <PurchasesManager
              purchases={purchases}
              products={products}
              suppliers={suppliers}
              onRefresh={refreshAll}
            />
          ) : null}

          {section === 'sales' ? (
            <SalesManager
              sales={sales}
              products={products}
              customers={customers}
              onRefresh={refreshAll}
            />
          ) : null}

          {section === 'transport' ? (
            <DataManager<TransportBooking>
              title="Goods Transport Bookings"
              collectionName="transportBookings"
              idPrefix="trb"
              items={bookings}
              onRefresh={refreshAll}
              computePayload={(raw) => {
                const charges = Number(raw.charges || 0);
                const adv = Number(raw.advancePayment || 0);
                return { ...raw, remainingBalance: charges - adv };
              }}
              fields={[
                { name: 'bookingNumber', label: 'Booking / Bilty #', type: 'text', required: true, defaultValue: `BLT-${Date.now().toString().slice(-5)}` },
                { name: 'vehicleReg', label: 'Vehicle Registration', type: 'text', required: true },
                { name: 'vehicleType', label: 'Vehicle Type', type: 'text', placeholder: '10-Wheeler / Shehzore / Container' },
                { name: 'driverName', label: 'Driver Name', type: 'text', required: true },
                { name: 'driverPhone', label: 'Driver Phone', type: 'text' },
                { name: 'senderName', label: 'Sender Name', type: 'text', required: true },
                { name: 'senderPhone', label: 'Sender Phone', type: 'text' },
                { name: 'receiverName', label: 'Receiver Name', type: 'text', required: true },
                { name: 'receiverPhone', label: 'Receiver Phone', type: 'text' },
                { name: 'goodsDescription', label: 'Goods Description', type: 'textarea', required: true },
                { name: 'origin', label: 'Starting Location', type: 'text', required: true, defaultValue: 'Pishin' },
                { name: 'destination', label: 'Destination', type: 'text', required: true },
                { name: 'charges', label: 'Transport Charges (PKR)', type: 'number', required: true },
                { name: 'advancePayment', label: 'Advance Payment (PKR)', type: 'number', defaultValue: 0, required: true },
                { name: 'bookingDate', label: 'Booking Date', type: 'date', required: true, defaultValue: today },
                { name: 'deliveryDate', label: 'Delivery Date', type: 'date' },
                {
                  name: 'paymentStatus',
                  label: 'Payment Status',
                  type: 'select',
                  required: true,
                  options: [
                    { value: 'unpaid', label: 'Unpaid' },
                    { value: 'partial', label: 'Partial' },
                    { value: 'paid', label: 'Paid' },
                  ],
                },
                {
                  name: 'deliveryStatus',
                  label: 'Delivery Status',
                  type: 'select',
                  required: true,
                  options: [
                    { value: 'booked', label: 'Booked' },
                    { value: 'in_transit', label: 'In Transit' },
                    { value: 'delivered', label: 'Delivered' },
                    { value: 'cancelled', label: 'Cancelled' },
                  ],
                },
              ]}
              columns={[
                { key: 'bookingNumber', label: 'Bilty #' },
                { key: 'vehicleReg', label: 'Vehicle' },
                { key: 'origin', label: 'From' },
                { key: 'destination', label: 'To' },
                { key: 'charges', label: 'Charges', align: 'right', render: (b) => formatPKR(b.charges) },
                { key: 'remainingBalance', label: 'Remaining', align: 'right', render: (b) => formatPKR(b.remainingBalance) },
                { key: 'deliveryStatus', label: 'Status' },
              ]}
            />
          ) : null}

          {section === 'vehicles' ? (
            <DataManager<Vehicle>
              title="Transport Vehicles"
              collectionName="vehicles"
              idPrefix="veh"
              items={vehicles}
              onRefresh={refreshAll}
              fields={[
                { name: 'registrationNo', label: 'Registration Number', type: 'text', required: true },
                { name: 'vehicleType', label: 'Vehicle Type', type: 'text', required: true },
                { name: 'capacity', label: 'Capacity (Tons)', type: 'text', required: true },
                { name: 'assignedDriver', label: 'Assigned Driver', type: 'text' },
                {
                  name: 'status',
                  label: 'Status',
                  type: 'select',
                  required: true,
                  options: [
                    { value: 'available', label: 'Available' },
                    { value: 'on_route', label: 'On Route' },
                    { value: 'maintenance', label: 'Maintenance' },
                  ],
                },
                { name: 'notes', label: 'Notes', type: 'textarea' },
              ]}
              columns={[
                { key: 'registrationNo', label: 'Registration' },
                { key: 'vehicleType', label: 'Type' },
                { key: 'capacity', label: 'Capacity' },
                { key: 'assignedDriver', label: 'Driver' },
                { key: 'status', label: 'Status' },
              ]}
            />
          ) : null}

          {section === 'drivers' ? (
            <DataManager<Driver>
              title="Drivers Directory"
              collectionName="drivers"
              idPrefix="drv"
              items={drivers}
              onRefresh={refreshAll}
              fields={[
                { name: 'name', label: 'Driver Name', type: 'text', required: true },
                { name: 'phone', label: 'Phone Number', type: 'text', required: true },
                { name: 'licenseNo', label: 'License #', type: 'text' },
                { name: 'assignedVehicle', label: 'Assigned Vehicle', type: 'text' },
                {
                  name: 'status',
                  label: 'Status',
                  type: 'select',
                  required: true,
                  options: [
                    { value: 'active', label: 'Active' },
                    { value: 'on_leave', label: 'On Leave' },
                    { value: 'inactive', label: 'Inactive' },
                  ],
                },
              ]}
              columns={[
                { key: 'name', label: 'Name' },
                { key: 'phone', label: 'Phone' },
                { key: 'licenseNo', label: 'License' },
                { key: 'assignedVehicle', label: 'Vehicle' },
                { key: 'status', label: 'Status' },
              ]}
            />
          ) : null}

          {section === 'accounting' ? (
            <div className="space-y-8">
              <AccountingReports
                sales={sales}
                purchases={purchases}
                expenses={expenses}
                bookings={bookings}
              />
              <DataManager<Payment>
                title="Cash & Bank Payments Ledger"
                collectionName="payments"
                idPrefix="pay"
                hasUpdatedAt={false}
                items={payments}
                onRefresh={refreshAll}
                fields={[
                  {
                    name: 'partyType',
                    label: 'Account Type',
                    type: 'select',
                    required: true,
                    options: [
                      { value: 'customer', label: 'Customer' },
                      { value: 'supplier', label: 'Supplier' },
                      { value: 'transport', label: 'Transport' },
                    ],
                  },
                  { name: 'partyName', label: 'Party Name', type: 'text', required: true },
                  {
                    name: 'direction',
                    label: 'Direction',
                    type: 'select',
                    required: true,
                    options: [
                      { value: 'received', label: 'Cash Received' },
                      { value: 'paid', label: 'Cash Paid' },
                    ],
                  },
                  { name: 'amount', label: 'Amount (PKR)', type: 'number', required: true },
                  {
                    name: 'method',
                    label: 'Payment Method',
                    type: 'select',
                    required: true,
                    options: [
                      { value: 'cash', label: 'Cash' },
                      { value: 'bank', label: 'Bank' },
                      { value: 'easypaisa', label: 'EasyPaisa' },
                      { value: 'jazzcash', label: 'JazzCash' },
                    ],
                  },
                  { name: 'paymentDate', label: 'Date', type: 'date', required: true, defaultValue: today },
                  { name: 'notes', label: 'Notes', type: 'text' },
                ]}
                columns={[
                  { key: 'paymentDate', label: 'Date' },
                  { key: 'partyType', label: 'Type' },
                  { key: 'partyName', label: 'Party' },
                  { key: 'direction', label: 'In/Out' },
                  { key: 'amount', label: 'Amount', align: 'right', render: (p) => formatPKR(p.amount) },
                  { key: 'method', label: 'Method' },
                ]}
              />
            </div>
          ) : null}

          {section === 'expenses' ? (
            <DataManager<Expense>
              title="Business Expenses"
              collectionName="expenses"
              idPrefix="exp"
              hasUpdatedAt={false}
              items={expenses}
              onRefresh={refreshAll}
              fields={[
                { name: 'title', label: 'Expense Title', type: 'text', required: true },
                {
                  name: 'department',
                  label: 'Department',
                  type: 'select',
                  required: true,
                  options: [
                    { value: 'agriculture', label: 'Agricultural Center' },
                    { value: 'transport', label: 'Goods Transport' },
                    { value: 'general', label: 'General' },
                  ],
                },
                { name: 'category', label: 'Category (e.g., Fuel, Rent, Salaries)', type: 'text', required: true },
                { name: 'amount', label: 'Amount (PKR)', type: 'number', required: true },
                { name: 'expenseDate', label: 'Date', type: 'date', required: true, defaultValue: today },
                { name: 'notes', label: 'Notes', type: 'textarea' },
              ]}
              columns={[
                { key: 'expenseDate', label: 'Date' },
                { key: 'title', label: 'Title' },
                { key: 'department', label: 'Department' },
                { key: 'category', label: 'Category' },
                { key: 'amount', label: 'Amount', align: 'right', render: (e) => formatPKR(e.amount) },
              ]}
            />
          ) : null}

          {section === 'invoices' ? (
            <InvoicesManager invoices={invoices} onRefresh={refreshAll} />
          ) : null}

          {section === 'reports' ? (
            <AccountingReports
              sales={sales}
              purchases={purchases}
              expenses={expenses}
              bookings={bookings}
            />
          ) : null}

          {section === 'gallery' ? (
            <DataManager<GalleryItem>
              title="Company Gallery"
              collectionName="gallery"
              idPrefix="gal"
              hasUpdatedAt={false}
              items={gallery}
              onRefresh={refreshAll}
              fields={[
                { name: 'titleEn', label: 'Title (English)', type: 'text', required: true },
                { name: 'titleUr', label: 'عنوان (اردو)', type: 'text', required: true },
                { name: 'imageUrl', label: 'Image URL', type: 'text', required: true },
                {
                  name: 'category',
                  label: 'Category',
                  type: 'select',
                  required: true,
                  options: [
                    { value: 'center', label: 'Center' },
                    { value: 'transport', label: 'Transport' },
                    { value: 'orchards', label: 'Orchards' },
                    { value: 'products', label: 'Products' },
                  ],
                },
                { name: 'published', label: 'Published', type: 'checkbox', defaultValue: true },
              ]}
              columns={[
                { key: 'titleEn', label: 'English Title' },
                { key: 'titleUr', label: 'Urdu Title' },
                { key: 'category', label: 'Category' },
                { key: 'published', label: 'Status', render: (g) => (g.published ? 'Published' : 'Hidden') },
              ]}
            />
          ) : null}

          {section === 'announcements' ? (
            <DataManager<Announcement>
              title="Company Announcements"
              collectionName="announcements"
              idPrefix="ann"
              items={announcements}
              onRefresh={refreshAll}
              fields={[
                { name: 'titleEn', label: 'Title (English)', type: 'text', required: true },
                { name: 'titleUr', label: 'عنوان (اردو)', type: 'text', required: true },
                { name: 'bodyEn', label: 'Details (English)', type: 'textarea', required: true },
                { name: 'bodyUr', label: 'تفصیل (اردو)', type: 'textarea', required: true },
                { name: 'dateLabel', label: 'Date', type: 'date', defaultValue: today },
                { name: 'published', label: 'Published', type: 'checkbox', defaultValue: true },
              ]}
              columns={[
                { key: 'dateLabel', label: 'Date' },
                { key: 'titleEn', label: 'English Title' },
                { key: 'titleUr', label: 'Urdu Title' },
                { key: 'published', label: 'Status', render: (a) => (a.published ? 'Published' : 'Draft') },
              ]}
            />
          ) : null}

          {section === 'website_settings' ? (
            <AdminSettings
              mode="website"
              onOpenChangePassword={() => setPasswordModalOpen(true)}
            />
          ) : null}

          {section === 'admin_settings' ? (
            <AdminSettings
              mode="admin"
              onOpenChangePassword={() => setPasswordModalOpen(true)}
            />
          ) : null}
        </main>
      </div>

      {passwordModalOpen ? (
        <ChangePasswordModal onClose={() => setPasswordModalOpen(false)} />
      ) : null}
    </div>
  );
}
