import { Router } from 'express';
import crypto from 'node:crypto';
import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.ts';
import {
  addresses,
  cartItems,
  carts,
  categories,
  collections,
  commerceEvents,
  coupons,
  customers,
  enquiries,
  inventoryMovements,
  newsletterSubscribers,
  orderItems,
  orders,
  orderStatusHistory,
  payments,
  productCollections,
  productImages,
  products,
  productVariants,
  reviews,
  siteContent,
  storeSettings,
} from '../db/schema.ts';
import { seedDatabaseIfEmpty } from '../db/seed.ts';
import { optionalAuth, type AuthRequest } from '../middleware/auth.ts';
import { recordNotification } from '../services/notifications.ts';
import { getPaymentProvider, verifyWebhookHmac } from '../services/payment.ts';
import {
  availableStock,
  calculateOrderTotals,
  calculateShippingCharge,
  evaluateCoupon,
  generateOrderNumber,
  roundMoney,
} from '../utils/commerce.ts';
import type { CartDTO, CartItemDTO, ProductDTO } from '../types/domain.ts';

const router = Router();

let seedPromise: Promise<unknown> | null = null;
export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seedDatabaseIfEmpty().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  await seedPromise;
}

async function getSettingsRow() {
  await ensureSeeded();
  const rows = await db.select().from(storeSettings).limit(1);
  return rows[0];
}

async function hydrateProducts(productRows: Array<typeof products.$inferSelect>): Promise<ProductDTO[]> {
  if (productRows.length === 0) return [];
  const ids = productRows.map((p) => p.id);
  const [variants, images, links] = await Promise.all([
    db.select().from(productVariants).where(inArray(productVariants.productId, ids)).orderBy(asc(productVariants.id)),
    db.select().from(productImages).where(inArray(productImages.productId, ids)).orderBy(asc(productImages.sortOrder)),
    db.select().from(productCollections).where(inArray(productCollections.productId, ids)),
  ]);

  const variantMap = new Map<number, typeof variants>();
  const imageMap = new Map<number, typeof images>();
  const linkMap = new Map<number, number[]>();

  for (const v of variants) {
    const arr = variantMap.get(v.productId) ?? [];
    arr.push(v);
    variantMap.set(v.productId, arr);
  }
  for (const img of images) {
    const arr = imageMap.get(img.productId) ?? [];
    arr.push(img);
    imageMap.set(img.productId, arr);
  }
  for (const l of links) {
    const arr = linkMap.get(l.productId) ?? [];
    arr.push(l.collectionId);
    linkMap.set(l.productId, arr);
  }

  return productRows.map((p) => ({
    ...p,
    createdAt: p.createdAt.toISOString(),
    variants: variantMap.get(p.id) ?? [],
    images: imageMap.get(p.id) ?? [],
    collectionIds: linkMap.get(p.id) ?? [],
  }));
}

