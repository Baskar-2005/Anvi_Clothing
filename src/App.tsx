import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { BagDrawer } from './components/BagDrawer';
import { QuickViewModal, SizeGuideModal } from './components/Modals';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { AboutPage, AccountPage, ContactPage, OrdersPage, PolicyPage, WishlistPage } from './pages/InfoPages';
import { AdminPage } from './pages/AdminPage';

function AppRoutes() {
  const { pathname, toast } = useStore();

  if (pathname.startsWith('/admin')) {
    return <AdminPage />;
  }

  let page = <HomePage />;
  if (pathname === '/shop') {
    page = <ShopPage />;
  } else if (pathname.startsWith('/product/')) {
    const slug = decodeURIComponent(pathname.replace('/product/', '').split('/')[0] || '');
    page = <ProductDetailPage slug={slug} />;
  } else if (pathname === '/checkout') {
    page = <CheckoutPage />;
  } else if (pathname === '/orders') {
    page = <OrdersPage />;
  } else if (pathname === '/wishlist') {
    page = <WishlistPage />;
  } else if (pathname === '/account') {
    page = <AccountPage />;
  } else if (pathname === '/about') {
    page = <AboutPage mode="about" />;
  } else if (pathname === '/fabric-sourcing') {
    page = <AboutPage mode="fabric" />;
  } else if (pathname === '/contact') {
    page = <ContactPage />;
  } else if (pathname === '/policies/shipping') {
    page = <PolicyPage type="shipping" />;
  } else if (pathname === '/policies/returns') {
    page = <PolicyPage type="returns" />;
  } else if (pathname === '/policies/privacy') {
    page = <PolicyPage type="privacy" />;
  } else if (pathname === '/policies/terms') {
    page = <PolicyPage type="terms" />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FBF7F1] text-[#2B1417]">
      <Navbar />
      <div className="flex-1">{page}</div>
      <Footer />

      <BagDrawer />
      <QuickViewModal />
      <SizeGuideModal />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-1/2 z-[60] max-w-[92vw] -translate-x-1/2 truncate bg-[#2B1417] px-5 py-3 text-xs font-medium tracking-[0.04em] text-[#FBF7F1] shadow-[0_14px_34px_rgba(43,20,23,0.34)]"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <AppRoutes />
      </StoreProvider>
    </MotionConfig>
  );
}
