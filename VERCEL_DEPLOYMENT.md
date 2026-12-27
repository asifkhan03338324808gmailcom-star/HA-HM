# Vercel Deployment Guide

Official platform for **حاجی امان اللہ، حاجی محیب اللہ گڈز ٹرانسپورٹس کمپنی اینڈ زرعی مرکز**  
(`Haji Amanullah, Haji Moheebullah Goods Transport Company & Agricultural Center`)

## 1. Push Code to GitHub
1. Export or push this project to a GitHub repository.
2. Confirm `firebase-applet-config.json`, `vercel.json`, `api/admin/auth/[action].ts`, `public/`, and `src/assets/` are committed.
3. Never commit `.env` or `.runtime/`. (Already excluded by `.gitignore`.)

## 2. Import Project into Vercel
1. Go to [vercel.com](https://vercel.com) → **Add New → Project**.
2. Select your GitHub repository.
3. Vercel detects the settings automatically from `vercel.json`:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Before clicking **Deploy**, add the **Environment Variables** below.

## 3. Required Environment Variables on Vercel
Add these in **Vercel → Project Settings → Environment Variables**:

| Variable | Required | Purpose |
| --- | --- | --- |
| `ADMIN_PASSWORD` | **Yes** | Your private password for unlocking `/admin` on mobile and desktop |
| `ADMIN_SESSION_SECRET` | Recommended | Random secret string used to sign admin session tokens |

### Optional Firebase Overrides
`firebase-applet-config.json` is already wired in. If you ever switch to a different Firebase project, set:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_DATABASE_ID`

## 4. Authorize Your Vercel Domain in Firebase (IMPORTANT)
Without this step, Google Sign-In inside `/admin` will fail on your live Vercel link.
1. Open the **Firebase Console** → Project `folkloric-orbit-r4flp`.
2. Go to **Authentication → Settings → Authorized domains**.
3. Click **Add domain** and add your Vercel domain (for example: `your-project.vercel.app`).
4. If you attach a custom domain later, add that domain here too.

## 5. Changing Your Admin Password on Vercel
1. Open **Vercel → Project Settings → Environment Variables**.
2. Edit `ADMIN_PASSWORD` to your new password.
3. Go to **Deployments** and click **Redeploy** on the latest deployment so the new password takes effect.

## 6. Post-Deploy Checklist
- Open your live Vercel URL on desktop and Android mobile.
- Refresh `/products`, `/transport`, `/contact`, and `/admin` directly to confirm SPA routing works with no 404.
- Click the tiny discreet dot in the bottom-right corner of the footer to unlock `/admin`.
- Test individual and cart WhatsApp buttons (`https://wa.me/923138684847`).
- Verify Firebase Storage rules in the Firebase Console before uploading product photos.

---

## اردو رہنمائی (Vercel پر اپلوڈ کرنے کا طریقہ)
1. **GitHub پر اپلوڈ کریں:** اس پروجیکٹ کو اپنی GitHub ریپوزٹری میں push کریں۔
2. **Vercel میں امپورٹ کریں:** [vercel.com](https://vercel.com) کھولیں → **Add New → Project** پر کلک کریں اور اپنی GitHub ریپوزٹری منتخب کریں۔
3. **پاسورڈ سیٹ کریں:** **Environment Variables** میں `ADMIN_PASSWORD` نام سے اپنا خفیہ پاسورڈ شامل کریں (اور بہتر سیکیورٹی کے لیے `ADMIN_SESSION_SECRET` بھی کوئی لمبا خفیہ لفظ رکھیں)، پھر **Deploy** دبا دیں۔
4. **گوگل لاگ ان کے لیے ڈومین شامل کریں (لازمی):** Firebase Console میں جا کر **Authentication → Settings → Authorized domains** میں اپنا Vercel ڈومین (مثلاً `your-site.vercel.app`) شامل کریں تاکہ موبائل اور کمپیوٹر پر `/admin` میں Google Sign-In صحیح کام کرے۔
5. **پاسورڈ تبدیل کرنے کا طریقہ:** Vercel میں **Environment Variables → `ADMIN_PASSWORD`** تبدیل کر کے **Redeploy** کر دیں۔