async function buildCartResponse(sessionId: string, country = 'India'): Promise<CartDTO> {
  const settings = await getSettingsRow();
  const currency = settings?.currency ?? 'INR';

  const existingCart = await db.select().from(carts).where(eq(carts.sessionId, sessionId)).limit(1);
  if (existingCart.length === 0) {
    return {
      sessionId,
      couponCode: null,
      couponMessage: null,
      items: [],
      subtotal: 0,
      discountTotal: 0,
      estimatedShipping: 0,
      taxTotal: 0,
      grandTotal: 0,
      currency,
      itemCount: 0,
    };
  }

  const cart = existingCart[0];
  const rawItems = await db
    .select({
      cartItemId: cartItems.id,
      quantity: cartItems.quantity,
      variantId: productVariants.id,
      sku: productVariants.sku,
      size: productVariants.size,
      color: productVariants.color,
      colorHex: productVariants.colorHex,
      priceOverride: productVariants.priceOverride,
      stockQuantity: productVariants.stockQuantity,
      reservedQuantity: productVariants.reservedQuantity,
      isActive: productVariants.isActive,
      productId: products.id,
      productName: products.name,
      productSlug: products.slug,
      basePrice: products.basePrice,
      productStatus: products.status,
    })
    .from(cartItems)
    .innerJoin(productVariants, eq(cartItems.productVariantId, productVariants.id))
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(eq(cartItems.cartId, cart.id))
    .orderBy(asc(cartItems.id));

  const productIds = Array.from(new Set(rawItems.map((r) => r.productId)));
  const imgs =
    productIds.length > 0
      ? await db.select().from(productImages).where(inArray(productImages.productId, productIds)).orderBy(asc(productImages.sortOrder))
      : [];
  const primaryImageByProduct = new Map<number, string>();
  for (const img of imgs) {
    if (!primaryImageByProduct.has(img.productId)) {
      primaryImageByProduct.set(img.productId, img.imageUrl);
    }
  }

  const items: CartItemDTO[] = rawItems.map((r) => {
    const unitPrice = roundMoney(Number(r.priceOverride ?? r.basePrice));
    const avail = availableStock(r.stockQuantity, r.reservedQuantity);
    return {
      id: r.cartItemId,
      productVariantId: r.variantId,
      quantity: r.quantity,
      sku: r.sku,
      size: r.size,
      color: r.color,
      colorHex: r.colorHex,
      unitPrice,
      lineTotal: roundMoney(unitPrice * r.quantity),
      stockQuantity: r.stockQuantity,
      reservedQuantity: r.reservedQuantity,
      availableStock: avail,
      productId: r.productId,
      productName: r.productName,
      productSlug: r.productSlug,
      imageUrl: primaryImageByProduct.get(r.productId) ?? '',
    };
  });

  const subtotal = roundMoney(items.reduce((sum, i) => sum + i.lineTotal, 0));
  let discountTotal = 0;
  let couponMessage: string | null = null;
  let activeCouponCode: string | null = cart.couponCode;

  if (cart.couponCode) {
    const found = await db.select().from(coupons).where(eq(coupons.code, cart.couponCode.toUpperCase())).limit(1);
    const evalResult = evaluateCoupon(found[0], subtotal);
    if (evalResult.valid) {
      discountTotal = evalResult.discountAmount;
      couponMessage = `Coupon ${cart.couponCode} applied.`;
    } else {
      couponMessage = evalResult.reason ?? 'Coupon is not eligible.';
      activeCouponCode = cart.couponCode;
    }
  }

  const shippingResult = calculateShippingCharge(
    Math.max(0, subtotal - discountTotal),
    country,
    settings?.shippingConfiguration?.zones ?? [],
  );

  const totals = calculateOrderTotals({
    items: items.map((i) => ({ unitPrice: i.unitPrice, quantity: i.quantity })),
    discountTotal,
    shippingTotal: items.length > 0 ? shippingResult.shippingTotal : 0,
    taxEnabled: settings?.taxConfiguration?.enabled ?? false,
    taxRatePercent: settings?.taxConfiguration?.ratePercent ?? 0,
    taxInclusive: settings?.taxConfiguration?.inclusive ?? true,
  });

  return {
    sessionId,
    couponCode: activeCouponCode,
    couponMessage,
    items,
    subtotal: totals.subtotal,
    discountTotal: totals.discountTotal,
    estimatedShipping: totals.shippingTotal,
    taxTotal: totals.taxTotal,
    grandTotal: totals.grandTotal,
    currency,
    itemCount: items.reduce((acc, i) => acc + i.quantity, 0),
  };
}

// ── Bootstrap (single initial call for Storefront) ───────────────────────────
router.get('/bootstrap', async (_req, res) => {
  try {
    await ensureSeeded();
    const [settingsRows, contentRows, colRows, catRows, reviewRows, prodRows] = await Promise.all([
      db.select().from(storeSettings).limit(1),
      db.select().from(siteContent),
      db.select().from(collections).where(eq(collections.isPublished, true)).orderBy(asc(collections.sortOrder)),
      db.select().from(categories).where(eq(categories.isActive, true)).orderBy(asc(categories.name)),
      db.select().from(reviews).where(eq(reviews.approvalStatus, 'APPROVED')).orderBy(desc(reviews.createdAt)).limit(12),
      db.select().from(products).where(eq(products.status, 'PUBLISHED')).orderBy(desc(products.createdAt)),
    ]);

    const content: Record<string, unknown> = {};
    for (const row of contentRows) {
      content[row.sectionKey] = row.payload;
    }

    const hydratedProducts = await hydrateProducts(prodRows);
    const colCounts = new Map<number, number>();
    for (const p of hydratedProducts) {
      for (const cid of p.collectionIds) {
        colCounts.set(cid, (colCounts.get(cid) ?? 0) + 1);
      }
    }

    res.json({
      settings: settingsRows[0] ?? null,
      content,
      collections: colRows.map((c) => ({ ...c, productCount: colCounts.get(c.id) ?? 0 })),
      categories: catRows,
      products: hydratedProducts,
      reviews: reviewRows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
    });
  } catch (error) {
    console.error('Bootstrap error:', error);
    res.status(500).json({ error: 'Unable to load storefront data.' });
  }
});

