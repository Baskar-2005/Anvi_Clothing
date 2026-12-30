import { useState } from 'react';
import { Eye, Heart, Plus } from 'lucide-react';
import type { ProductDTO } from '../types/domain';
import { useStore } from '../context/StoreContext';
import { availableStock, formatCurrency } from '../utils/commerce';
import { ResilientImage } from './ResilientImage';

export function ProductCard({ product }: { product: ProductDTO }) {
  const { navigate, wishlistIds, toggleWishlist, setQuickViewProduct, addToBag, settings } = useStore();
  const [hovered, setHovered] = useState(false);

  const primaryImg = product.images[0]?.imageUrl ?? '';
  const secondaryImg = product.images[1]?.imageUrl ?? primaryImg;
  const activeVariants = product.variants.filter((v) => v.isActive);
  const firstAvailable = activeVariants.find((v) => availableStock(v.stockQuantity, v.reservedQuantity) > 0);
  const uniqueColors = Array.from(new Map(activeVariants.map((v) => [v.color, v.colorHex])).entries());
  const sizes = Array.from(new Set(activeVariants.map((v) => v.size)));
  const isWishlisted = wishlistIds.includes(product.id);
  const currency = settings?.currency ?? 'INR';
  const compareAt = product.compareAtPrice ? Number(product.compareAtPrice) : null;
  const basePrice = Number(product.basePrice);

  return (
    <article
      className="group flex flex-col"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#EEE7DE]">
        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="block h-full w-full text-left focus-visible:ring-2 focus-visible:ring-[#783B42]"
          aria-label={`View ${product.name}`}
        >
          <ResilientImage
            src={hovered && secondaryImg ? secondaryImg : primaryImg}
            alt={product.images[0]?.altText || product.name}
            className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        </button>

        {/* Subtle Wishlist Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#FBF7F1]/92 text-[#2B1417] backdrop-blur-sm transition-colors hover:bg-[#FFFFFF] hover:text-[#A61C28]"
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-[#A61C28] text-[#A61C28]' : ''}`} strokeWidth={1.75} />
        </button>

        {/* Hover Quick Actions */}
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-px bg-[#2B1417]/92 text-[#FBF7F1] opacity-0 transition-all duration-300 translate-y-2 group-hover:translate-y-0 group-hover:opacity-100 focus-within:translate-y-0 focus-within:opacity-100">
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            className="flex flex-1 items-center justify-center gap-1.5 py-2.5 text-[11px] font-semibold tracking-[0.12em] uppercase transition-colors hover:bg-[#A61C28] whitespace-nowrap"
          >
            <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
            Quick View
          </button>
          <span className="h-4 w-px bg-[#FBF7F1]/20" aria-hidden="true" />
          <button
            type="button"
            disabled={!firstAvailable}
            onClick={() => {
              if (firstAvailable) addToBag(firstAvailable.id, 1, true);
            }}
            className="flex flex-1 items-center justify-center gap-1.5 py-2.5 text-[11px] font-semibold tracking-[0.12em] uppercase transition-colors hover:bg-[#A61C28] disabled:opacity-45 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            {firstAvailable ? 'Quick Add' : 'Sold Out'}
          </button>
        </div>
      </div>

      {/* Clean unboxed editorial metadata */}
      <div className="flex flex-1 flex-col pt-3.5">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate(`/product/${product.slug}`)}
            className="text-left font-display text-[19px] leading-snug font-medium text-[#29211E] transition-colors hover:text-[#783B42]"
          >
            {product.name.replace(' (Sample)', '')}
          </button>
        </div>

        <div className="mt-1 flex items-center gap-2 text-[14px] tabular-nums">
          <span className="font-medium text-[#29211E]">{formatCurrency(basePrice, currency)}</span>
          {compareAt !== null && compareAt > basePrice && (
            <span className="text-[#8A8179] line-through">{formatCurrency(compareAt, currency)}</span>
          )}
          {!firstAvailable && (
            <>
              <span aria-hidden="true" className="text-[#8A8179]">
                ·
              </span>
              <span className="text-[12px] text-[#783B42]">Out of stock</span>
            </>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 text-[12px] text-[#8A8179]">
          <div className="flex items-center gap-1.5">
            {uniqueColors.map(([color, hex]) => (
              <span
                key={color}
                title={color}
                className="h-3 w-3 border border-[#29211E]/25"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          {sizes.length > 0 && <span className="tracking-wider">{sizes.join(' · ')}</span>}
        </div>
      </div>
    </article>
  );
}
