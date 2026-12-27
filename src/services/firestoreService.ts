import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, storage } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import { COMPANY, MEDIA, PRODUCT_CATEGORIES } from '../constants/company';
import { generateDocId, todayISO } from '../utils/format';
import type {
  Announcement,
  CategoryItem,
  CompanySettings,
  GalleryItem,
  Product,
  Purchase,
  Sale,
} from '../types/models';

// Clean undefined keys before sending to Firestore (rules enforce strict key allowlists)
export function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

// ---- Public Storefront Reads (strictly filtered published == true) ----
export async function fetchPublicProducts(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), where('published', '==', true), limit(120));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch (err) {
    console.warn('Public products fetch skipped or unavailable:', err);
    return [];
  }
}

export async function fetchPublicProductById(id: string): Promise<Product | null> {
  try {
    const snap = await getDoc(doc(db, 'products', id));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Product, 'id'>) };
  } catch (err) {
    console.warn('Product fetch failed:', err);
    return null;
  }
}

export async function fetchPublicCategories(): Promise<CategoryItem[]> {
  try {
    const q = query(collection(db, 'categories'), where('published', '==', true), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryItem, 'id'>) }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch {
    return [];
  }
}

export async function fetchPublicAnnouncements(): Promise<Announcement[]> {
  try {
    const q = query(collection(db, 'announcements'), where('published', '==', true), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Announcement, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchPublicGallery(): Promise<GalleryItem[]> {
  try {
    const q = query(collection(db, 'gallery'), where('published', '==', true), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryItem, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchPublicSettings(): Promise<CompanySettings | null> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'public'));
    if (!snap.exists()) return null;
    return snap.data() as CompanySettings;
  } catch {
    return null;
  }
}

// ---- Admin Generic Collection Helpers ----
export async function adminListCollection<T extends { id: string }>(
  colName: string,
  maxItems = 150,
): Promise<T[]> {
  try {
    const q = query(collection(db, colName), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, 'id'>) }) as T);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colName);
  }
}