// ── Products & Collections ───────────────────────────────────────────────────
router.get('/products', async (req, res) => {
  try {
    await ensureSeeded();
    const search = String(req.query['search'] || '').trim();
    const collectionSlug = String(req.query['collection'] || '').trim();
    const sizeFilter = String(req.query['size'] || '').trim();
    const colorFilter = String(req.query['color'] || '').trim();
    const inStockOnly = req.query['inStock'] === 'true';
    const minPrice = Number(req.query['minPrice'] || 0);
    const maxPrice = Number(req.query['maxPrice'] || 0);
    const sort = String(req.query['sort'] || 'newest');

    const conditions = [eq(products.status, 'PUBLISHED')];
    if (search) {
      conditions.push(
        or(ilike(products.name, `%${search}%`), ilike(products.description, `%${search}%`), ilike(products.shortDescription, `%${search}%`))!,
      );
    }

    let orderBy = desc(products.createdAt);
    if (sort === 'price_asc') orderBy = asc(products.basePrice);
    if (sort === 'price_desc') orderBy = desc(products.basePrice);

    const rows = await db.select().from(products).where(and(...conditions)).orderBy(orderBy);
    let hydrated = await hydrateProducts(rows);

    if (collectionSlug) {
      const col = await db.select().from(collections).where(eq(collections.slug, collectionSlug)).limit(1);
      if (col[0]) {
        hydrated = hydrated.filter((p) => p.collectionIds.includes(col[0].id));
      } else {
        hydrated = [];
      }
    }
    if (sizeFilter) {
      hydrated = hydrated.filter((p) => p.variants.some((v) => v.isActive && v.size.toLowerCase() === sizeFilter.toLowerCase()));
    }
    if (colorFilter) {
      hydrated = hydrated.filter((p) => p.variants.some((v) => v.isActive && v.color.toLowerCase() === colorFilter.toLowerCase()));
    }
    if (inStockOnly) {
      hydrated = hydrated.filter((p) => p.variants.some((v) => v.isActive && availableStock(v.stockQuantity, v.reservedQuantity) > 0));
    }
    if (minPrice > 0) {
      hydrated = hydrated.filter((p) => Number(p.basePrice) >= minPrice);
    }
    if (maxPrice > 0) {
      hydrated = hydrated.filter((p) => Number(p.basePrice) <= maxPrice);
    }

    res.json({ products: hydrated, total: hydrated.length });
  } catch (error) {
    console.error('Products query failed:', error);
    res.status(500).json({ error: 'Unable to load products.' });
  }
});

router.get('/products/:slug', async (req, res) => {
  try {
    await ensureSeeded();
    const rows = await db
      .select()
      .from(products)
      .where(and(eq(products.slug, req.params.slug), eq(products.status, 'PUBLISHED')))
      .limit(1);
    if (rows.length === 0) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const [product] = await hydrateProducts(rows);
    const otherRows = await db
      .select()
      .from(products)
      .where(and(eq(products.status, 'PUBLISHED'), sql`${products.id} != ${product.id}`))
      .orderBy(desc(products.featured), desc(products.createdAt))
      .limit(4);
    const related = await hydrateProducts(otherRows);
    res.json({ product, related });
  } catch (error) {
    console.error('Product detail failed:', error);
    res.status(500).json({ error: 'Unable to load product details.' });
  }
});

// ── Cart Endpoints ───────────────────────────────────────────────────────────
const sessionSchema = z.string().min(6).max(120);

router.get('/cart', async (req, res) => {
  try {
    const parsed = sessionSchema.safeParse(req.query['sessionId']);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid cart session ID is required.' });
      return;
    }
    const country = String(req.query['country'] || 'India');
    const cart = await buildCartResponse(parsed.data, country);
    res.json(cart);
  } catch (error) {
    console.error('Get cart failed:', error);
    res.status(500).json({ error: 'Unable to load shopping bag.' });
  }
});

router.post('/cart/items', async (req, res) => {
  const schema = z.object({
    sessionId: sessionSchema,
    productVariantId: z.number().int().positive(),
    quantity: z.number().int().min(1).max(20),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid bag item request.' });
    return;
  }

  try {
    const [variant] = await db
      .select()
      .from(productVariants)
      .where(and(eq(productVariants.id, parsed.data.productVariantId), eq(productVariants.isActive, true)))
      .limit(1);

    if (!variant) {
      res.status(404).json({ error: 'Selected variant is unavailable.' });
      return;
    }

    const avail = availableStock(variant.stockQuantity, variant.reservedQuantity);
    let [cart] = await db.select().from(carts).where(eq(carts.sessionId, parsed.data.sessionId)).limit(1);
    if (!cart) {
      [cart] = await db.insert(carts).values({ sessionId: parsed.data.sessionId }).returning();
    }

    const [existingItem] = await db
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.productVariantId, variant.id)))
      .limit(1);

    const nextQty = (existingItem?.quantity ?? 0) + parsed.data.quantity;
    if (nextQty > avail) {
      res.status(409).json({
        error: avail === 0 ? 'This size/color is currently out of stock.' : `Only ${avail} item(s) available in stock.`,
      });
      return;
    }

    if (existingItem) {
      await db.update(cartItems).set({ quantity: nextQty }).where(eq(cartItems.id, existingItem.id));
    } else {
      await db.insert(cartItems).values({
        cartId: cart.id,
        productVariantId: variant.id,
        quantity: nextQty,
      });
    }

    await db.update(carts).set({ updatedAt: new Date() }).where(eq(carts.id, cart.id));
    const response = await buildCartResponse(parsed.data.sessionId);
    res.json(response);
  } catch (error) {
    console.error('Add to cart failed:', error);
    res.status(500).json({ error: 'Unable to update shopping bag.' });
  }
});

