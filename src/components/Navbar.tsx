import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Heart, Menu, ShieldCheck, ShoppingBag, User, X } from 'lucide-react';
import { BRAND } from '../data/anviCatalog';
import { useStore } from '../context/StoreContext';
import { AnviLogo } from './AnviLogo';

const NAV_LINKS = [
  { label: 'Shop', href: '/shop' },
  { label: 'Highlights', sectionId: 'highlights' },
  { label: 'Track Order', href: '/orders' },
  { label: 'Admin', href: '/admin' },
];

export function Navbar() {
  const { pathname, navigate, wishlistIds, cart, setBagOpen } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const bagCount = cart?.itemCount ?? 0;
  const wishlistCount = wishlistIds.length;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLink = (link: (typeof NAV_LINKS)[number]) => {
    setMobileOpen(false);
    if (link.sectionId) {
      if (pathname !== '/') {
        navigate('/');
        setTimeout(() => {
          document.getElementById(link.sectionId!)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 140);
        return;
      }
      document.getElementById(link.sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (link.href) navigate(link.href);
  };

  const handleLogoClick = () => {
    setMobileOpen(false);
    if (pathname !== '/') {
      navigate('/');
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-300 ${
          scrolled
            ? 'border-b border-[#E3D5C3] bg-[#FBF7F1]/90 backdrop-blur-xl shadow-[0_8px_30px_rgba(43,20,23,0.08)]'
            : 'border-b border-[#E3D5C3]/55 bg-[#FBF7F1]/78 backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-4 sm:h-[72px] sm:px-8">
          {/* Zone 1: Red Circular ANVI Logo + Wordmark */}
          <button
            type="button"
            onClick={handleLogoClick}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#A61C28]"
            aria-label="ANVI Clothing Home"
          >
            <AnviLogo size={38} />
            <span className="font-display text-[24px] font-semibold tracking-[0.16em] text-[#2B1417]">
              ANVI
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
            {NAV_LINKS.map((link) => {
              const isActive = Boolean(link.href && pathname === link.href);
              return (
                <button
                  key={link.label}
                  type="button"
                  onClick={() => handleLink(link)}
                  className={`relative py-1 text-[13px] font-medium tracking-[0.04em] transition-colors whitespace-nowrap shrink-0 after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:bg-[#A61C28] after:transition-all after:duration-200 ${
                    isActive
                      ? 'text-[#A61C28] after:w-full'
                      : 'text-[#4A3537] hover:text-[#A61C28] after:w-0 hover:after:w-full'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Wishlist, Account & Shopping Bag */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => navigate('/wishlist')}
              aria-label={`Saved wishlist (${wishlistCount} items)`}
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#2B1417] transition-colors hover:bg-[#F0E6D8] hover:text-[#A61C28]"
            >
              <Heart
                className={`h-[19px] w-[19px] ${wishlistCount > 0 ? 'fill-[#A61C28] text-[#A61C28]' : ''}`}
                strokeWidth={1.75}
              />
              <AnimatePresence>
                {wishlistCount > 0 && (
                  <motion.span
                    key={wishlistCount}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                    className="absolute right-0.5 top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#A61C28] px-1 text-[10px] font-bold leading-none text-[#FBF7F1] tabular-nums"
                  >
                    {wishlistCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            <button
              type="button"
              onClick={() => navigate('/account')}
              aria-label="My account"
              className="hidden h-10 w-10 items-center justify-center rounded-full text-[#2B1417] transition-colors hover:bg-[#F0E6D8] hover:text-[#A61C28] sm:flex"
            >
              <User className="h-[19px] w-[19px]" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={() => setBagOpen(true)}
              aria-label={`Open shopping bag (${bagCount} items)`}
              className="relative inline-flex h-10 items-center gap-2 bg-[#A61C28] px-3.5 text-[11px] font-semibold tracking-[0.12em] uppercase text-[#FBF7F1] shadow-[0_6px_18px_rgba(166,28,40,0.22)] transition-colors hover:bg-[#7E131D] sm:px-4 whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
              <span className="hidden sm:inline">Bag</span>
              <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FBF7F1] px-1 text-[10px] font-bold leading-none text-[#7E131D] tabular-nums">
                {bagCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center text-[#2B1417] md:hidden"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Height Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Mobile menu">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-[#2B1417]/55 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-y-0 right-0 flex w-[82%] max-w-xs flex-col bg-[#FBF7F1] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#E3D5C3] pb-4">
                <div className="flex items-center gap-2.5">
                  <AnviLogo size={34} />
                  <span className="font-display text-2xl font-semibold tracking-[0.14em] text-[#2B1417]">
                    ANVI
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="flex h-10 w-10 items-center justify-center text-[#2B1417]"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} />
                </button>
              </div>

              <nav className="mt-6 flex flex-1 flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <button
                    key={link.label}
                    type="button"
                    onClick={() => handleLink(link)}
                    className="flex items-center justify-between border-b border-[#E3D5C3]/70 py-4 text-left font-display text-2xl font-semibold text-[#2B1417] hover:text-[#A61C28]"
                  >
                    <span>{link.label}</span>
                    {link.href === '/admin' && <ShieldCheck className="h-4 w-4 text-[#A61C28]" />}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/wishlist');
                  }}
                  className="border-b border-[#E3D5C3]/70 py-4 text-left font-display text-2xl font-semibold text-[#2B1417] hover:text-[#A61C28]"
                >
                  Wishlist ({wishlistCount})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/account');
                  }}
                  className="border-b border-[#E3D5C3]/70 py-4 text-left font-display text-2xl font-semibold text-[#2B1417] hover:text-[#A61C28]"
                >
                  My Account
                </button>
              </nav>

              <div className="space-y-3 pt-4">
                <p className="text-xs text-[#7C6668]">{BRAND.bioLine}</p>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setBagOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 bg-[#A61C28] py-3.5 text-xs font-semibold tracking-[0.14em] uppercase text-[#FBF7F1]"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Open Bag ({bagCount})
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