export async function adminCreateDoc(
  colName: string,
  id: string,
  data: Record<string, unknown>,
  includeUpdatedAt = true,
): Promise<void> {
  try {
    const payload = stripUndefined({
      ...data,
      createdAt: serverTimestamp(),
      ...(includeUpdatedAt ? { updatedAt: serverTimestamp() } : {}),
    });
    await setDoc(doc(db, colName, id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `${colName}/${id}`);
  }
}

export async function adminUpdateDoc(
  colName: string,
  id: string,
  data: Record<string, unknown>,
  includeUpdatedAt = true,
): Promise<void> {
  try {
    const payload = stripUndefined({
      ...data,
      ...(includeUpdatedAt ? { updatedAt: serverTimestamp() } : {}),
    });
    await updateDoc(doc(db, colName, id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${colName}/${id}`);
  }
}

export async function adminDeleteDoc(colName: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${colName}/${id}`);
  }
}

export async function adminSaveSettings(data: Omit<CompanySettings, 'updatedAt'>): Promise<void> {
  try {
    await setDoc(
      doc(db, 'settings', 'public'),
      stripUndefined({ ...data, updatedAt: serverTimestamp() }),
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/public');
  }
}

// ---- Atomic Inventory Sale Transaction ----
export async function recordAtomicSale(saleInput: Omit<Sale, 'id' | 'createdAt'>): Promise<string> {
  const saleId = generateDocId('sale');
  try {
    await runTransaction(db, async (tx) => {
      let prevStock = 0;
      let newStock = 0;
      let productRef = null;

      if (saleInput.productId) {
        productRef = doc(db, 'products', saleInput.productId);
        const prodSnap = await tx.get(productRef);
        if (prodSnap.exists()) {
          prevStock = Number(prodSnap.data().stock || 0);
          const delta = saleInput.isReturn ? saleInput.quantity : -saleInput.quantity;
          newStock = Math.max(0, prevStock + delta);
        }
      }

      tx.set(
        doc(db, 'sales', saleId),
        stripUndefined({
          ...saleInput,
          createdAt: serverTimestamp(),
        }),
      );

      if (productRef) {
        tx.update(productRef, {
          stock: newStock,
          available: newStock > 0,
          updatedAt: serverTimestamp(),
        });
        const invId = generateDocId('invtx');
        tx.set(doc(db, 'inventoryTransactions', invId), {
          productId: saleInput.productId,
          productName: saleInput.productName,
          type: saleInput.isReturn ? 'sale_return' : 'sale',
          quantityChange: saleInput.isReturn ? saleInput.quantity : -saleInput.quantity,
          previousStock: prevStock,
          newStock,
          referenceNo: saleInput.invoiceNumber,
          notes: `Customer: ${saleInput.customerName}`,
          createdAt: serverTimestamp(),
        });
      }

      if (saleInput.customerId && !saleInput.isReturn) {
        const custRef = doc(db, 'customers', saleInput.customerId);
        const custSnap = await tx.get(custRef);
        if (custSnap.exists()) {
          const c = custSnap.data();
          const totalPurchases = Number(c.totalPurchases || 0) + saleInput.totalAmount;
          const totalPayments = Number(c.totalPayments || 0) + saleInput.paidAmount;
          const remainingBalance = Number(c.previousBalance || 0) + totalPurchases - totalPayments;
          tx.update(custRef, {
            totalPurchases,
            totalPayments,
            remainingBalance,
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
    return saleId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `sales/${saleId}`);
  }
}

// ---- Atomic Inventory Purchase Transaction ----
export async function recordAtomicPurchase(
  purchaseInput: Omit<Purchase, 'id' | 'createdAt'>,
): Promise<string> {
  const purchaseId = generateDocId('pur');
  try {
    await runTransaction(db, async (tx) => {
      let prevStock = 0;
      let newStock = 0;
      let productRef = null;

      if (purchaseInput.productId) {
        productRef = doc(db, 'products', purchaseInput.productId);
        const prodSnap = await tx.get(productRef);
        if (prodSnap.exists()) {
          prevStock = Number(prodSnap.data().stock || 0);
          const delta = purchaseInput.isReturn ? -purchaseInput.quantity : purchaseInput.quantity;
          newStock = Math.max(0, prevStock + delta);
        }
      }

      tx.set(
        doc(db, 'purchases', purchaseId),
        stripUndefined({
          ...purchaseInput,
          createdAt: serverTimestamp(),
        }),
      );

      if (productRef) {
        tx.update(productRef, {
          stock: newStock,
          purchasePrice: purchaseInput.unitCost,
          available: newStock > 0,
          updatedAt: serverTimestamp(),
        });
        const invId = generateDocId('invtx');
        tx.set(doc(db, 'inventoryTransactions', invId), {
          productId: purchaseInput.productId,
          productName: purchaseInput.productName,
          type: purchaseInput.isReturn ? 'purchase_return' : 'purchase',
          quantityChange: purchaseInput.isReturn ? -purchaseInput.quantity : purchaseInput.quantity,
          previousStock: prevStock,
          newStock,
          referenceNo: purchaseInput.referenceNo,
          notes: `Supplier: ${purchaseInput.supplierName}`,
          createdAt: serverTimestamp(),
        });
      }

      if (purchaseInput.supplierId && !purchaseInput.isReturn) {
        const supRef = doc(db, 'suppliers', purchaseInput.supplierId);
        const supSnap = await tx.get(supRef);
        if (supSnap.exists()) {
          const s = supSnap.data();
          const totalPurchases = Number(s.totalPurchases || 0) + purchaseInput.totalAmount;
          const totalPayments = Number(s.totalPayments || 0) + purchaseInput.paidAmount;
          const outstandingBalance = totalPurchases - totalPayments;
          tx.update(supRef, {
            totalPurchases,
            totalPayments,
            outstandingBalance,
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
    return purchaseId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `purchases/${purchaseId}`);
  }
}

// ---- Firebase Storage Upload ----
export async function uploadImageFile(file: File, folder = 'products'): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageRef = ref(storage, `${folder}/${Date.now()}_${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

// ---- Explicit One-Time Starter Seed (Admin Button Only) ----
export async function seedStarterBusinessData(): Promise<void> {
  try {
    const batch = writeBatch(db);

    // Company settings
    batch.set(doc(db, 'settings', 'public'), {
      companyNameUr: COMPANY.nameUr,
      companyNameEn: COMPANY.nameEn,
      addressUr: COMPANY.addressUr,
      addressEn: COMPANY.addressEn,
      whatsappDisplay: COMPANY.whatsappDisplay,
      whatsappIntl: COMPANY.whatsappIntl,
      logoUrl: COMPANY.bannerImage,
      heroTaglineUr: 'زرعی ترقی ہماری پہچان — ترقی، خدمت، اعتماد',
      heroTaglineEn: 'Progress, Service & Trust — Pishin Valley',
      announcementBannerUr: 'نیا موسمی اسٹاک اور باغات کی ادویات دستیاب ہیں',
      announcementBannerEn: 'Fresh seasonal orchard inputs & fertilizers now in stock',
      updatedAt: serverTimestamp(),
    });

    // Categories
    PRODUCT_CATEGORIES.forEach((cat, idx) => {
      batch.set(doc(db, 'categories', `cat_${cat.slug}`), {
        slug: cat.slug,
        nameUr: cat.nameUr,
        nameEn: cat.nameEn,
        sortOrder: idx + 1,
        published: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // 6 Starter Products
    const starterProducts = [
      {
        id: 'prod_urea_50kg',
        sku: 'FRT-UREA-50',
        nameEn: 'Premium Urea Fertilizer (50 kg)',
        nameUr: 'اعلیٰ یوریا کھاد (50 کلوگرام بوری)',
        category: 'fertilizers',
        brand: 'AgriGold',
        descriptionEn: 'High-nitrogen granular urea ideal for wheat, orchards, and seasonal vegetable crops.',
        descriptionUr: 'گندم، باغات اور موسمی سبزیوں کے لیے بہترین نائٹروجن یوریا کھاد۔',
        purchasePrice: 4100,
        sellingPrice: 4650,
        stock: 140,
        lowStockThreshold: 25,
        unit: '50 kg bag',
        images: [MEDIA.fertilizerBags],
        featured: true,
        available: true,
        published: true,
      },
      {
        id: 'prod_dap_50kg',
        sku: 'FRT-DAP-50',
        nameEn: 'DAP Granular Fertilizer (50 kg)',
        nameUr: 'ڈی اے پی کھاد (50 کلوگرام بوری)',
        category: 'fertilizers',
        brand: 'Pishin Agro',
        descriptionEn: 'Phosphate-rich base fertilizer supporting strong root development in apple orchards.',
        descriptionUr: 'سیب کے باغات اور مضبوط جڑوں کے لیے فاسفورس سے بھرپور ڈی اے پی کھاد۔',
        purchasePrice: 11200,
        sellingPrice: 12100,
        discountPrice: 11850,
        stock: 65,
        lowStockThreshold: 15,
        unit: '50 kg bag',
        images: [MEDIA.fertilizerBags],
        featured: true,
        available: true,
        published: true,
      },
      {
        id: 'prod_fungicide_orchard',
        sku: 'FNG-ORC-500',
        nameEn: 'Orchard Shield Fungicide (500 ml)',
        nameUr: 'آرچرڈ شیلڈ پھپھوندی کش دوا (500 ملی لیٹر)',
        category: 'fungicides',
        brand: 'CropGuard',
        descriptionEn: 'Broad-spectrum fungicide for apple scab, powdery mildew, and orchard leaf protection.',
        descriptionUr: 'سیب کے باغات کو پھپھوندی اور پتوں کی بیماریوں سے بچانے کے لیے مؤثر دوا۔',
        purchasePrice: 1450,
        sellingPrice: 1850,
        stock: 48,
        lowStockThreshold: 10,
        unit: '500 ml bottle',
        expiryDate: '2028-06-30',
        images: [MEDIA.agriMedicine],
        featured: true,
        available: true,
        published: true,
      },
      {
        id: 'prod_insecticide_pro',
        sku: 'INS-PRO-250',
        nameEn: 'Codling Guard Insecticide (250 ml)',
        nameUr: 'کیڑے مار سپرے کوڈلنگ گارڈ (250 ملی لیٹر)',
        category: 'insecticides',
        brand: 'CropGuard',
        descriptionEn: 'Targeted protection against codling moth, aphids, and fruit borers in Balochistan orchards.',
        descriptionUr: 'بلوچستان کے باغات میں سنڈی، تیلے اور کیڑوں کے خاتمے کے لیے معیاری دوا۔',
        purchasePrice: 1200,
        sellingPrice: 1550,
        stock: 32,
        lowStockThreshold: 10,
        unit: '250 ml bottle',
        expiryDate: '2027-12-15',
        images: [MEDIA.agriMedicine],
        featured: true,
        available: true,
        published: true,
      },
      {
        id: 'prod_wheat_seed_cert',
        sku: 'SED-WHT-40',
        nameEn: 'Certified Wheat Seed (40 kg)',
        nameUr: 'سرٹیفائیڈ گندم کا بیج (40 کلوگرام)',
        category: 'seeds',
        brand: 'Balochistan Seeds',
        descriptionEn: 'High-germination, disease-tolerant wheat seed selected for arid highland soils.',
        descriptionUr: 'خشک اور پہاڑی زمینوں میں بہترین پیداوار کے لیے تصدیق شدہ گندم کا بیج۔',
        purchasePrice: 4800,
        sellingPrice: 5400,
        stock: 80,
        lowStockThreshold: 15,
        unit: '40 kg bag',
        images: [MEDIA.certifiedSeeds],
        featured: true,
        available: true,
        published: true,
      },
      {
        id: 'prod_herbicide_clean',
        sku: 'HRB-CLN-1L',
        nameEn: 'WeedClear Selective Herbicide (1 L)',
        nameUr: 'ویڈ کلیئر جڑی بوٹی مار دوا (1 لیٹر)',
        category: 'herbicides',
        brand: 'GreenLine',
        descriptionEn: 'Fast-acting selective herbicide for orchards and field crops.',
        descriptionUr: 'باغات اور فصلوں میں جڑی بوٹیوں کے تیز رفتار خاتمے کے لیے بہترین دوا۔',
        purchasePrice: 1600,
        sellingPrice: 1980,
        stock: 22,
        lowStockThreshold: 8,
        unit: '1 L bottle',
        expiryDate: '2028-03-01',
        images: [MEDIA.agriMedicine],
        featured: false,
        available: true,
        published: true,
      },
    ];

    starterProducts.forEach((p) => {
      batch.set(doc(db, 'products', p.id), {
        ...p,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // Public announcement
    batch.set(doc(db, 'announcements', 'ann_seasonal_stock'), {
      titleUr: 'موسمی کھادیں اور زرعی ادویات دستیاب ہیں',
      titleEn: 'Seasonal Fertilizers & Orchard Inputs Now Available',
      bodyUr: 'بند خوشدل خان روڈ پشین پر تازہ یوریا، ڈی اے پی، معیاری بیج اور پھپھوندی کش ادویات کا مکمل اسٹاک پہنچ چکا ہے۔',
      bodyEn: 'Fresh stock of urea, DAP, certified seeds, and orchard protection products has arrived at our Pishin center.',
      dateLabel: todayISO(),
      published: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Gallery items
    const galleryItems = [
      { id: 'gal_banner', titleUr: 'ہمارا سرکاری تعارف', titleEn: 'Official Company Banner', imageUrl: MEDIA.companyBanner, category: 'center' },
      { id: 'gal_orchard', titleUr: 'پشین کے سیب کے باغات', titleEn: 'Pishin Apple Orchards', imageUrl: MEDIA.heroOrchard, category: 'orchards' },
      { id: 'gal_fleet', titleUr: 'گڈز ٹرانسپورٹ فلیٹ', titleEn: 'Goods Transport Fleet', imageUrl: MEDIA.transportFleet, category: 'transport' },
      { id: 'gal_fert', titleUr: 'کھادوں کا معیاری اسٹاک', titleEn: 'Fertilizer Inventory', imageUrl: MEDIA.fertilizerBags, category: 'products' },
    ];
    galleryItems.forEach((g) => {
      batch.set(doc(db, 'gallery', g.id), {
        ...g,
        published: true,
        createdAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch_seed');
  }
}