router.patch('/cart/items/:id', async (req, res) => {
  const schema = z.object({
    sessionId: sessionSchema,
    quantity: z.number().int().min(0).max(20),
  });
  const itemId = Number(req.params.id);
  const parsed = schema.safeParse(req.body);
  if (!parsed.success || !Number.isInteger(itemId)) {
    res.status(400).json({ error: 'Invalid bag update request.' });
    return;
  }

  try {
    const [cart] = await db.select().from(carts).where(eq(carts.sessionId, parsed.data.sessionId)).limit(1);
    if (!cart) {
      res.status(404).json({ error: 'Shopping bag not found.' });
      return;
    }

    const [item] = await db
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)))
      .limit(1);
    if (!item) {
      res.status(404).json({ error: 'Item not found in bag.' });
      return;
    }

    if (parsed.data.quantity === 0) {
      await db.delete(cartItems).where(eq(cartItems.id, item.id));
    } else {
      const [variant] = await db
        .select()
        .from(productVariants)
        .where(eq(productVariants.id, item.productVariantId))
        .limit(1);
      const avail = variant ? availableStock(variant.stockQuantity, variant.reservedQuantity) : 0;
      if (parsed.data.quantity > avail) {
        res.status(409).json({ error: `Only ${avail} available in stock.` });
        return;
      }
      await db.update(cartItems).set({ quantity: parsed.data.quantity }).where(eq(cartItems.id, item.id));
    }

    const response = await buildCartResponse(parsed.data.sessionId);
    res.json(response);
  } catch (error) {
    console.error('Update cart failed:', error);
    res.status(500).json({ error: 'Unable to update item quantity.' });
  }
});

router.delete('/cart/items/:id', async (req, res) => {
  const itemId = Number(req.params.id);
  const sessionId = String(req.query['sessionId'] || '');
  if (!Number.isInteger(itemId) || sessionId.length < 6) {
    res.status(400).json({ error: 'Invalid remove request.' });
    return;
  }
  try {
    const [cart] = await db.select().from(carts).where(eq(carts.sessionId, sessionId)).limit(1);
    if (cart) {
      await db.delete(cartItems).where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)));
    }
    const response = await buildCartResponse(sessionId);
    res.json(response);
  } catch (error) {
    console.error('Remove cart item failed:', error);
    res.status(500).json({ error: 'Unable to remove item.' });
  }
});

router.post('/cart/coupon', async (req, res) => {
  const schema = z.object({
    sessionId: sessionSchema,
    code: z.string().max(40),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid coupon request.' });
    return;
  }
  try {
    const [cart] = await db.select().from(carts).where(eq(carts.sessionId, parsed.data.sessionId)).limit(1);
    if (!cart) {
      res.status(404).json({ error: 'Add items to your bag before applying a coupon.' });
      return;
    }
    const cleanCode = parsed.data.code.trim().toUpperCase();
    if (!cleanCode) {
      await db.update(carts).set({ couponCode: null, updatedAt: new Date() }).where(eq(carts.id, cart.id));
      const updated = await buildCartResponse(parsed.data.sessionId);
      res.json(updated);
      return;
    }

    const currentCart = await buildCartResponse(parsed.data.sessionId);
    const [coupon] = await db.select().from(coupons).where(eq(coupons.code, cleanCode)).limit(1);
    const evalResult = evaluateCoupon(coupon, currentCart.subtotal);
    if (!evalResult.valid) {
      res.status(400).json({ error: evalResult.reason ?? 'Invalid coupon code.' });
      return;
    }

    await db.update(carts).set({ couponCode: cleanCode, updatedAt: new Date() }).where(eq(carts.id, cart.id));
    const updated = await buildCartResponse(parsed.data.sessionId);
    res.json(updated);
  } catch (error) {
    console.error('Apply coupon failed:', error);
    res.status(500).json({ error: 'Unable to validate coupon.' });
  }
});

// ── Checkout (Atomic Order Creation + Stock Reservation + Payment-Ready Intent) ─
const checkoutSchema = z.object({
  sessionId: sessionSchema,
  customer: z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(160),
    phone: z.string().trim().min(7).max(30),
  }),
  address: z.object({
    addressLine1: z.string().trim().min(4).max(200),
    addressLine2: z.string().trim().max(200).optional().default(''),
    area: z.string().trim().max(120).optional().default(''),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().min(3).max(20),
    country: z.string().trim().min(2).max(100).default('India'),
  }),
  deliveryInstructions: z.string().trim().max(500).optional().default(''),
  idempotencyKey: z.string().trim().min(6).max(120).optional(),
});

