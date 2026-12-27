import type { Timestamp } from 'firebase/firestore';

export type Language = 'ur' | 'en';

export interface Product {
  id: string;
  sku: string;
  nameUr: string;
  nameEn: string;
  category: string;
  brand: string;
  descriptionUr?: string;
  descriptionEn?: string;
  purchasePrice: number;
  sellingPrice: number;
  discountPrice?: number;
  stock: number;
  lowStockThreshold?: number;
  unit?: string;
  expiryDate?: string;
  images?: string[];
  featured?: boolean;
  available: boolean;
  published: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CategoryItem {
  id: string;
  slug: string;
  nameUr: string;
  nameEn: string;
  descriptionUr?: string;
  descriptionEn?: string;
  sortOrder: number;
  published: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface OrderItem {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  itemsSummary?: string;
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'dispatched' | 'completed' | 'cancelled';
  notes?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  previousBalance: number;
  totalPurchases: number;
  totalPayments: number;
  remainingBalance: number;
  notes?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  address: string;
  productsSupplied?: string;
  totalPurchases: number;
  totalPayments: number;
  outstandingBalance: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Purchase {
  id: string;
  referenceNo: string;
  supplierId?: string;
  supplierName: string;
  productId?: string;
  productName: string;
  quantity: number;
  unitCost: number;
  totalAmount: number;
  paidAmount: number;
  purchaseDate: string;
  isReturn?: boolean;
  notes?: string;
  createdAt?: Timestamp | null;
}

export interface Sale {
  id: string;
  invoiceNumber: string;
  customerId?: string;
  customerName: string;
  productId?: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  totalAmount: number;
  paidAmount: number;
  remainingBalance: number;
  saleDate: string;
  paymentMethod: 'cash' | 'credit' | 'bank';
  isReturn?: boolean;
  createdAt?: Timestamp | null;
}

export interface InventoryTransaction {
  id: string;
  productId: string;
  productName: string;
  type: 'purchase' | 'sale' | 'adjustment' | 'purchase_return' | 'sale_return';
  quantityChange: number;
  previousStock: number;
  newStock: number;
  referenceNo?: string;
  notes?: string;
  createdAt?: Timestamp | null;
}

export interface TransportBooking {
  id: string;
  bookingNumber: string;
  vehicleReg: string;
  vehicleType?: string;
  driverName: string;
  driverPhone?: string;
  senderName: string;
  senderPhone?: string;
  receiverName: string;
  receiverPhone?: string;
  goodsDescription: string;
  origin: string;
  destination: string;
  charges: number;
  advancePayment: number;
  remainingBalance: number;
  bookingDate: string;
  deliveryDate?: string;
  paymentStatus: 'unpaid' | 'partial' | 'paid';
  deliveryStatus: 'booked' | 'in_transit' | 'delivered' | 'cancelled';
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Vehicle {
  id: string;
  registrationNo: string;
  vehicleType: string;
  capacity: string;
  assignedDriver?: string;
  status: 'available' | 'on_route' | 'maintenance';
  notes?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  licenseNo?: string;
  assignedVehicle?: string;
  status: 'active' | 'on_leave' | 'inactive';
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Expense {
  id: string;
  title: string;
  department: 'agriculture' | 'transport' | 'general';
  category: string;
  amount: number;
  expenseDate: string;
  notes?: string;
  createdAt?: Timestamp | null;
}

export interface Payment {
  id: string;
  partyType: 'customer' | 'supplier' | 'transport';
  partyId?: string;
  partyName: string;
  direction: 'received' | 'paid';
  amount: number;
  method: 'cash' | 'bank' | 'easypaisa' | 'jazzcash';
  paymentDate: string;
  notes?: string;
  createdAt?: Timestamp | null;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  invoiceType: 'agriculture' | 'transport';
  partyName: string;
  partyPhone?: string;
  partyAddress?: string;
  invoiceDate: string;
  subtotal: number;
  discount: number;
  totalAmount: number;
  paidAmount: number;
  remainingBalance: number;
  itemsSummary: string;
  notes?: string;
  createdAt?: Timestamp | null;
}

export interface Announcement {
  id: string;
  titleUr: string;
  titleEn: string;
  bodyUr: string;
  bodyEn: string;
  dateLabel?: string;
  published: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface GalleryItem {
  id: string;
  titleUr: string;
  titleEn: string;
  imageUrl: string;
  category: 'center' | 'transport' | 'orchards' | 'products';
  published: boolean;
  createdAt?: Timestamp | null;
}

export interface CompanySettings {
  companyNameUr: string;
  companyNameEn: string;
  addressUr: string;
  addressEn: string;
  whatsappDisplay: string;
  whatsappIntl: string;
  logoUrl?: string;
  heroTaglineUr?: string;
  heroTaglineEn?: string;
  announcementBannerUr?: string;
  announcementBannerEn?: string;
  updatedAt?: Timestamp | null;
}

export interface AdminUserRecord {
  id: string;
  uid: string;
  email: string;
  name: string;
  role: 'owner' | 'admin' | 'manager';
  active: boolean;
  createdAt?: Timestamp | null;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
