import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Heart, Ruler, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { availableStock, formatCurrency } from '../utils/commerce';
import { ResilientImage } from './ResilientImage';

export function SizeGuideModal() {
  const { sizeGuideOpen, setSizeGuideOpen, content } = useStore();
  const guide = content.sizeGuide;

  return (
    <AnimatePresence>
      {sizeGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Size Guide"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSizeGuideOpen(false)}
            className="absolute inset-0 bg-[#2B1417]/55 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto bg-[#FBF7F1] p-6 sm:p-8 text-[#2B1417] shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#E3D5C3] pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#7C6668]">
                  <Ruler className="h-3.5 w-3.5 text-[#A61C28]" />
                  <span>{guide?.unit || 'Inches'}</span>
                </div>
                <h2 className="mt-1 font-display text-3xl font-semibold">Size Guide</h2>
              </div>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label="Close size guide"
                className="p-2 hover:text-[#A61C28]"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>

            {guide?.fitNotes && (
              <p className="mt-4 text-sm leading-relaxed text-[#4A3537]">{guide.fitNotes}</p>
            )}

            <div className="mt-6 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#2B1417]/20 text-xs uppercase tracking-wider text-[#7C6668]">
                    <th className="py-3 pr-4 font-semibold">Size</th>
                    {(guide?.columns ?? ['Bust', 'Waist', 'Hip', 'Length']).map((col) => (
                      <th key={col} className="px-4 py-3 font-semibold">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3D5C3] tabular-nums">
                  {(guide?.rows ?? []).map((row) => (
                    <tr key={row.size}>
                      <td className="py-3 pr-4 font-semibold text-[#2B1417]">{row.size}</td>
                      {row.values.map((val, idx) => (
                        <td key={idx} className="px-4 py-3 text-[#4A3537]">
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {guide?.imageUrl && (
              <div className="mt-6">
                <ResilientImage
                  src={guide.imageUrl}
                  alt="Size guide reference"
                  className="w-full object-contain"
                />
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function QuickViewModal() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    addToBag,
    navigate,
    settings,
    wishlistIds,
    toggleWishlist,
    setSizeGuideOpen,
  } = useStore();
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');

  useEffect(() => {
    if (!quickViewProduct) return;
    const firstActive =
      quickViewProduct.variants.find(
        (v) => v.isActive && availableStock(v.stockQuantity, v.reservedQuantity) > 0,
      ) ?? quickViewProduct.variants.find((v) => v.isActive);
    setSelectedColor(firstActive?.color ?? '');
    setSelectedSize(firstActive?.size ?? '');
  }, [quickViewProduct]);

  const currency = settings?.currency ?? 'INR';

  return (
    <AnimatePresence>
      {quickViewProduct &&
        (() => {
          const activeVars = quickViewProduct.variants.filter((v) => v.isActive);
          const colors = Array.from(
            new Map(activeVars.map((v) => [v.color, v.colorHex])).entries(),
          );
          const sizes = Array.from(
            new Set(
              activeVars
                .filter((v) => !selectedColor || v.color === selectedColor)
                .map((v) => v.size),
            ),
          );
          const selectedVar =
            activeVars.find((v) => v.color === selectedColor && v.size === selectedSize) ??
            activeVars[0];
          const stock = selectedVar
            ? availableStock(selectedVar.stockQuantity, selectedVar.reservedQuantity)
            : 0;
          const price = Number(selectedVar?.priceOverride ?? quickViewProduct.basePrice);
          const isWish = wishlistIds.includes(quickViewProduct.id);

          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Quick view"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setQuickViewProduct(null)}
                className="absolute inset-0 bg-[#2B1417]/60 backdrop-blur-[2px]"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="relative grid max-h-[90vh] w-full max-w-3xl grid-cols-1 overflow-y-auto bg-[#FBF7F1] md:grid-cols-2 shadow-2xl"
              >
                <button
                  type="button"
                  onClick={() => setQuickViewProduct(null)}
                  aria-label="Close quick view"
                  className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-[#FBF7F1]/92 text-[#2B1417] shadow hover:text-[#A61C28]"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} />
                </button>

                <div className="aspect-[3/4] bg-[#F0E6D8]">
                  <ResilientImage
                    src={quickViewProduct.images[0]?.imageUrl}
                    alt={quickViewProduct.name}
                    className="h-full w-full object-cover object-top"
                  />
                </div>

                <div className="flex flex-col justify-between p-6 sm:p-8">
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#A61C28]">
                      ANVI Collection
                    </p>
                    <h2 className="mt-1 font-display text-3xl font-semibold leading-tight text-[#2B1417]">
                      {quickViewProduct.name.replace(' (Sample)', '')}
                    </h2>
                    <p className="mt-2 text-xl font-semibold tabular-nums text-[#7E131D]">
                      {formatCurrency(price, currency)}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-[#4A3537]">
                      {quickViewProduct.shortDescription}
                    </p>

                    {colors.length > 0 && (
                      <div className="mt-5">
                        <p className="text-xs text-[#7C6668]">
                          Shade: <span className="font-medium text-[#2B1417]">{selectedColor}</span>
                        </p>
                        <div className="mt-2 flex gap-2">
                          {colors.map(([color, hex]) => (
                            <button
                              key={color}
                              type="button"
                              onClick={() => setSelectedColor(color)}
                              aria-label={`Select color ${color}`}
                              className={`h-7 w-7 rounded-full border ${
                                selectedColor === color
                                  ? 'border-[#A61C28] ring-2 ring-[#A61C28] ring-offset-2 ring-offset-[#FBF7F1]'
                                  : 'border-[#D8C5B4]'
                              }`}
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {sizes.length > 0 && (
                      <div className="mt-5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#7C6668]">
                            Size: <span className="font-medium text-[#2B1417]">{selectedSize}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setSizeGuideOpen(true)}
                            className="font-medium underline decoration-[#C49B56] underline-offset-4 text-[#4A3537] hover:text-[#A61C28]"
                          >
                            Size Guide
                          </button>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {sizes.map((size) => {
                            const v = activeVars.find(
                              (av) => av.color === selectedColor && av.size === size,
                            );
                            const avail = v
                              ? availableStock(v.stockQuantity, v.reservedQuantity)
                              : 0;
                            return (
                              <button
                                key={size}
                                type="button"
                                onClick={() => setSelectedSize(size)}
                                className={`min-w-[44px] border px-3 py-2 text-xs font-medium transition-colors ${
                                  selectedSize === size
                                    ? 'border-[#A61C28] bg-[#A61C28] text-[#FBF7F1]'
                                    : 'border-[#D8C5B4] bg-[#FFFFFF] text-[#2B1417] hover:border-[#A61C28]'
                                } ${avail === 0 ? 'opacity-45 line-through' : ''}`}
                              >
                                {size}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <p className="mt-4 text-xs text-[#7C6668]">
                      {stock > 0 ? `${stock} available in stock` : 'Currently out of stock'}
                    </p>
                  </div>

                  <div className="mt-6 space-y-2.5">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={!selectedVar || stock === 0}
                        onClick={async () => {
                          if (selectedVar) {
                            const ok = await addToBag(selectedVar.id, 1, true);
                            if (ok) setQuickViewProduct(null);
                          }
                        }}
                        className="flex flex-1 items-center justify-center gap-2 bg-[#A61C28] py-3.5 text-xs font-semibold tracking-[0.14em] uppercase text-[#FBF7F1] shadow-[0_8px_20px_rgba(166,28,40,0.22)] transition-colors hover:bg-[#7E131D] disabled:opacity-45"
                      >
                        <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
                        {stock > 0 ? 'Add to Bag' : 'Out of Stock'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(quickViewProduct.id)}
                        aria-label="Toggle wishlist"
                        className="flex h-12 w-12 items-center justify-center border border-[#D8C5B4] bg-[#FFFFFF] hover:border-[#A61C28]"
                      >
                        <Heart
                          className={`h-4 w-4 ${isWish ? 'fill-[#A61C28] text-[#A61C28]' : ''}`}
                          strokeWidth={1.75}
                        />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const slug = quickViewProduct.slug;
                        setQuickViewProduct(null);
                        navigate(`/product/${slug}`);
                      }}
                      className="w-full py-2 text-xs font-medium text-[#4A3537] underline decoration-[#C49B56] underline-offset-4 hover:text-[#A61C28]"
                    >
                      View full details
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          );
        })()}
    </AnimatePresence>
  );
}