router.post('/checkout', optionalAuth, async (req: AuthRequest, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required customer and delivery address fields.' });
    return;
  }

  try {
    const settings = await getSettingsRow();
    const idemKey = parsed.data.idempotencyKey || crypto.randomUUID();

    // Idempotency guard against accidental duplicate submission
    const existingPayment = await db
      .select({ orderId: payments.orderId })
      .from(payments)
      .where(eq(payments.idempotencyKey, idemKey))
      .limit(1);
    if (existingPayment.length > 0) {
      const [existingOrder] = await db.select().from(orders).where(eq(orders.id, existingPayment[0].orderId)).limit(1);
      if (existingOrder) {
        const items = await db.select().from(orderItems).where(eq(orderItems.orderId, existingOrder.id));
        res.json({ order: existingOrder, items, paymentReady: true, gatewayActive: false });
        return;
      }
    }

    const result = await db.transaction(async (tx) => {
      const [cart] = await tx.select().from(carts).where(eq(carts.sessionId, parsed.data.sessionId)).limit(1);
      if (!cart) {
        throw Object.assign(new Error('Your shopping bag is empty.'), { statusCode: 400 });
      }

      const rawItems = await tx
        .select({
          cartItemId: cartItems.id,
          quantity: cartItems.quantity,
          variantId: productVariants.id,
          sku: productVariants.sku,
          size: productVariants.size,
          color: productVariants.color,
          priceOverride: productVariants.priceOverride,
          stockQuantity: productVariants.stockQuantity,
          reservedQuantity: productVariants.reservedQuantity,
          isActive: productVariants.isActive,
          productId: products.id,
          productName: products.name,
          basePrice: products.basePrice,
          productStatus: products.status,
        })
        .from(cartItems)
        .innerJoin(productVariants, eq(cartItems.productVariantId, productVariants.id))
        .innerJoin(products, eq(productVariants.productId, products.id))
        .where(eq(cartItems.cartId, cart.id));

      if (rawItems.length === 0) {
        throw Object.assign(new Error('Your shopping bag is empty.'), { statusCode: 400 });
      }

      const productIds = Array.from(new Set(rawItems.map((i) => i.productId)));
      const imgs = await tx
        .select()
        .from(productImages)
        .where(inArray(productImages.productId, productIds))
        .orderBy(asc(productImages.sortOrder));
      const imgMap = new Map<number, string>();
      for (const img of imgs) {
        if (!imgMap.has(img.productId)) imgMap.set(img.productId, img.imageUrl);
      }

      // Atomic stock availability check & reservation
      for (const item of rawItems) {
        if (!item.isActive || item.productStatus !== 'PUBLISHED') {
          throw Object.assign(new Error(`${item.productName} is no longer available.`), { statusCode: 409 });
        }
        const avail = availableStock(item.stockQuantity, item.reservedQuantity);
        if (item.quantity > avail) {
          throw Object.assign(
            new Error(`Insufficient stock for ${item.productName} (${item.size} / ${item.color}). Available: ${avail}.`),
            { statusCode: 409 },
          );
        }

        const updatedVariants = await tx
          .update(productVariants)
          .set({
            reservedQuantity: sql`${productVariants.reservedQuantity} + ${item.quantity}`,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(productVariants.id, item.variantId),
              sql`${productVariants.stockQuantity} - ${productVariants.reservedQuantity} >= ${item.quantity}`,
            ),
          )
          .returning();

        if (updatedVariants.length === 0) {
          throw Object.assign(new Error(`Stock changed for ${item.productName}. Please review your bag.`), {
            statusCode: 409,
          });
        }
      }

      // Server-authoritative totals
      const lineItems = rawItems.map((item) => {
        const unitPrice = roundMoney(Number(item.priceOverride ?? item.basePrice));
        return {
          productId: item.productId,
          productVariantId: item.variantId,
          productNameSnapshot: item.productName,
          skuSnapshot: item.sku,
          variantSnapshot: `${item.color} / ${item.size}`,
          imageUrlSnapshot: imgMap.get(item.productId) ?? '',
          unitPrice,
          quantity: item.quantity,
          lineTotal: roundMoney(unitPrice * item.quantity),
        };
      });

      const subtotal = roundMoney(lineItems.reduce((sum, li) => sum + li.lineTotal, 0));
      let discountTotal = 0;
      let appliedCouponCode: string | null = null;

      if (cart.couponCode) {
        const [coupon] = await tx.select().from(coupons).where(eq(coupons.code, cart.couponCode)).limit(1);
        const evalResult = evaluateCoupon(coupon, subtotal);
        if (evalResult.valid && coupon) {
          discountTotal = evalResult.discountAmount;
          appliedCouponCode = coupon.code;
          await tx
            .update(coupons)
            .set({ usedCount: sql`${coupons.usedCount} + 1` })
            .where(eq(coupons.id, coupon.id));
        }
      }

      const shippingResult = calculateShippingCharge(
        Math.max(0, subtotal - discountTotal),
        parsed.data.address.country,
        settings?.shippingConfiguration?.zones ?? [],
      );

      const totals = calculateOrderTotals({
        items: lineItems.map((li) => ({ unitPrice: li.unitPrice, quantity: li.quantity })),
        discountTotal,
        shippingTotal: shippingResult.shippingTotal,
        taxEnabled: settings?.taxConfiguration?.enabled ?? false,
        taxRatePercent: settings?.taxConfiguration?.ratePercent ?? 0,
        taxInclusive: settings?.taxConfiguration?.inclusive ?? true,
      });

      // Upsert Customer
      const normalizedEmail = parsed.data.customer.email.toLowerCase();
      const [customer] = await tx
        .insert(customers)
        .values({
          userId: req.appUser?.id ?? null,
          name: parsed.data.customer.name,
          email: normalizedEmail,
          phone: parsed.data.customer.phone,
        })
        .onConflictDoUpdate({
          target: customers.email,
          set: {
            name: parsed.data.customer.name,
            phone: parsed.data.customer.phone,
            userId: req.appUser?.id ?? undefined,
            updatedAt: new Date(),
          },
        })
        .returning();

      await tx.insert(addresses).values({
        customerId: customer.id,
        fullName: parsed.data.customer.name,
        phone: parsed.data.customer.phone,
        addressLine1: parsed.data.address.addressLine1,
        addressLine2: parsed.data.address.addressLine2 ?? '',
        area: parsed.data.address.area ?? '',
        city: parsed.data.address.city,
        state: parsed.data.address.state,
        postalCode: parsed.data.address.postalCode,
        country: parsed.data.address.country,
        isDefault: true,
      });

      const orderNumber = generateOrderNumber();
      const paymentConfig = settings?.paymentConfiguration;
      const paymentMethod = paymentConfig?.manualMethodEnabled ? 'MANUAL_PENDING' : 'GATEWAY_DEFERRED';

      const [order] = await tx
        .insert(orders)
        .values({
          orderNumber,
          customerId: customer.id,
          customerSnapshot: parsed.data.customer,
          addressSnapshot: parsed.data.address,
          deliveryInstructions: parsed.data.deliveryInstructions ?? '',
          subtotal: totals.subtotal.toFixed(2),
          discountTotal: totals.discountTotal.toFixed(2),
          shippingTotal: totals.shippingTotal.toFixed(2),
          taxTotal: totals.taxTotal.toFixed(2),
          grandTotal: totals.grandTotal.toFixed(2),
          couponCodeSnapshot: appliedCouponCode,
          orderStatus: 'PENDING',
          paymentStatus: 'NOT_INITIATED',
          paymentMethod,
          currency: settings?.currency ?? 'INR',
        })
        .returning();

      const insertedItems = await tx
        .insert(orderItems)
        .values(
          lineItems.map((li) => ({
            orderId: order.id,
            productId: li.productId,
            productVariantId: li.productVariantId,
            productNameSnapshot: li.productNameSnapshot,
            skuSnapshot: li.skuSnapshot,
            variantSnapshot: li.variantSnapshot,
            imageUrlSnapshot: li.imageUrlSnapshot,
            unitPrice: li.unitPrice.toFixed(2),
            quantity: li.quantity,
            lineTotal: li.lineTotal.toFixed(2),
          })),
        )
        .returning();

      // Record reservation inventory movements
      for (const item of rawItems) {
        await tx.insert(inventoryMovements).values({
          productVariantId: item.variantId,
          movementType: 'RESERVATION',
          quantity: item.quantity,
          previousQuantity: item.stockQuantity - item.reservedQuantity,
          newQuantity: Math.max(0, item.stockQuantity - item.reservedQuantity - item.quantity),
          reason: `Stock reserved for order ${orderNumber}`,
          referenceId: orderNumber,
          createdBy: normalizedEmail,
        });
      }

      await tx.insert(orderStatusHistory).values({
        orderId: order.id,
        fromStatus: '',
        toStatus: 'PENDING',
        note: 'Order placed. Payment gateway integration deferred — payment status NOT_INITIATED.',
        changedBy: normalizedEmail,
      });

      const provider = getPaymentProvider(paymentConfig?.activeProvider);
      const intent = await provider.createPaymentIntent({
        orderId: order.id,
        orderNumber,
        amount: totals.grandTotal,
        currency: order.currency,
        customerEmail: normalizedEmail,
        idempotencyKey: idemKey,
      });

      await tx.insert(payments).values({
        orderId: order.id,
        provider: intent.provider,
        providerPaymentId: intent.providerPaymentId,
        idempotencyKey: idemKey,
        amount: totals.grandTotal.toFixed(2),
        currency: order.currency,
        status: intent.status,
        metadata: intent.clientPayload,
      });

      // Clear cart
      await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));
      await tx.update(carts).set({ couponCode: null, updatedAt: new Date() }).where(eq(carts.id, cart.id));

      return { order, items: insertedItems, intent };
    });

    // Record honest notifications
    await recordNotification({
      recipient: 'admin',
      channel: 'DASHBOARD',
      type: 'NEW_ORDER',
      subject: `New order ${result.order.orderNumber}`,
      message: `${parsed.data.customer.name} placed order ${result.order.orderNumber} (${result.order.currency} ${result.order.grandTotal}). Payment status: NOT_INITIATED.`,
      referenceId: result.order.orderNumber,
    });
    await recordNotification({
      recipient: parsed.data.customer.email.toLowerCase(),
      channel: 'EMAIL',
      type: 'ORDER_RECEIVED',
      subject: `Order ${result.order.orderNumber} received — ANVI Clothing`,
      message: `Thank you for your order. Payment gateway is currently deferred, so no payment has been charged yet.`,
      referenceId: result.order.orderNumber,
    });
    await db.insert(commerceEvents).values({
      eventType: 'order_placed',
      metadata: { orderNumber: result.order.orderNumber, grandTotal: Number(result.order.grandTotal) },
    });

    res.status(201).json({
      order: result.order,
      items: result.items,
      paymentIntent: result.intent,
      gatewayActive: false,
    });
  } catch (error: unknown) {
    const status = (error as { statusCode?: number })?.statusCode ?? 500;
    const message = error instanceof Error ? error.message : 'Checkout could not be completed.';
    if (status === 500) console.error('Checkout failed:', error);
    res.status(status).json({ error: message });
  }
});

