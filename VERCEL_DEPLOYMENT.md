# Vercel Deployment Guide

Official platform for **حاجی امان اللہ، حاجی محیب اللہ گڈز ٹرانسپورٹس کمپنی اینڈ زرعی مرکز**  
(`Haji Amanullah, Haji Moheebullah Goods Transport Company & Agricultural Center`)

## 1. Push Code to GitHub
1. Export or push this project to a GitHub repository.
2. Confirm `firebase-applet-config.json`, `vercel.json`, `public/`, and `src/assets/` are committed.
3. Never commit `.env` or `.runtime/`. (Already excluded by `.gitignore`.)

## 2. Import Project into Vercel
1. Go to [vercel.com](https://vercel.com) → **Add New → Project**.
2. Select your GitHub repository.
3. Vercel automatically uses `vercel.json`:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Click **Deploy**. (No extra backend password environment variable is required—your admin password is stored safely as a salted PBKDF2-SHA256 hash in Cloud Firestore and works identically on mobile, desktop, AI Studio, and Vercel.)

## 3. Authorize Your Vercel Domain in Firebase (IMPORTANT)
Without this step, Google Sign-In inside `/admin` will fail on your live Vercel link.
1. Open the **Firebase Console** → Project `folkloric-orbit-r4flp`.
2. Go to **Authentication → Settings → Authorized domains**.
3. Click **Add domain** and add your Vercel domain (for example: `your-project.vercel.app`).
4. If you attach a custom domain later, add that domain here too.

## 4. Admin Panel & Changing Your Password
1. Open your website and click the tiny discreet dot in the bottom-right corner of the footer (or visit `/admin`).
2. **Step 1:** Sign in with your authorized Google account (`asifkhan03338324808.gmail.com@gmail.com`).
3. **Step 2:** Create your private admin password on first run (and enter it whenever you return on mobile or desktop).
4. Inside the Admin Panel, click **Change Password / پاسورڈ تبدیل کریں** in the top header, sidebar, or Admin Settings to change your password anytime.

---

## اردو رہنمائی (Vercel پر اپلوڈ کرنے کا طریقہ)
1. **GitHub پر اپلوڈ کریں:** اس پروجیکٹ کو اپنی GitHub ریپوزٹری میں push کریں۔
2. **Vercel میں امپورٹ کریں:** [vercel.com](https://vercel.com) کھولیں → **Add New → Project** پر کلک کریں اور اپنی GitHub ریپوزٹری منتخب کر کے **Deploy** دبا دیں۔
3. **گوگل لاگ ان کے لیے ڈومین شامل کریں (لازمی):** Firebase Console میں جا کر **Authentication → Settings → Authorized domains** میں اپنا Vercel ڈومین (مثلاً `your-site.vercel.app`) شامل کریں۔
4. **پاسورڈ اور تبدیل کرنے کا طریقہ:** `/admin` کھولیں → پہلے اپنے گوگل اکاؤنٹ سے تصدیق کریں → پھر اپنا پاسورڈ بنائیں۔ ایڈمن پینل کے اندر **پاسورڈ تبدیل کریں** بٹن سے جب چاہیں پاسورڈ بدل سکتے ہیں۔
