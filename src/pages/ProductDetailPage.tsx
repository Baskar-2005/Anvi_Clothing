import { useEffect, useState } from 'react';
import { ChevronDown, Heart, Maximize2, Minus, Plus, Ruler, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { availableStock, formatCurrency } from '../utils/commerce';
import { ResilientImage } from '../components/ResilientImage';
import { ProductCard } from '../components/ProductCard';

export function ProductDetailPage({ slug }: { slug: string }) {
  const {
    products,
    settings,
    navigate,
    addToBag,
    wishlistIds,
    toggleWishlist,
    setSizeGuideOpen,
    recentlyViewedIds,
    recordView,
  } = useStore();

  const product = products.find((p) => p.slug === slug);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [qty, setQty] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<string>('details');

  useEffect(() => {
    if (!product) return;
    recordView(product.id);
    const firstActive = product.variants.find((v) => v.isActive);
    setSelectedColor(firstActive?.color ?? '');
    setSelectedSize(firstActive?.size ?? '');
    setActiveImgIdx(0);
    setQty(1);
  }, [product, recordView]);

  if (!product) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="font-display text-4xl font-light text-[#29211E]">Piece not found</h1>
        <p className="mt-3 text-sm text-[#8A8179]">This silhouette may have been archived or moved.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 bg-[#29211E] px-6 py-3 text-xs tracking-[0.14em] uppercase text-[#F8F5F0]"
        >
          Back to Shop
        </button>
      </main>
    );
  }

  const currency = settings?.currency ?? 'INR';
  const activeVariants = product.variants.filter((v) => v.isActive);
  const colors = Array.from(new Map(activeVariants.map((v) => [v.color, v.colorHex])).entries());
  const sizesForColor = Array.from(
    new Set(activeVariants.filter((v) => !selectedColor || v.color === selectedColor).map((v) => v.size)),
  );
  const selectedVariant =
    activeVariants.find((v) => v.color === selectedColor && v.size === selectedSize) ??
    activeVariants.find((v) => v.color === selectedColor) ??
    activeVariants[0];

  const stock = selectedVariant ? availableStock(selectedVariant.stockQuantity, selectedVariant.reservedQuantity) : 0;
  const price = Number(selectedVariant?.priceOverride ?? product.basePrice);
  const compareAt = product.compareAtPrice ? Number(product.compareAtPrice) : null;
  const isWish = wishlistIds.includes(product.id);
  const mainImg = product.images[activeImgIdx]?.imageUrl ?? product.images[0]?.imageUrl ?? '';

  const related = products.filter((p) => p.id !== product.id).slice(0, 4);
  const recent = recentlyViewedIds
    .filter((id) => id !== product.id)
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 4);

  const accordions = [
    { key: 'details', title: 'Product Details', body: product.description },
    { key: 'fabric', title: 'Fabric & Composition', body: product.fabricDetails || 'Soft breathable cotton blend.' },
    { key: 'care', title: 'Care Instructions', body: product.careInstructions || 'Gentle cold hand wash separately. Dry in shade.' },
    { key: 'fit', title: 'Fit Information', body: product.fitInfo || 'Refer to our Size Guide.' },
    { key: 'shipping', title: 'Shipping & Returns', body: `${product.shippingNote} ${product.returnNote}`.trim() },
  ];

  return (
    <main className="mx-auto max-w-[1380px] px-6 py-10 sm:px-8 lg:py-16">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-xs text-[#8A8179]">
        <button type="button" onClick={() => navigate('/')} className="hover:text-[#29211E]">
          Home
        </button>
        <span aria-hidden="true">/</span>
        <button type="button" onClick={() => navigate('/shop')} className="hover:text-[#29211E]">
          Shop
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#29211E] truncate">{product.name.replace(' (Sample)', '')}</span>
      </nav>

      {/* Main Split */}
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        {/* Gallery Left */}
        <div className="lg:col-span-7 flex flex-col-reverse gap-4 sm:flex-row">
          {product.images.length > 1 && (
            <div className="flex gap-3 sm:w-20 sm:flex-col shrink-0">
              {product.images.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImgIdx(i)}
                  className={`aspect-[3/4] w-16 sm:w-full overflow-hidden bg-[#EEE7DE] border transition-colors ${
                    i === activeImgIdx ? 'border-[#29211E]' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <ResilientImage src={img.imageUrl} alt={img.altText || product.name} className="h-full w-full object-cover object-top" />
                </button>
              ))}
            </div>
          )}

          <div className="relative flex-1 aspect-[3/4] overflow-hidden bg-[#EEE7DE] group">
            <ResilientImage
              src={mainImg}
              alt={product.name}
              loading="eager"
              className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
            />
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="Open fullscreen image view"
              className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center bg-[#F8F5F0]/90 text-[#29211E] hover:bg-[#FFFFFF]"
            >
              <Maximize2 className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Sticky Purchase Module Right */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28 space-y-6">
            <div>
              {product.isSample && (
                <p className="mb-2 text-[11px] tracking-[0.14em] uppercase text-[#B59A6A]">
                  Sample Listing · Editable in Admin
                </p>
              )}
              <h1 className="font-display text-4xl font-light leading-tight text-[#29211E]">
                {product.name.replace(' (Sample)', '')}
              </h1>
              <div className="mt-3 flex items-baseline gap-3 tabular-nums">
                <span className="text-2xl font-normal text-[#29211E]">{formatCurrency(price, currency)}</span>
                {compareAt !== null && compareAt > price && (
                  <span className="text-base text-[#8A8179] line-through">{formatCurrency(compareAt, currency)}</span>
                )}
              </div>
              {selectedVariant && (
                <p className="mt-1 text-xs text-[#8A8179] tabular-nums">SKU: {selectedVariant.sku}</p>
              )}
            </div>

            <p className="text-sm leading-relaxed text-[#4A3F3A]">{product.shortDescription}</p>

            {/* Color Selection */}
            {colors.length > 0 && (
              <div>
                <p className="text-xs text-[#8A8179]">
                  Color: <span className="font-medium text-[#29211E]">{selectedColor}</span>
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2.5">
                  {colors.map(([color, hex]) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      aria-label={`Select color ${color}`}
                      className={`h-8 w-8 border ${
                        selectedColor === color ? 'border-[#29211E] ring-1 ring-[#29211E] ring-offset-2 ring-offset-[#F8F5F0]' : 'border-[#D4C8BA]'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Size Selection */}
            {sizesForColor.length > 0 && (
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#8A8179]">
                    Size: <span className="font-medium text-[#29211E]">{selectedSize}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1.5 text-[#4A3F3A] underline underline-offset-4 hover:text-[#783B42]"
                  >
                    <Ruler className="h-3.5 w-3.5" />
                    Size Guide
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {sizesForColor.map((s) => {
                    const v = activeVariants.find((av) => av.color === selectedColor && av.size === s);
                    const avail = v ? availableStock(v.stockQuantity, v.reservedQuantity) : 0;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSize(s)}
                        className={`min-w-[52px] border px-4 py-2.5 text-xs tracking-wider transition-colors ${
                          selectedSize === s
                            ? 'border-[#29211E] bg-[#29211E] text-[#F8F5F0]'
                            : 'border-[#D4C8BA] text-[#29211E] hover:border-[#29211E]'
                        } ${avail === 0 ? 'opacity-45 line-through' : ''}`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Availability & Quantity */}
            <div className="flex items-center gap-5">
              <div className="flex items-center border border-[#D4C8BA]">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="flex h-11 w-10 items-center justify-center hover:bg-[#EEE7DE]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-10 text-center text-sm tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, stock), q + 1))}
                  aria-label="Increase quantity"
                  className="flex h-11 w-10 items-center justify-center hover:bg-[#EEE7DE]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className={`text-xs ${stock === 0 ? 'text-[#783B42]' : stock <= 3 ? 'text-[#B59A6A]' : 'text-[#4A3F3A]'}`}>
                {stock === 0 ? 'Out of stock' : stock <= 3 ? `Low stock — ${stock} left` : `In stock (${stock} available)`}
              </p>
            </div>

            {/* CTAs */}
            <div className="flex gap-3">
              <button
                type="button"
                disabled={!selectedVariant || stock === 0}
                onClick={() => {
                  if (selectedVariant) addToBag(selectedVariant.id, qty, true);
                }}
                className="flex-1 bg-[#A61C28] py-4 text-xs font-semibold tracking-[0.16em] uppercase text-[#FBF7F1] shadow-[0_10px_24px_rgba(166,28,40,0.22)] transition-colors hover:bg-[#7E131D] disabled:opacity-45"
              >
                {stock > 0 ? 'Add to Bag' : 'Out of Stock'}
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={isWish ? 'Remove from wishlist' : 'Save to wishlist'}
                className="flex h-[50px] w-[50px] items-center justify-center border border-[#D8C5B4] bg-[#FFFFFF] text-[#2B1417] hover:border-[#A61C28]"
              >
                <Heart className={`h-5 w-5 ${isWish ? 'fill-[#A61C28] text-[#A61C28]' : ''}`} strokeWidth={1.75} />
              </button>
            </div>

            {/* Accordions */}
            <div className="divide-y divide-[#E2D9CE] border-y border-[#E2D9CE]">
              {accordions.map((acc) => {
                const isOpen = openAccordion === acc.key;
                return (
                  <div key={acc.key}>
                    <button
                      type="button"
                      onClick={() => setOpenAccordion(isOpen ? '' : acc.key)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between py-4 text-left text-xs font-medium tracking-[0.14em] uppercase text-[#29211E]"
                    >
                      <span>{acc.title}</span>
                      <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && <p className="pb-4 text-sm leading-relaxed text-[#4A3F3A]">{acc.body}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-24 border-t border-[#E2D9CE] pt-14">
          <h2 className="font-display text-3xl font-light text-[#29211E]">You may also like</h2>
          <div className="mt-8 grid grid-cols-2 gap-6 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recent.length > 0 && (
        <section className="mt-20 border-t border-[#E2D9CE] pt-14">
          <h2 className="font-display text-3xl font-light text-[#29211E]">Recently Viewed</h2>
          <div className="mt-8 grid grid-cols-2 gap-6 lg:grid-cols-4">
            {recent.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Mobile Buy Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-[#E2D9CE] bg-[#F8F5F0]/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="min-w-0">
          <p className="truncate font-display text-lg text-[#29211E]">{product.name.replace(' (Sample)', '')}</p>
          <p className="text-xs tabular-nums text-[#8A8179]">{formatCurrency(price, currency)}</p>
        </div>
        <button
          type="button"
          disabled={!selectedVariant || stock === 0}
          onClick={() => {
            if (selectedVariant) addToBag(selectedVariant.id, qty, true);
          }}
          className="shrink-0 bg-[#A61C28] px-6 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-[#FBF7F1] disabled:opacity-45 whitespace-nowrap"
        >
          {stock > 0 ? 'Add to Bag' : 'Sold Out'}
        </button>
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#29211E]/95 p-6" role="dialog" aria-modal="true">
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close fullscreen view"
            className="absolute right-6 top-6 p-2 text-[#F8F5F0]"
          >
            <X className="h-7 w-7" />
          </button>
          <ResilientImage src={mainImg} alt={product.name} className="max-h-[90vh] max-w-full object-contain" />
        </div>
      )}
    </main>
  );
}