// ── Order Lookup & Return Request ────────────────────────────────────────────
router.get('/orders/lookup', async (req, res) => {
  const orderNumber = String(req.query['orderNumber'] || '').trim().toUpperCase();
  const email = String(req.query['email'] || '').trim().toLowerCase();
  if (!orderNumber || !email) {
    res.status(400).json({ error: 'Please provide both order reference and email address.' });
    return;
  }

  try {
    const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1);
    if (!order || order.customerSnapshot.email.toLowerCase() !== email) {
      res.status(404).json({ error: 'Order not found for that reference and email address.' });
      return;
    }
    const [items, history, paymentRows] = await Promise.all([
      db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
      db.select().from(orderStatusHistory).where(eq(orderStatusHistory.orderId, order.id)).orderBy(desc(orderStatusHistory.createdAt)),
      db.select().from(payments).where(eq(payments.orderId, order.id)),
    ]);

    res.json({ order, items, history, payments: paymentRows });
  } catch (error) {
    console.error('Order lookup failed:', error);
    res.status(500).json({ error: 'Unable to retrieve order.' });
  }
});

router.post('/orders/:orderNumber/return-request', async (req, res) => {
  const schema = z.object({
    email: z.string().trim().email(),
    reason: z.string().trim().min(5).max(800),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide your email and reason for the return request.' });
    return;
  }

  try {
    const orderNumber = req.params.orderNumber.toUpperCase();
    const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1);
    if (!order || order.customerSnapshot.email.toLowerCase() !== parsed.data.email.toLowerCase()) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (!['DELIVERED', 'SHIPPED', 'OUT_FOR_DELIVERY'].includes(order.orderStatus)) {
      res.status(400).json({ error: 'Return requests can only be submitted once an order is shipped or delivered.' });
      return;
    }

    const [updated] = await db
      .update(orders)
      .set({
        orderStatus: 'RETURN_REQUESTED',
        returnReason: parsed.data.reason,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id))
      .returning();

    await db.insert(orderStatusHistory).values({
      orderId: order.id,
      fromStatus: order.orderStatus,
      toStatus: 'RETURN_REQUESTED',
      note: parsed.data.reason,
      changedBy: parsed.data.email.toLowerCase(),
    });

    await recordNotification({
      recipient: 'admin',
      channel: 'DASHBOARD',
      type: 'RETURN_REQUEST',
      subject: `Return request for ${orderNumber}`,
      message: parsed.data.reason,
      referenceId: orderNumber,
    });

    res.json({ order: updated });
  } catch (error) {
    console.error('Return request failed:', error);
    res.status(500).json({ error: 'Unable to submit return request.' });
  }
});

