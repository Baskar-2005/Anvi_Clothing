import test from 'node:test';
import assert from 'node:assert/strict';
import {
  availableStock,
  calculateOrderTotals,
  calculateShippingCharge,
  canTransitionOrderStatus,
  evaluateCoupon,
  formatCurrency,
  generateOrderNumber,
  isSafeUrl,
  roleCan,
  slugify,
} from './commerce';

test('calculateOrderTotals computes exclusive tax and caps discount at subtotal', () => {
  const result = calculateOrderTotals({
    items: [
      { unitPrice: 2500, quantity: 2 },
      { unitPrice: 1200, quantity: 1 },
    ],
    discountTotal: 500,
    shippingTotal: 150,
    taxEnabled: true,
    taxRatePercent: 12,
    taxInclusive: false,
  });
  assert.equal(result.subtotal, 6200);
  assert.equal(result.discountTotal, 500);
  assert.equal(result.taxTotal, 684);
  assert.equal(result.grandTotal, 6534);
});

test('calculateOrderTotals handles inclusive tax without inflating grand total', () => {
  const result = calculateOrderTotals({
    items: [{ unitPrice: 1120, quantity: 1 }],
    discountTotal: 0,
    shippingTotal: 0,
    taxEnabled: true,
    taxRatePercent: 12,
    taxInclusive: true,
  });
  assert.equal(result.subtotal, 1120);
  assert.equal(result.taxTotal, 120);
  assert.equal(result.grandTotal, 1120);
});

test('evaluateCoupon validates dates, minimum order value, and percentage cap', () => {
  const activeCoupon = {
    code: 'WELCOME10',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    minimumOrderValue: 2000,
    usageLimit: 5,
    usedCount: 2,
    startsAt: '2026-01-01T00:00:00Z',
    expiresAt: '2027-01-01T00:00:00Z',
    isActive: true,
  };
  const now = new Date('2026-06-01T00:00:00Z');
  assert.equal(evaluateCoupon(activeCoupon, 1500, now).valid, false);
  const ok = evaluateCoupon(activeCoupon, 3000, now);
  assert.equal(ok.valid, true);
  assert.equal(ok.discountAmount, 300);

  const maxed = { ...activeCoupon, usedCount: 5 };
  assert.equal(evaluateCoupon(maxed, 3000, now).valid, false);
});

test('calculateShippingCharge matches domestic and free-shipping threshold', () => {
  const zones = [
    {
      id: 'in',
      name: 'India Domestic',
      countries: 'India',
      flatRate: 150,
      freeAbove: 5000,
      estimatedDelivery: 'Owner to confirm',
      active: true,
    },
    {
      id: 'intl',
      name: 'Worldwide',
      countries: 'Worldwide',
      flatRate: 1800,
      freeAbove: null,
      estimatedDelivery: 'Owner to confirm',
      active: true,
    },
  ];
  assert.equal(calculateShippingCharge(2500, 'India', zones).shippingTotal, 150);
  assert.equal(calculateShippingCharge(5500, 'India', zones).shippingTotal, 0);
  assert.equal(calculateShippingCharge(2500, 'United Kingdom', zones).shippingTotal, 1800);
});

test('order lifecycle transitions enforce valid workflow', () => {
  assert.equal(canTransitionOrderStatus('PENDING', 'CONFIRMED'), true);
  assert.equal(canTransitionOrderStatus('PENDING', 'DELIVERED'), false);
  assert.equal(canTransitionOrderStatus('DELIVERED', 'RETURN_REQUESTED'), true);
  assert.equal(canTransitionOrderStatus('REFUNDED', 'PENDING'), false);
});

test('RBAC permissions restrict managers properly', () => {
  assert.equal(roleCan('INVENTORY_MANAGER', 'inventory'), true);
  assert.equal(roleCan('INVENTORY_MANAGER', 'users'), false);
  assert.equal(roleCan('ORDER_MANAGER', 'orders'), true);
  assert.equal(roleCan('ORDER_MANAGER', 'content'), false);
  assert.equal(roleCan('CONTENT_MANAGER', 'content'), true);
  assert.equal(roleCan('CUSTOMER', 'orders'), false);
  assert.equal(roleCan('SUPER_ADMIN', 'settings'), true);
});

test('utility helpers format, slugify, guard URLs, and compute stock safely', () => {
  assert.equal(availableStock(5, 2), 3);
  assert.equal(availableStock(2, 5), 0);
  assert.equal(slugify('Ivory Silk & Kurta Set!'), 'ivory-silk-kurta-set');
  assert.match(generateOrderNumber(new Date('2026-12-30T00:00:00Z'), 'AB123'), /^ANV-261230-AB123$/);
  assert.equal(isSafeUrl('https://www.instagram.com/anviclothing.in/'), true);
  assert.equal(isSafeUrl('/src/assets/images/hero.jpg'), true);
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.ok(formatCurrency(4500, 'INR').includes('4,500'));
});
