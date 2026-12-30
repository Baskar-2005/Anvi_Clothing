import { Instagram, ShoppingBag } from 'lucide-react';
import { BRAND, INSTAGRAM_HIGHLIGHTS } from '../data/anviCatalog';
import { useStore } from '../context/StoreContext';
import { AnviLogo } from './AnviLogo';

export function Footer() {
  const { navigate, setBagOpen } = useStore();

  return (
    <footer className="bg-[#241114] text-[#FBF7F1]">
      <div className="mx-auto max-w-[1320px] px-5 py-14 sm:px-8 sm:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Block */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <AnviLogo size={46} />
              <div>
                <p className="font-display text-2xl font-semibold tracking-[0.16em] text-[#FBF7F1]">
                  ANVI
                </p>
                <p className="text-xs text-[#E4C27D]">{BRAND.instagramHandle}</p>
              </div>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#D8C5B8]">
              {BRAND.bioLine}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="inline-flex items-center gap-2 bg-[#A61C28] px-5 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-[#FBF7F1] transition-colors hover:bg-[#C12735]"
              >
                <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
                Shop Now
              </button>
              <a
                href={BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-[#FBF7F1]/30 px-5 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-[#FBF7F1] transition-colors hover:border-[#E4C27D] hover:text-[#E4C27D]"
              >
                <Instagram className="h-4 w-4" strokeWidth={1.75} />
                Instagram
              </a>
            </div>
          </div>

          {/* Store Links */}
          <div className="md:col-span-3">
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#E4C27D]">
              Shop &amp; Orders
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#D8C5B8]">
              <li>
                <button type="button" onClick={() => navigate('/shop')} className="hover:text-[#FFFFFF] transition-colors">
                  All Kurtis &amp; Kurti Sets
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setBagOpen(true)} className="hover:text-[#FFFFFF] transition-colors">
                  Shopping Bag
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/orders')} className="hover:text-[#FFFFFF] transition-colors">
                  Track Order
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/wishlist')} className="hover:text-[#FFFFFF] transition-colors">
                  Saved Wishlist
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/account')} className="hover:text-[#FFFFFF] transition-colors">
                  My Account
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/admin')} className="hover:text-[#FFFFFF] transition-colors">
                  Admin Panel
                </button>
              </li>
            </ul>
          </div>

          {/* Support & Policies */}
          <div className="md:col-span-2">
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#E4C27D]">
              Policies
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#D8C5B8]">
              <li>
                <button type="button" onClick={() => navigate('/contact')} className="hover:text-[#FFFFFF] transition-colors">
                  Contact Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/policies/shipping')} className="hover:text-[#FFFFFF] transition-colors">
                  Shipping Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/policies/returns')} className="hover:text-[#FFFFFF] transition-colors">
                  Returns &amp; Exchanges
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/policies/privacy')} className="hover:text-[#FFFFFF] transition-colors">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/policies/terms')} className="hover:text-[#FFFFFF] transition-colors">
                  Terms &amp; Conditions
                </button>
              </li>
            </ul>
          </div>

          {/* Instagram Highlights */}
          <div className="md:col-span-2">
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#E4C27D]">
              Highlights
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#D8C5B8]">
              {INSTAGRAM_HIGHLIGHTS.map((h) => (
                <li key={h.id}>
                  <a
                    href={BRAND.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#FFFFFF] transition-colors"
                  >
                    {h.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-[#FBF7F1]/12 pt-6 text-xs text-[#B9A295] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} ANVI Clothing · All rights reserved.</p>
          <a
            href={BRAND.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#FBF7F1] transition-colors"
          >
            instagram.com/anviclothing.in
          </a>
        </div>
      </div>
    </footer>
  );
}
