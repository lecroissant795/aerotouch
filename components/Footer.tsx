import React from 'react';
import { Instagram, Facebook } from 'lucide-react';
import { useRouter, createUrl } from '../utils/router';
import { Page } from '../types';

// lucide-react has no TikTok icon
const TikTok: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
  </svg>
);

export const Footer: React.FC = () => {
  const { navigate } = useRouter();

  const handleClick = (page: Page, params?: Record<string, string>) => {
    return (e: React.MouseEvent) => {
      e.preventDefault();
      navigate(page, params);
    };
  };

  return (
    <footer className="bg-white border-t border-slate-100 pt-16 pb-12">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex flex-col items-center text-center mb-16">
          <div className="mb-6">
            <a href={createUrl(Page.HOME)} className="cursor-pointer">
              <span className="text-2xl font-bold text-slate-900">AeroTouch</span>
            </a>
          </div>
          <p className="text-slate-500 max-w-md mb-8">
            Engineering the future of footwear comfort and performance.
          </p>
          <div className="flex space-x-4">
            <a href="https://www.instagram.com/aerotuch.shop/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-brand-orange hover:text-white transition-colors">
              <Instagram className="w-5 h-5" />
            </a>
            <a href="https://www.tiktok.com/@aerotuch.shop" target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-brand-orange hover:text-white transition-colors">
              <TikTok className="w-5 h-5" />
            </a>
            <a href="https://www.facebook.com/people/AeroTouch/61589776461874/" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-brand-orange hover:text-white transition-colors">
              <Facebook className="w-5 h-5" />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-16 text-center 3xl:max-w-6xl 3xl:mx-auto">
          <div>
            <h4 className="font-bold text-slate-900 mb-6 uppercase tracking-wider text-sm">Shop</h4>
            <ul className="space-y-3 text-sm text-slate-600">
              <li><a href={createUrl(Page.CATEGORY, { category: 'Insoles' })} className="hover:text-brand-orange transition-colors" onClick={handleClick(Page.CATEGORY, { category: 'Insoles' })}>Insoles</a></li>
              <li><a href={createUrl(Page.CATEGORY, { category: 'Footwear' })} className="hover:text-brand-orange transition-colors" onClick={handleClick(Page.CATEGORY, { category: 'Footwear' })}>Footwear</a></li>
              <li><a href={createUrl(Page.CATEGORY, { category: 'Tools' })} className="hover:text-brand-orange transition-colors" onClick={handleClick(Page.CATEGORY, { category: 'Tools' })}>Tools</a></li>
              <li><a href={createUrl(Page.CATEGORY, { category: 'Pads' })} className="hover:text-brand-orange transition-colors" onClick={handleClick(Page.CATEGORY, { category: 'Pads' })}>Pads</a></li>
              <li><a href={createUrl(Page.CATEGORY, { category: 'Socks' })} className="hover:text-brand-orange transition-colors" onClick={handleClick(Page.CATEGORY, { category: 'Socks' })}>Socks</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-slate-900 mb-6 uppercase tracking-wider text-sm">Support</h4>
            <ul className="space-y-3 text-sm text-slate-600">
              <li><a href={createUrl(Page.SIZE_GUIDE)} className="hover:text-brand-orange transition-colors" onClick={handleClick(Page.SIZE_GUIDE)}>Fit Guide</a></li>
              <li><a href={createUrl(Page.RETURNS_EXCHANGE)} className="hover:text-brand-orange transition-colors" onClick={handleClick(Page.RETURNS_EXCHANGE)}>Shipping & Returns</a></li>
              <li><a href={createUrl(Page.TRACK_ORDER)} className="hover:text-brand-orange transition-colors" onClick={handleClick(Page.TRACK_ORDER)}>Track Your Order</a></li>
              <li><a href={createUrl(Page.VIEW_ORDER)} className="hover:text-brand-orange transition-colors" onClick={handleClick(Page.VIEW_ORDER)}>View Your Order</a></li>
              <li><a href={createUrl(Page.SUPPORT)} className="hover:text-brand-orange transition-colors" onClick={handleClick(Page.SUPPORT)}>FAQ</a></li>
              <li><a href={createUrl(Page.SUPPORT)} className="hover:text-brand-orange transition-colors" onClick={handleClick(Page.SUPPORT)}>Contact Us</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-10 flex flex-col items-center gap-6 text-sm text-slate-500">
          <p>&copy; {new Date().getFullYear()} AeroTouch Inc. All rights reserved.</p>
          <div className="flex space-x-8">
            <a
              href={createUrl(Page.TERMS)}
              className="hover:text-brand-dark transition-colors"
              onClick={handleClick(Page.TERMS)}
            >
              Terms
            </a>
            <a
              href={createUrl(Page.PRIVACY)}
              className="hover:text-brand-dark transition-colors"
              onClick={handleClick(Page.PRIVACY)}
            >
              Privacy
            </a>
            <a
              href={createUrl(Page.COOKIES)}
              className="hover:text-brand-dark transition-colors"
              onClick={handleClick(Page.COOKIES)}
            >
              Cookies
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
