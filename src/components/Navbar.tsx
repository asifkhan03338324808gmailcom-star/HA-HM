import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { COMPANY } from '../constants/company';
import { useLanguage } from '../context/LanguageContext';
import { useCart } from '../context/CartContext';

export function Navbar() {
  const { lang, toggleLang, t } = useLanguage();
  const { itemCount, openCart } = useCart();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { to: '/', label: t.nav.home },
    { to: '/products', label: t.nav.store },
    { to: '/transport', label: t.nav.transport },
    { to: '/contact', label: t.nav.contact },
  ];

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <header className="sticky top-0 z-40 bg-[#FCFBF7]/95 backdrop-blur-md border-b border-[#E3DDD0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Clean single-line Brand Mark */}
        <Link
          to="/"
          className="flex items-center gap-2.5 shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#115E3F] rounded-md"
        >
          <BrandMark className="w-8 h-8 shrink-0" />
          <span
            className={`font-semibold text-[#0C2E20] tracking-tight whitespace-nowrap ${
              lang === 'ur' ? 'text-sm sm:text-base leading-none urdu-text' : 'text-sm sm:text-base'
            }`}
          >
            {lang === 'ur' ? COMPANY.shortNameUr : COMPANY.shortNameEn}
          </span>
        </Link>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#374B41]">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                isActive(link.to)
                  ? 'border-[#115E3F] text-[#0C2E20]'
                  : 'border-transparent hover:text-[#0C2E20] hover:border-[#CFA953]'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Zone 3: Language Switcher & Cart */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            className="px-3 py-1.5 text-xs font-semibold text-[#0C2E20] border border-[#DCD4C2] bg-white rounded-md hover:border-[#115E3F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.nav.switchLang}
          </button>

          <button
            type="button"
            onClick={openCart}
            aria-label={t.nav.cart}
            className="relative inline-flex items-center gap-2 px-3 py-1.5 bg-[#0C2E20] text-white text-xs font-semibold rounded-md hover:bg-[#115E3F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.8} />
            <span className="hidden sm:inline">{t.nav.cart}</span>
            <span className="tabular-nums font-mono">{itemCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle Menu"
            className="md:hidden p-2 text-[#0C2E20] hover:bg-[#EDE8DC] rounded-md transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="md:hidden border-t border-[#E3DDD0] bg-[#FCFBF7]">
          <nav className="px-4 py-3 flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className={`px-3 py-2.5 rounded-md text-sm font-medium ${
                  isActive(link.to)
                    ? 'bg-[#0C2E20] text-white'
                    : 'text-[#253B30] hover:bg-[#EDE8DC]'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
