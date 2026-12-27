import { Link } from 'react-router-dom';
import { MessageCircle, ShoppingBag } from 'lucide-react';
import type { Product } from '../types/models';
import { useLanguage } from '../context/LanguageContext';
import { useCart } from '../context/CartContext';
import { getCategoryLabel } from '../constants/company';
import { formatPKR } from '../utils/format';
import { buildProductInquiryMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { SafeImage } from './SafeImage';

export function ProductCard({ product }: { product: Product }) {
  const { lang, t } = useLanguage();
  const { addToCart } = useCart();

  const hasDiscount =
    product.discountPrice !== undefined &&
    product.discountPrice > 0 &&
    product.discountPrice < product.sellingPrice;
  const activePrice = hasDiscount ? product.discountPrice! : product.sellingPrice;
  const isAvailable = product.available && product.stock > 0;
  const displayName = lang === 'ur' ? product.nameUr : product.nameEn;

  const waUrl = buildWhatsAppUrl(buildProductInquiryMessage(product, 1, lang));

  return (
    <article className="group bg-white border border-[#E3DDD0] rounded-lg overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <Link to={`/product/${product.id}`} className="block aspect-[4/3] bg-[#EDE8DC] overflow-hidden">
        <SafeImage
          src={product.images?.[0]}
          alt={displayName}
          fallbackLabel={displayName}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#596D62] mb-1.5">
          <span className="truncate">{getCategoryLabel(product.category, lang)}</span>
          <span className="shrink-0" aria-hidden="true">
            ·
          </span>
          <span className={isAvailable ? 'text-[#115E3F] font-medium shrink-0' : 'text-[#9E2A2B] shrink-0'}>
            {isAvailable ? t.store.inStock : t.store.outOfStock}
          </span>
        </div>

        <Link to={`/product/${product.id}`} className="flex-1">
          <h3 className="text-[15px] font-semibold text-[#0C2E20] leading-snug line-clamp-2 hover:text-[#115E3F] transition-colors">
            {displayName}
          </h3>
          {product.brand ? (
            <p className="text-xs text-[#6B7A72] mt-0.5 truncate">{product.brand}</p>
          ) : null}
        </Link>

        <div className="mt-3 pt-3 border-t border-[#EFECE3] flex items-baseline gap-2">
          <span className="text-base font-semibold font-mono tabular-nums text-[#0C2E20]">
            {formatPKR(activePrice)}
          </span>
          {hasDiscount ? (
            <span className="text-xs font-mono tabular-nums text-[#8A948F] line-through">
              {formatPKR(product.sellingPrice)}
            </span>
          ) : null}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2">
          <button
            type="button"
            disabled={!isAvailable}
            onClick={() => addToCart(product, 1)}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 bg-[#0C2E20] text-white text-xs font-semibold rounded-md hover:bg-[#115E3F] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{t.store.addToCart}</span>
          </button>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 bg-[#F4F8F5] text-[#115E3F] border border-[#CFE0D6] text-xs font-semibold rounded-md hover:bg-[#E4F0E8] transition-colors urdu-text leading-normal"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{t.store.orderWhatsapp}</span>
          </a>
        </div>
      </div>
    </article>
  );
}
