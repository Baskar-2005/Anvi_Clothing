import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase';
import type {
  CartDTO,
  CollectionDTO,
  ProductDTO,
  ReviewDTO,
  SiteContentMap,
  StoreSettingsDTO,
  UserProfileDTO,
} from '../types/domain';

interface StoreContextValue {
  pathname: string;
  searchParams: URLSearchParams;
  navigate: (to: string) => void;
  loading: boolean;
  error: string | null;
  settings: StoreSettingsDTO | null;
  content: SiteContentMap;
  collections: CollectionDTO[];
  products: ProductDTO[];
  reviews: ReviewDTO[];
  refreshBootstrap: () => Promise<void>;
  cart: CartDTO | null;
  bagOpen: boolean;
  setBagOpen: (open: boolean) => void;
  addToBag: (productVariantId: number, quantity?: number, openDrawer?: boolean) => Promise<boolean>;
  updateBagQty: (itemId: number, quantity: number) => Promise<void>;
  removeBagItem: (itemId: number) => Promise<void>;
  applyCoupon: (code: string) => Promise<{ ok: boolean; message?: string }>;
  refreshCart: (country?: string) => Promise<void>;
  wishlistIds: number[];
  toggleWishlist: (productId: number) => void;
  recentlyViewedIds: number[];
  recordView: (productId: number) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  sizeGuideOpen: boolean;
  setSizeGuideOpen: (open: boolean) => void;
  quickViewProduct: ProductDTO | null;
  setQuickViewProduct: (product: ProductDTO | null) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  firebaseUser: FirebaseUser | null;
  profile: UserProfileDTO | null;
  authLoading: boolean;
  handleSignIn: () => Promise<void>;
  handleSignOut: () => Promise<void>;
  trackEvent: (eventType: 'product_viewed' | 'add_to_cart' | 'remove_from_cart' | 'checkout_started' | 'search_performed', payload?: { productId?: number; searchQuery?: string }) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function getOrCreateCartSessionId(): string {
  try {
    let existing = window.localStorage.getItem('anvi_cart_session_v1');
    if (!existing || existing.length < 8) {
      existing = `anvi_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem('anvi_cart_session_v1', existing);
    }
    return existing;
  } catch {
    return `anvi_mem_${Math.random().toString(36).slice(2, 12)}`;
  }
}

function readIdList(key: string): number[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [locationUrl, setLocationUrl] = useState(() => `${window.location.pathname}${window.location.search}`);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [settings, setSettings] = useState<StoreSettingsDTO | null>(null);
  const [content, setContent] = useState<SiteContentMap>({});
  const [collections, setCollections] = useState<CollectionDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [reviews, setReviews] = useState<ReviewDTO[]>([]);

  const [sessionId] = useState(() => getOrCreateCartSessionId());
  const [cart, setCart] = useState<CartDTO | null>(null);
  const [bagOpen, setBagOpen] = useState(false);

  const [wishlistIds, setWishlistIds] = useState<number[]>(() => readIdList('anvi_wishlist_v1'));
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<number[]>(() => readIdList('anvi_recent_v1'));

  const [searchOpen, setSearchOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductDTO | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfileDTO | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Listen to browser navigation
  useEffect(() => {
    const onPop = () => setLocationUrl(`${window.location.pathname}${window.location.search}`);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to === `${window.location.pathname}${window.location.search}`) return;
    window.history.pushState({}, '', to);
    setLocationUrl(to);
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const { pathname, searchParams } = useMemo(() => {
    const [p, s = ''] = locationUrl.split('?');
    return { pathname: p || '/', searchParams: new URLSearchParams(s) };
  }, [locationUrl]);

  const refreshBootstrap = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/bootstrap');
      if (!res.ok) throw new Error('Unable to load ANVI storefront right now.');
      const data = await res.json();
      setSettings(data.settings ?? null);
      setContent(data.content ?? {});
      setCollections(data.collections ?? []);
      setProducts(data.products ?? []);
      setReviews(data.reviews ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection issue.');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshCart = useCallback(
    async (country = 'India') => {
      try {
        const res = await fetch(`/api/cart?sessionId=${encodeURIComponent(sessionId)}&country=${encodeURIComponent(country)}`);
        if (res.ok) {
          const data = await res.json();
          setCart(data);
        }
      } catch {
        // Silent retry on next action
      }
    },
    [sessionId],
  );

  useEffect(() => {
    refreshBootstrap();
    refreshCart();
  }, [refreshBootstrap, refreshCart]);

  // Firebase Auth listener synced with PostgreSQL /api/auth/me
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const res = await authFetch('/api/auth/me');
          if (res.ok) {
            const data = await res.json();
            setProfile(data.user ?? null);
          } else {
            setProfile(null);
          }
        } catch {
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  const handleSignIn = useCallback(async () => {
    try {
      await signInWithGoogle();
      showToast('Signed in successfully.');
    } catch (err) {
      console.error('Sign in cancelled or failed:', err);
      showToast('Sign-in was cancelled.');
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    await logOut();
    setProfile(null);
    showToast('Signed out.');
  }, [showToast]);

  const trackEvent = useCallback(
    (
      eventType: 'product_viewed' | 'add_to_cart' | 'remove_from_cart' | 'checkout_started' | 'search_performed',
      payload?: { productId?: number; searchQuery?: string },
    ) => {
      fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType, ...payload }),
      }).catch(() => {});
    },
    [],
  );

  const addToBag = useCallback(
    async (productVariantId: number, quantity = 1, openDrawer = true): Promise<boolean> => {
      try {
        const res = await fetch('/api/cart/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, productVariantId, quantity }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Could not add item to bag.');
          return false;
        }
        setCart(data);
        trackEvent('add_to_cart');
        if (openDrawer) setBagOpen(true);
        else showToast('Added to your shopping bag.');
        return true;
      } catch {
        showToast('Network error while adding to bag.');
        return false;
      }
    },
    [sessionId, showToast, trackEvent],
  );

  const updateBagQty = useCallback(
    async (itemId: number, quantity: number) => {
      try {
        const res = await fetch(`/api/cart/items/${itemId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, quantity }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Unable to update quantity.');
          return;
        }
        setCart(data);
      } catch {
        showToast('Unable to update quantity.');
      }
    },
    [sessionId, showToast],
  );

  const removeBagItem = useCallback(
    async (itemId: number) => {
      try {
        const res = await fetch(`/api/cart/items/${itemId}?sessionId=${encodeURIComponent(sessionId)}`, {
          method: 'DELETE',
        });
        if (res.ok) {
          setCart(await res.json());
          trackEvent('remove_from_cart');
        }
      } catch {
        showToast('Unable to remove item.');
      }
    },
    [sessionId, showToast, trackEvent],
  );

  const applyCoupon = useCallback(
    async (code: string) => {
      try {
        const res = await fetch('/api/cart/coupon', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, code }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, message: data.error || 'Invalid coupon code.' };
        }
        setCart(data);
        return { ok: true, message: code ? 'Coupon applied.' : 'Coupon removed.' };
      } catch {
        return { ok: false, message: 'Unable to validate coupon.' };
      }
    },
    [sessionId],
  );

  const toggleWishlist = useCallback(
    (productId: number) => {
      setWishlistIds((prev) => {
        const next = prev.includes(productId) ? prev.filter((id) => id !== productId) : [productId, ...prev];
        try {
          window.localStorage.setItem('anvi_wishlist_v1', JSON.stringify(next));
        } catch {}
        showToast(prev.includes(productId) ? 'Removed from wishlist.' : 'Saved to wishlist.');
        return next;
      });
    },
    [showToast],
  );

  const recordView = useCallback(
    (productId: number) => {
      trackEvent('product_viewed', { productId });
      setRecentlyViewedIds((prev) => {
        const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 6);
        try {
          window.localStorage.setItem('anvi_recent_v1', JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    [trackEvent],
  );

  const value: StoreContextValue = {
    pathname,
    searchParams,
    navigate,
    loading,
    error,
    settings,
    content,
    collections,
    products,
    reviews,
    refreshBootstrap,
    cart,
    bagOpen,
    setBagOpen,
    addToBag,
    updateBagQty,
    removeBagItem,
    applyCoupon,
    refreshCart,
    wishlistIds,
    toggleWishlist,
    recentlyViewedIds,
    recordView,
    searchOpen,
    setSearchOpen,
    sizeGuideOpen,
    setSizeGuideOpen,
    quickViewProduct,
    setQuickViewProduct,
    toast,
    showToast,
    firebaseUser,
    profile,
    authLoading,
    handleSignIn,
    handleSignOut,
    trackEvent,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
