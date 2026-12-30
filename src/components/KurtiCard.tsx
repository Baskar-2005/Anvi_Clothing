import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import type { ProductDTO } from '../types/domain';
import { useStore } from '../context/StoreContext';
import { availableStock, formatCurrency } from '../utils/commerce';
import { getProductCategoryLabel, getProductTagBadge } from '../data/anviCatalog';
import { ResilientImage } from './ResilientImage';

interface KurtiCardProps {
  product: ProductDTO;
}

export function KurtiCard({ product }: KurtiCardProps) {
  const {
    collections,
    settings,
    wishlistIds,
    toggleWishlist,
    setQuickViewProduct,
    addToBag,
    navigate,
  } = useStore();

  const cardRef = useRef<HTMLElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, active: false });

  const primaryImg = product.images[0]?.imageUrl ?? '';
  const altText = product.images[0]?.altText || product.name;
  const activeVariants = product.variants.filter((v) => v.isActive);
  const firstAvailable = activeVariants.find(
    (v) => availableStock(v.stockQuantity, v.reservedQuantity) > 0,
  );
  const uniqueColors = Array.from(
    new Map(activeVariants.map((v) => [v.color, v.colorHex])).entries(),
  );
  const isWishlisted = wishlistIds.includes(product.id);
  const currency = settings?.currency ?? 'INR';
  const basePrice = Number(product.basePrice);
  const compareAt = product.compareAtPrice ? Number(product.compareAtPrice) : null;
  const categoryLabel = getProductCategoryLabel(product, collections);
  const tagLabel = getProductTagBadge(product);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    )
      return;
    if (typeof window !== 'undefined' && window.innerWidth < 1024) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 6, ry: px * 6, active: true });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, active: false });
  };

  return (
    <motion.article
      ref={cardRef}
      layout
      initial={{ opacity: 0, scale: 0.96, y: 18 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.94, y: 10 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: tilt.active
          ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-6px)`
          : 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)',
        transition: tilt.active
          ? 'transform 120ms ease-out'
          : 'transform 400ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className="group flex flex-col bg-[#FFFFFF] p-2.5 shadow-[0_6px_26px_rgba(43,20,23,0.06)] transition-shadow duration-300 hover:shadow-[0_18px_42px_rgba(126,19,29,0.14)] sm:p-3"
    >
      {/* Image Frame */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F0E6D8]">
        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="block h-full w-full text-left focus-visible:ring-2 focus-visible:ring-[#A61C28]"
          aria-label={`View ${product.name}`}
        >
          <ResilientImage
            src={primaryImg}
            alt={altText}
            className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.07]"
          />
        </button>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#2B1417]/70 via-[#2B1417]/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        {/* Wishlist Heart Toggle */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.82 }}
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          aria-pressed={isWishlisted}
          className="absolute right-2.5 top-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#FBF7F1]/92 text-[#2B1417] shadow-sm backdrop-blur-sm transition-colors hover:bg-[#FFFFFF] hover:text-[#A61C28]"
        >
          <motion.span
            key={isWishlisted ? 'saved' : 'unsaved'}
            initial={{ scale: 0.7 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 450, damping: 18 }}
          >
            <Heart
              className={`h-4 w-4 ${isWishlisted ? 'fill-[#A61C28] text-[#A61C28]' : ''}`}
              strokeWidth={1.75}
            />
          </motion.span>
        </motion.button>

        {/* Desktop hover quick actions */}
        <div className="absolute inset-x-2.5 bottom-2.5 hidden items-center gap-2 opacity-0 transition-all duration-300 translate-y-2 group-hover:translate-y-0 group-hover:opacity-100 focus-within:translate-y-0 focus-within:opacity-100 sm:flex">
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            className="flex flex-1 items-center justify-center gap-1.5 bg-[#FBF7F1]/95 py-2.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#2B1417] transition-colors hover:bg-[#FFFFFF] hover:text-[#A61C28] whitespace-nowrap"
          >
            <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
            Quick View
          </button>
          <button
            type="button"
            disabled={!firstAvailable}
            onClick={() => {
              if (firstAvailable) addToBag(firstAvailable.id, 1, true);
            }}
            className="flex flex-1 items-center justify-center gap-1.5 bg-[#A61C28] py-2.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#FBF7F1] transition-colors hover:bg-[#7E131D] disabled:opacity-50 whitespace-nowrap"
          >
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.75} />
            {firstAvailable ? 'Add to Bag' : 'Sold Out'}
          </button>
        </div>
      </div>

      {/* Card Metadata */}
      <div className="flex flex-1 flex-col px-1 pt-3 pb-1 sm:pt-3.5">
        <div className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.06em] uppercase text-[#7C6668] sm:gap-2 sm:text-[11px] sm:tracking-[0.1em]">
          <span className="truncate">{categoryLabel}</span>
          {tagLabel && (
            <>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden shrink-0 text-[#A61C28] sm:inline">{tagLabel}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="mt-1.5 text-left font-display text-[19px] font-semibold leading-snug text-[#2B1417] transition-colors hover:text-[#A61C28] sm:text-[21px]"
        >
          {product.name.replace(' (Sample)', '')}
        </button>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-[14px] font-semibold text-[#7E131D]">
              {formatCurrency(basePrice, currency)}
            </span>
            {compareAt !== null && compareAt > basePrice && (
              <span className="text-[11px] text-[#7C6668] line-through">
                {formatCurrency(compareAt, currency)}
              </span>
            )}
          </div>

          {/* Mobile quick Add button */}
          <button
            type="button"
            disabled={!firstAvailable}
            onClick={() => {
              if (firstAvailable) addToBag(firstAvailable.id, 1, true);
            }}
            className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-[0.08em] uppercase text-[#A61C28] underline decoration-[#C49B56] underline-offset-4 transition-colors hover:text-[#7E131D] disabled:opacity-45 sm:hidden"
          >
            {firstAvailable ? 'Add' : 'Out'}
          </button>

          {/* Desktop subtle swatch dot */}
          {uniqueColors[0] && (
            <span className="hidden items-center gap-1.5 text-[11px] text-[#7C6668] sm:inline-flex">
              <span
                className="h-2.5 w-2.5 rounded-full border border-[#2B1417]/20"
                style={{ backgroundColor: uniqueColors[0][1] }}
              />
              {uniqueColors[0][0]}
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
