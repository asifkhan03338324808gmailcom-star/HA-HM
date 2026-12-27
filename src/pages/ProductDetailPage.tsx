import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, Minus, Plus, ShoppingBag } from 'lucide-react';
import { getCategoryLabel } from '../constants/company';
import { useLanguage } from '../context/LanguageContext';
import { useCart } from '../context/CartContext';
import { fetchPublicProductById } from '../services/firestoreService';
import type { Product } from '../types/models';
import { formatPKR } from '../utils/format';
import { buildProductInquiryMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { SafeImage } from '../components/SafeImage';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { lang, t } = useLanguage();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!id) return;
    let active = true;
    fetchPublicProductById(id).then((data) => {
      if (!active) return;
      setProduct(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-96 bg-[#EDE8DC] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-xl font-semibold text-[#0C2E20]">{t.common.empty}</h1>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0C2E20] text-white text-sm font-medium rounded-md"
        >
          {t.store.backToStore}
        </Link>
      </div>
    );
  }

  const images = product.images && product.images.length > 0 ? product.images : [''];
  const hasDiscount =
    product.discountPrice !== undefined &&
    product.discountPrice > 0 &&
    product.discountPrice < product.sellingPrice;
  const activePrice = hasDiscount ? product.discountPrice! : product.sellingPrice;
  const isAvailable = product.available && product.stock > 0;
  const waUrl = buildWhatsAppUrl(buildProductInquiryMessage(product, quantity, lang));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/products"
        className="inline-flex items-center gap-2 text-sm text-[#395246] hover:text-[#0C2E20] mb-6"
      >
        <ArrowLeft className={`w-4 h-4 ${lang === 'ur' ? 'rotate-180' : ''}`} />
        <span>{t.store.backToStore}</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-6 space-y-3">
          <div className="aspect-[4/3] bg-white border border-[#E3DDD0] rounded-xl overflow-hidden">
            <SafeImage
              src={images[activeImage]}
              alt={lang === 'ur' ? product.nameUr : product.nameEn}
              fallbackLabel={lang === 'ur' ? product.nameUr : product.nameEn}
              className="w-full h-full object-cover"
            />
          </div>
          {images.length > 1 ? (
            <div className="flex gap-2.5 overflow-x-auto">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`w-20 h-16 rounded-md overflow-hidden border-2 shrink-0 cursor-pointer ${
                    activeImage === idx ? 'border-[#115E3F]' : 'border-[#DCD4C2]'
                  }`}
                >
                  <SafeImage src={img} alt={`Thumbnail ${idx + 1}`} />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="lg:col-span-6 bg-white border border-[#E3DDD0] rounded-xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2 text-xs text-[#596D62]">
            <span>{getCategoryLabel(product.category, lang)}</span>
            <span aria-hidden="true">·</span>
            <span className={isAvailable ? 'text-[#115E3F] font-semibold' : 'text-[#9E2A2B] font-semibold'}>
              {isAvailable ? t.store.inStock : t.store.outOfStock}
            </span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#0C2E20] leading-snug">
              {lang === 'ur' ? product.nameUr : product.nameEn}
            </h1>
            <p className="text-sm text-[#596D62] mt-1">
              {lang === 'ur' ? product.nameEn : product.nameUr}
            </p>
          </div>

          <div className="flex items-baseline gap-3 pt-2 border-t border-[#EFECE3]">
            <span className="text-2xl font-bold font-mono tabular-nums text-[#0C2E20]">
              {formatPKR(activePrice)}
            </span>
            {hasDiscount ? (
              <span className="text-sm font-mono tabular-nums text-[#8A948F] line-through">
                {formatPKR(product.sellingPrice)}
              </span>
            ) : null}
            {product.unit ? (
              <span className="text-xs text-[#596D62]">/ {product.unit}</span>
            ) : null}
          </div>

          <dl className="grid grid-cols-2 gap-3 text-xs border-y border-[#EFECE3] py-4">
            <div>
              <dt className="text-[#6B7A72]">{t.store.sku}</dt>
              <dd className="font-mono text-[#0C2E20] font-medium mt-0.5">{product.sku}</dd>
            </div>
            <div>
              <dt className="text-[#6B7A72]">{t.store.brand}</dt>
              <dd className="text-[#0C2E20] font-medium mt-0.5">{product.brand || '—'}</dd>
            </div>
            {product.expiryDate ? (
              <div>
                <dt className="text-[#6B7A72]">{t.store.expiry}</dt>
                <dd className="font-mono text-[#0C2E20] font-medium mt-0.5">{product.expiryDate}</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-[#6B7A72]">{t.store.quantity}</dt>
              <dd className="font-mono tabular-nums text-[#0C2E20] font-medium mt-0.5">
                {product.stock}
              </dd>
            </div>
          </dl>

          {product.descriptionEn || product.descriptionUr ? (
            <div className="space-y-1.5">
              <h2 className="text-xs font-semibold text-[#395246]">{t.store.description}</h2>
              <p className="text-sm text-[#43564C] leading-relaxed">
                {lang === 'ur'
                  ? product.descriptionUr || product.descriptionEn
                  : product.descriptionEn || product.descriptionUr}
              </p>
            </div>
          ) : null}

          <div className="flex items-center gap-4 pt-2">
            <span className="text-xs font-medium text-[#395246]">{t.store.quantity}</span>
            <div className="inline-flex items-center border border-[#DCD4C2] rounded-md bg-[#FCFBF7]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2.5 text-[#0C2E20] hover:bg-[#EDE8DC] cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 text-sm font-mono tabular-nums text-[#0C2E20]">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="p-2.5 text-[#0C2E20] hover:bg-[#EDE8DC] cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              disabled={!isAvailable}
              onClick={() => addToCart(product, quantity)}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#0C2E20] text-white text-sm font-semibold rounded-md hover:bg-[#115E3F] disabled:opacity-45 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{t.store.addToCart}</span>
            </button>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#115E3F] text-white text-sm font-semibold rounded-md hover:bg-[#0C2E20] transition-colors urdu-text leading-normal"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>{t.store.orderWhatsapp}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
