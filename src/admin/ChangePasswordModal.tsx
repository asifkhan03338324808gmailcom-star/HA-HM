import { useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const { changePassword, passwordStatus } = useAuth();
  const { lang, dir, t } = useLanguage();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNew, setConfirmNew] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const lockedByEnv = passwordStatus?.source === 'env';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.length < 6) {
      setError(
        lang === 'ur'
          ? 'نیا پاسورڈ کم از کم 6 حروف یا ہندسوں کا ہونا چاہیے۔'
          : 'New password must be at least 6 characters.',
      );
      return;
    }
    if (newPassword !== confirmNew) {
      setError(
        lang === 'ur'
          ? 'نیا پاسورڈ اور تصدیقی پاسورڈ ایک جیسے نہیں ہیں۔'
          : 'New passwords do not match.',
      );
      return;
    }

    setSubmitting(true);
    const res = await changePassword(currentPassword, newPassword);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Could not update password.');
    } else {
      setSuccess(t.admin.passwordUpdated);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNew('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" dir={dir}>
      <div className="max-w-md w-full bg-[#FCFBF7] border border-[#DCD4C2] rounded-xl p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-[#E3DDD0] pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#115E3F]" />
            <h2 className="text-base font-semibold text-[#0C2E20]">{t.admin.changePassword}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#596D62] hover:bg-[#EDE8DC] cursor-pointer"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {lockedByEnv ? (
          <div className="text-xs leading-relaxed text-[#5B4514] bg-[#FDF6E3] border border-[#E6D19C] rounded-md p-3.5">
            {lang === 'ur'
              ? 'پاسورڈ اس وقت ADMIN_PASSWORD ماحولیاتی ویری ایبل سے لاک ہے۔ اسے تبدیل کرنے کے لیے AI Studio Secrets یا Vercel Environment Variables میں ADMIN_PASSWORD کو اپڈیٹ کریں۔'
              : 'The password is currently managed by the ADMIN_PASSWORD environment variable. Update it in AI Studio Secrets or Vercel Environment Variables.'}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[#2A3F34] mb-1">
                {t.admin.currentPassword}
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  dir="ltr"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3 pe-10 py-2 text-sm bg-white border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute top-1/2 -translate-y-1/2 end-2.5 text-[#6B7A72] cursor-pointer"
                  aria-label="Toggle visibility"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#2A3F34] mb-1">
                {t.admin.newPassword}
              </label>
              <input
                type={showPass ? 'text' : 'password'}
                required
                dir="ltr"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#2A3F34] mb-1">
                {t.admin.confirmNewPassword}
              </label>
              <input
                type={showPass ? 'text' : 'password'}
                required
                dir="ltr"
                autoComplete="new-password"
                value={confirmNew}
                onChange={(e) => setConfirmNew(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
              />
            </div>

            {error ? (
              <p className="text-xs text-[#9E2A2B] bg-[#FBEAEA] border border-[#EBC6C6] rounded-md p-2.5">
                {error}
              </p>
            ) : null}

            {success ? (
              <p className="text-xs text-[#115E3F] bg-[#EAF3EE] border border-[#B8D7C5] rounded-md p-2.5 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{success}</span>
              </p>
            ) : null}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-[#395246] border border-[#DCD4C2] rounded-md hover:bg-[#EDE8DC] cursor-pointer"
              >
                {t.common.close}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0C2E20] rounded-md hover:bg-[#115E3F] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? t.common.loading : t.admin.savePassword}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
