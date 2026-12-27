import { useState, type FormEvent } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { SafeImage } from './SafeImage';
import { formatPKR } from '../utils/format';
import { buildCartOrderMessage, buildWhatsAppUrl } from '../utils/whatsapp';

export function CartDrawer() {
  const { items, isOpen, subtotal, closeCart, updateQuantity, removeFromCart, clearCart } = useCart();
  const { lang, dir, t } = useLanguage();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [preparedUrl, setPreparedUrl] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCheckout = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !address.trim()) {
      setError(
        lang === 'ur'
          ? 'براہ کرم اپنا نام، فون نمبر اور پتہ درج کریں۔'
          : 'Please enter your name, phone number, and delivery address.',
      );
      return;
    }
    setError('');
    const message = buildCartOrderMessage(items, { name: name.trim(), phone: phone.trim(), address: address.trim() }, lang);
    const url = buildWhatsAppUrl(message);
    setPreparedUrl(url);
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex" dir={dir}>
      <div
        className="flex-1 bg-black/45 backdrop-blur-[1px]"
        onClick={closeCart}
        aria-hidden="true"
      />
      <aside className="w-full max-w-md bg-[#FCFBF7] h-full flex flex-col border-s border-[#DCD4C2] shadow-2xl">
        <div className="px-5 py-4 border-b border-[#E3DDD0] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#115E3F]" />
            <h2 className="text-base font-semibold text-[#0C2E20]">{t.cart.title}</h2>
            <span className="text-xs text-[#596D62] tabular-nums">
              ({items.reduce((s, i) => s + i.quantity, 0)})
            </span>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="p-2 rounded-md text-[#395246] hover:bg-[#EDE8DC] transition-colors cursor-pointer"
            aria-label={t.common.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center">
              <ShoppingBag className="w-10 h-10 text-[#9AA89F] mb-3" strokeWidth={1.4} />
              <p className="text-sm text-[#495B52]">{t.cart.empty}</p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-[#E3DDD0]">
                {items.map(({ product, quantity }) => {
                  const unitPrice =
                    product.discountPrice &&
                    product.discountPrice > 0 &&
                    product.discountPrice < product.sellingPrice
                      ? product.discountPrice
                      : product.sellingPrice;
                  return (
                    <div key={product.id} className="py-3.5 flex gap-3.5 items-start">
                      <div className="w-16 h-16 rounded-md overflow-hidden bg-[#EDE8DC] shrink-0">
                        <SafeImage
                          src={product.images?.[0]}
                          alt={lang === 'ur' ? product.nameUr : product.nameEn}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-medium text-[#0C2E20] leading-snug">
                          {lang === 'ur' ? product.nameUr : product.nameEn}
                        </h3>
                        <p className="text-xs font-mono tabular-nums text-[#115E3F] mt-0.5">
                          {formatPKR(unitPrice)}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#DCD4C2] rounded-md bg-white">
                            <button
                              type="button"
                              onClick={() => updateQuantity(product.id, quantity - 1)}
                              className="p-1.5 text-[#0C2E20] hover:bg-[#EDE8DC] cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-mono tabular-nums text-[#0C2E20]">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(product.id, quantity + 1)}
                              className="p-1.5 text-[#0C2E20] hover:bg-[#EDE8DC] cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(product.id)}
                            className="p-1.5 text-[#8C3B32] hover:bg-[#F5E8E6] rounded-md cursor-pointer"
                            aria-label={t.cart.remove}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-[#E3DDD0] space-y-2">
                <div className="flex items-center justify-between text-sm text-[#495B52]">
                  <span>{t.cart.subtotal}</span>
                  <span className="font-mono tabular-nums">{formatPKR(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-base font-semibold text-[#0C2E20]">
                  <span>{t.cart.estimatedTotal}</span>
                  <span className="font-mono tabular-nums">{formatPKR(subtotal)}</span>
                </div>
              </div>

              <form onSubmit={handleCheckout} className="pt-4 border-t border-[#E3DDD0] space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[#2A3F34] mb-1">
                    {t.cart.customerName}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A3F34] mb-1">
                    {t.cart.customerPhone}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    dir="ltr"
                    placeholder="03XXXXXXXXX"
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A3F34] mb-1">
                    {t.cart.deliveryAddress}
                  </label>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
                  />
                </div>

                {error ? <p className="text-xs text-[#9E2A2B]">{error}</p> : null}

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-[#115E3F] text-white text-sm font-semibold rounded-md hover:bg-[#0C2E20] transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t.cart.sendWhatsapp}</span>
                </button>

                <p className="text-[11px] leading-relaxed text-[#596D62]">
                  {t.cart.whatsappDisclaimer}
                </p>

                {preparedUrl ? (
                  <a
                    href={preparedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center text-xs font-medium text-[#115E3F] underline underline-offset-2 py-1"
                  >
                    {lang === 'ur'
                      ? 'اگر واٹس ایپ خود نہ کھلے تو یہاں کلک کریں'
                      : 'Click here if WhatsApp did not open automatically'}
                  </a>
                ) : null}

                <button
                  type="button"
                  onClick={clearCart}
                  className="w-full text-xs text-[#707E77] hover:text-[#9E2A2B] py-1 cursor-pointer"
                >
                  {t.cart.clearCart}
                </button>
              </form>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
