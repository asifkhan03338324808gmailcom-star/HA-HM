import { useState, type FormEvent } from 'react';
import { Check, MessageCircle, Truck } from 'lucide-react';
import { COMPANY, MEDIA } from '../constants/company';
import { useLanguage } from '../context/LanguageContext';
import { buildTransportInquiryMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { todayISO } from '../utils/format';
import { SafeImage } from '../components/SafeImage';

export function TransportPage() {
  const { lang, t } = useLanguage();
  const [senderName, setSenderName] = useState('');
  const [phone, setPhone] = useState('');
  const [origin, setOrigin] = useState('Pishin');
  const [destination, setDestination] = useState('');
  const [goods, setGoods] = useState('');
  const [date, setDate] = useState(todayISO());
  const [preparedUrl, setPreparedUrl] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const message = buildTransportInquiryMessage(
      { senderName, phone, origin, destination, goods, date },
      lang,
    );
    const url = buildWhatsAppUrl(message);
    setPreparedUrl(url);
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 space-y-5 flex flex-col justify-center">
          <p className="text-xs font-semibold text-[#115E3F]">
            {lang === 'ur' ? COMPANY.nameUr : COMPANY.nameEn}
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#0C2E20] leading-tight">
            {t.transportPage.title}
          </h1>
          <p className="text-sm sm:text-base text-[#43564C] leading-relaxed">
            {t.transportPage.subtitle}
          </p>
          <ul className="space-y-2.5 text-sm text-[#253B30] pt-1">
            {t.sections.transportPoints.map((pt, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#115E3F] shrink-0 mt-1" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-6 rounded-xl overflow-hidden border border-[#DCD4C2] min-h-[260px]">
          <SafeImage
            src={MEDIA.transportFleet}
            alt="Heavy cargo truck on Balochistan route"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="max-w-3xl bg-white border border-[#E3DDD0] rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-2.5 mb-6">
          <Truck className="w-5 h-5 text-[#115E3F]" />
          <h2 className="text-xl font-semibold text-[#0C2E20]">{t.hero.secondaryCta}</h2>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#2A3F34] mb-1">
              {t.transportPage.senderName}
            </label>
            <input
              type="text"
              required
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2A3F34] mb-1">
              {t.transportPage.phone}
            </label>
            <input
              type="tel"
              required
              dir="ltr"
              placeholder="03XXXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2A3F34] mb-1">
              {t.transportPage.origin}
            </label>
            <input
              type="text"
              required
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2A3F34] mb-1">
              {t.transportPage.destination}
            </label>
            <input
              type="text"
              required
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#2A3F34] mb-1">
              {t.transportPage.goods}
            </label>
            <textarea
              rows={3}
              required
              value={goods}
              onChange={(e) => setGoods(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2A3F34] mb-1">
              {t.transportPage.date}
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
            />
          </div>
          <div className="sm:col-span-2 pt-2 space-y-2.5">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#115E3F] text-white text-sm font-semibold rounded-md hover:bg-[#0C2E20] transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t.transportPage.requestBtn}</span>
            </button>
            <p className="text-xs text-[#596D62]">{t.transportPage.note}</p>
            {preparedUrl ? (
              <a
                href={preparedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-xs font-semibold text-[#115E3F] underline"
              >
                {lang === 'ur' ? 'واٹس ایپ لنک دوبارہ کھولیں' : 'Open WhatsApp Link'}
              </a>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}
