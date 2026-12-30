import type { CollectionDTO, ProductDTO } from '../types/domain';

export const BRAND = {
  name: 'ANVI Clothing',
  wordmark: 'ANVI',
  instagramHandle: '@anviclothing.in',
  instagramUrl: 'https://www.instagram.com/anviclothing.in/',
  bioLine: 'Affordable Kurtis & Kurti Sets · Pan India Delivery · Shop & Track Online',
  shortBio: 'Affordable Kurtis & Kurti Sets',
  deliveryLabel: 'Pan India Delivery',
  orderLabel: 'Shop Online',
} as const;

export type KurtiCategory = 'Cotton Kurtis' | 'Kurti Sets' | 'Festive Kurtis';
export type FilterTab = 'All' | KurtiCategory | 'New & Offers';

export const FILTER_TABS: FilterTab[] = [
  'All',
  'Cotton Kurtis',
  'Kurti Sets',
  'Festive Kurtis',
  'New & Offers',
];

const TAB_TO_COLLECTION_SLUG: Record<Exclude<FilterTab, 'All'>, string> = {
  'Cotton Kurtis': 'cotton-kurtis',
  'Kurti Sets': 'kurti-sets',
  'Festive Kurtis': 'festive-kurtis',
  'New & Offers': 'new-offers',
};

export function filterStoreProducts(
  products: ProductDTO[],
  collections: CollectionDTO[],
  tab: FilterTab,
): ProductDTO[] {
  if (tab === 'All') return products;
  const slug = TAB_TO_COLLECTION_SLUG[tab];
  const matchedCollection = collections.find((c) => c.slug === slug);
  if (matchedCollection) {
    const byCol = products.filter((p) => p.collectionIds.includes(matchedCollection.id));
    if (byCol.length > 0) return byCol;
  }
  if (tab === 'New & Offers') {
    return products.filter((p) => p.tags.some((t) => ['new', 'offer', 'new-arrival'].includes(t.toLowerCase())));
  }
  if (tab === 'Cotton Kurtis') {
    return products.filter((p) => p.tags.some((t) => t.toLowerCase().includes('cotton')));
  }
  if (tab === 'Festive Kurtis') {
    return products.filter((p) => p.tags.some((t) => t.toLowerCase().includes('festive')));
  }
  return products.filter((p) => p.tags.some((t) => t.toLowerCase().includes('kurti-set')));
}

export function getProductCategoryLabel(
  product: ProductDTO,
  collections: CollectionDTO[],
): string {
  const colNames = product.collectionIds
    .map((id) => collections.find((c) => c.id === id)?.slug)
    .filter(Boolean) as string[];
  if (colNames.includes('festive-kurtis')) return 'Festive Kurtis';
  if (colNames.includes('cotton-kurtis')) return 'Cotton Kurtis';
  if (colNames.includes('kurti-sets')) return 'Kurti Sets';
  return 'Kurtis';
}

export function getProductTagBadge(product: ProductDTO): string | null {
  const lowerTags = product.tags.map((t) => t.toLowerCase());
  if (lowerTags.includes('new') || lowerTags.includes('new-arrival')) return 'New';
  if (lowerTags.includes('offer')) return 'Offer';
  if (lowerTags.includes('festive')) return 'Festive';
  return null;
}

export interface ReelTile {
  id: string;
  caption: string;
  categoryLabel: string;
  imageUrl: string;
  altText: string;
}

export const REELS_GALLERY: ReelTile[] = [
  {
    id: 'reel-1',
    caption: 'Crimson festive kurti set styling',
    categoryLabel: 'Festive Kurtis',
    imageUrl: '/src/assets/images/anvi_kurti_hero_crimson_1798621500362.jpg',
    altText: 'Crimson festive kurti lookbook frame',
  },
  {
    id: 'reel-2',
    caption: 'Everyday ivory floral cotton kurti',
    categoryLabel: 'Cotton Kurtis',
    imageUrl: '/src/assets/images/anvi_kurti_hero_ivory_1798621499865.jpg',
    altText: 'Ivory maroon floral cotton kurti frame',
  },
  {
    id: 'reel-3',
    caption: 'Deep maroon embroidered detail',
    categoryLabel: 'Festive Kurtis',
    imageUrl: '/src/assets/images/anvi_kurti_festive_maroon_1798621499649.jpg',
    altText: 'Maroon festive kurti detail frame',
  },
  {
    id: 'reel-4',
    caption: 'Cream & rose paisley kurti set',
    categoryLabel: 'Kurti Sets',
    imageUrl: '/src/assets/images/anvi_kurti_set_floral_cream_1798621501326.jpg',
    altText: 'Cream and rose paisley kurti set frame',
  },
  {
    id: 'reel-5',
    caption: 'Terracotta striped daily kurti',
    categoryLabel: 'Cotton Kurtis',
    imageUrl: '/src/assets/images/anvi_kurti_cotton_mustard_1798621500980.jpg',
    altText: 'Terracotta striped cotton kurti frame',
  },
  {
    id: 'reel-6',
    caption: 'Sage block-print straight kurti',
    categoryLabel: 'Cotton Kurtis',
    imageUrl: '/src/assets/images/anvi_kurti_teal_print_1798621500680.jpg',
    altText: 'Sage block-print cotton kurti frame',
  },
  {
    id: 'reel-7',
    caption: 'Muted rose coordinated kurti set',
    categoryLabel: 'Kurti Sets',
    imageUrl: '/src/assets/images/anvi_product_rose_coord_1798611727036.jpg',
    altText: 'Muted rose kurti set frame',
  },
  {
    id: 'reel-8',
    caption: 'Burgundy evening kurti silhouette',
    categoryLabel: 'Festive Kurtis',
    imageUrl: '/src/assets/images/anvi_product_burgundy_ensemble_1798611727705.jpg',
    altText: 'Burgundy evening kurti set frame',
  },
];

