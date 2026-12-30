import { useEffect, useState } from 'react';
import { Instagram, Package, ShieldCheck, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { ResilientImage } from '../components/ResilientImage';
import { formatCurrency, formatOrderStatusLabel, isAdminRole } from '../utils/commerce';
import { authFetch } from '../lib/firebase';

// ── Order Lookup & Tracking ──────────────────────────────────────────────────
export function OrdersPage() {
  const { searchParams, showToast } = useStore();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('orderNumber') || '');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<{
    order: Record<string, any>;
    items: Array<Record<string, any>>;
    history: Array<Record<string, any>>;
  } | null>(null);
  const [returnReason, setReturnReason] = useState('');
  const [submittingReturn, setSubmittingReturn] = useState(false);

  const performLookup = async (num: string, mail: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/lookup?orderNumber=${encodeURIComponent(num)}&email=${encodeURIComponent(mail)}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Order not found.');
        setData(null);
      } else {
        setData(json);
      }
    } catch {
      setError('Unable to look up order.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const qNum = searchParams.get('orderNumber');
    const qEmail = searchParams.get('email');
    if (qNum && qEmail) {
      performLookup(qNum, qEmail);
    }
  }, []);

  const submitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.order) return;
    setSubmittingReturn(true);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(data.order.orderNumber)}/return-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, reason: returnReason }),
      });
      const json = await res.json();
      if (!res.ok) showToast(json.error || 'Unable to submit return request.');
      else {
        showToast('Return request submitted.');
        setReturnReason('');
        await performLookup(orderNumber, email);
      }
    } finally {
      setSubmittingReturn(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-6 py-14 sm:px-8">
      <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#A61C28]">Order Tracking</p>
      <h1 className="mt-2 font-display text-4xl font-medium text-[#2B1417]">Track Your Order</h1>
      <p className="mt-2 text-sm text-[#4A3537]">Enter your ANVI order reference and email address to view live status and history.</p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          performLookup(orderNumber, email);
        }}
        className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-12"
      >
        <input
          type="text"
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="ANV-XXXXXX-XXXXX"
          aria-label="Order reference"
          className="border border-[#D8C5B4] bg-[#FFFFFF] px-4 py-3 text-sm uppercase sm:col-span-5"
        />
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email used at checkout"
          aria-label="Email address"
          className="border border-[#D8C5B4] bg-[#FFFFFF] px-4 py-3 text-sm sm:col-span-5"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-[#A61C28] px-6 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-[#FBF7F1] transition-colors hover:bg-[#7E131D] sm:col-span-2"
        >
          {loading ? '…' : 'Lookup'}
        </button>
      </form>

      {error && <p className="mt-4 text-sm text-[#783B42]">{error}</p>}

      {data && (
        <div className="mt-10 border border-[#E2D9CE] bg-[#FFFFFF] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2D9CE] pb-5">
            <div>
              <p className="font-display text-2xl text-[#29211E] tabular-nums">{data.order.orderNumber}</p>
              <p className="mt-1 text-xs text-[#8A8179]">
                Order Status: <strong className="text-[#29211E]">{formatOrderStatusLabel(data.order.orderStatus)}</strong> · Payment:{' '}
                <strong className="text-[#783B42]">{formatOrderStatusLabel(data.order.paymentStatus)}</strong>
              </p>
            </div>
            <p className="text-lg font-medium tabular-nums text-[#29211E]">
              {formatCurrency(data.order.grandTotal, data.order.currency)}
            </p>
          </div>

          {data.order.trackingNumber && (
            <div className="bg-[#EEE7DE]/60 p-4 text-sm">
              <p className="text-xs uppercase tracking-wider text-[#8A8179]">Shipping Details</p>
              <p className="mt-1 text-[#29211E]">
                {data.order.carrierName} · Tracking: <span className="tabular-nums font-medium">{data.order.trackingNumber}</span>
              </p>
              {data.order.trackingUrl && (
                <a href={data.order.trackingUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs underline text-[#783B42]">
                  Track Package
                </a>
              )}
            </div>
          )}

          <div>
            <p className="text-xs uppercase tracking-wider text-[#8A8179]">Items</p>
            <ul className="mt-3 divide-y divide-[#E2D9CE] text-sm">
              {data.items.map((item) => (
                <li key={item.id} className="flex justify-between py-2.5">
                  <span>
                    {item.productNameSnapshot.replace(' (Sample)', '')} ({item.variantSnapshot}) × {item.quantity}
                  </span>
                  <span className="tabular-nums">{formatCurrency(item.lineTotal, data.order.currency)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider text-[#8A8179]">Status History</p>
            <ol className="mt-3 space-y-2 border-l border-[#D4C8BA] pl-4 text-xs">
              {data.history.map((h) => (
                <li key={h.id}>
                  <span className="font-medium text-[#29211E]">{formatOrderStatusLabel(h.toStatus)}</span>
                  <span className="mx-1.5 text-[#8A8179]">·</span>
                  <span className="text-[#8A8179]">{new Date(h.createdAt).toLocaleString()}</span>
                  {h.note && <p className="mt-0.5 text-[#4A3F3A]">{h.note}</p>}
                </li>
              ))}
            </ol>
          </div>

          {['DELIVERED', 'SHIPPED', 'OUT_FOR_DELIVERY'].includes(data.order.orderStatus) && (
            <form onSubmit={submitReturn} className="border-t border-[#E2D9CE] pt-5 space-y-3">
              <p className="text-xs uppercase tracking-wider text-[#8A8179]">Request Return or Exchange</p>
              <textarea
                required
                rows={2}
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                placeholder="Describe the reason for your return request..."
                className="w-full border border-[#D4C8BA] bg-[#F8F5F0] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={submittingReturn}
                className="border border-[#29211E] px-5 py-2 text-xs tracking-[0.14em] uppercase hover:bg-[#29211E] hover:text-[#F8F5F0]"
              >
                Submit Return Request
              </button>
            </form>
          )}
        </div>
      )}
    </main>
  );
}

// ── Wishlist ─────────────────────────────────────────────────────────────────
export function WishlistPage() {
  const { products, wishlistIds, navigate } = useStore();
  const saved = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <main className="mx-auto max-w-[1380px] px-6 py-14 sm:px-8">
      <p className="text-xs tracking-[0.16em] uppercase text-[#8A8179]">Saved Pieces</p>
      <h1 className="mt-2 font-display text-4xl font-light text-[#29211E]">Wishlist</h1>

      {saved.length === 0 ? (
        <div className="mt-10 bg-[#EEE7DE]/50 py-20 text-center">
          <p className="font-display text-3xl font-light">No saved pieces yet</p>
          <p className="mt-2 text-sm text-[#8A8179]">Tap the heart icon on any silhouette to save it for later.</p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-6 bg-[#29211E] px-7 py-3 text-xs tracking-[0.14em] uppercase text-[#F8F5F0]"
          >
            Explore Shop
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-6 lg:grid-cols-4">
          {saved.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </main>
  );
}

// ── Customer Account ─────────────────────────────────────────────────────────
export function AccountPage() {
  const { firebaseUser, profile, authLoading, handleSignIn, handleSignOut, navigate } = useStore();
  const [orders, setOrders] = useState<Array<Record<string, any>>>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    if (!firebaseUser) return;
    setLoadingOrders(true);
    authFetch('/api/account/orders')
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d) => setOrders(d.orders ?? []))
      .finally(() => setLoadingOrders(false));
  }, [firebaseUser]);

  return (
    <main className="mx-auto max-w-4xl px-6 py-14 sm:px-8">
      <p className="text-xs tracking-[0.16em] uppercase text-[#8A8179]">Customer Portal</p>
      <h1 className="mt-2 font-display text-4xl font-light text-[#29211E]">My Account</h1>

      {authLoading ? (
        <p className="mt-8 text-sm text-[#8A8179]">Loading account…</p>
      ) : !firebaseUser ? (
        <div className="mt-8 border border-[#E2D9CE] bg-[#EEE7DE]/50 p-8 sm:p-12">
          <h2 className="font-display text-3xl font-light">Sign in to view your orders</h2>
          <p className="mt-2 max-w-md text-sm text-[#4A3F3A]">
            Sign in securely with Google to view your past orders, saved profile, or access the store admin console if authorized.
          </p>
          <div className="mt-6 flex flex-wrap gap-4">
            <button
              type="button"
              onClick={handleSignIn}
              className="bg-[#29211E] px-7 py-3.5 text-xs font-medium tracking-[0.14em] uppercase text-[#F8F5F0] hover:bg-[#783B42]"
            >
              Sign in with Google
            </button>
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="border border-[#29211E] px-7 py-3.5 text-xs font-medium tracking-[0.14em] uppercase text-[#29211E]"
            >
              Track Guest Order
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2D9CE] pb-6">
            <div>
              <p className="font-display text-2xl text-[#29211E]">{profile?.name || firebaseUser.displayName || 'Customer'}</p>
              <p className="text-sm text-[#8A8179]">
                {profile?.email || firebaseUser.email}
                {profile?.role && isAdminRole(profile.role) && ` · ${profile.role}`}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {profile && isAdminRole(profile.role) && (
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="inline-flex items-center gap-1.5 bg-[#783B42] px-5 py-2.5 text-xs tracking-[0.14em] uppercase text-[#F8F5F0]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin Dashboard
                </button>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="border border-[#D4C8BA] px-5 py-2.5 text-xs tracking-[0.14em] uppercase text-[#29211E] hover:border-[#29211E]"
              >
                Sign Out
              </button>
            </div>
          </div>

          <section>
            <h2 className="font-display text-2xl font-normal text-[#29211E]">Order History</h2>
            {loadingOrders ? (
              <p className="mt-4 text-sm text-[#8A8179]">Loading orders…</p>
            ) : orders.length === 0 ? (
              <div className="mt-4 bg-[#EEE7DE]/50 p-8 text-center">
                <Package className="mx-auto h-7 w-7 text-[#B59A6A]" strokeWidth={1.25} />
                <p className="mt-3 text-sm text-[#4A3F3A]">You have no orders linked to this email yet.</p>
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="mt-4 bg-[#29211E] px-6 py-2.5 text-xs tracking-[0.14em] uppercase text-[#F8F5F0]"
                >
                  Explore Shop
                </button>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-[#E2D9CE] border-y border-[#E2D9CE]">
                {orders.map((o) => (
                  <div key={o.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                    <div>
                      <p className="font-medium tabular-nums text-[#29211E]">{o.orderNumber}</p>
                      <p className="text-xs text-[#8A8179]">
                        {new Date(o.createdAt).toLocaleDateString()} · {formatOrderStatusLabel(o.orderStatus)} · Payment: {formatOrderStatusLabel(o.paymentStatus)}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="tabular-nums font-medium">{formatCurrency(o.grandTotal, o.currency)}</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders?orderNumber=${encodeURIComponent(o.orderNumber)}&email=${encodeURIComponent(o.customerSnapshot.email)}`)}
                        className="text-xs underline underline-offset-4 hover:text-[#783B42]"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

// ── About & Fabric Sourcing ──────────────────────────────────────────────────
export function AboutPage({ mode = 'about' }: { mode?: 'about' | 'fabric' }) {
  const { content, settings, navigate } = useStore();
  const story = content.brandStory;
  const fabric = content.fabricStory;
  const uAndUs = content.uAndUs;

  return (
    <main className="mx-auto max-w-[1160px] px-6 py-16 sm:px-8">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="text-xs tracking-[0.16em] uppercase text-[#783B42]">
            {mode === 'fabric' ? fabric?.eyebrow || 'Fabric Sourcing' : story?.eyebrow || 'About ANVI'}
          </p>
          <h1 className="mt-3 font-display text-5xl font-light leading-[1.08] text-[#29211E]">
            {mode === 'fabric'
              ? fabric?.headline || 'Thoughtful Textiles & Honest Craft'
              : story?.headline || 'Rooted in Tradition. Made for Today.'}
          </h1>
          <p className="mt-6 text-[15px] leading-[1.85] text-[#4A3F3A]">
            {mode === 'fabric' ? fabric?.intro : story?.body}
          </p>
          <p className="mt-4 text-xs text-[#8A8179]">
            {mode === 'fabric' ? fabric?.careNote : story?.secondaryNote}
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-8 bg-[#29211E] px-7 py-3.5 text-xs tracking-[0.14em] uppercase text-[#F8F5F0] hover:bg-[#783B42]"
          >
            Explore the Collection
          </button>
        </div>
        <div className="lg:col-span-6 aspect-[4/5] overflow-hidden bg-[#EEE7DE]">
          <ResilientImage
            src={mode === 'fabric' ? fabric?.imageUrl : story?.imageUrl}
            alt="ANVI editorial story"
            className="h-full w-full object-cover object-top"
          />
        </div>
      </div>

      {fabric?.pillars && (
        <section className="mt-20 grid grid-cols-1 gap-8 border-t border-[#E2D9CE] pt-12 md:grid-cols-3">
          {fabric.pillars.map((p) => (
            <div key={p.title}>
              <h2 className="font-display text-2xl text-[#29211E]">{p.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4A3F3A]">{p.detail}</p>
            </div>
          ))}
        </section>
      )}

      <section className="mt-20 bg-[#EEE7DE]/60 p-8 sm:p-12">
        <p className="text-xs tracking-[0.16em] uppercase text-[#B59A6A]">{uAndUs?.eyebrow || 'U & US'}</p>
        <h2 className="mt-2 font-display text-3xl font-light text-[#29211E]">{uAndUs?.headline}</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#4A3F3A]">{uAndUs?.description}</p>
        <a
          href={settings?.instagramUrl || 'https://www.instagram.com/anviclothing.in/'}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center gap-2 text-xs tracking-[0.14em] uppercase text-[#29211E] underline underline-offset-4 hover:text-[#783B42]"
        >
          <Instagram className="h-4 w-4" />
          @anviclothing.in
        </a>
      </section>
    </main>
  );
}

// ── Contact & Review Submission ──────────────────────────────────────────────
export function ContactPage() {
  const { settings, products, showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<'GENERAL' | 'ORDER_SUPPORT' | 'RETURN_REQUEST' | 'WHOLESALE'>('GENERAL');
  const [sending, setSending] = useState(false);
  const [sentNote, setSentNote] = useState('');

  // Review submission state
  const [revName, setRevName] = useState('');
  const [revProductId, setRevProductId] = useState<string>('');
  const [revRating, setRevRating] = useState(5);
  const [revText, setRevText] = useState('');
  const [revNote, setRevNote] = useState('');

  const handleEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerName: name, email, phone, orderNumber, subject, message, type }),
      });
      const data = await res.json();
      if (!res.ok) showToast(data.error || 'Unable to send message.');
      else {
        setSentNote(data.message || 'Message received.');
        setName('');
        setEmail('');
        setPhone('');
        setOrderNumber('');
        setSubject('');
        setMessage('');
      }
    } finally {
      setSending(false);
    }
  };

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: revName,
        productId: revProductId ? Number(revProductId) : null,
        rating: revRating,
        content: revText,
      }),
    });
    const data = await res.json();
    if (!res.ok) showToast(data.error || 'Unable to submit review.');
    else {
      setRevNote(data.message || 'Review submitted for approval.');
      setRevName('');
      setRevText('');
    }
  };

  return (
    <main className="mx-auto max-w-[1160px] px-6 py-16 sm:px-8">
      <div className="grid grid-cols-1 gap-16 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="text-xs tracking-[0.16em] uppercase text-[#8A8179]">Studio Enquiries</p>
          <h1 className="mt-2 font-display text-4xl font-light text-[#29211E]">Contact ANVI</h1>
          <p className="mt-2 text-sm text-[#4A3F3A]">
            Reach out for sizing assistance, shipping inquiries, order support, or styling questions.
          </p>

          <form onSubmit={handleEnquiry} className="mt-8 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name *" className="border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm" />
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address *" className="border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm" />
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (optional)" className="border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm" />
              <select value={type} onChange={(e) => setType(e.target.value as any)} className="border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm">
                <option value="GENERAL">General Enquiry</option>
                <option value="ORDER_SUPPORT">Order Support</option>
                <option value="RETURN_REQUEST">Return / Exchange</option>
                <option value="WHOLESALE">Stockist / Collaboration</option>
              </select>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject *" className="border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm" />
              <input value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="Order reference (optional)" className="border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm" />
            </div>
            <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can we help? *" className="w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm" />
            <button type="submit" disabled={sending} className="bg-[#29211E] px-8 py-3.5 text-xs tracking-[0.14em] uppercase text-[#F8F5F0] hover:bg-[#783B42]">
              {sending ? 'Sending…' : 'Send Enquiry'}
            </button>
            {sentNote && <p className="text-sm text-[#783B42]">{sentNote}</p>}
          </form>
        </div>

        <aside className="space-y-10 lg:col-span-5">
          <div className="bg-[#EEE7DE]/60 p-7 space-y-3">
            <p className="text-xs uppercase tracking-[0.14em] text-[#8A8179]">Connect</p>
            <a
              href={settings?.instagramUrl || 'https://www.instagram.com/anviclothing.in/'}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 font-display text-2xl text-[#29211E] hover:text-[#783B42]"
            >
              <Instagram className="h-5 w-5" strokeWidth={1.5} />
              @anviclothing.in
            </a>
            {settings?.supportEmail && <p className="text-sm text-[#4A3F3A]">{settings.supportEmail}</p>}
            {settings?.supportPhone && <p className="text-sm text-[#4A3F3A]">{settings.supportPhone}</p>}
          </div>

          <form onSubmit={handleReview} className="border border-[#E2D9CE] bg-[#FFFFFF] p-7 space-y-4">
            <p className="font-display text-2xl text-[#29211E]">Share a Review</p>
            <p className="text-xs text-[#8A8179]">Submitted reviews appear on the storefront after owner approval.</p>
            <input required value={revName} onChange={(e) => setRevName(e.target.value)} placeholder="Display name *" className="w-full border border-[#D4C8BA] px-3 py-2 text-sm" />
            <select value={revProductId} onChange={(e) => setRevProductId(e.target.value)} className="w-full border border-[#D4C8BA] px-3 py-2 text-sm">
              <option value="">General experience</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name.replace(' (Sample)', '')}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRevRating(n)} aria-label={`Rate ${n} stars`}>
                  <Star className={`h-5 w-5 ${n <= revRating ? 'fill-[#B59A6A] text-[#B59A6A]' : 'text-[#D4C8BA]'}`} />
                </button>
              ))}
            </div>
            <textarea required rows={3} value={revText} onChange={(e) => setRevText(e.target.value)} placeholder="Write your review *" className="w-full border border-[#D4C8BA] px-3 py-2 text-sm" />
            <button type="submit" className="w-full border border-[#29211E] py-2.5 text-xs tracking-[0.14em] uppercase hover:bg-[#29211E] hover:text-[#F8F5F0]">
              Submit for Approval
            </button>
            {revNote && <p className="text-xs text-[#783B42]">{revNote}</p>}
          </form>
        </aside>
      </div>
    </main>
  );
}

// ── Policies Page ────────────────────────────────────────────────────────────
export function PolicyPage({ type }: { type: 'shipping' | 'returns' | 'privacy' | 'terms' }) {
  const { content } = useStore();
  const policies = content.policies;
  const map = {
    shipping: { title: 'Shipping Policy', body: policies?.shippingPolicy },
    returns: { title: 'Returns & Exchanges', body: policies?.returnsPolicy },
    privacy: { title: 'Privacy Policy', body: policies?.privacyPolicy },
    terms: { title: 'Terms & Conditions', body: policies?.termsPolicy },
  };
  const current = map[type];

  return (
    <main className="mx-auto max-w-3xl px-6 py-16 sm:px-8">
      <p className="text-xs tracking-[0.16em] uppercase text-[#8A8179]">Store Policy</p>
      <h1 className="mt-2 font-display text-4xl font-light text-[#29211E]">{current.title}</h1>
      <div className="mt-8 border-t border-[#E2D9CE] pt-8 text-[15px] leading-[1.85] text-[#4A3F3A] whitespace-pre-line">
        {current.body || 'This policy is editable inside Admin → Content → Policies.'}
      </div>
    </main>
  );
}
