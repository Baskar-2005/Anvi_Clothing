import { useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { availableStock } from '../utils/commerce';

export function ShopPage() {
  const { products, collections, searchParams, navigate } = useStore();
  const initialCol = searchParams.get('collection') || '';
  const initialSearch = searchParams.get('search') || '';

  const [selectedCollection, setSelectedCollection] = useState(initialCol);
  const [searchText, setSearchText] = useState(initialSearch);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const allSizes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.variants.forEach((v) => v.isActive && set.add(v.size)));
    return Array.from(set);
  }, [products]);

  const allColors = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((p) => p.variants.forEach((v) => v.isActive && map.set(v.color, v.colorHex)));
    return Array.from(map.entries());
  }, [products]);

  const filtered = useMemo(() => {
    let list = [...products];
    if (selectedCollection) {
      const col = collections.find((c) => c.slug === selectedCollection);
      list = col ? list.filter((p) => p.collectionIds.includes(col.id)) : [];
    }
    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q)),
      );
    }
    if (selectedSize) {
      list = list.filter((p) => p.variants.some((v) => v.isActive && v.size === selectedSize));
    }
    if (selectedColor) {
      list = list.filter((p) => p.variants.some((v) => v.isActive && v.color === selectedColor));
    }
    if (inStockOnly) {
      list = list.filter((p) =>
        p.variants.some((v) => v.isActive && availableStock(v.stockQuantity, v.reservedQuantity) > 0),
      );
    }
    if (sortBy === 'price_asc') list.sort((a, b) => Number(a.basePrice) - Number(b.basePrice));
    if (sortBy === 'price_desc') list.sort((a, b) => Number(b.basePrice) - Number(a.basePrice));
    return list;
  }, [products, collections, selectedCollection, searchText, selectedSize, selectedColor, inStockOnly, sortBy]);

  const activeColObj = collections.find((c) => c.slug === selectedCollection);
  const hasFilters = Boolean(selectedCollection || searchText || selectedSize || selectedColor || inStockOnly);

  const clearAll = () => {
    setSelectedCollection('');
    setSearchText('');
    setSelectedSize('');
    setSelectedColor('');
    setInStockOnly(false);
    navigate('/shop');
  };

  const FilterPanel = (
    <div className="space-y-8">
      <div>
        <label htmlFor="shop-search" className="text-xs font-medium tracking-[0.14em] uppercase text-[#8A8179]">
          Search
        </label>
        <input
          id="shop-search"
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search silhouettes..."
          className="mt-2.5 w-full border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#29211E] placeholder:text-[#8A8179]"
        />
      </div>

      <div>
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8A8179]">Collections</p>
        <ul className="mt-3 space-y-2 text-sm">
          <li>
            <button
              type="button"
              onClick={() => setSelectedCollection('')}
              className={`hover:text-[#783B42] ${!selectedCollection ? 'font-medium text-[#29211E] underline underline-offset-4' : 'text-[#4A3F3A]'}`}
            >
              All Pieces
            </button>
          </li>
          {collections.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setSelectedCollection(c.slug)}
                className={`text-left hover:text-[#783B42] ${selectedCollection === c.slug ? 'font-medium text-[#29211E] underline underline-offset-4' : 'text-[#4A3F3A]'}`}
              >
                {c.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {allSizes.length > 0 && (
        <div>
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8A8179]">Size</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {allSizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSelectedSize(selectedSize === s ? '' : s)}
                className={`min-w-[42px] border px-2.5 py-1.5 text-xs transition-colors ${
                  selectedSize === s
                    ? 'border-[#29211E] bg-[#29211E] text-[#F8F5F0]'
                    : 'border-[#D4C8BA] text-[#29211E] hover:border-[#29211E]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {allColors.length > 0 && (
        <div>
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#8A8179]">Color</p>
          <div className="mt-3 space-y-2">
            {allColors.map(([color, hex]) => (
              <button
                key={color}
                type="button"
                onClick={() => setSelectedColor(selectedColor === color ? '' : color)}
                className={`flex items-center gap-2.5 text-sm ${selectedColor === color ? 'font-medium text-[#783B42]' : 'text-[#4A3F3A] hover:text-[#29211E]'}`}
              >
                <span className="h-4 w-4 border border-[#29211E]/25" style={{ backgroundColor: hex }} />
                {color}
              </button>
            ))}
          </div>
        </div>
      )}

      <label className="flex items-center gap-2.5 text-sm text-[#4A3F3A] cursor-pointer">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => setInStockOnly(e.target.checked)}
          className="accent-[#783B42]"
        />
        <span>In stock only</span>
      </label>

      {hasFilters && (
        <button type="button" onClick={clearAll} className="text-xs underline underline-offset-4 text-[#783B42]">
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <main className="mx-auto max-w-[1380px] px-6 py-12 sm:px-8 lg:py-16">
      <div className="border-b border-[#E3D5C3] pb-8">
        <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#A61C28]">ANVI Catalogue</p>
        <h1 className="mt-2 font-display text-4xl font-medium text-[#2B1417] sm:text-5xl">
          {activeColObj ? activeColObj.name : 'All Kurtis & Kurti Sets'}
        </h1>
        {activeColObj?.description && <p className="mt-2 max-w-xl text-sm text-[#4A3537]">{activeColObj.description}</p>}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 py-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="inline-flex items-center gap-2 border border-[#D4C8BA] px-4 py-2 text-xs uppercase tracking-wider lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>
          <p className="text-xs text-[#8A8179] tabular-nums">
            Showing {filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort-select" className="text-xs text-[#8A8179]">
            Sort
          </label>
          <select
            id="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'price_asc' | 'price_desc')}
            className="border border-[#D4C8BA] bg-[#FFFFFF] px-3 py-2 text-xs text-[#29211E]"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <aside className="hidden lg:block lg:col-span-3">{FilterPanel}</aside>

        <section className="lg:col-span-9">
          {filtered.length === 0 ? (
            <div className="bg-[#EEE7DE]/55 py-20 text-center">
              <p className="font-display text-3xl font-light text-[#29211E]">No matching pieces found</p>
              <p className="mt-2 text-sm text-[#8A8179]">Try adjusting or clearing your filters.</p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-6 bg-[#29211E] px-6 py-3 text-xs tracking-[0.14em] uppercase text-[#F8F5F0]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Mobile Filter Sheet */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex items-end lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-[#29211E]/50" onClick={() => setMobileFilterOpen(false)} />
          <div className="relative max-h-[85vh] w-full overflow-y-auto bg-[#F8F5F0] p-6">
            <div className="flex items-center justify-between border-b border-[#E2D9CE] pb-4">
              <h2 className="font-display text-2xl">Filters</h2>
              <button type="button" onClick={() => setMobileFilterOpen(false)} aria-label="Close filters">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-6">{FilterPanel}</div>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="mt-8 w-full bg-[#29211E] py-3.5 text-xs tracking-[0.14em] uppercase text-[#F8F5F0]"
            >
              Show {filtered.length} Pieces
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
