export const COMPANY = {
  nameUr: 'حاجی امان اللہ، حاجی محیب اللہ گڈز ٹرانسپورٹس کمپنی اینڈ زرعی مرکز',
  nameEn: 'Haji Amanullah, Haji Moheebullah Goods Transport Company & Agricultural Center',
  shortNameEn: 'Haji Amanullah & Haji Moheebullah',
  shortNameUr: 'حاجی امان اللہ و حاجی محیب اللہ',
  addressUr: 'پشین، بند خوشدل خان روڈ، انار گل پمپ کے سامنے',
  addressEn: 'Band Khushdil Khan Road, In front of Anargul Pump, Pishin, Balochistan, Pakistan.',
  whatsappDisplay: '03138684847',
  whatsappIntl: '923138684847',
  developerCredit: 'Made by Asif Khan',
  bootstrapAdminEmail: 'asifkhan03338324808.gmail.com@gmail.com',
  bannerImage: '/assets/aistudio/WhatsApp_Image_2026-12-27_at_8.30.15_AM_1d742b58.jpeg',
} as const;

export const MEDIA = {
  heroOrchard: '/src/assets/images/hero_agri_orchard_1798345034143.jpg',
  transportFleet: '/src/assets/images/fleet_goods_transport_1798345034245.jpg',
  fertilizerBags: '/src/assets/images/product_fertilizer_bags_1798345034457.jpg',
  agriMedicine: '/src/assets/images/product_agri_medicine_1798345033456.jpg',
  certifiedSeeds: '/src/assets/images/product_certified_seeds_1798345034314.jpg',
  companyBanner: COMPANY.bannerImage,
} as const;

export const PRODUCT_CATEGORIES = [
  { slug: 'agricultural-medicines', nameEn: 'Agricultural Medicines', nameUr: 'زرعی ادویات', image: MEDIA.agriMedicine },
  { slug: 'fertilizers', nameEn: 'Fertilizers', nameUr: 'کھادیں', image: MEDIA.fertilizerBags },
  { slug: 'seeds', nameEn: 'Seeds', nameUr: 'بیج', image: MEDIA.certifiedSeeds },
  { slug: 'fungicides', nameEn: 'Fungicides', nameUr: 'پھپھوندی کش ادویات', image: MEDIA.agriMedicine },
  { slug: 'insecticides', nameEn: 'Insecticides', nameUr: 'کیڑے مار ادویات', image: MEDIA.agriMedicine },
  { slug: 'herbicides', nameEn: 'Herbicides', nameUr: 'جڑی بوٹی مار ادویات', image: MEDIA.agriMedicine },
  { slug: 'farming-equipment', nameEn: 'Farming Equipment', nameUr: 'زرعی آلات و مشینری', image: MEDIA.heroOrchard },
  { slug: 'orchard-products', nameEn: 'Orchard Products', nameUr: 'باغات کی مصنوعات', image: MEDIA.heroOrchard },
  { slug: 'other-supplies', nameEn: 'Other Agricultural Supplies', nameUr: 'دیگر زرعی سامان', image: MEDIA.fertilizerBags },
] as const;

export function getCategoryLabel(slug: string, lang: 'ur' | 'en'): string {
  const match = PRODUCT_CATEGORIES.find((c) => c.slug === slug);
  if (!match) return slug;
  return lang === 'ur' ? match.nameUr : match.nameEn;
}
