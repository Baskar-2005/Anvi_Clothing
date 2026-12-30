import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCurrency } from '../utils/commerce';
import { ResilientImage } from './ResilientImage';

export function BagDrawer() {
  const { bagOpen, setBagOpen, cart, updateBagQty, removeBagItem, applyCoupon, navigate, trackEvent } = useStore();
  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [applying, setApplying] = useState(false);

  const currency = cart?.currency ?? 'INR';

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplying(true);
    const res = await applyCoupon(couponInput.trim());
    setCouponFeedback({ ok: res.ok, message: res.message ?? '' });
    if (res.ok && !couponInput.trim()) setCouponInput('');
    setApplying(false);
  };

  return (
    <AnimatePresence>
      {bagOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setBagOpen(false)}
            className="absolute inset-0 bg-[#2B1417]/55 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex h-full w-full max-w-md flex-col bg-[#FBF7F1] text-[#2B1417] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E3D5C3] px-6 py-5">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-display text-2xl font-semibold">Shopping Bag</h2>
                <span className="text-xs text-[#7C6668] tabular-nums">({cart?.itemCount ?? 0})</span>
              </div>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                aria-label="Close shopping bag"
                className="flex h-10 w-10 items-center justify-center text-[#2B1417] transition-colors hover:text-[#A61C28]"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {!cart || cart.items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                  <ShoppingBag className="h-8 w-8 text-[#A61C28]" strokeWidth={1.35} />
                  <p className="mt-4 font-display text-2xl font-semibold text-[#2B1417]">Your bag is empty</p>
                  <p className="mt-2 max-w-xs text-sm text-[#7C6668]">
                    Explore affordable everyday cotton kurtis, kurti sets, and festive styles.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setBagOpen(false);
                      navigate('/shop');
                    }}
                    className="mt-6 bg-[#A61C28] px-6 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-[#FBF7F1] transition-colors hover:bg-[#7E131D]"
                  >
                    Explore Shop
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#E2D9CE]">
                  {cart.items.map((item) => (
                    <li key={item.id} className="flex gap-4 py-5 first:pt-0">
                      <button
                        type="button"
                        onClick={() => {
                          setBagOpen(false);
                          navigate(`/product/${item.productSlug}`);
                        }}
                        className="h-28 w-20 shrink-0 overflow-hidden bg-[#EEE7DE]"
                        aria-label={`View ${item.productName}`}
                      >
                        <ResilientImage src={item.imageUrl} alt={item.productName} className="h-full w-full object-cover object-top" />
                      </button>

                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-display text-lg leading-tight text-[#29211E]">
                              {item.productName.replace(' (Sample)', '')}
                            </p>
                            <button
                              type="button"
                              onClick={() => removeBagItem(item.id)}
                              aria-label={`Remove ${item.productName}`}
                              className="p-1 text-[#8A8179] transition-colors hover:text-[#783B42]"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                          </div>
                          <p className="mt-1 text-xs text-[#8A8179]">
                            {item.color} · Size {item.size}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center border border-[#D4C8BA]">
                            <button
                              type="button"
                              onClick={() => updateBagQty(item.id, item.quantity - 1)}
                              aria-label={`Decrease quantity of ${item.productName}`}
                              className="flex h-8 w-8 items-center justify-center hover:bg-[#EEE7DE]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center text-xs tabular-nums">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateBagQty(item.id, item.quantity + 1)}
                              disabled={item.quantity >= item.availableStock}
                              aria-label={`Increase quantity of ${item.productName}`}
                              className="flex h-8 w-8 items-center justify-center hover:bg-[#EEE7DE] disabled:opacity-40"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-medium tabular-nums">
                            {formatCurrency(item.lineTotal, currency)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer Totals & Coupon */}
            {cart && cart.items.length > 0 && (
              <div className="border-t border-[#E2D9CE] bg-[#EEE7DE]/60 px-6 py-5 space-y-4">
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <label htmlFor="bag-coupon" className="sr-only">
                    Coupon code
                  </label>
                  <input
                    id="bag-coupon"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code"
                    className="flex-1 border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-xs uppercase tracking-wider text-[#29211E] placeholder:normal-case placeholder:tracking-normal placeholder:text-[#8A8179]"
                  />
                  <button
                    type="submit"
                    disabled={applying}
                    className="border border-[#29211E] px-4 py-2 text-[11px] font-medium tracking-[0.12em] uppercase text-[#29211E] transition-colors hover:bg-[#29211E] hover:text-[#F8F5F0] whitespace-nowrap"
                  >
                    Apply
                  </button>
                </form>

                {(couponFeedback || cart.couponMessage) && (
                  <div className="flex items-center justify-between text-xs">
                    <span className={couponFeedback?.ok === false ? 'text-[#783B42]' : 'text-[#4A3F3A]'}>
                      {couponFeedback?.message || cart.couponMessage}
                    </span>
                    {cart.couponCode && (
                      <button
                        type="button"
                        onClick={async () => {
                          await applyCoupon('');
                          setCouponFeedback(null);
                          setCouponInput('');
                        }}
                        className="underline text-[#8A8179] hover:text-[#29211E]"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                )}

                <div className="space-y-1.5 text-sm">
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
                  <div className="flex justify-between text-[#8A8179] text-xs">
                    <span>Estimated Shipping</span>
                    <span className="tabular-nums">
                      {cart.estimatedShipping > 0 ? formatCurrency(cart.estimatedShipping, currency) : 'Calculated at checkout'}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#D4C8BA] pt-2.5 font-medium text-[#29211E]">
                    <span>Estimated Total</span>
                    <span className="tabular-nums">{formatCurrency(cart.grandTotal, currency)}</span>
                  </div>
                </div>

                <p className="text-[11px] leading-relaxed text-[#7C6668]">
                  Checkout reserves your stock and generates your tracking reference immediately. Online payment gateway is ready to connect when activated in store settings — no card is charged here.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setBagOpen(false);
                    trackEvent('checkout_started');
                    navigate('/checkout');
                  }}
                  className="w-full bg-[#A61C28] py-3.5 text-xs font-semibold tracking-[0.16em] uppercase text-[#FBF7F1] shadow-[0_8px_20px_rgba(166,28,40,0.22)] transition-colors hover:bg-[#7E131D]"
                >
                  Proceed to Checkout
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
