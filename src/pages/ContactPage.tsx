import { Clock, MapPin, MessageCircle } from 'lucide-react';
import { COMPANY } from '../constants/company';
import { useLanguage } from '../context/LanguageContext';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { SafeImage } from '../components/SafeImage';

export function ContactPage() {
  const { lang, t } = useLanguage();

  const waUrl = buildWhatsAppUrl(
    lang === 'ur'
      ? `السلام علیکم! میں ${COMPANY.nameUr} سے رابطہ کرنا چاہتا ہوں۔`
      : `Assalam-o-Alaikum! I would like to contact ${COMPANY.nameEn}.`,
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold text-[#0C2E20]">{t.sections.contactTitle}</h1>
        <p className="text-base font-medium text-[#115E3F] urdu-text leading-relaxed">
          {COMPANY.nameUr}
        </p>
        <p className="text-sm text-[#43564C]">{COMPANY.nameEn}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E3DDD0] rounded-xl p-6 space-y-2">
          <MapPin className="w-5 h-5 text-[#115E3F]" />
          <h2 className="text-sm font-semibold text-[#0C2E20]">{t.sections.addressLabel}</h2>
          <p className="text-sm text-[#2A3F34] urdu-text leading-relaxed">{COMPANY.addressUr}</p>
          <p className="text-xs text-[#596D62] pt-1">{COMPANY.addressEn}</p>
        </div>

        <div className="bg-white border border-[#E3DDD0] rounded-xl p-6 space-y-3">
          <MessageCircle className="w-5 h-5 text-[#115E3F]" />
          <h2 className="text-sm font-semibold text-[#0C2E20]">{t.sections.whatsappLabel}</h2>
          <p className="text-xl font-mono tabular-nums font-semibold text-[#0C2E20]" dir="ltr">
            {COMPANY.whatsappDisplay}
          </p>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#115E3F] text-white text-xs font-semibold rounded-md hover:bg-[#0C2E20] transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{t.hero.whatsappCta}</span>
          </a>
        </div>

        <div className="bg-white border border-[#E3DDD0] rounded-xl p-6 space-y-2">
          <Clock className="w-5 h-5 text-[#115E3F]" />
          <h2 className="text-sm font-semibold text-[#0C2E20]">{t.sections.hoursLabel}</h2>
          <p className="text-sm text-[#43564C] leading-relaxed">{t.sections.hoursValue}</p>
        </div>
      </div>

      <div className="rounded-xl overflow-hidden border border-[#DCD4C2] bg-[#0C2E20]">
        <SafeImage
          src={COMPANY.bannerImage}
          alt={t.sections.bannerAlt}
          className="w-full max-h-[460px] object-cover"
        />
      </div>
    </div>
  );
}
