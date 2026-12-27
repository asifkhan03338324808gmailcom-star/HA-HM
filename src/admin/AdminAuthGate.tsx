import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { COMPANY } from '../constants/company';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export function AdminAuthGate() {
  const {
    user,
    authReady,
    isFirebaseAdmin,
    adminRoleChecked,
    passwordStatus,
    passwordUnlocked,
    setupPassword,
    loginWithPassword,
    signInWithGoogle,
    logoutAll,
  } = useAuth();
  const { lang, toggleLang, t } = useLanguage();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isFirstRunSetup = isFirebaseAdmin && passwordStatus !== null && !passwordStatus.configured;

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (isFirstRunSetup) {
      if (password.length < 6) {
        setError(
          lang === 'ur'
            ? 'پاسورڈ کم از کم 6 حروف یا ہندسوں کا ہونا چاہیے۔'
            : 'Password must be at least 6 characters.',
        );
        return;
      }
      if (password !== confirmPassword) {
        setError(
          lang === 'ur' ? 'دونوں پاسورڈ ایک جیسے نہیں ہیں۔' : 'Passwords do not match.',
        );
        return;
      }
      setSubmitting(true);
      const res = await setupPassword(password);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || 'Could not save password.');
      } else {
        setPassword('');
        setConfirmPassword('');
      }
      return;
    }

    setSubmitting(true);
    const res = await loginWithPassword(password);
    setSubmitting(false);
    if (!res.ok) {
      setError(
        lang === 'ur'
          ? res.error === 'Incorrect password.'
            ? 'پاسورڈ غلط ہے۔ دوبارہ کوشش کریں۔'
            : res.error || 'لاگ ان ناکام ہو گیا۔'
          : res.error || 'Incorrect password.',
      );
    } else {
      setPassword('');
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setSubmitting(true);
    const res = await signInWithGoogle();
    setSubmitting(false);
    if (!res.ok) {
      const raw = res.error || '';
      if (raw.includes('auth/unauthorized-domain')) {
        setError(
          lang === 'ur'
            ? 'یہ ڈومین Firebase میں مجاز نہیں ہے۔ Firebase Console → Authentication → Settings → Authorized domains میں یہ ڈومین شامل کریں۔'
            : 'This domain is not authorized in Firebase. Add it under Firebase Console → Authentication → Settings → Authorized domains.',
        );
      } else if (raw.includes('auth/configuration-not-found')) {
        setError(
          lang === 'ur'
            ? 'Firebase Authentication سیٹنگ نہیں ملی۔ Firebase Console میں Authentication → Sign-in method → Google کو فعال (Enable) کریں۔'
            : 'Firebase Authentication configuration not found. Please enable Google Sign-In in Firebase Console → Authentication → Sign-in method.',
        );
      } else if (raw.includes('auth/popup-blocked')) {
        setError(
          lang === 'ur'
            ? 'براؤزر نے پاپ اپ بلاک کر دیا۔ براہ کرم اس سائٹ کے لیے pop-ups کی اجازت دیں اور دوبارہ کوشش کریں۔'
            : 'Sign-in popup was blocked by your browser. Please allow pop-ups for this site and try again.',
        );
      } else if (raw.includes('auth/popup-closed-by-user')) {
        setError(
          lang === 'ur'
            ? 'گوگل سائن ان ونڈو بند ہو گئی۔ براہ کرم دوبارہ کوشش کریں۔'
            : 'Sign-in window was closed before finishing. Please try again.',
        );
      } else {
        setError(raw || 'Google sign-in failed.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#0C2E20] flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-md w-full mx-auto flex items-center justify-between pt-2">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-[#C7D2CC] hover:text-white transition-colors"
        >
          <ArrowLeft className={`w-4 h-4 ${lang === 'ur' ? 'rotate-180' : ''}`} />
          <span>{t.admin.backToSite}</span>
        </Link>
        <button
          type="button"
          onClick={toggleLang}
          className="px-3 py-1 text-xs font-semibold text-[#F5EFE0] border border-[#2D5E48] rounded-md hover:border-[#CFA953] transition-colors cursor-pointer"
        >
          {t.nav.switchLang}
        </button>
      </div>

      <div className="max-w-md w-full mx-auto my-8 bg-[#FCFBF7] border border-[#DCD4C2] rounded-xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <BrandMark className="w-12 h-12" />
          </div>
          <h1 className="text-xl font-semibold text-[#0C2E20]">
            {!isFirebaseAdmin
              ? t.admin.googleStepTitle
              : isFirstRunSetup
              ? t.admin.setupTitle
              : t.admin.unlockTitle}
          </h1>
          <p className="text-xs text-[#596D62] leading-relaxed">
            {!isFirebaseAdmin
              ? t.admin.googleStepDesc
              : isFirstRunSetup
              ? t.admin.setupDesc
              : lang === 'ur'
              ? COMPANY.nameUr
              : COMPANY.nameEn}
          </p>
        </div>

        {/* Two-step progress */}
        <div className="grid grid-cols-2 gap-2 text-[11px] font-medium">
          <div
            className={`flex items-center gap-1.5 px-3 py-2 rounded-md border ${
              isFirebaseAdmin
                ? 'bg-[#EAF3EE] border-[#B8D7C5] text-[#115E3F]'
                : 'bg-white border-[#0C2E20] text-[#0C2E20]'
            }`}
          >
            {isFirebaseAdmin ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">{lang === 'ur' ? '1. گوگل تصدیق' : '1. Google Auth'}</span>
          </div>
          <div
            className={`flex items-center gap-1.5 px-3 py-2 rounded-md border ${
              passwordUnlocked
                ? 'bg-[#EAF3EE] border-[#B8D7C5] text-[#115E3F]'
                : isFirebaseAdmin
                ? 'bg-white border-[#0C2E20] text-[#0C2E20]'
                : 'bg-[#F4F2EC] border-[#E3DDD0] text-[#7A8780]'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{lang === 'ur' ? '2. پاسورڈ' : '2. Password'}</span>
          </div>
        </div>

        {!authReady || !adminRoleChecked ? (
          <div className="py-8 text-center text-sm text-[#596D62]">{t.common.loading}</div>
        ) : !isFirebaseAdmin ? (
          <div className="space-y-4">
            {user ? (
              <p className="text-xs text-[#9E2A2B] bg-[#FBEAEA] border border-[#EBC6C6] rounded-md p-3">
                {lang === 'ur'
                  ? `اکاؤنٹ (${user.email}) ایڈمن کے طور پر مجاز نہیں ہے۔ براہ کرم اپنے مجاز گوگل اکاؤنٹ سے سائن ان کریں۔`
                  : `The account (${user.email}) is not authorized as an administrator. Please sign in with the authorized owner Google account.`}
              </p>
            ) : null}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2.5 py-3 bg-[#115E3F] text-white text-sm font-semibold rounded-md hover:bg-[#0C2E20] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{submitting ? t.common.loading : t.admin.googleSignInBtn}</span>
            </button>

            {error ? (
              <p className="text-xs text-[#9E2A2B] bg-[#FBEAEA] border border-[#EBC6C6] rounded-md p-2.5">
                {error}
              </p>
            ) : null}

            {user ? (
              <button
                type="button"
                onClick={() => void logoutAll()}
                className="w-full text-xs text-[#596D62] hover:text-[#0C2E20] py-1 underline cursor-pointer"
              >
                {t.admin.logout}
              </button>
            ) : null}
          </div>
        ) : passwordStatus === null ? (
          <div className="py-8 text-center text-sm text-[#596D62]">{t.common.loading}</div>
        ) : (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#2A3F34] mb-1">
                {t.admin.passwordLabel}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6B7A72] absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type={showPass ? 'text' : 'password'}
                  autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  dir="ltr"
                  placeholder="••••••••"
                  className="w-full ps-9 pe-10 py-2.5 text-sm bg-white border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-[#6B7A72] hover:text-[#0C2E20] cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isFirstRunSetup ? (
              <div>
                <label className="block text-xs font-medium text-[#2A3F34] mb-1">
                  {t.admin.confirmPasswordLabel}
                </label>
                <input
                  type={showPass ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  dir="ltr"
                  placeholder="••••••••"
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#DCD4C2] rounded-md focus:outline-none focus:border-[#115E3F]"
                />
              </div>
            ) : null}

            {error ? (
              <p className="text-xs text-[#9E2A2B] bg-[#FBEAEA] border border-[#EBC6C6] rounded-md p-2.5">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-[#0C2E20] text-white text-sm font-semibold rounded-md hover:bg-[#115E3F] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {submitting
                ? t.common.loading
                : isFirstRunSetup
                ? t.admin.setupBtn
                : t.admin.loginBtn}
            </button>

            <button
              type="button"
              onClick={() => void logoutAll()}
              className="w-full text-xs text-[#596D62] hover:text-[#0C2E20] py-1 cursor-pointer"
            >
              {t.admin.logout}
            </button>
          </form>
        )}
      </div>

      <p className="text-center text-[11px] text-[#8CA397] pb-2">{COMPANY.developerCredit}</p>
    </div>
  );
}