// ── Reviews, Enquiries, Newsletter, Events ───────────────────────────────────
router.post('/reviews', async (req, res) => {
  const schema = z.object({
    displayName: z.string().trim().min(2).max(80),
    productId: z.number().int().positive().nullable().optional(),
    rating: z.number().int().min(1).max(5),
    content: z.string().trim().min(10).max(1000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide your name, rating, and a brief review.' });
    return;
  }
  try {
    const [review] = await db
      .insert(reviews)
      .values({
        displayName: parsed.data.displayName,
        productId: parsed.data.productId ?? null,
        rating: parsed.data.rating,
        content: parsed.data.content,
        approvalStatus: 'PENDING',
      })
      .returning();
    await recordNotification({
      recipient: 'admin',
      channel: 'DASHBOARD',
      type: 'NEW_REVIEW',
      subject: 'New review awaiting moderation',
      message: `${review.displayName} submitted a ${review.rating}-star review.`,
      referenceId: String(review.id),
    });
    res.status(201).json({ message: 'Thank you. Your review has been submitted for approval.', review });
  } catch (error) {
    console.error('Review submit failed:', error);
    res.status(500).json({ error: 'Unable to submit review.' });
  }
});

router.post('/enquiries', async (req, res) => {
  const schema = z.object({
    customerName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(160),
    phone: z.string().trim().max(30).optional().default(''),
    orderNumber: z.string().trim().max(40).optional().default(''),
    subject: z.string().trim().min(2).max(160),
    message: z.string().trim().min(5).max(2000),
    type: z.enum(['GENERAL', 'ORDER_SUPPORT', 'RETURN_REQUEST', 'WHOLESALE']).optional().default('GENERAL'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required enquiry fields.' });
    return;
  }
  try {
    const [enquiry] = await db.insert(enquiries).values(parsed.data).returning();
    await recordNotification({
      recipient: 'admin',
      channel: 'DASHBOARD',
      type: 'NEW_ENQUIRY',
      subject: `Enquiry: ${enquiry.subject}`,
      message: `${enquiry.customerName} (${enquiry.email}) sent a message.`,
      referenceId: String(enquiry.id),
    });
    res.status(201).json({ message: 'Thank you for reaching out. Our studio will respond shortly.', enquiry });
  } catch (error) {
    console.error('Enquiry submit failed:', error);
    res.status(500).json({ error: 'Unable to submit enquiry.' });
  }
});

router.post('/newsletter', async (req, res) => {
  const schema = z.object({
    email: z.string().trim().email().max(160),
    consent: z.boolean().refine((v) => v === true, 'Please confirm consent to subscribe.'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email and confirm consent.' });
    return;
  }
  try {
    const normalized = parsed.data.email.toLowerCase();
    const existing = await db
      .select()
      .from(newsletterSubscribers)
      .where(eq(newsletterSubscribers.email, normalized))
      .limit(1);
    if (existing.length > 0 && existing[0].isActive) {
      res.status(409).json({ error: 'This email is already subscribed.' });
      return;
    }
    if (existing.length > 0) {
      await db
        .update(newsletterSubscribers)
        .set({ isActive: true, consent: true, unsubscribedAt: null })
        .where(eq(newsletterSubscribers.id, existing[0].id));
    } else {
      await db.insert(newsletterSubscribers).values({ email: normalized, consent: true, isActive: true });
    }
    res.status(201).json({ message: 'Welcome to ANVI Clothing. You are subscribed.' });
  } catch (error) {
    console.error('Newsletter subscribe failed:', error);
    res.status(500).json({ error: 'Unable to subscribe right now.' });
  }
});

router.post('/newsletter/unsubscribe', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email) {
    res.status(400).json({ error: 'Email is required.' });
    return;
  }
  try {
    await db
      .update(newsletterSubscribers)
      .set({ isActive: false, unsubscribedAt: new Date() })
      .where(eq(newsletterSubscribers.email, email));
    res.json({ message: 'You have been unsubscribed.' });
  } catch {
    res.status(500).json({ error: 'Unable to unsubscribe.' });
  }
});

router.post('/events', async (req, res) => {
  const schema = z.object({
    eventType: z.enum(['product_viewed', 'add_to_cart', 'remove_from_cart', 'checkout_started', 'search_performed']),
    productId: z.number().int().positive().optional(),
    searchQuery: z.string().max(120).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(204).end();
    return;
  }
  try {
    await db.insert(commerceEvents).values({
      eventType: parsed.data.eventType,
      productId: parsed.data.productId ?? null,
      searchQuery: parsed.data.searchQuery ?? '',
    });
  } catch {
    // Non-critical analytics event
  }
  res.status(204).end();
});

// ── Payment Webhook Interface (Deferred — verifies HMAC signature) ───────────
router.post('/payments/webhook', async (req, res) => {
  const providerName = (process.env['PAYMENT_PROVIDER'] || 'none').toLowerCase();
  if (providerName === 'none') {
    res.status(501).json({
      accepted: false,
      message: 'Payment gateway integration is intentionally deferred. No live webhook handler is active.',
    });
    return;
  }
  const secret =
    process.env['RAZORPAY_WEBHOOK_SECRET'] ||
    process.env['CASHFREE_WEBHOOK_SECRET'] ||
    process.env['STRIPE_WEBHOOK_SECRET'] ||
    '';
  const signature = String(req.headers['x-webhook-signature'] || req.headers['x-razorpay-signature'] || '');
  const rawBody = JSON.stringify(req.body ?? {});
  if (!verifyWebhookHmac(rawBody, signature, secret)) {
    res.status(401).json({ error: 'Invalid webhook signature.' });
    return;
  }
  const provider = getPaymentProvider(providerName);
  const webhookResult = await provider.handleWebhook(rawBody, signature);
  res.json(webhookResult);
});

export default router;
