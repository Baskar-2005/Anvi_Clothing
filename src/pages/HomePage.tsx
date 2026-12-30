import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  ChevronDown,
  CreditCard,
  Instagram,
  PackageSearch,
  Play,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import {
  BRAND,
  FAQS,
  FILTER_TABS,
  HOW_TO_ORDER_STEPS,
  INSTAGRAM_HIGHLIGHTS,
  REELS_GALLERY,
  filterStoreProducts,
  type FilterTab,
} from '../data/anviCatalog';
import { useStore } from '../context/StoreContext';
import { RotatingSealBadge } from '../components/AnviLogo';
import { KurtiCard } from '../components/KurtiCard';
import { AnimatedCounter, MarqueeStrip, Reveal } from '../components/MotionPrimitives';
import { ResilientImage } from '../components/ResilientImage';

export function HomePage() {
  const { products, collections, navigate, loading } = useStore();
  const [activeFilter, setActiveFilter] = useState<FilterTab>('All');
  const [activeHighlightId, setActiveHighlightId] = useState(INSTAGRAM_HIGHLIGHTS[0].id);
  const [openFaqId, setOpenFaqId] = useState<string>(FAQS[0].id);

  // Scroll-linked hero parallax (compositor-only translateY)
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const primaryArchY = useTransform(scrollYProgress, [0, 1], [0, -48]);
  const secondaryArchY = useTransform(scrollYProgress, [0, 1], [0, 38]);
  const badgeY = useTransform(scrollYProgress, [0, 1], [0, -28]);

  const filteredProducts = useMemo(
    () => filterStoreProducts(products, collections, activeFilter),
    [products, collections, activeFilter],
  );

  const activeHighlight =
    INSTAGRAM_HIGHLIGHTS.find((h) => h.id === activeHighlightId) ?? INSTAGRAM_HIGHLIGHTS[0];

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleHighlightAction = (action: 'instagram' | 'filter-new' | 'shop') => {
    if (action === 'filter-new') {
      setActiveFilter('New & Offers');
      scrollToSection('collection');
    } else if (action === 'shop') {
      navigate('/shop');
    }
  };

  const stepIcons = [ShoppingBag, CreditCard, Truck];

  return (
    <main className="w-full overflow-x-clip bg-[#FBF7F1] text-[#2B1417]">
      {/* 1. ANIMATED EDITORIAL HERO */}
      <section
        ref={heroRef}
        className="relative overflow-hidden bg-gradient-to-br from-[#FBF7F1] via-[#F7EFE4] to-[#EFE2D3] pt-10 pb-14 md:pt-14 md:pb-20 lg:min-h-[86vh] lg:flex lg:items-center lg:py-16"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-[460px] w-[460px] rounded-full bg-[#A61C28]/[0.08] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-20 h-[380px] w-[380px] rounded-full bg-[#C49B56]/[0.12] blur-3xl"
        />

        <div className="relative z-10 mx-auto grid w-full max-w-[1320px] grid-cols-1 items-center gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Typography Column */}
          <div className="lg:col-span-6">
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="text-xs font-semibold tracking-[0.2em] uppercase text-[#A61C28]"
            >
              {BRAND.instagramHandle} · Pan India Delivery
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="mt-4 font-display text-[clamp(2.85rem,6vw,5.4rem)] font-medium leading-[1.02] tracking-tight text-[#2B1417] text-balance"
            >
              Affordable Kurtis,{' '}
              <em className="anvi-shimmer-text font-medium italic">Effortlessly</em> Styled.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="mt-5 max-w-lg text-[15px] leading-[1.7] text-[#4A3537] sm:text-base"
            >
              Discover everyday cotton kurtis, coordinated kurti sets, and graceful festive kurtis from ANVI Clothing. Shop directly on our website, track orders anytime, and enjoy Pan India delivery.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className="mt-8 flex flex-wrap items-center gap-4 sm:gap-5"
            >
              <button
                type="button"
                onClick={() => scrollToSection('collection')}
                className="inline-flex items-center gap-2.5 bg-[#A61C28] px-7 py-4 text-xs font-semibold tracking-[0.16em] uppercase text-[#FBF7F1] shadow-[0_12px_28px_rgba(166,28,40,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#7E131D] whitespace-nowrap"
              >
                Shop Collection
                <ArrowDown className="h-3.5 w-3.5" strokeWidth={2} />
              </button>

              <button
                type="button"
                onClick={() => navigate('/orders')}
                className="inline-flex items-center gap-2 border border-[#2B1417]/25 bg-[#FFFFFF]/82 px-6 py-4 text-xs font-semibold tracking-[0.14em] uppercase text-[#2B1417] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#A61C28] hover:text-[#A61C28] whitespace-nowrap"
              >
                <PackageSearch className="h-3.5 w-3.5" strokeWidth={1.75} />
                Track Order
              </button>
            </motion.div>

            {/* Quick Highlight Anchors */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.48 }}
              className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E3D5C3] pt-5 text-xs font-medium text-[#7C6668]"
            >
              <span>Instagram Highlights:</span>
              {INSTAGRAM_HIGHLIGHTS.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    setActiveHighlightId(h.id);
                    scrollToSection('highlights');
                  }}
                  className="text-[#2B1417] underline decoration-[#C49B56] underline-offset-4 transition-colors hover:text-[#A61C28]"
                >
                  {h.title}
                </button>
              ))}
            </motion.div>
          </div>

          {/* Right Double Arch Parallax Kurti Composition */}
          <div className="relative mx-auto w-full max-w-[520px] lg:col-span-6 lg:max-w-none">
            <div className="relative flex items-end justify-center gap-4 pt-4 sm:gap-6 lg:justify-end">
              {/* Secondary Floating Arch */}
              <motion.div
                style={{ y: secondaryArchY }}
                initial={{ opacity: 0, y: 34, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.85, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="relative -mb-4 w-[44%] shrink-0 sm:w-[40%]"
              >
                <div className="anvi-float-alt anvi-arch aspect-[3/4] overflow-hidden border-[5px] border-[#FFFFFF] bg-[#F0E6D8] shadow-[0_22px_50px_rgba(43,20,23,0.16)]">
                  <ResilientImage
                    src="/src/assets/images/anvi_kurti_hero_ivory_1798621499865.jpg"
                    alt="Ivory maroon floral cotton kurti"
                    loading="eager"
                    className="h-full w-full object-cover object-top"
                  />
                </div>

                {/* Floating starting price badge card */}
                <div className="absolute -bottom-5 left-1 right-1 bg-[#FFFFFF]/95 px-3 py-2.5 text-center shadow-[0_12px_28px_rgba(43,20,23,0.14)] backdrop-blur-sm sm:left-3 sm:right-auto sm:text-left">
                  <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#A61C28]">
                    Starting from
                  </p>
                  <p className="text-xs font-semibold text-[#2B1417] tabular-nums">₹649 · Shop Online</p>
                </div>
              </motion.div>

              {/* Primary Tall Hero Arch */}
              <motion.div
                style={{ y: primaryArchY }}
                initial={{ opacity: 0, y: 40, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.9, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-[56%] shrink-0 sm:w-[55%]"
              >
                <div className="anvi-float anvi-arch aspect-[3/4] overflow-hidden border-[6px] border-[#FFFFFF] bg-[#F0E6D8] shadow-[0_26px_64px_rgba(126,19,29,0.2)]">
                  <ResilientImage
                    src="/src/assets/images/anvi_kurti_hero_crimson_1798621500362.jpg"
                    alt="Crimson border festive kurti set in a sunlit arch"
                    loading="eager"
                    className="h-full w-full object-cover object-top"
                  />
                </div>

                {/* Floating Pan India Badge */}
                <div className="absolute -top-4 right-0 bg-[#2B1417] px-3.5 py-2 text-[#FBF7F1] shadow-[0_12px_26px_rgba(43,20,23,0.24)] sm:-right-3 sm:px-4 sm:py-2.5">
                  <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#E4C27D]">
                    Shipping
                  </p>
                  <p className="text-xs font-semibold">Pan India Delivery</p>
                </div>
              </motion.div>

              {/* Rotating Circular Seal Badge */}
              <motion.div
                style={{ y: badgeY }}
                initial={{ opacity: 0, scale: 0.75 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.75, delay: 0.38, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-auto absolute left-[43%] -top-4 z-20 -translate-x-1/2 scale-[0.76] sm:left-[40%] sm:top-[16%] sm:scale-100"
              >
                <button
                  type="button"
                  onClick={() => scrollToSection('collection')}
                  aria-label="Scroll to Kurtis Collection"
                  className="transition-transform duration-300 hover:scale-105 focus-visible:ring-2 focus-visible:ring-[#A61C28] rounded-full"
                >
                  <RotatingSealBadge />
                </button>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INFINITE SCROLLING MARQUEE */}
      <MarqueeStrip />

      {/* 3. TRUTHFUL ANIMATED STATS STRIP */}
      <section className="border-b border-[#E3D5C3] bg-[#FFFFFF]">
        <div className="mx-auto grid max-w-[1320px] grid-cols-2 divide-y divide-[#E3D5C3] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <Reveal className="px-5 py-7 text-center sm:py-9">
            <p className="font-display text-4xl font-semibold text-[#A61C28] sm:text-5xl">
              <AnimatedCounter target={products.length || 10} />
            </p>
            <p className="mt-1 text-xs font-medium tracking-[0.12em] uppercase text-[#7C6668]">
              Kurti Styles In Stock
            </p>
          </Reveal>
          <Reveal delay={0.07} className="px-5 py-7 text-center sm:py-9">
            <p className="font-display text-4xl font-semibold text-[#2B1417] sm:text-5xl">
              <AnimatedCounter target={INSTAGRAM_HIGHLIGHTS.length} />
            </p>
            <p className="mt-1 text-xs font-medium tracking-[0.12em] uppercase text-[#7C6668]">
              Instagram Highlights
            </p>
          </Reveal>
          <Reveal delay={0.14} className="px-5 py-7 text-center sm:py-9">
            <p className="font-display text-4xl font-semibold text-[#A61C28] sm:text-5xl">
              <AnimatedCounter target={HOW_TO_ORDER_STEPS.length} />
            </p>
            <p className="mt-1 text-xs font-medium tracking-[0.12em] uppercase text-[#7C6668]">
              Simple Order Steps
            </p>
          </Reveal>
          <Reveal delay={0.21} className="px-5 py-7 text-center sm:py-9">
            <p className="font-display text-3xl font-semibold text-[#2B1417] sm:text-4xl lg:text-[42px] leading-tight">
              Pan India
            </p>
            <p className="mt-1 text-xs font-medium tracking-[0.12em] uppercase text-[#7C6668]">
              Tracked Delivery
            </p>
          </Reveal>
        </div>
      </section>

      {/* 4. FILTERABLE LIVE POSTGRESQL KURTI COLLECTION */}
      <section id="collection" className="scroll-mt-24 mx-auto max-w-[1320px] px-5 py-16 sm:px-8 lg:py-24">
        <Reveal>
          <div className="flex flex-col items-start justify-between gap-4 border-b border-[#E3D5C3] pb-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#A61C28]">
                Shop Online
              </p>
              <h2 className="mt-1.5 font-display text-4xl font-medium text-[#2B1417] sm:text-5xl">
                Kurtis &amp; Kurti Sets
              </h2>
            </div>
            <p className="text-xs font-medium text-[#7C6668] tabular-nums">
              {loading
                ? 'Loading catalogue…'
                : `Showing ${filteredProducts.length} ${filteredProducts.length === 1 ? 'style' : 'styles'} · Live stock & instant checkout`}
            </p>
          </div>
        </Reveal>

        {/* Interactive Animated Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter kurti collection by category"
          className="mt-8 flex flex-wrap items-center gap-2 sm:gap-3"
        >
          {FILTER_TABS.map((tab) => {
            const isActive = activeFilter === tab;
            return (
              <button
                key={tab}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveFilter(tab)}
                className={`relative px-4 py-2.5 text-xs font-semibold tracking-[0.1em] uppercase transition-colors whitespace-nowrap shrink-0 ${
                  isActive ? 'text-[#FBF7F1]' : 'text-[#4A3537] hover:text-[#A61C28]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="anviActiveFilterTab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 bg-[#A61C28] shadow-[0_6px_18px_rgba(166,28,40,0.25)]"
                  />
                )}
                {!isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 border border-[#E3D5C3] bg-[#FFFFFF]"
                  />
                )}
                <span className="relative z-10">{tab}</span>
              </button>
            );
          })}
        </div>

        {/* Animated Product Grid */}
        {loading && products.length === 0 ? (
          <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="aspect-[3/4] animate-pulse bg-[#EFE4D5]" />
            ))}
          </div>
        ) : (
          <motion.div
            layout
            className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4"
          >
            <AnimatePresence mode="popLayout">
              {filteredProducts.map((product) => (
                <KurtiCard key={product.id} product={product} />
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        <Reveal delay={0.12} className="mt-12 text-center">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex items-center gap-2.5 border border-[#2B1417] bg-transparent px-7 py-3.5 text-xs font-semibold tracking-[0.15em] uppercase text-[#2B1417] transition-all duration-200 hover:bg-[#2B1417] hover:text-[#FBF7F1] whitespace-nowrap"
          >
            Open Full Shop &amp; Filters
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </Reveal>
      </section>

      {/* 5. INSTAGRAM HIGHLIGHTS SECTION (U & US, Review, Offer, New) */}
      <section
        id="highlights"
        className="scroll-mt-24 border-y border-[#E3D5C3] bg-[#F0E6D8]/65 py-16 lg:py-24"
      >
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
          <Reveal className="text-center">
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#A61C28]">
              On Instagram · {BRAND.instagramHandle}
            </p>
            <h2 className="mt-2 font-display text-4xl font-medium text-[#2B1417] sm:text-5xl">
              Explore Our Highlights
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#4A3537]">
              Tap any highlight story ring below to explore our Instagram community, real reviews, offers, and latest arrivals.
            </p>
          </Reveal>

          <div className="mt-10 grid grid-cols-2 justify-items-center gap-6 sm:grid-cols-4 sm:gap-8">
            {INSTAGRAM_HIGHLIGHTS.map((highlight, idx) => {
              const selected = highlight.id === activeHighlightId;
              return (
                <Reveal key={highlight.id} delay={idx * 0.07}>
                  <button
                    type="button"
                    onClick={() => setActiveHighlightId(highlight.id)}
                    aria-pressed={selected}
                    className="group flex flex-col items-center text-center focus-visible:ring-2 focus-visible:ring-[#A61C28]"
                  >
                    <span
                      className={`relative rounded-full p-1 transition-all duration-300 ${
                        selected
                          ? 'bg-gradient-to-tr from-[#7E131D] via-[#A61C28] to-[#C49B56] scale-105 shadow-[0_10px_28px_rgba(166,28,40,0.28)]'
                          : 'bg-[#D8C5B4] group-hover:bg-gradient-to-tr group-hover:from-[#A61C28] group-hover:to-[#C49B56]'
                      }`}
                    >
                      <span className="block h-24 w-24 overflow-hidden rounded-full border-[3px] border-[#FBF7F1] bg-[#FFFFFF] sm:h-28 sm:w-28">
                        <ResilientImage
                          src={highlight.coverImage}
                          alt={highlight.coverAlt}
                          className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-110"
                        />
                      </span>
                    </span>
                    <span
                      className={`mt-3 font-display text-2xl font-semibold transition-colors ${
                        selected ? 'text-[#A61C28]' : 'text-[#2B1417] group-hover:text-[#A61C28]'
                      }`}
                    >
                      {highlight.title}
                    </span>
                    <span className="text-[11px] font-medium text-[#7C6668]">
                      {highlight.subtitle}
                    </span>
                  </button>
                </Reveal>
              );
            })}
          </div>

          <div className="mt-10 overflow-hidden bg-[#FFFFFF] shadow-[0_16px_44px_rgba(43,20,23,0.08)]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeHighlight.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="grid grid-cols-1 items-center md:grid-cols-12"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#F0E6D8] md:col-span-5 md:aspect-[4/4]">
                  <ResilientImage
                    src={activeHighlight.coverImage}
                    alt={activeHighlight.coverAlt}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="p-7 sm:p-10 md:col-span-7 md:p-12">
                  <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#A61C28]">
                    Highlight · {activeHighlight.title}
                  </p>
                  <h3 className="mt-2 font-display text-3xl font-medium text-[#2B1417] sm:text-4xl">
                    {activeHighlight.heading}
                  </h3>
                  <p className="mt-4 max-w-xl text-sm leading-[1.8] text-[#4A3537] sm:text-[15px]">
                    {activeHighlight.description}
                  </p>

                  <div className="mt-7">
                    {activeHighlight.ctaAction === 'instagram' ? (
                      <a
                        href={BRAND.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 bg-[#A61C28] px-6 py-3.5 text-xs font-semibold tracking-[0.14em] uppercase text-[#FBF7F1] transition-colors hover:bg-[#7E131D]"
                      >
                        <Instagram className="h-4 w-4" strokeWidth={1.75} />
                        {activeHighlight.ctaLabel}
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleHighlightAction(activeHighlight.ctaAction)}
                        className="inline-flex items-center gap-2 bg-[#A61C28] px-6 py-3.5 text-xs font-semibold tracking-[0.14em] uppercase text-[#FBF7F1] transition-colors hover:bg-[#7E131D]"
                      >
                        {activeHighlight.ctaLabel}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* 6. MOVING INSTAGRAM REELS / LOOKBOOK STRIP */}
      <section id="reels" className="scroll-mt-24 overflow-hidden bg-[#2B1417] py-16 text-[#FBF7F1] lg:py-22">
        <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-4 px-5 sm:flex-row sm:items-end sm:px-8">
          <Reveal>
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#E4C27D]">
              Reels &amp; Lookbook
            </p>
            <h2 className="mt-1.5 font-display text-4xl font-medium text-[#FBF7F1] sm:text-5xl">
              Follow {BRAND.instagramHandle}
            </h2>
          </Reveal>
          <a
            href={BRAND.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border-b border-[#E4C27D] pb-1 text-xs font-semibold tracking-[0.14em] uppercase text-[#FBF7F1] transition-colors hover:text-[#E4C27D] whitespace-nowrap"
          >
            <Instagram className="h-4 w-4" strokeWidth={1.75} />
            Open Instagram
          </a>
        </div>

        <div className="anvi-reels-wrap mt-10 w-full overflow-hidden">
          <div className="anvi-reels-track gap-5 px-2.5">
            {[...REELS_GALLERY, ...REELS_GALLERY].map((reel, idx) => (
              <a
                key={`${reel.id}-${idx}`}
                href={BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative w-[220px] shrink-0 overflow-hidden bg-[#3D2225] sm:w-[250px] lg:w-[270px]"
              >
                <div className="aspect-[3/4] overflow-hidden">
                  <ResilientImage
                    src={reel.imageUrl}
                    alt={reel.altText}
                    className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-108"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#2B1417]/85 via-[#2B1417]/15 to-transparent" />
                <span
                  aria-hidden="true"
                  className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#FBF7F1]/22 text-[#FBF7F1] backdrop-blur-md transition-transform duration-300 group-hover:scale-110 group-hover:bg-[#A61C28]"
                >
                  <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                </span>
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#E4C27D]">
                    {reel.categoryLabel}
                  </p>
                  <p className="mt-1 text-sm font-medium leading-snug text-[#FBF7F1]">
                    {reel.caption}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </div>
        <p className="mt-5 text-center text-xs text-[#D5C1B2]">
          Hover or tap any lookbook card to pause and view on Instagram.
        </p>
      </section>

      {/* 7. HOW SHOPPING WORKS (Add to Bag → Checkout → Track & Pan India Delivery) */}
      <section id="how-to-order" className="scroll-mt-24 mx-auto max-w-[1320px] px-5 py-16 sm:px-8 lg:py-24">
        <Reveal className="text-center">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#A61C28]">
            Easy Online Shopping
          </p>
          <h2 className="mt-2 font-display text-4xl font-medium text-[#2B1417] sm:text-5xl">
            How to Order &amp; Track
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#4A3537]">
            Order right on the website, reserve your size instantly, and track every step from confirmation to delivery.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
          {HOW_TO_ORDER_STEPS.map((step, idx) => {
            const Icon = stepIcons[idx] ?? ShoppingBag;
            return (
              <Reveal key={step.step} delay={idx * 0.1}>
                <div className="group flex h-full flex-col border border-[#E3D5C3] bg-[#FFFFFF] p-7 transition-all duration-300 hover:-translate-y-1.5 hover:border-[#A61C28]/40 hover:shadow-[0_18px_40px_rgba(126,19,29,0.1)] sm:p-8">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-5xl font-semibold text-[#A61C28]/90 tabular-nums">
                      {step.step}
                    </span>
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FBF7F1] text-[#A61C28] transition-colors group-hover:bg-[#A61C28] group-hover:text-[#FBF7F1]">
                      <Icon className="h-5 w-5" strokeWidth={1.6} />
                    </span>
                  </div>
                  <h3 className="mt-6 font-display text-2xl font-semibold text-[#2B1417]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-[1.75] text-[#4A3537]">
                    {step.description}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={0.22} className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex items-center gap-2.5 bg-[#A61C28] px-8 py-4 text-xs font-semibold tracking-[0.16em] uppercase text-[#FBF7F1] shadow-[0_12px_28px_rgba(166,28,40,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#7E131D] whitespace-nowrap"
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
            Start Shopping
          </button>
          <button
            type="button"
            onClick={() => navigate('/orders')}
            className="inline-flex items-center gap-2.5 border border-[#2B1417]/25 bg-[#FFFFFF] px-8 py-4 text-xs font-semibold tracking-[0.16em] uppercase text-[#2B1417] transition-all duration-200 hover:border-[#A61C28] hover:text-[#A61C28] whitespace-nowrap"
          >
            <PackageSearch className="h-4 w-4" strokeWidth={1.75} />
            Track Order
          </button>
        </Reveal>
      </section>

      {/* 8. FAQ ACCORDION */}
      <section
        id="faq"
        className="scroll-mt-24 border-t border-[#E3D5C3] bg-[#F0E6D8]/50 py-16 lg:py-24"
      >
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          <Reveal className="text-center">
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#A61C28]">
              Good to Know
            </p>
            <h2 className="mt-2 font-display text-4xl font-medium text-[#2B1417] sm:text-5xl">
              Frequently Asked Questions
            </h2>
          </Reveal>

          <div className="mt-10 divide-y divide-[#DFCFC0] border-y border-[#DFCFC0]">
            {FAQS.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${faq.id}`}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-[#A61C28]"
                  >
                    <span className="font-display text-[22px] font-semibold leading-snug text-[#2B1417] sm:text-2xl">
                      {faq.question}
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.25 }}
                      className="shrink-0 text-[#A61C28]"
                    >
                      <ChevronDown className="h-5 w-5" strokeWidth={1.75} />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`faq-panel-${faq.id}`}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="pb-5 text-sm leading-[1.8] text-[#4A3537] sm:text-[15px]">
                          {faq.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. FINAL CRIMSON EDITORIAL CTA */}
      <section className="relative overflow-hidden bg-[#A61C28] py-16 text-center text-[#FBF7F1] sm:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border border-[#FBF7F1]/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-12 h-72 w-72 rounded-full border border-[#E4C27D]/20"
        />
        <Reveal className="relative z-10 mx-auto max-w-2xl px-5 sm:px-8">
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#F4D99A]">
            {BRAND.bioLine}
          </p>
          <h2 className="mt-3 font-display text-4xl font-medium leading-tight text-[#FBF7F1] sm:text-5xl text-balance">
            Found a kurti you love?
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#FBF7F1]/90">
            Add it to your bag, check out in minutes, and track your Pan India delivery anytime.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="inline-flex items-center gap-2.5 bg-[#FBF7F1] px-8 py-4 text-xs font-semibold tracking-[0.16em] uppercase text-[#7E131D] shadow-[0_14px_32px_rgba(43,20,23,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FFFFFF] whitespace-nowrap"
            >
              <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
              Shop All Kurtis
            </button>
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="inline-flex items-center gap-2.5 border border-[#FBF7F1]/45 px-7 py-4 text-xs font-semibold tracking-[0.16em] uppercase text-[#FBF7F1] transition-all duration-200 hover:bg-[#7E131D] whitespace-nowrap"
            >
              <PackageSearch className="h-4 w-4" strokeWidth={1.75} />
              Track Order
            </button>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
