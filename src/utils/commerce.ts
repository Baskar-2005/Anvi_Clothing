// Pure commerce calculations, order transition rules, coupon validation, and formatting helpers.
// Safe to import in both Node.js backend routes, React frontend, and node:test unit tests.

export const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'PACKED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'RETURN_REQUESTED',
  'RETURNED',
  'REFUNDED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = [
  'NOT_INITIATED',
  'PENDING',
  'AUTHORIZED',
  'PAID',
  'FAILED',
  'PARTIALLY_REFUNDED',
  'REFUNDED',
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const ADMIN_ROLES = [
  'SUPER_ADMIN',
  'ADMIN',
  'STAFF',
  'INVENTORY_MANAGER',
  'ORDER_MANAGER',
  'CONTENT_MANAGER',
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export type UserRole = AdminRole | 'CUSTOMER';

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'PROCESSING', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'PACKED', 'CANCELLED'],
  PROCESSING: ['PACKED', 'SHIPPED', 'CANCELLED'],
  PACKED: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['OUT_FOR_DELIVERY', 'DELIVERED', 'RETURN_REQUESTED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'RETURN_REQUESTED'],
  DELIVERED: ['RETURN_REQUESTED'],
  CANCELLED: ['REFUNDED'],
  RETURN_REQUESTED: ['RETURNED', 'DELIVERED'],
  RETURNED: ['REFUNDED'],
  REFUNDED: [],
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return true;
  return ALLOWED_ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export function roundMoney(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100) / 100;
}

export function formatCurrency(amount: number | string, currency = 'INR'): string {
  const numeric = typeof amount === 'string' ? Number.parseFloat(amount) : amount;
  const safe = Number.isFinite(numeric) ? numeric : 0;
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: safe % 1 === 0 ? 0 : 2,
  }).format(safe);
}

export function formatOrderStatusLabel(status: string): string {
  return status
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export interface CouponInput {
  code: string;
  discountType: string;
  discountValue: number | string;
  minimumOrderValue: number | string;
  usageLimit: number | null;
  usedCount: number;
  startsAt: Date | string | null;
  expiresAt: Date | string | null;
  isActive: boolean;
}

export interface CouponResult {
  valid: boolean;
  discountAmount: number;
  reason?: string;
}

export function evaluateCoupon(coupon: CouponInput | null | undefined, subtotal: number, now = new Date()): CouponResult {
  if (!coupon) return { valid: false, discountAmount: 0, reason: 'Coupon code not found.' };
  if (!coupon.isActive) return { valid: false, discountAmount: 0, reason: 'This coupon is currently inactive.' };

  if (coupon.startsAt) {
    const start = new Date(coupon.startsAt);
    if (now < start) {
      return { valid: false, discountAmount: 0, reason: 'This coupon is not active yet.' };
    }
  }
  if (coupon.expiresAt) {
    const end = new Date(coupon.expiresAt);
    if (now > end) {
      return { valid: false, discountAmount: 0, reason: 'This coupon has expired.' };
    }
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discountAmount: 0, reason: 'This coupon has reached its usage limit.' };
  }

  const minVal = Number(coupon.minimumOrderValue) || 0;
  if (subtotal < minVal) {
    return {
      valid: false,
      discountAmount: 0,
      reason: `Minimum order value of ${formatCurrency(minVal)} required.`,
    };
  }

  const value = Number(coupon.discountValue) || 0;
  let discount = 0;
  if (coupon.discountType === 'PERCENTAGE') {
    discount = roundMoney((subtotal * Math.min(Math.max(value, 0), 100)) / 100);
  } else {
    discount = roundMoney(Math.max(value, 0));
  }

  return {
    valid: true,
    discountAmount: Math.min(discount, roundMoney(subtotal)),
  };
}

export interface ShippingZoneConfig {
  id: string;
  name: string;
  countries: string;
  flatRate: number;
  freeAbove: number | null;
  estimatedDelivery: string;
  active: boolean;
}