export interface HighlightItem {
  id: 'u-and-us' | 'review' | 'offer' | 'new';
  title: string;
  subtitle: string;
  heading: string;
  description: string;
  ctaLabel: string;
  ctaAction: 'instagram' | 'filter-new' | 'shop';
  coverImage: string;
  coverAlt: string;
}

export const INSTAGRAM_HIGHLIGHTS: HighlightItem[] = [
  {
    id: 'u-and-us',
    title: 'U & US',
    subtitle: 'Community Highlight',
    heading: 'You & ANVI, Together',
    description:
      'Our “U & US” Instagram highlight is where we celebrate our community and everyone who wears ANVI kurtis and kurti sets across India. Visit @anviclothing.in to explore the latest stories.',
    ctaLabel: 'Open U & US on Instagram',
    ctaAction: 'instagram',
    coverImage: '/src/assets/images/anvi_kurti_set_floral_cream_1798621501326.jpg',
    coverAlt: 'Cream and rose kurti set representing the U & US community highlight',
  },
  {
    id: 'review',
    title: 'Review',
    subtitle: 'Customer Feedback Highlight',
    heading: 'Real Reviews Live on Instagram',
    description:
      'We keep feedback honest and transparent — open the “Review” highlight on @anviclothing.in to view genuine customer stories, or submit a review via our Contact page.',
    ctaLabel: 'View Reviews on Instagram',
    ctaAction: 'instagram',
    coverImage: '/src/assets/images/anvi_kurti_hero_ivory_1798621499865.jpg',
    coverAlt: 'Ivory cotton kurti representing the Review Instagram highlight',
  },
  {
    id: 'offer',
    title: 'Offer',
    subtitle: 'Offers & Coupons',
    heading: 'Check Current Offers & Coupons',
    description:
      'Seasonal offers and promo codes are announced in our “Offer” highlight on @anviclothing.in. Apply any active coupon code right inside your Shopping Bag during checkout.',
    ctaLabel: 'Shop All Kurtis',
    ctaAction: 'shop',
    coverImage: '/src/assets/images/anvi_kurti_festive_maroon_1798621499649.jpg',
    coverAlt: 'Deep maroon festive kurti representing the Offer Instagram highlight',
  },
  {
    id: 'new',
    title: 'New',
    subtitle: 'Fresh Drops Highlight',
    heading: 'Latest Kurtis & Kurti Sets',
    description:
      'Explore newly added cotton kurtis, coordinated kurti sets, and festive styles in our “New” highlight — or filter straight into New & Offers right here on the storefront.',
    ctaLabel: 'Browse New & Offers',
    ctaAction: 'filter-new',
    coverImage: '/src/assets/images/anvi_kurti_hero_crimson_1798621500362.jpg',
    coverAlt: 'Crimson festive kurti representing the New arrivals highlight',
  },
];

export const HOW_TO_ORDER_STEPS = [
  {
    step: '01',
    title: 'Browse & Add to Bag',
    description:
      'Pick your favourite cotton kurti, kurti set, or festive style, choose your size with live stock availability, and add it straight to your Shopping Bag.',
  },
  {
    step: '02',
    title: 'Checkout Online',
    description:
      'Enter your delivery address and optional coupon code at checkout. Your stock is reserved instantly and you get an ANV order reference right away.',
  },
  {
    step: '03',
    title: 'Track & Pan India Delivery',
    description:
      'Use Track Order anytime with your order reference and email to check live status updates, shipping details, and Pan India delivery progress.',
  },
] as const;

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

export const FAQS: FaqEntry[] = [
  {
    id: 'how-to-order',
    question: 'How do I place an order on the ANVI website?',
    answer:
      'Select any kurti or kurti set, pick your preferred size, click Add to Bag, and proceed to Checkout. Your order is saved immediately with a unique ANV tracking reference and live stock reservation.',
  },
  {
    id: 'payment-status',
    question: 'How does online payment work at checkout?',
    answer:
      'Checkout records your order securely without charging a card until a live online payment gateway (such as Razorpay, Cashfree, or Stripe) is connected in store settings. Your order is clearly marked Payment Pending until confirmed.',
  },
  {
    id: 'track-order',
    question: 'How can I track my order after checkout?',
    answer:
      'Open the Track Order page from the top menu and enter your ANV order reference and email address to view real-time status updates, item snapshots, and courier tracking details.',
  },
  {
    id: 'delivery',
    question: 'Do you deliver across India?',
    answer:
      'Yes — ANVI Clothing offers Pan India delivery on all kurtis and kurti sets. Delivery zone rates and timelines are managed directly by the store owner in the Admin Panel.',
  },
  {
    id: 'categories',
    question: 'What styles does ANVI Clothing offer?',
    answer:
      'We focus on affordable kurtis and kurti sets — including everyday cotton kurtis, coordinated kurti sets, and festive kurtis.',
  },
  {
    id: 'admin-manage',
    question: 'Can prices, stock, and orders be managed from the website?',
    answer:
      'Yes. Authorized store owners can sign in to the Admin Panel to update kurti prices, sizes, inventory counts, coupons, orders, tracking links, and storefront content anytime.',
  },
];
