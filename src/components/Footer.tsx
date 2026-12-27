import { Link } from 'react-router-dom';
import { MapPin, MessageCircle } from 'lucide-react';
import { COMPANY } from '../constants/company';
import { BrandMark } from './BrandMark';
import { useLanguage } from '../context/LanguageContext';
import { buildWhatsAppUrl } from '../utils/whatsapp';

export function Footer() {
  const { lang, t } = useLanguage();

  return (
    <footer className="bg-[#0C2E20] text-[#E9E4D8] border-t border-[#1D4635]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#1E4736]">
          <div className="md:col-span-6 space-y-3">
            <div className="flex items-center gap-3">
              <BrandMark className="w-10 h-10 shrink-0" />
              <div>
                <p className="font-semibold text-white text-base leading-relaxed urdu-text">
                  {COMPANY.nameUr}
                </p>
                <p className="text-xs text-[#C7D2CC] leading-snug">{COMPANY.nameEn}</p>
              </div>
            </div>
            <p className="text-xs text-[#C7D2CC] pt-1 leading-relaxed max-w-xl">
              {lang === 'ur' ? COMPANY.addressUr : COMPANY.addressEn}
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#CFA953]">{t.footer.quickLinks}</h3>
            <ul className="space-y-1.5 text-sm text-[#DCE3DF]">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link to="/products" className="hover:text-white transition-colors">
                  {t.nav.store}
                </Link>
              </li>
              <li>
                <Link to="/transport" className="hover:text-white transition-colors">
                  {t.nav.transport}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  {t.nav.contact}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#CFA953]">{t.footer.contactInfo}</h3>
            <div className="space-y-2 text-sm text-[#DCE3DF]">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#CFA953] shrink-0 mt-0.5" />
                <span className="text-xs leading-relaxed">
                  {lang === 'ur' ? COMPANY.addressUr : COMPANY.addressEn}
                </span>
              </p>
              <a
                href={buildWhatsAppUrl(
                  lang === 'ur'
                    ? `السلام علیکم! میں ${COMPANY.nameUr} سے رابطہ کرنا چاہتا ہوں۔`
                    : `Assalam-o-Alaikum! Contacting ${COMPANY.nameEn}.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-white hover:text-[#CFA953] transition-colors font-mono tabular-nums"
                dir="ltr"
              >
                <MessageCircle className="w-4 h-4 text-[#34C77B]" />
                <span>{COMPANY.whatsappDisplay}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#AFC0B7]">
          <p>
            © {new Date().getFullYear()} {COMPANY.shortNameEn}. {t.footer.rights}
          </p>
          <div className="flex items-center gap-4">
            <span className="text-[#CFA953] font-medium">{COMPANY.developerCredit}</span>
            {/* Discreet minimal entry dot in the corner — no text, label, or tooltip */}
            <Link
              to="/admin"
              aria-label="Entry"
              className="w-3 h-3 rounded-full flex items-center justify-center focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#CFA953]"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#3A6150] hover:bg-[#CFA953] transition-colors" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
