import { COMPANY } from '../constants/company';
import type { CartItem, Product } from '../types/models';

const WA_BASE = `https://wa.me/${COMPANY.whatsappIntl}`;

export function buildWhatsAppUrl(message: string): string {
  return `${WA_BASE}?text=${encodeURIComponent(message)}`;
}

export function buildProductInquiryMessage(product: Product, quantity: number, lang: 'ur' | 'en'): string {
  const unitPrice = product.discountPrice && product.discountPrice > 0 && product.discountPrice < product.sellingPrice
    ? product.discountPrice
    : product.sellingPrice;
  const priceText = `PKR ${unitPrice.toLocaleString('en-PK')}`;

  if (lang === 'en') {
    const lines = [
      'Assalam-o-Alaikum!',
      '',
      `I would like to inquire about the following product from ${COMPANY.nameEn}:`,
      `Product Name: ${product.nameEn}`,
      `Price: ${priceText}`,
      `Quantity: ${quantity}`,
      ...(product.sku ? [`Product Code: ${product.sku}`] : []),
      '',
      'Please confirm availability and details.',
      'Thank you!',
    ];
    return lines.join('\n');
  }

  const lines = [
    'السلام علیکم!',
    '',
    'میں آپ کے زرعی مرکز سے درج ذیل پروڈکٹ کے بارے میں معلومات حاصل کرنا چاہتا ہوں۔',
    '',
    `پروڈکٹ کا نام: ${product.nameUr || product.nameEn}`,
    '',
    `قیمت: ${priceText}`,
    '',
    `مقدار: ${quantity}`,
    ...(product.sku ? ['', `پروڈکٹ کوڈ: ${product.sku}`] : []),
    '',
    'براہ کرم اس پروڈکٹ کی دستیابی اور مزید تفصیلات بتا دیں۔',
    '',
    'شکریہ!',
  ];
  return lines.join('\n');
}

export function buildCartOrderMessage(
  items: CartItem[],
  customer: { name: string; phone: string; address: string },
  lang: 'ur' | 'en',
): string {
  const total = items.reduce((sum, item) => {
    const price =
      item.product.discountPrice && item.product.discountPrice > 0 && item.product.discountPrice < item.product.sellingPrice
        ? item.product.discountPrice
        : item.product.sellingPrice;
    return sum + price * item.quantity;
  }, 0);

  if (lang === 'en') {
    const itemLines = items.map((item, idx) => {
      const price =
        item.product.discountPrice && item.product.discountPrice > 0 && item.product.discountPrice < item.product.sellingPrice
          ? item.product.discountPrice
          : item.product.sellingPrice;
      return `${idx + 1}. ${item.product.nameEn}${item.product.sku ? ` (${item.product.sku})` : ''} — Qty: ${item.quantity} × PKR ${price.toLocaleString('en-PK')} = PKR ${(price * item.quantity).toLocaleString('en-PK')}`;
    });

    return [
      `Assalam-o-Alaikum! New Order Inquiry — ${COMPANY.nameEn}`,
      '',
      ...itemLines,
      '',
      `Estimated Total: PKR ${total.toLocaleString('en-PK')}`,
      `Customer Name: ${customer.name}`,
      `Phone: ${customer.phone}`,
      `Delivery Address: ${customer.address}`,
      '',
      'Please confirm stock availability and delivery details. Thank you!',
    ].join('\n');
  }

  const itemLines = items.map((item, idx) => {
    const price =
      item.product.discountPrice && item.product.discountPrice > 0 && item.product.discountPrice < item.product.sellingPrice
        ? item.product.discountPrice
        : item.product.sellingPrice;
    return `${idx + 1}. ${item.product.nameUr || item.product.nameEn}${item.product.sku ? ` (${item.product.sku})` : ''} — مقدار: ${item.quantity} × PKR ${price.toLocaleString('en-PK')} = PKR ${(price * item.quantity).toLocaleString('en-PK')}`;
  });

  return [
    'السلام علیکم! نیا آرڈر',
    COMPANY.nameUr,
    '',
    ...itemLines,
    '',
    `تخمینی کل رقم: PKR ${total.toLocaleString('en-PK')}`,
    `کسٹمر کا نام: ${customer.name}`,
    `فون نمبر: ${customer.phone}`,
    `پتہ: ${customer.address}`,
    '',
    'براہ کرم دستیابی اور ڈیلیوری کی تفصیلات بتا دیں۔ شکریہ!',
  ].join('\n');
}

export function buildTransportInquiryMessage(
  data: { senderName: string; phone: string; origin: string; destination: string; goods: string; date: string },
  lang: 'ur' | 'en',
): string {
  if (lang === 'en') {
    return [
      `Assalam-o-Alaikum! Transport Booking Inquiry — ${COMPANY.nameEn}`,
      '',
      `Sender: ${data.senderName}`,
      `Phone: ${data.phone}`,
      `From: ${data.origin}`,
      `To: ${data.destination}`,
      `Goods: ${data.goods}`,
      ...(data.date ? [`Preferred Date: ${data.date}`] : []),
      '',
      'Please share vehicle availability and estimated fare.',
    ].join('\n');
  }

  return [
    'السلام علیکم! ٹرانسپورٹ بکنگ کی درخواست',
    COMPANY.nameUr,
    '',
    `بھیجنے والے کا نام: ${data.senderName}`,
    `فون نمبر: ${data.phone}`,
    `روانگی: ${data.origin}`,
    `منزل: ${data.destination}`,
    `مال کی تفصیل: ${data.goods}`,
    ...(data.date ? [`تاریخ: ${data.date}`] : []),
    '',
    'براہ کرم گاڑی کی دستیابی اور کرایہ بتا دیں۔ شکریہ!',
  ].join('\n');
}