export function calculateShippingCharge(
  subtotalAfterDiscount: number,
  country: string,
  zones: ShippingZoneConfig[],
): { shippingTotal: number; matchedZone: ShippingZoneConfig | null } {
  const activeZones = zones.filter((z) => z.active);
  if (activeZones.length === 0) {
    return { shippingTotal: 0, matchedZone: null };
  }

  const normalizedCountry = (country || '').trim().toLowerCase();
  const matched =
    activeZones.find((z) =>
      z.countries
        .split(',')
        .map((c) => c.trim().toLowerCase())
        .some((c) => c === normalizedCountry || (c === 'india' && normalizedCountry === 'in')),
    ) ??
    activeZones.find((z) => z.countries.toLowerCase().includes('worldwide') || z.countries.toLowerCase().includes('international')) ??
    null;

  if (!matched) {
    return { shippingTotal: 0, matchedZone: null };
  }

  if (matched.freeAbove !== null && subtotalAfterDiscount >= matched.freeAbove) {
    return { shippingTotal: 0, matchedZone: matched };
  }

  return { shippingTotal: roundMoney(Math.max(0, matched.flatRate)), matchedZone: matched };
}

export interface OrderTotalsInput {
  items: Array<{ unitPrice: number; quantity: number }>;
  discountTotal: number;
  shippingTotal: number;
  taxEnabled: boolean;
  taxRatePercent: number;
  taxInclusive: boolean;
}

export interface OrderTotalsOutput {
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  taxTotal: number;
  grandTotal: number;
}

export function calculateOrderTotals(input: OrderTotalsInput): OrderTotalsOutput {
  const subtotal = roundMoney(
    input.items.reduce((acc, item) => acc + Math.max(0, item.unitPrice) * Math.max(0, item.quantity), 0),
  );
  const discountTotal = roundMoney(Math.min(Math.max(0, input.discountTotal), subtotal));
  const taxableBase = roundMoney(Math.max(0, subtotal - discountTotal));
  const shippingTotal = roundMoney(Math.max(0, input.shippingTotal));

  let taxTotal = 0;
  let grandTotal = roundMoney(taxableBase + shippingTotal);

  if (input.taxEnabled && input.taxRatePercent > 0) {
    if (input.taxInclusive) {
      taxTotal = roundMoney(taxableBase - taxableBase / (1 + input.taxRatePercent / 100));
    } else {
      taxTotal = roundMoney((taxableBase * input.taxRatePercent) / 100);
      grandTotal = roundMoney(taxableBase + shippingTotal + taxTotal);
    }
  }

  return { subtotal, discountTotal, shippingTotal, taxTotal, grandTotal };
}

export function generateOrderNumber(date = new Date(), randomSuffix?: string): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const suffix = (randomSuffix ?? Math.random().toString(36).slice(2, 7)).toUpperCase();
  return `ANV-${yy}${mm}${dd}-${suffix}`;
}

export function availableStock(stockQuantity: number, reservedQuantity: number): number {
  return Math.max(0, stockQuantity - reservedQuantity);
}

export function isAdminRole(role: string | undefined | null): boolean {
  if (!role) return false;
  return (ADMIN_ROLES as readonly string[]).includes(role);
}

export function roleCan(role: string | undefined | null, area: 'products' | 'inventory' | 'orders' | 'customers' | 'content' | 'coupons' | 'settings' | 'users'): boolean {
  if (!role) return false;
  if (role === 'SUPER_ADMIN' || role === 'ADMIN') return true;
  switch (role) {
    case 'INVENTORY_MANAGER':
      return area === 'products' || area === 'inventory';
    case 'ORDER_MANAGER':
      return area === 'orders' || area === 'customers';
    case 'CONTENT_MANAGER':
      return area === 'content' || area === 'products';
    case 'STAFF':
      return area === 'orders' || area === 'inventory';
    default:
      return false;
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function isSafeUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
