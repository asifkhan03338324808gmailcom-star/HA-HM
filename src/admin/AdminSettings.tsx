import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import { COMPANY } from '../constants/company';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { adminSaveSettings, fetchPublicSettings } from '../services/firestoreService';

export function AdminSettings({
  mode,
  onOpenChangePassword,
}: {
  mode: 'website' | 'admin';
  onOpenChangePassword: () => void;
}) {
  const { user, passwordStatus } = useAuth();
  const { lang, t } = useLanguage();

  const [logoUrl, setLogoUrl] = useState<string>(COMPANY.bannerImage);
  const [heroTaglineUr, setHeroTaglineUr] = useState('زرعی ترقی ہماری پہچان — ترقی، خدمت، اعتماد');
  const [heroTaglineEn, setHeroTaglineEn] = useState('Progress, Service & Trust — Pishin Valley');
  const [announcementBannerUr, setAnnouncementBannerUr] = useState('');
  const [announcementBannerEn, setAnnouncementBannerEn] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    fetchPublicSettings().then((s) => {
      if (!s) return;
      if (s.logoUrl) setLogoUrl(s.logoUrl);
      if (s.heroTaglineUr) setHeroTaglineUr(s.heroTaglineUr);
      if (s.heroTaglineEn) setHeroTaglineEn(s.heroTaglineEn);
      if (s.announcementBannerUr) setAnnouncementBannerUr(s.announcementBannerUr);
      if (s.announcementBannerEn) setAnnouncementBannerEn(s.announcementBannerEn);
    });
  }, []);

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await adminSaveSettings({
        companyNameUr: COMPANY.nameUr,
        companyNameEn: COMPANY.nameEn,
        addressUr: COMPANY.addressUr,
        addressEn: COMPANY.addressEn,
        whatsappDisplay: COMPANY.whatsappDisplay,
        whatsappIntl: COMPANY.whatsappIntl,
        logoUrl: logoUrl.trim() || COMPANY.bannerImage,
        heroTaglineUr: heroTaglineUr.trim(),
        heroTaglineEn: heroTaglineEn.trim(),
        announcementBannerUr: announcementBannerUr.trim(),
        announcementBannerEn: announcementBannerEn.trim(),
      });
      setSavedMsg('Website settings saved to Firebase.');
    } finally {
      setSaving(false);
    }
  };

  if (mode === 'admin') {
    return (
      <div className="space-y-6 max-w-2xl">
        <h2 className="text-xl font-semibold text-[#0C2E20]">Administrator Security & Password</h2>

        <div className="bg-white border border-[#E3DDD0] rounded-xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-[#0C2E20] flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#115E3F]" />
                <span>{t.admin.changePassword}</span>
              </h3>
              <p className="text-xs text-[#596D62] leading-relaxed">
                {lang === 'ur'
                  ? 'آپ جب چاہیں اپنا ایڈمن پینل پاسورڈ یہاں سے تبدیل کر سکتے ہیں۔'
                  : 'Update your administrator login password anytime. Passwords are stored as salted PBKDF2-SHA256 hashes synced securely via Firebase.'}
              </p>
              {passwordStatus?.updatedAt ? (
                <p className="text-[11px] font-mono text-[#6B7A72]">
                  Last updated: {new Date(passwordStatus.updatedAt).toLocaleString()}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onOpenChangePassword}
              className="px-4 py-2 bg-[#0C2E20] text-white text-xs font-semibold rounded-md hover:bg-[#115E3F] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.admin.changePassword}
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#E3DDD0] rounded-xl p-6 space-y-3">
          <h3 className="text-base font-semibold text-[#0C2E20] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#115E3F]" />
            <span>Authorized Firebase Admin Account</span>
          </h3>
          <div className="text-sm text-[#33483D] space-y-1">
            <p>
              Signed-in email:{' '}
              <span className="font-mono font-medium text-[#0C2E20]">{user?.email || '—'}</span>
            </p>
            <p>
              UID: <span className="font-mono text-xs text-[#596D62]">{user?.uid || '—'}</span>
            </p>
            <p className="text-xs text-[#596D62] pt-2 leading-relaxed">
              Owner account verified via Firebase Authentication and protected by Firestore Security
              Rules. To deploy on Vercel/GitHub, configure the environment variables shown in{' '}
              <span className="font-mono">.env.example</span>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h2 className="text-xl font-semibold text-[#0C2E20]">Website Settings</h2>

      <div className="bg-[#FCFBF7] border border-[#E3DDD0] rounded-xl p-5 space-y-1.5 text-xs text-[#43564C]">
        <p className="font-semibold text-[#0C2E20]">Official Locked Identity</p>
        <p className="urdu-text text-sm text-[#0C2E20]">{COMPANY.nameUr}</p>
        <p>{COMPANY.nameEn}</p>
        <p className="urdu-text">{COMPANY.addressUr}</p>
        <p>{COMPANY.addressEn}</p>
        <p className="font-mono">WhatsApp: {COMPANY.whatsappDisplay} ({COMPANY.whatsappIntl})</p>
      </div>

      <form
        onSubmit={handleSaveSettings}
        className="bg-white border border-[#E3DDD0] rounded-xl p-6 space-y-4"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Banner / Logo Image URL</label>
          <input
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            dir="ltr"
            className="w-full px-3 py-2 text-sm font-mono bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Top Announcement Strip (English)</label>
          <input
            value={announcementBannerEn}
            onChange={(e) => setAnnouncementBannerEn(e.target.value)}
            placeholder="Optional notice shown above header"
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">اوپر اعلان پٹی (اردو)</label>
          <input
            dir="rtl"
            value={announcementBannerUr}
            onChange={(e) => setAnnouncementBannerUr(e.target.value)}
            placeholder="اختیاری اعلان"
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Tagline (English)</label>
          <input
            value={heroTaglineEn}
            onChange={(e) => setHeroTaglineEn(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">ٹیگ لائن (اردو)</label>
          <input
            dir="rtl"
            value={heroTaglineUr}
            onChange={(e) => setHeroTaglineUr(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-[#FCFBF7] border border-[#DCD4C2] rounded-md"
          />
        </div>

        {savedMsg ? (
          <p className="text-xs text-[#115E3F] bg-[#EAF3EE] border border-[#B8D7C5] rounded-md p-2.5 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{savedMsg}</span>
          </p>
        ) : null}

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-[#0C2E20] text-white text-sm font-semibold rounded-md hover:bg-[#115E3F] disabled:opacity-50 cursor-pointer"
        >
          {saving ? t.common.loading : t.common.save}
        </button>
      </form>
    </div>
  );
}
