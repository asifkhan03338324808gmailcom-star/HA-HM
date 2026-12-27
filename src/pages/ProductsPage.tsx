import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageCircle, Search } from 'lucide-react';
import { COMPANY, PRODUCT_CATEGORIES } from '../constants/company';
import { useLanguage } from '../context/LanguageContext';
import { fetchPublicProducts } from '../services/firestoreService';
import type { Product } from '../types/models';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { ProductCard } from '../components/ProductCard';

export function ProductsPage() {
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');

  const selectedCategory = searchParams.get('category') || 'all';

  useEffect(() => {
    let active = true;
    fetchPublicProducts().then((data) => {
      if (!active) return;
      setProducts(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.nameEn.toLowerCase().includes(q) ||
        p.nameUr.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    });

    if (sort === 'price_asc') {
      return [...list].sort((a, b) => (a.discountPrice || a.sellingPrice) - (b.discountPrice || b.sellingPrice));
    }
    if (sort === 'price_desc') {
      return [...list].sort((a, b) => (b.discountPrice || b.sellingPrice) - (a.discountPrice || a.sellingPrice));
    }
    return list;
  }, [products, search, selectedCategory, sort]);

  const setCategory = (slug: string) => {
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#0C2E20]">{t.nav.store}</h1>
          <p className="text-sm text-[#596D62] mt-1">
            {lang === 'ur' ? COMPANY.nameUr : COMPANY.nameEn}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-[#6B7A72] absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.store.searchPlaceholder}
              className="w-full ps-9 pe-3 py-2 text-sm bg-white border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 'newest' | 'price_asc' | 'price_desc')}
            className="px-3 py-2 text-sm bg-white border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
          >
            <option value="newest">{t.store.sortNewest}</option>
            <option value="price_asc">{t.store.sortPriceLow}</option>
            <option value="price_desc">{t.store.sortPriceHigh}</option>
          </select>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-7">
        <button
          type="button"
          onClick={() => setCategory('all')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-[#0C2E20] text-white border-[#0C2E20]'
              : 'bg-white text-[#33483D] border-[#DCD4C2] hover:border-[#115E3F]'
          }`}
        >
          {t.store.allCategories}
        </button>
        {PRODUCT_CATEGORIES.map((cat) => (
          <button
            key={cat.slug}
            type="button"
            onClick={() => setCategory(cat.slug)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              selectedCategory === cat.slug
                ? 'bg-[#0C2E20] text-white border-[#0C2E20]'
                : 'bg-white text-[#33483D] border-[#DCD4C2] hover:border-[#115E3F]'
            }`}
          >
            {lang === 'ur' ? cat.nameUr : cat.nameEn}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-80 rounded-lg bg-[#EDE8DC] animate-pulse" />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-[#E3DDD0] rounded-xl p-12 text-center space-y-3">
          <h2 className="text-lg font-semibold text-[#0C2E20]">{t.store.noProductsTitle}</h2>
          <p className="text-sm text-[#596D62] max-w-md mx-auto">{t.store.noProductsText}</p>
          <a
            href={buildWhatsAppUrl(
              lang === 'ur'
                ? `السلام علیکم! مجھے پروڈکٹ کی دستیابی معلوم کرنی ہے۔`
                : `Assalam-o-Alaikum! Please share available agricultural products.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#115E3F] text-white text-sm font-semibold rounded-md hover:bg-[#0C2E20] transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{t.store.orderWhatsapp}</span>
          </a>
        </div>
      )}
    </div>
  );
}
