import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, MapPin, MessageCircle, Truck } from 'lucide-react';
import { COMPANY, MEDIA, PRODUCT_CATEGORIES } from '../constants/company';
import { useLanguage } from '../context/LanguageContext';
import {
  fetchPublicAnnouncements,
  fetchPublicGallery,
  fetchPublicProducts,
  fetchPublicSettings,
} from '../services/firestoreService';
import type { Announcement, CompanySettings, GalleryItem, Product } from '../types/models';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

export function HomePage() {
  const { lang, t } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      const [prodData, annData, galData, setData] = await Promise.all([
        fetchPublicProducts(),
        fetchPublicAnnouncements(),
        fetchPublicGallery(),
        fetchPublicSettings(),
      ]);
      if (!active) return;
      setProducts(prodData);
      setAnnouncements(annData);
      setGallery(galData);
      setSettings(setData);
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const featuredProducts = products.filter((p) => p.featured).slice(0, 6);
  const displayProducts = featuredProducts.length > 0 ? featuredProducts : products.slice(0, 6);

  const fallbackGallery = [
    { id: 'g1', titleUr: 'ہمارا سرکاری بینر', titleEn: 'Official Company Banner', imageUrl: MEDIA.companyBanner },
    { id: 'g2', titleUr: 'پشین کے باغات', titleEn: 'Pishin Apple Orchards', imageUrl: MEDIA.heroOrchard },
    { id: 'g3', titleUr: 'گڈز ٹرانسپورٹ فلیٹ', titleEn: 'Freight Transport Fleet', imageUrl: MEDIA.transportFleet },
    { id: 'g4', titleUr: 'کھادیں اور بیج', titleEn: 'Fertilizers & Seeds', imageUrl: MEDIA.certifiedSeeds },
  ];
  const galleryToRender = gallery.length > 0 ? gallery : fallbackGallery;

  const waGeneralUrl = buildWhatsAppUrl(
    lang === 'ur'
      ? `السلام علیکم! میں ${COMPANY.nameUr} سے معلومات حاصل کرنا چاہتا ہوں۔`
      : `Assalam-o-Alaikum! I would like to inquire from ${COMPANY.nameEn}.`,
  );

  const bannerNotice =
    lang === 'ur'
      ? settings?.announcementBannerUr || ''
      : settings?.announcementBannerEn || '';

  return (
    <div>
      {bannerNotice ? (
        <div className="bg-[#0C2E20] text-[#F5EFE0] text-xs py-2 px-4 text-center border-b border-[#1D4635]">
          <p className="max-w-7xl mx-auto truncate">{bannerNotice}</p>
        </div>
      ) : null}

      {/* Hero Section */}
      <section className="relative bg-[#0C2E20] overflow-hidden">
        <img
          src={MEDIA.heroOrchard}
          alt="Pishin apple orchards and agricultural valley"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#071E15] via-[#0C2E20]/75 to-[#0C2E20]/50"
          aria-hidden="true"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-28">
          <div className="max-w-3xl space-y-5">
            <p className="text-xs font-semibold text-[#CFA953] tracking-wide">
              {t.hero.kicker}
            </p>
            <h1
              className={`text-white font-semibold tracking-tight text-balance ${
                lang === 'ur'
                  ? 'text-2xl sm:text-4xl lg:text-[42px] leading-[2.05] urdu-text'
                  : 'text-3xl sm:text-5xl leading-[1.12]'
              }`}
            >
              {lang === 'ur' ? COMPANY.nameUr : COMPANY.nameEn}
            </h1>
            <p
              className={`text-[#E6EFEA] max-w-2xl ${
                lang === 'ur' ? 'text-sm sm:text-base leading-[2]' : 'text-base sm:text-lg leading-relaxed'
              }`}
            >
              {t.hero.subtext}
            </p>
            <div className="pt-3 flex flex-wrap items-center gap-3">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#CFA953] text-[#071E15] text-sm font-semibold rounded-md hover:bg-[#DEC074] transition-colors whitespace-nowrap"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowRight className={`w-4 h-4 ${lang === 'ur' ? 'rotate-180' : ''}`} />
              </Link>
              <Link
                to="/transport"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 backdrop-blur-sm text-white border border-white/30 text-sm font-semibold rounded-md hover:bg-white/20 transition-colors whitespace-nowrap"
              >
                <Truck className="w-4 h-4" />
                <span>{t.hero.secondaryCta}</span>
              </Link>
              <a
                href={waGeneralUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 text-[#E6EFEA] text-sm font-medium hover:text-white underline underline-offset-4 whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-[#34C77B]" />
                <span>{t.hero.whatsappCta}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Official Company Banner & Introduction */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 bg-[#0C2E20] rounded-xl overflow-hidden border border-[#DCD4C2]">
            <SafeImage
              src={settings?.logoUrl || COMPANY.bannerImage}
              alt={t.sections.bannerAlt}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-5 bg-white border border-[#E3DDD0] rounded-xl p-6 sm:p-8 flex flex-col justify-center space-y-4">
            <h2 className="text-xl sm:text-2xl font-semibold text-[#0C2E20]">
              {t.sections.aboutTitle}
            </h2>
            <p className="text-sm text-[#43564C] leading-relaxed">{t.sections.aboutText}</p>
            <div className="pt-4 border-t border-[#EFECE3] space-y-2.5 text-sm">
              <div className="flex items-start gap-2.5 text-[#22372C]">
                <MapPin className="w-4 h-4 text-[#115E3F] shrink-0 mt-1" />
                <span>{lang === 'ur' ? COMPANY.addressUr : COMPANY.addressEn}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[#22372C]">
                <MessageCircle className="w-4 h-4 text-[#115E3F] shrink-0" />
                <a
                  href={waGeneralUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  dir="ltr"
                  className="font-mono tabular-nums font-medium text-[#115E3F] hover:underline"
                >
                  {COMPANY.whatsappDisplay}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Agricultural Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#0C2E20]">
              {t.sections.categories}
            </h2>
            <p className="text-sm text-[#596D62] mt-1">{t.sections.categoriesSub}</p>
          </div>
          <Link
            to="/products"
            className="text-sm font-semibold text-[#115E3F] hover:text-[#0C2E20] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>{t.sections.allProducts}</span>
            <ArrowRight className={`w-4 h-4 ${lang === 'ur' ? 'rotate-180' : ''}`} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {PRODUCT_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              to={`/products?category=${cat.slug}`}
              className="group bg-white border border-[#E3DDD0] rounded-lg overflow-hidden hover:border-[#115E3F] transition-colors flex flex-col"
            >
              <div className="aspect-[16/10] bg-[#EDE8DC] overflow-hidden">
                <SafeImage
                  src={cat.image}
                  alt={lang === 'ur' ? cat.nameUr : cat.nameEn}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-3 text-center">
                <span className="text-xs sm:text-sm font-semibold text-[#0C2E20] group-hover:text-[#115E3F]">
                  {lang === 'ur' ? cat.nameUr : cat.nameEn}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="bg-[#FCFBF7] border-y border-[#E3DDD0] py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#0C2E20]">
              {t.sections.featured}
            </h2>
            <Link
              to="/products"
              className="text-sm font-semibold text-[#115E3F] hover:text-[#0C2E20] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>{t.sections.allProducts}</span>
              <ArrowRight className={`w-4 h-4 ${lang === 'ur' ? 'rotate-180' : ''}`} />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-80 rounded-lg bg-[#EDE8DC] animate-pulse" />
              ))}
            </div>
          ) : displayProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="bg-white border border-[#E3DDD0] rounded-xl p-10 text-center space-y-3">
              <h3 className="text-lg font-semibold text-[#0C2E20]">{t.store.noProductsTitle}</h3>
              <p className="text-sm text-[#596D62] max-w-md mx-auto">{t.store.noProductsText}</p>
              <a
                href={waGeneralUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#115E3F] text-white text-sm font-semibold rounded-md hover:bg-[#0C2E20] transition-colors mt-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t.store.orderWhatsapp}</span>
              </a>
            </div>
          )}
        </div>
      </section>

      {/* Goods Transport Spotlight */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 order-2 lg:order-1 bg-[#0C2E20] text-white rounded-xl p-7 sm:p-10 flex flex-col justify-center space-y-5">
            <h2 className="text-2xl sm:text-3xl font-semibold text-white">
              {t.sections.transportTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#DCE6E1] leading-relaxed">
              {t.sections.transportDesc}
            </p>
            <ul className="space-y-2.5 text-sm text-[#EEF3F0]">
              {t.sections.transportPoints.map((pt, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#CFA953] shrink-0 mt-1" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <Link
                to="/transport"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#CFA953] text-[#071E15] text-sm font-semibold rounded-md hover:bg-[#DEC074] transition-colors"
              >
                <Truck className="w-4 h-4" />
                <span>{t.hero.secondaryCta}</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2 rounded-xl overflow-hidden border border-[#E3DDD0] min-h-[260px]">
            <SafeImage
              src={MEDIA.transportFleet}
              alt="Goods transport cargo truck on Balochistan highway"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Announcements (if published) */}
      {announcements.length > 0 ? (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
          <h2 className="text-2xl font-semibold text-[#0C2E20] mb-6">
            {t.sections.announcements}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {announcements.map((ann) => (
              <div
                key={ann.id}
                className="bg-white border border-[#E3DDD0] rounded-lg p-6 space-y-2"
              >
                {ann.dateLabel ? (
                  <p className="text-xs font-mono text-[#6B7A72] tabular-nums">{ann.dateLabel}</p>
                ) : null}
                <h3 className="text-base font-semibold text-[#0C2E20]">
                  {lang === 'ur' ? ann.titleUr : ann.titleEn}
                </h3>
                <p className="text-sm text-[#43564C] leading-relaxed">
                  {lang === 'ur' ? ann.bodyUr : ann.bodyEn}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Company Gallery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <h2 className="text-2xl sm:text-3xl font-semibold text-[#0C2E20] mb-6">
          {t.sections.gallery}
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {galleryToRender.slice(0, 8).map((item) => (
            <figure
              key={item.id}
              className="bg-white border border-[#E3DDD0] rounded-lg overflow-hidden"
            >
              <div className="aspect-[4/3] bg-[#EDE8DC]">
                <SafeImage
                  src={item.imageUrl}
                  alt={lang === 'ur' ? item.titleUr : item.titleEn}
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="p-3 text-xs font-medium text-[#2A3F34] truncate">
                {lang === 'ur' ? item.titleUr : item.titleEn}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
