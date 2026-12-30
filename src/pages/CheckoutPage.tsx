import { useEffect, useState } from 'react';
import { CheckCircle2, Info, Lock, Printer } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCurrency } from '../utils/commerce';
import { ResilientImage } from '../components/ResilientImage';
import { authFetch } from '../lib/firebase';

interface ConfirmedOrder {
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  currency: string;
  subtotal: string;
  discountTotal: string;
  shippingTotal: string;
  taxTotal: string;
  grandTotal: string;
  customerSnapshot: { name: string; email: string; phone: string };
  addressSnapshot: { addressLine1: string; addressLine2?: string; area?: string; city: string; state: string; postalCode: string; country: string };
  items: Array<{ id: number; productNameSnapshot: string; variantSnapshot: string; skuSnapshot: string; quantity: number; unitPrice: string; lineTotal: string }>;
}

export function CheckoutPage() {
  const { cart, refreshCart, settings, navigate, profile } = useStore();
  const [name, setName] = useState(profile?.name || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('India');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [idempotencyKey] = useState(() => `chk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmed, setConfirmed] = useState<ConfirmedOrder | null>(null);

  useEffect(() => {
    refreshCart(country);
  }, [country, refreshCart]);

  useEffect(() => {
    if (profile) {
      if (!name) setName(profile.name || '');
      if (!email) setEmail(profile.email || '');
      if (!phone) setPhone(profile.phone || '');
    }
  }, [profile]);

  const currency = cart?.currency ?? settings?.currency ?? 'INR';
  const payConfig = settings?.paymentConfiguration;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart || cart.items.length === 0) return;
    setErrorMsg('');
    setSubmitting(true);

    try {
      const fetcher = profile ? authFetch : fetch;
      const res = await fetcher('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: cart.sessionId,
          idempotencyKey,
          customer: { name: name.trim(), email: email.trim(), phone: phone.trim() },
          address: {
            addressLine1: addressLine1.trim(),
            addressLine2: addressLine2.trim(),
            area: area.trim(),
            city: city.trim(),
            state: stateName.trim(),
            postalCode: postalCode.trim(),
            country: country.trim(),
          },
          deliveryInstructions: deliveryInstructions.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not place order. Please review your details.');
        setSubmitting(false);
        return;
      }
      setConfirmed({ ...data.order, items: data.items ?? [] });
      await refreshCart();
    } catch {
      setErrorMsg('Network error while submitting your order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16 sm:px-8">
        <div className="border border-[#E2D9CE] bg-[#FFFFFF] p-8 sm:p-12">
          <div className="flex items-start justify-between gap-4 border-b border-[#E2D9CE] pb-6">
            <div>
              <div className="flex items-center gap-2 text-[#A61C28]">
                <CheckCircle2 className="h-5 w-5" strokeWidth={1.75} />
                <span className="text-xs font-semibold tracking-[0.14em] uppercase">Order Recorded</span>
              </div>
              <h1 className="mt-2 font-display text-4xl font-semibold text-[#2B1417]">Thank you, {confirmed.customerSnapshot.name}</h1>
              <p className="mt-2 text-sm text-[#4A3537] tabular-nums">
                Reference: <strong className="font-semibold text-[#7E131D]">{confirmed.orderNumber}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-1.5 border border-[#D8C5B4] px-4 py-2 text-xs text-[#2B1417] hover:border-[#A61C28]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </button>
          </div>

          {/* Honest Payment Status Banner */}
          <div className="mt-6 border border-[#C49B56]/60 bg-[#F0E6D8]/70 p-4 text-sm text-[#2B1417]">
            <p className="font-semibold">Payment Status: {confirmed.paymentStatus.replace(/_/g, ' ')}</p>
            <p className="mt-1 text-xs leading-relaxed text-[#4A3537]">
              Your stock is reserved and your tracking reference is active. Live online payment collection (Razorpay / Cashfree / Stripe) is ready to connect — no card has been charged and this order is not marked as paid.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#8A8179]">Contact</p>
              <p className="mt-1.5 text-[#29211E]">{confirmed.customerSnapshot.name}</p>
              <p className="text-[#4A3F3A]">{confirmed.customerSnapshot.email}</p>
              <p className="text-[#4A3F3A]">{confirmed.customerSnapshot.phone}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#8A8179]">Delivery Address</p>
              <p className="mt-1.5 text-[#4A3F3A]">
                {confirmed.addressSnapshot.addressLine1}
                {confirmed.addressSnapshot.addressLine2 ? `, ${confirmed.addressSnapshot.addressLine2}` : ''}
                {confirmed.addressSnapshot.area ? `, ${confirmed.addressSnapshot.area}` : ''}
                <br />
                {confirmed.addressSnapshot.city}, {confirmed.addressSnapshot.state} {confirmed.addressSnapshot.postalCode}
                <br />
                {confirmed.addressSnapshot.country}
              </p>
            </div>
          </div>

          <div className="mt-8 border-t border-[#E2D9CE] pt-6">
            <p className="text-xs uppercase tracking-wider text-[#8A8179]">Order Items</p>
            <ul className="mt-4 divide-y divide-[#E2D9CE] text-sm">
              {confirmed.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-4 py-3">
                  <div>
                    <p className="font-medium text-[#29211E]">{item.productNameSnapshot.replace(' (Sample)', '')}</p>
                    <p className="text-xs text-[#8A8179]">
                      {item.variantSnapshot} · Qty {item.quantity} · SKU {item.skuSnapshot}
                    </p>
                  </div>
                  <span className="tabular-nums text-[#29211E]">{formatCurrency(item.lineTotal, confirmed.currency)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-1.5 border-t border-[#E2D9CE] pt-4 text-sm">
              <div className="flex justify-between text-[#4A3F3A]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatCurrency(confirmed.subtotal, confirmed.currency)}</span>
              </div>
              {Number(confirmed.discountTotal) > 0 && (
                <div className="flex justify-between text-[#783B42]">
                  <span>Discount</span>
                  <span className="tabular-nums">-{formatCurrency(confirmed.discountTotal, confirmed.currency)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#4A3F3A]">
                <span>Shipping</span>
                <span className="tabular-nums">{formatCurrency(confirmed.shippingTotal, confirmed.currency)}</span>
              </div>
              {Number(confirmed.taxTotal) > 0 && (
                <div className="flex justify-between text-[#4A3F3A]">
                  <span>Tax</span>
                  <span className="tabular-nums">{formatCurrency(confirmed.taxTotal, confirmed.currency)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#29211E]/20 pt-2.5 text-base font-medium text-[#29211E]">
                <span>Total Due (Unpaid)</span>
                <span className="tabular-nums">{formatCurrency(confirmed.grandTotal, confirmed.currency)}</span>
              </div>
            </div>
          </div>

          <div className="no-print mt-8 flex flex-wrap gap-4">
            <button
              type="button"
              onClick={() => navigate(`/orders?orderNumber=${encodeURIComponent(confirmed.orderNumber)}&email=${encodeURIComponent(confirmed.customerSnapshot.email)}`)}
              className="bg-[#A61C28] px-6 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-[#FBF7F1] hover:bg-[#7E131D]"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="border border-[#2B1417] px-6 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-[#2B1417] hover:bg-[#2B1417] hover:text-[#FBF7F1]"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <main className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="font-display text-4xl font-semibold text-[#2B1417]">Your bag is empty</h1>
        <p className="mt-3 text-sm text-[#7C6668]">Add a kurti or kurti set to your shopping bag before checking out.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 bg-[#A61C28] px-8 py-3.5 text-xs font-semibold tracking-[0.14em] uppercase text-[#FBF7F1] hover:bg-[#7E131D]"
        >
          Browse Catalogue
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1200px] px-6 py-12 sm:px-8 lg:py-16">
      <div className="border-b border-[#E2D9CE] pb-6">
        <p className="text-xs tracking-[0.16em] uppercase text-[#8A8179]">Secure Order Request</p>
        <h1 className="mt-1 font-display text-4xl font-light text-[#29211E]">Checkout</h1>
      </div>

      <form onSubmit={handleSubmit} className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-7">
          {/* Step 1: Customer Details */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-normal text-[#29211E]">1. Customer Details</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="chk-name" className="block text-xs text-[#4A3F3A]">
                  Full Name *
                </label>
                <input
                  id="chk-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="chk-email" className="block text-xs text-[#4A3F3A]">
                  Email Address *
                </label>
                <input
                  id="chk-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="chk-phone" className="block text-xs text-[#4A3F3A]">
                  Phone Number *
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1.5 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </section>

          {/* Step 2: Delivery Address */}
          <section className="space-y-4 border-t border-[#E2D9CE] pt-8">
            <h2 className="font-display text-2xl font-normal text-[#29211E]">2. Delivery Address</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="chk-addr1" className="block text-xs text-[#4A3F3A]">
                  Address Line 1 *
                </label>
                <input
                  id="chk-addr1"
                  required
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  className="mt-1.5 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="chk-addr2" className="block text-xs text-[#4A3F3A]">
                  Apartment / Suite (Optional)
                </label>
                <input
                  id="chk-addr2"
                  value={addressLine2}
                  onChange={(e) => setAddressLine2(e.target.value)}
                  className="mt-1.5 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="chk-area" className="block text-xs text-[#4A3F3A]">
                  Area / Locality
                </label>
                <input
                  id="chk-area"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="mt-1.5 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="chk-city" className="block text-xs text-[#4A3F3A]">
                  City *
                </label>
                <input
                  id="chk-city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1.5 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="chk-state" className="block text-xs text-[#4A3F3A]">
                  State / Province *
                </label>
                <input
                  id="chk-state"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="mt-1.5 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="chk-pin" className="block text-xs text-[#4A3F3A]">
                  Postal Code *
                </label>
                <input
                  id="chk-pin"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="mt-1.5 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="chk-country" className="block text-xs text-[#4A3F3A]">
                  Country *
                </label>
                <input
                  id="chk-country"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="mt-1.5 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="chk-notes" className="block text-xs text-[#4A3F3A]">
                  Delivery Instructions (Optional)
                </label>
                <textarea
                  id="chk-notes"
                  rows={2}
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  className="mt-1.5 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </section>

          {/* Step 3: Deferred Payment Architecture Notice */}
          <section className="border-t border-[#E2D9CE] pt-8">
            <h2 className="font-display text-2xl font-normal text-[#29211E]">3. Payment</h2>
            <div className="mt-4 border border-[#B59A6A]/50 bg-[#EEE7DE]/70 p-5">
              <div className="flex items-start gap-3">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#783B42]" />
                <div className="text-sm">
                  <p className="font-medium text-[#29211E]">
                    {payConfig?.manualMethodEnabled
                      ? payConfig.manualMethodLabel
                      : 'Online Payment Gateway Coming Soon'}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4A3F3A]">
                    {payConfig?.manualMethodInstructions ||
                      'Live online payment collection is intentionally deferred in this phase. Placing an order reserves your selected inventory and saves your order with payment status NOT_INITIATED. No card details are requested and no payment is recorded as received.'}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {errorMsg && (
            <p role="alert" className="border border-[#783B42]/40 bg-[#783B42]/10 p-3 text-sm text-[#783B42]">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Order Summary Right */}
        <aside className="lg:col-span-5">
          <div className="border border-[#E2D9CE] bg-[#EEE7DE]/50 p-6 sm:p-8 lg:sticky lg:top-28">
            <h2 className="font-display text-2xl font-normal text-[#29211E]">Order Summary</h2>
            <ul className="mt-5 divide-y divide-[#D4C8BA]">
              {cart.items.map((item) => (
                <li key={item.id} className="flex gap-3.5 py-4 first:pt-0">
                  <div className="h-20 w-16 shrink-0 overflow-hidden bg-[#EEE7DE]">
                    <ResilientImage src={item.imageUrl} alt={item.productName} className="h-full w-full object-cover object-top" />
                  </div>
                  <div className="flex flex-1 flex-col justify-between text-xs">
                    <div>
                      <p className="font-medium text-[#29211E]">{item.productName.replace(' (Sample)', '')}</p>
                      <p className="mt-0.5 text-[#8A8179]">
                        {item.color} · {item.size} · Qty {item.quantity}
                      </p>
                    </div>
                    <p className="font-medium tabular-nums text-[#29211E]">{formatCurrency(item.lineTotal, currency)}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-2 border-t border-[#D4C8BA] pt-4 text-sm">
              <div className="flex justify-between text-[#4A3F3A]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatCurrency(cart.subtotal, currency)}</span>
              </div>
              {cart.discountTotal > 0 && (
                <div className="flex justify-between text-[#783B42]">
                  <span>Discount ({cart.couponCode})</span>
                  <span className="tabular-nums">-{formatCurrency(cart.discountTotal, currency)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#4A3F3A]">
                <span>Shipping ({country})</span>
                <span className="tabular-nums">{formatCurrency(cart.estimatedShipping, currency)}</span>
              </div>
              {cart.taxTotal > 0 && (
                <div className="flex justify-between text-[#4A3F3A]">
                  <span>Tax</span>
                  <span className="tabular-nums">{formatCurrency(cart.taxTotal, currency)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#29211E]/20 pt-3 text-base font-medium text-[#29211E]">
                <span>Order Total</span>
                <span className="tabular-nums">{formatCurrency(cart.grandTotal, currency)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 flex w-full items-center justify-center gap-2 bg-[#A61C28] py-4 text-xs font-semibold tracking-[0.16em] uppercase text-[#FBF7F1] shadow-[0_10px_24px_rgba(166,28,40,0.25)] transition-colors hover:bg-[#7E131D] disabled:opacity-50"
            >
              <Lock className="h-3.5 w-3.5" />
              {submitting ? 'Placing Order…' : 'Place Order (Payment Pending)'}
            </button>
          </div>
        </aside>
      </form>
    </main>
  );
}
