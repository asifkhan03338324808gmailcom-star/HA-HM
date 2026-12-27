import { MessageCircle } from 'lucide-react';
import { COMPANY } from '../constants/company';
import { useLanguage } from '../context/LanguageContext';
import { buildWhatsAppUrl } from '../utils/whatsapp';

export function FloatingWhatsApp() {
  const { lang } = useLanguage();
  const message =
    lang === 'ur'
      ? `السلام علیکم! میں ${COMPANY.nameUr} سے معلومات حاصل کرنا چاہتا ہوں۔`
      : `Assalam-o-Alaikum! I would like to inquire from ${COMPANY.nameEn}.`;

  return (
    <a
      href={buildWhatsAppUrl(message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`WhatsApp ${COMPANY.whatsappDisplay}`}
      className="no-print fixed bottom-5 right-5 z-30 w-12 h-12 rounded-full bg-[#115E3F] text-white shadow-lg hover:bg-[#0C2E20] hover:scale-105 transition-transform flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CFA953]"
    >
      <MessageCircle className="w-6 h-6" strokeWidth={1.9} />
    </a>
  );
}
