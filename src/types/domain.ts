export interface CollectionDTO {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  isPublished: boolean;
  isFeatured: boolean;
  isSample: boolean;
  productCount?: number;
}

export interface ProductVariantDTO {
  id: number;
  productId: number;
  sku: string;
  size: string;
  color: string;
  colorHex: string;
  priceOverride: string | null;
  stockQuantity: number;
  reservedQuantity: number;
  lowStockThreshold: number;
  isActive: boolean;
}

export interface ProductImageDTO {
  id: number;
  productId: number;
  variantId: number | null;
  imageUrl: string;
  altText: string;
  sortOrder: number;
}

export interface ProductDTO {
  id: number;
  categoryId: number | null;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  fabricDetails: string;
  careInstructions: string;
  fitInfo: string;
  shippingNote: string;
  returnNote: string;
  basePrice: string;
  compareAtPrice: string | null;
  status: string;
  featured: boolean;
  isSample: boolean;
  tags: string[];
  videoUrl: string;
  seoTitle: string;
  seoDescription: string;
  createdAt: string;
  variants: ProductVariantDTO[];
  images: ProductImageDTO[];
  collectionIds: number[];
}

export interface CartItemDTO {
  id: number;
  productVariantId: number;
  quantity: number;
  sku: string;
  size: string;
  color: string;
  colorHex: string;
  unitPrice: number;
  lineTotal: number;
  stockQuantity: number;
  reservedQuantity: number;
  availableStock: number;
  productId: number;
  productName: string;
  productSlug: string;
  imageUrl: string;
}

export interface CartDTO {
  sessionId: string;
  couponCode: string | null;
  couponMessage?: string | null;
  items: CartItemDTO[];
  subtotal: number;
  discountTotal: number;
  estimatedShipping: number;
  taxTotal: number;
  grandTotal: number;
  currency: string;
  itemCount: number;
}

export interface StoreSettingsDTO {
  id?: number;
  storeName: string;
  tagline: string;
  instagramUrl: string;
  supportEmail: string;
  supportPhone: string;
  logoUrl: string;
  currency: string;
  timezone: string;
  shippingConfiguration: {
    zones: Array<{
      id: string;
      name: string;
      countries: string;
      flatRate: number;
      freeAbove: number | null;
      estimatedDelivery: string;
      active: boolean;
    }>;
    disclaimer: string;
  };
  taxConfiguration: {
    enabled: boolean;
    ratePercent: number;
    inclusive: boolean;
    label: string;
  };
  paymentConfiguration: {
    activeProvider: 'none' | 'manual' | 'razorpay' | 'cashfree' | 'stripe';
    gatewayEnabled: boolean;
    manualMethodEnabled: boolean;
    manualMethodLabel: string;
    manualMethodInstructions: string;
    readinessNote: string;
  };
  seoDefaults: {
    title: string;
    description: string;
    ogImage: string;
  };
}

export interface SiteContentMap {
  announcement?: { enabled: boolean; message: string; linkText: string; linkHref: string };
  hero?: {
    eyebrow: string;
    headline: string;
    italicWord: string;
    subheadline: string;
    primaryCtaLabel: string;
    secondaryCtaLabel: string;
    imageUrl: string;
  };
  brandStory?: {
    eyebrow: string;
    headline: string;
    body: string;
    secondaryNote: string;
    imageUrl: string;
  };
  fabricStory?: {
    eyebrow: string;
    headline: string;
    intro: string;
    pillars: Array<{ title: string; detail: string }>;
    careNote: string;
    imageUrl: string;
  };
  uAndUs?: {
    eyebrow: string;
    headline: string;
    description: string;
    note: string;
  };
  instagramGallery?: {
    eyebrow: string;
    headline: string;
    handle: string;
    url: string;
    posts: Array<{ id: string; imageUrl: string; caption: string; link: string }>;
  };
  sizeGuide?: {
    unit: string;
    fitNotes: string;
    columns: string[];
    rows: Array<{ size: string; values: string[] }>;
    imageUrl: string;
  };
  policies?: {
    shippingPolicy: string;
    returnsPolicy: string;
    privacyPolicy: string;
    termsPolicy: string;
  };
  footer?: {
    intro: string;
    supportNote: string;
    copyrightText: string;
  };
}

export interface ReviewDTO {
  id: number;
  displayName: string;
  productId: number | null;
  productName?: string | null;
  rating: number;
  content: string;
  imageUrl: string;
  approvalStatus: string;
  createdAt: string;
}

export interface UserProfileDTO {
  id: number;
  uid: string;
  email: string;
  name: string;
  phone: string;
  role: string;
}
