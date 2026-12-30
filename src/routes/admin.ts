import { Router } from 'express';
import { asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.ts';
import {
  auditLogs,
  collections,
  coupons,
  customers,
  enquiries,
  inventoryMovements,
  newsletterSubscribers,
  notifications,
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
  users,
} from '../db/schema.ts';
import { requireAdmin, type AuthRequest } from '../middleware/auth.ts';
import { recordNotification } from '../services/notifications.ts';
import {
  availableStock,
  canTransitionOrderStatus,
  isSafeUrl,
  ORDER_STATUSES,
  roundMoney,
  slugify,
  type OrderStatus,
} from '../utils/commerce.ts';
import { ensureSeeded } from './storefront.ts';

const router = Router();

async function logAudit(
  req: AuthRequest,
  action: string,
  entityType: string,
  entityId: string | number,
  metadata: Record<string, unknown> = {},
) {
  try {
    await db.insert(auditLogs).values({
      actorId: req.appUser?.uid ?? 'unknown',
      actorEmail: req.appUser?.email ?? '',
      action,
      entityType,
      entityId: String(entityId),
      metadata,
    });
  } catch (err) {
    console.error('Audit log insert failed:', err);
  }
}

// ── Overview Analytics (strictly real DB numbers — zero fake stats) ──────────
router.get('/overview', requireAdmin(), async (_req, res) => {
  try {
    await ensureSeeded();
    const [allOrders, allProducts, allVariants, allCustomers, unreadNotifs, recentAudits] = await Promise.all([
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(products),
      db.select().from(productVariants),
      db.select().from(customers).orderBy(desc(customers.createdAt)).limit(6),
      db.select().from(notifications).where(eq(notifications.isRead, false)).orderBy(desc(notifications.createdAt)).limit(20),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(10),
    ]);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    let totalOrderValue = 0;
    let verifiedPaidRevenue = 0;
    let outstandingPayments = 0;
    let refundedAmount = 0;
    let todayOrders = 0;
    let pendingOrders = 0;

    for (const o of allOrders) {
      const total = Number(o.grandTotal) || 0;
      if (o.orderStatus !== 'CANCELLED') {
        totalOrderValue += total;
      }
      if (o.paymentStatus === 'PAID') {
        verifiedPaidRevenue += total;
      } else if (o.paymentStatus === 'REFUNDED' || o.orderStatus === 'REFUNDED') {
        refundedAmount += total;
      } else if (o.orderStatus !== 'CANCELLED') {
        outstandingPayments += total;
      }
      if (o.createdAt >= todayStart) todayOrders += 1;
      if (o.orderStatus === 'PENDING') pendingOrders += 1;
    }

    const lowStockVariants = allVariants.filter(
      (v) => v.isActive && availableStock(v.stockQuantity, v.reservedQuantity) > 0 && availableStock(v.stockQuantity, v.reservedQuantity) <= v.lowStockThreshold,
    );
    const outOfStockVariants = allVariants.filter(
      (v) => v.isActive && availableStock(v.stockQuantity, v.reservedQuantity) === 0,
    );

    const statusCounts: Record<string, number> = {};
    for (const o of allOrders) {
      statusCounts[o.orderStatus] = (statusCounts[o.orderStatus] ?? 0) + 1;
    }

    res.json({
      metrics: {
        totalOrders: allOrders.length,
        todayOrders,
        pendingOrders,
        totalOrderValue: roundMoney(totalOrderValue),
        verifiedPaidRevenue: roundMoney(verifiedPaidRevenue),
        outstandingPayments: roundMoney(outstandingPayments),
        refundedAmount: roundMoney(refundedAmount),
        totalProducts: allProducts.length,
        publishedProducts: allProducts.filter((p) => p.status === 'PUBLISHED').length,
        lowStockCount: lowStockVariants.length,
        outOfStockCount: outOfStockVariants.length,
      },
      statusBreakdown: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
      lowStockVariants: lowStockVariants.slice(0, 8),
      outOfStockVariants: outOfStockVariants.slice(0, 8),
      recentOrders: allOrders.slice(0, 8),
      recentCustomers: allCustomers,
      unreadNotifications: unreadNotifs,
      recentActivity: recentAudits,
      hasSampleData: allProducts.some((p) => p.isSample),
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Unable to load dashboard metrics.' });
  }
});

// ── Products CRUD + Variants + Duplicate + CSV Export/Import ─────────────────
router.get('/products', requireAdmin('products'), async (_req, res) => {
  try {
    const [prodRows, variants, images, links] = await Promise.all([
      db.select().from(products).orderBy(desc(products.updatedAt)),
      db.select().from(productVariants).orderBy(asc(productVariants.id)),
      db.select().from(productImages).orderBy(asc(productImages.sortOrder)),
      db.select().from(productCollections),
    ]);
    res.json({
      products: prodRows.map((p) => ({
        ...p,
        variants: variants.filter((v) => v.productId === p.id),
        images: images.filter((i) => i.productId === p.id),
        collectionIds: links.filter((l) => l.productId === p.id).map((l) => l.collectionId),
      })),
    });
  } catch (error) {
    console.error('Admin products list failed:', error);
    res.status(500).json({ error: 'Unable to load products.' });
  }
});

const productPayloadSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().max(180).optional(),
  shortDescription: z.string().max(400).optional().default(''),
  description: z.string().max(4000).optional().default(''),
  fabricDetails: z.string().max(1000).optional().default(''),
  careInstructions: z.string().max(1000).optional().default(''),
  fitInfo: z.string().max(600).optional().default(''),
  shippingNote: z.string().max(600).optional().default(''),
  returnNote: z.string().max(600).optional().default(''),
  basePrice: z.number().min(0),
  compareAtPrice: z.number().min(0).nullable().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  featured: z.boolean().optional().default(false),
  isSample: z.boolean().optional().default(false),
  tags: z.array(z.string()).optional().default([]),
  videoUrl: z.string().max(500).optional().default(''),
  seoTitle: z.string().max(180).optional().default(''),
  seoDescription: z.string().max(400).optional().default(''),
  collectionIds: z.array(z.number().int().positive()).optional().default([]),
  images: z
    .array(
      z.object({
        imageUrl: z.string().min(1).max(1000),
        altText: z.string().max(240).optional().default(''),
      }),
    )
    .optional()
    .default([]),
  variants: z
    .array(
      z.object({
        id: z.number().int().positive().optional(),
        sku: z.string().trim().min(1).max(80),
        size: z.string().trim().min(1).max(30),
        color: z.string().trim().min(1).max(60),
        colorHex: z.string().trim().max(20).optional().default('#29211E'),
        priceOverride: z.number().min(0).nullable().optional(),
        stockQuantity: z.number().int().min(0).default(0),
        lowStockThreshold: z.number().int().min(0).default(3),
        isActive: z.boolean().optional().default(true),
      }),
    )
    .optional()
    .default([]),
});

router.post('/products', requireAdmin('products'), async (req: AuthRequest, res) => {
  const parsed = productPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product details. Please check required fields.' });
    return;
  }
  const data = parsed.data;
  if (data.images.some((i) => !isSafeUrl(i.imageUrl)) || (data.videoUrl && !isSafeUrl(data.videoUrl))) {
    res.status(400).json({ error: 'Image and video URLs must use http, https, or relative paths.' });
    return;
  }

  try {
    const slug = data.slug?.trim() ? slugify(data.slug) : `${slugify(data.name)}-${Date.now().toString(36).slice(-4)}`;
    const created = await db.transaction(async (tx) => {
      const [product] = await tx
        .insert(products)
        .values({
          name: data.name,
          slug,
          shortDescription: data.shortDescription,
          description: data.description,
          fabricDetails: data.fabricDetails,
          careInstructions: data.careInstructions,
          fitInfo: data.fitInfo,
          shippingNote: data.shippingNote,
          returnNote: data.returnNote,
          basePrice: data.basePrice.toFixed(2),
          compareAtPrice: data.compareAtPrice !== null && data.compareAtPrice !== undefined ? data.compareAtPrice.toFixed(2) : null,
          status: data.status,
          featured: data.featured,
          isSample: data.isSample,
          tags: data.tags,
          videoUrl: data.videoUrl,
          seoTitle: data.seoTitle,
          seoDescription: data.seoDescription,
        })
        .returning();

      for (const cid of data.collectionIds) {
        await tx.insert(productCollections).values({ productId: product.id, collectionId: cid }).onConflictDoNothing();
      }
      for (let i = 0; i < data.images.length; i++) {
        await tx.insert(productImages).values({
          productId: product.id,
          imageUrl: data.images[i].imageUrl,
          altText: data.images[i].altText,
          sortOrder: i,
        });
      }
      for (const v of data.variants) {
        const [variant] = await tx
          .insert(productVariants)
          .values({
            productId: product.id,
            sku: v.sku.toUpperCase(),
            size: v.size,
            color: v.color,
            colorHex: v.colorHex,
            priceOverride: v.priceOverride !== null && v.priceOverride !== undefined ? v.priceOverride.toFixed(2) : null,
            stockQuantity: v.stockQuantity,
            lowStockThreshold: v.lowStockThreshold,
            isActive: v.isActive,
          })
          .returning();
        if (v.stockQuantity > 0) {
          await tx.insert(inventoryMovements).values({
            productVariantId: variant.id,
            movementType: 'RESTOCK',
            quantity: v.stockQuantity,
            previousQuantity: 0,
            newQuantity: v.stockQuantity,
            reason: 'Initial stock on product creation',
            referenceId: product.slug,
            createdBy: req.appUser?.email ?? 'admin',
          });
        }
      }
      return product;
    });

    await logAudit(req, 'PRODUCT_CREATED', 'product', created.id, { name: created.name });
    res.status(201).json({ product: created });
  } catch (error) {
    console.error('Create product failed:', error);
    res.status(500).json({ error: 'Unable to create product. Ensure SKUs and slugs are unique.' });
  }
});

router.put('/products/:id', requireAdmin('products'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const parsed = productPayloadSchema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) {
    res.status(400).json({ error: 'Invalid product update payload.' });
    return;
  }
  const data = parsed.data;
  if (data.images.some((i) => !isSafeUrl(i.imageUrl))) {
    res.status(400).json({ error: 'Invalid image URL.' });
    return;
  }

  try {
    const updated = await db.transaction(async (tx) => {
      const [product] = await tx
        .update(products)
        .set({
          name: data.name,
          slug: data.slug?.trim() ? slugify(data.slug) : undefined,
          shortDescription: data.shortDescription,
          description: data.description,
          fabricDetails: data.fabricDetails,
          careInstructions: data.careInstructions,
          fitInfo: data.fitInfo,
          shippingNote: data.shippingNote,
          returnNote: data.returnNote,
          basePrice: data.basePrice.toFixed(2),
          compareAtPrice: data.compareAtPrice !== null && data.compareAtPrice !== undefined ? data.compareAtPrice.toFixed(2) : null,
          status: data.status,
          featured: data.featured,
          isSample: data.isSample,
          tags: data.tags,
          videoUrl: data.videoUrl,
          seoTitle: data.seoTitle,
          seoDescription: data.seoDescription,
          updatedAt: new Date(),
        })
        .where(eq(products.id, id))
        .returning();

      if (!product) return null;

      await tx.delete(productCollections).where(eq(productCollections.productId, id));
      for (const cid of data.collectionIds) {
        await tx.insert(productCollections).values({ productId: id, collectionId: cid }).onConflictDoNothing();
      }

      await tx.delete(productImages).where(eq(productImages.productId, id));
      for (let i = 0; i < data.images.length; i++) {
        await tx.insert(productImages).values({
          productId: id,
          imageUrl: data.images[i].imageUrl,
          altText: data.images[i].altText,
          sortOrder: i,
        });
      }

      // Upsert variants without deleting historical IDs referenced by orders
      for (const v of data.variants) {
        if (v.id) {
          await tx
            .update(productVariants)
            .set({
              sku: v.sku.toUpperCase(),
              size: v.size,
              color: v.color,
              colorHex: v.colorHex,
              priceOverride: v.priceOverride !== null && v.priceOverride !== undefined ? v.priceOverride.toFixed(2) : null,
              stockQuantity: v.stockQuantity,
              lowStockThreshold: v.lowStockThreshold,
              isActive: v.isActive,
              updatedAt: new Date(),
            })
            .where(eq(productVariants.id, v.id));
        } else {
          await tx.insert(productVariants).values({
            productId: id,
            sku: v.sku.toUpperCase(),
            size: v.size,
            color: v.color,
            colorHex: v.colorHex,
            priceOverride: v.priceOverride !== null && v.priceOverride !== undefined ? v.priceOverride.toFixed(2) : null,
            stockQuantity: v.stockQuantity,
            lowStockThreshold: v.lowStockThreshold,
            isActive: v.isActive,
          });
        }
      }

      return product;
    });

    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    await logAudit(req, 'PRODUCT_UPDATED', 'product', id, { name: updated.name, status: updated.status });
    res.json({ product: updated });
  } catch (error) {
    console.error('Update product failed:', error);
    res.status(500).json({ error: 'Unable to update product.' });
  }
});

router.delete('/products/:id', requireAdmin('products'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }
  try {
    await db.update(products).set({ status: 'ARCHIVED', updatedAt: new Date() }).where(eq(products.id, id));
    await logAudit(req, 'PRODUCT_ARCHIVED', 'product', id);
    res.json({ archived: true });
  } catch {
    res.status(500).json({ error: 'Unable to archive product.' });
  }
});

router.get('/products/export/csv', requireAdmin('products'), async (_req, res) => {
  try {
    const [prodRows, variants] = await Promise.all([
      db.select().from(products).orderBy(asc(products.id)),
      db.select().from(productVariants).orderBy(asc(productVariants.id)),
    ]);
    const header = 'product_id,name,slug,status,base_price,sku,size,color,stock_quantity,reserved_quantity\n';
    const lines: string[] = [];
    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    for (const p of prodRows) {
      const pVars = variants.filter((v) => v.productId === p.id);
      if (pVars.length === 0) {
        lines.push([p.id, p.name, p.slug, p.status, p.basePrice, '', '', '', 0, 0].map(escape).join(','));
      } else {
        for (const v of pVars) {
          lines.push(
            [p.id, p.name, p.slug, p.status, p.basePrice, v.sku, v.size, v.color, v.stockQuantity, v.reservedQuantity]
              .map(escape)
              .join(','),
          );
        }
      }
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="anvi-catalogue.csv"');
    res.send(header + lines.join('\n'));
  } catch {
    res.status(500).json({ error: 'Unable to export CSV.' });
  }
});

// ── Inventory Management & Movements ─────────────────────────────────────────
router.get('/inventory', requireAdmin('inventory'), async (_req, res) => {
  try {
    const rows = await db
      .select({
        variantId: productVariants.id,
        sku: productVariants.sku,
        size: productVariants.size,
        color: productVariants.color,
        colorHex: productVariants.colorHex,
        stockQuantity: productVariants.stockQuantity,
        reservedQuantity: productVariants.reservedQuantity,
        lowStockThreshold: productVariants.lowStockThreshold,
        isActive: productVariants.isActive,
        productId: products.id,
        productName: products.name,
        productStatus: products.status,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .orderBy(asc(productVariants.stockQuantity));

    const movements = await db
      .select({
        id: inventoryMovements.id,
        productVariantId: inventoryMovements.productVariantId,
        movementType: inventoryMovements.movementType,
        quantity: inventoryMovements.quantity,
        previousQuantity: inventoryMovements.previousQuantity,
        newQuantity: inventoryMovements.newQuantity,
        reason: inventoryMovements.reason,
        referenceId: inventoryMovements.referenceId,
        createdBy: inventoryMovements.createdBy,
        createdAt: inventoryMovements.createdAt,
        sku: productVariants.sku,
      })
      .from(inventoryMovements)
      .innerJoin(productVariants, eq(inventoryMovements.productVariantId, productVariants.id))
      .orderBy(desc(inventoryMovements.createdAt))
      .limit(60);

    res.json({ variants: rows, movements });
  } catch (error) {
    console.error('Inventory list failed:', error);
    res.status(500).json({ error: 'Unable to load inventory.' });
  }
});

router.post('/inventory/adjust', requireAdmin('inventory'), async (req: AuthRequest, res) => {
  const schema = z.object({
    productVariantId: z.number().int().positive(),
    movementType: z.enum(['RESTOCK', 'DEDUCTION', 'CORRECTION']),
    quantity: z.number().int().min(0).max(10000),
    reason: z.string().trim().min(2).max(240),
    lowStockThreshold: z.number().int().min(0).max(1000).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid stock adjustment request.' });
    return;
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [variant] = await tx
        .select()
        .from(productVariants)
        .where(eq(productVariants.id, parsed.data.productVariantId))
        .limit(1);
      if (!variant) return null;

      let nextQty = variant.stockQuantity;
      if (parsed.data.movementType === 'RESTOCK') nextQty += parsed.data.quantity;
      if (parsed.data.movementType === 'DEDUCTION') nextQty = Math.max(0, variant.stockQuantity - parsed.data.quantity);
      if (parsed.data.movementType === 'CORRECTION') nextQty = parsed.data.quantity;

      const [updated] = await tx
        .update(productVariants)
        .set({
          stockQuantity: nextQty,
          lowStockThreshold: parsed.data.lowStockThreshold ?? variant.lowStockThreshold,
          updatedAt: new Date(),
        })
        .where(eq(productVariants.id, variant.id))
        .returning();

      await tx.insert(inventoryMovements).values({
        productVariantId: variant.id,
        movementType: parsed.data.movementType,
        quantity: parsed.data.quantity,
        previousQuantity: variant.stockQuantity,
        newQuantity: nextQty,
        reason: parsed.data.reason,
        referenceId: 'ADMIN_ADJUST',
        createdBy: req.appUser?.email ?? 'admin',
      });

      return updated;
    });

    if (!result) {
      res.status(404).json({ error: 'Variant not found.' });
      return;
    }

    await logAudit(req, 'INVENTORY_ADJUSTED', 'variant', result.id, {
      sku: result.sku,
      movementType: parsed.data.movementType,
      newQuantity: result.stockQuantity,
    });
    res.json({ variant: result });
  } catch (error) {
    console.error('Inventory adjust failed:', error);
    res.status(500).json({ error: 'Unable to adjust inventory.' });
  }
});

// ── Orders Management ────────────────────────────────────────────────────────
router.get('/orders', requireAdmin('orders'), async (_req, res) => {
  try {
    const [orderRows, itemRows, historyRows, paymentRows] = await Promise.all([
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(orderItems),
      db.select().from(orderStatusHistory).orderBy(desc(orderStatusHistory.createdAt)),
      db.select().from(payments),
    ]);

    res.json({
      orders: orderRows.map((o) => ({
        ...o,
        items: itemRows.filter((i) => i.orderId === o.id),
        history: historyRows.filter((h) => h.orderId === o.id),
        payments: paymentRows.filter((p) => p.orderId === o.id),
      })),
    });
  } catch (error) {
    console.error('Orders list failed:', error);
    res.status(500).json({ error: 'Unable to load orders.' });
  }
});

router.patch('/orders/:id', requireAdmin('orders'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    orderStatus: z.enum(ORDER_STATUSES).optional(),
    paymentStatus: z.enum(['NOT_INITIATED', 'PENDING', 'AUTHORIZED', 'PAID', 'FAILED', 'PARTIALLY_REFUNDED', 'REFUNDED']).optional(),
    note: z.string().trim().max(500).optional().default(''),
    carrierName: z.string().trim().max(120).optional(),
    trackingNumber: z.string().trim().max(120).optional(),
    trackingUrl: z.string().trim().max(500).optional(),
    cancellationReason: z.string().trim().max(400).optional(),
    transactionReference: z.string().trim().max(120).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) {
    res.status(400).json({ error: 'Invalid order update request.' });
    return;
  }
  if (parsed.data.trackingUrl && !isSafeUrl(parsed.data.trackingUrl)) {
    res.status(400).json({ error: 'Invalid tracking URL.' });
    return;
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [order] = await tx.select().from(orders).where(eq(orders.id, id)).limit(1);
      if (!order) return { error: 'Order not found.', status: 404 as const };

      if (parsed.data.orderStatus && !canTransitionOrderStatus(order.orderStatus as OrderStatus, parsed.data.orderStatus)) {
        return {
          error: `Cannot transition order from ${order.orderStatus} to ${parsed.data.orderStatus}.`,
          status: 409 as const,
        };
      }

      const nextStatus = parsed.data.orderStatus ?? order.orderStatus;
      let releaseStock = false;

      // Release reserved stock on cancellation or return
      if ((nextStatus === 'CANCELLED' || nextStatus === 'RETURNED') && !order.stockReleased) {
        const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
        for (const item of items) {
          if (item.productVariantId) {
            await tx
              .update(productVariants)
              .set({
                reservedQuantity: sql`GREATEST(0, ${productVariants.reservedQuantity} - ${item.quantity})`,
                updatedAt: new Date(),
              })
              .where(eq(productVariants.id, item.productVariantId));
            await tx.insert(inventoryMovements).values({
              productVariantId: item.productVariantId,
              movementType: 'RELEASE',
              quantity: item.quantity,
              previousQuantity: 0,
              newQuantity: 0,
              reason: `Stock released due to ${nextStatus} (${order.orderNumber})`,
              referenceId: order.orderNumber,
              createdBy: req.appUser?.email ?? 'admin',
            });
          }
        }
        releaseStock = true;
      }

      const [updated] = await tx
        .update(orders)
        .set({
          orderStatus: nextStatus,
          paymentStatus: parsed.data.paymentStatus ?? order.paymentStatus,
          carrierName: parsed.data.carrierName ?? order.carrierName,
          trackingNumber: parsed.data.trackingNumber ?? order.trackingNumber,
          trackingUrl: parsed.data.trackingUrl ?? order.trackingUrl,
          cancellationReason: parsed.data.cancellationReason ?? order.cancellationReason,
          stockReleased: releaseStock ? true : order.stockReleased,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, id))
        .returning();

      if (parsed.data.orderStatus && parsed.data.orderStatus !== order.orderStatus) {
        await tx.insert(orderStatusHistory).values({
          orderId: id,
          fromStatus: order.orderStatus,
          toStatus: parsed.data.orderStatus,
          note: parsed.data.note || `Updated by ${req.appUser?.email ?? 'admin'}`,
          changedBy: req.appUser?.email ?? 'admin',
        });
      }

      if (parsed.data.paymentStatus) {
        await tx
          .update(payments)
          .set({
            status: parsed.data.paymentStatus === 'PAID' ? 'VERIFIED' : parsed.data.paymentStatus,
            transactionReference: parsed.data.transactionReference ?? undefined,
            updatedAt: new Date(),
          })
          .where(eq(payments.orderId, id));
      }

      return { order: updated };
    });

    if ('error' in result) {
      res.status(result.status ?? 400).json({ error: result.error });
      return;
    }

    await logAudit(req, 'ORDER_UPDATED', 'order', result.order.orderNumber, {
      orderStatus: result.order.orderStatus,
      paymentStatus: result.order.paymentStatus,
    });
    await recordNotification({
      recipient: result.order.customerSnapshot.email,
      channel: 'EMAIL',
      type: 'ORDER_STATUS_UPDATE',
      subject: `Order ${result.order.orderNumber} update: ${result.order.orderStatus}`,
      message: `Your order status is now ${result.order.orderStatus}.`,
      referenceId: result.order.orderNumber,
    });

    res.json({ order: result.order });
  } catch (error) {
    console.error('Update order failed:', error);
    res.status(500).json({ error: 'Unable to update order.' });
  }
});

// ── Customers Management ─────────────────────────────────────────────────────
router.get('/customers', requireAdmin('customers'), async (_req, res) => {
  try {
    const [custRows, ordRows] = await Promise.all([
      db.select().from(customers).orderBy(desc(customers.createdAt)),
      db.select().from(orders),
    ]);
    res.json({
      customers: custRows.map((c) => {
        const cOrders = ordRows.filter((o) => o.customerId === c.id);
        return {
          ...c,
          orderCount: cOrders.length,
          totalOrderValue: roundMoney(cOrders.reduce((s, o) => s + Number(o.grandTotal), 0)),
        };
      }),
    });
  } catch {
    res.status(500).json({ error: 'Unable to load customers.' });
  }
});

router.patch('/customers/:id', requireAdmin('customers'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const internalNotes = String(req.body?.internalNotes ?? '').slice(0, 2000);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid customer ID.' });
    return;
  }
  const [updated] = await db
    .update(customers)
    .set({ internalNotes, updatedAt: new Date() })
    .where(eq(customers.id, id))
    .returning();
  await logAudit(req, 'CUSTOMER_NOTE_UPDATED', 'customer', id);
  res.json({ customer: updated });
});

// ── Collections Management ───────────────────────────────────────────────────
router.get('/collections', requireAdmin('products'), async (_req, res) => {
  const rows = await db.select().from(collections).orderBy(asc(collections.sortOrder));
  res.json({ collections: rows });
});

router.post('/collections', requireAdmin('products'), async (req: AuthRequest, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(120),
    description: z.string().max(600).optional().default(''),
    imageUrl: z.string().max(600).optional().default(''),
    sortOrder: z.number().int().optional().default(0),
    isPublished: z.boolean().optional().default(true),
    isFeatured: z.boolean().optional().default(false),
    isSample: z.boolean().optional().default(false),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success || !isSafeUrl(parsed.data.imageUrl)) {
    res.status(400).json({ error: 'Invalid collection details.' });
    return;
  }
  try {
    const slug = `${slugify(parsed.data.name)}-${Date.now().toString(36).slice(-4)}`;
    const [col] = await db.insert(collections).values({ ...parsed.data, slug }).returning();
    await logAudit(req, 'COLLECTION_CREATED', 'collection', col.id, { name: col.name });
    res.status(201).json({ collection: col });
  } catch {
    res.status(500).json({ error: 'Unable to create collection.' });
  }
});

router.put('/collections/:id', requireAdmin('products'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    name: z.string().trim().min(2).max(120),
    description: z.string().max(600).optional().default(''),
    imageUrl: z.string().max(600).optional().default(''),
    sortOrder: z.number().int().optional().default(0),
    isPublished: z.boolean().optional().default(true),
    isFeatured: z.boolean().optional().default(false),
    isSample: z.boolean().optional().default(false),
  });
  const parsed = schema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success || !isSafeUrl(parsed.data.imageUrl)) {
    res.status(400).json({ error: 'Invalid collection update.' });
    return;
  }
  const [col] = await db
    .update(collections)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(collections.id, id))
    .returning();
  await logAudit(req, 'COLLECTION_UPDATED', 'collection', id, { name: col?.name });
  res.json({ collection: col });
});

router.delete('/collections/:id', requireAdmin('products'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  await db.delete(collections).where(eq(collections.id, id));
  await logAudit(req, 'COLLECTION_DELETED', 'collection', id);
  res.json({ deleted: true });
});

// ── Coupons Management ───────────────────────────────────────────────────────
router.get('/coupons', requireAdmin('coupons'), async (_req, res) => {
  const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
  res.json({ coupons: rows });
});

router.post('/coupons', requireAdmin('coupons'), async (req: AuthRequest, res) => {
  const schema = z.object({
    code: z.string().trim().min(2).max(40),
    description: z.string().max(240).optional().default(''),
    discountType: z.enum(['PERCENTAGE', 'FIXED']),
    discountValue: z.number().positive(),
    minimumOrderValue: z.number().min(0).optional().default(0),
    usageLimit: z.number().int().positive().nullable().optional(),
    expiresAt: z.string().nullable().optional(),
    isActive: z.boolean().optional().default(false),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid coupon configuration.' });
    return;
  }
  try {
    const [coupon] = await db
      .insert(coupons)
      .values({
        code: parsed.data.code.toUpperCase(),
        description: parsed.data.description,
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue.toFixed(2),
        minimumOrderValue: parsed.data.minimumOrderValue.toFixed(2),
        usageLimit: parsed.data.usageLimit ?? null,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
        isActive: parsed.data.isActive,
      })
      .returning();
    await logAudit(req, 'COUPON_CREATED', 'coupon', coupon.code);
    res.status(201).json({ coupon });
  } catch {
    res.status(500).json({ error: 'Coupon code already exists or could not be created.' });
  }
});

router.patch('/coupons/:id', requireAdmin('coupons'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const isActive = Boolean(req.body?.isActive);
  const [coupon] = await db.update(coupons).set({ isActive }).where(eq(coupons.id, id)).returning();
  await logAudit(req, 'COUPON_TOGGLED', 'coupon', coupon?.code ?? id, { isActive });
  res.json({ coupon });
});

// ── Reviews & Enquiries Moderation ───────────────────────────────────────────
router.get('/reviews', requireAdmin('content'), async (_req, res) => {
  const rows = await db.select().from(reviews).orderBy(desc(reviews.createdAt));
  res.json({ reviews: rows });
});

router.patch('/reviews/:id', requireAdmin('content'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const status = String(req.body?.approvalStatus || '');
  if (!['PENDING', 'APPROVED', 'HIDDEN'].includes(status)) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  const [updated] = await db.update(reviews).set({ approvalStatus: status }).where(eq(reviews.id, id)).returning();
  await logAudit(req, 'REVIEW_MODERATED', 'review', id, { status });
  res.json({ review: updated });
});

router.get('/enquiries', requireAdmin('orders'), async (_req, res) => {
  const rows = await db.select().from(enquiries).orderBy(desc(enquiries.createdAt));
  res.json({ enquiries: rows });
});

router.patch('/enquiries/:id', requireAdmin('orders'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']),
    internalNotes: z.string().max(2000).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid enquiry update.' });
    return;
  }
  const [updated] = await db
    .update(enquiries)
    .set({
      status: parsed.data.status,
      internalNotes: parsed.data.internalNotes,
      updatedAt: new Date(),
    })
    .where(eq(enquiries.id, id))
    .returning();
  await logAudit(req, 'ENQUIRY_UPDATED', 'enquiry', id, { status: parsed.data.status });
  res.json({ enquiry: updated });
});

router.get('/newsletter', requireAdmin('customers'), async (_req, res) => {
  const rows = await db.select().from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.createdAt));
  res.json({ subscribers: rows });
});

// ── CMS Content & Store Settings ─────────────────────────────────────────────
router.get('/content', requireAdmin('content'), async (_req, res) => {
  const rows = await db.select().from(siteContent);
  const map: Record<string, unknown> = {};
  for (const r of rows) map[r.sectionKey] = r.payload;
  res.json({ content: map });
});

router.put('/content/:sectionKey', requireAdmin('content'), async (req: AuthRequest, res) => {
  const sectionKey = req.params.sectionKey;
  const payload = req.body?.payload;
  if (!payload || typeof payload !== 'object') {
    res.status(400).json({ error: 'Content payload must be an object.' });
    return;
  }
  const [updated] = await db
    .insert(siteContent)
    .values({ sectionKey, payload, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: siteContent.sectionKey,
      set: { payload, updatedAt: new Date() },
    })
    .returning();
  await logAudit(req, 'CONTENT_UPDATED', 'site_content', sectionKey);
  res.json({ section: updated });
});

router.get('/settings', requireAdmin('settings'), async (_req, res) => {
  await ensureSeeded();
  const [row] = await db.select().from(storeSettings).limit(1);
  res.json({ settings: row });
});

router.put('/settings', requireAdmin('settings'), async (req: AuthRequest, res) => {
  const [existing] = await db.select().from(storeSettings).limit(1);
  if (!existing) {
    res.status(404).json({ error: 'Settings row missing.' });
    return;
  }
  const body = req.body ?? {};
  const [updated] = await db
    .update(storeSettings)
    .set({
      storeName: body.storeName ?? existing.storeName,
      tagline: body.tagline ?? existing.tagline,
      instagramUrl: body.instagramUrl && isSafeUrl(body.instagramUrl) ? body.instagramUrl : existing.instagramUrl,
      supportEmail: body.supportEmail ?? existing.supportEmail,
      supportPhone: body.supportPhone ?? existing.supportPhone,
      logoUrl: body.logoUrl !== undefined && isSafeUrl(body.logoUrl) ? body.logoUrl : existing.logoUrl,
      currency: body.currency ?? existing.currency,
      timezone: body.timezone ?? existing.timezone,
      shippingConfiguration: body.shippingConfiguration ?? existing.shippingConfiguration,
      taxConfiguration: body.taxConfiguration ?? existing.taxConfiguration,
      paymentConfiguration: body.paymentConfiguration ?? existing.paymentConfiguration,
      seoDefaults: body.seoDefaults ?? existing.seoDefaults,
      updatedAt: new Date(),
    })
    .where(eq(storeSettings.id, existing.id))
    .returning();
  await logAudit(req, 'SETTINGS_UPDATED', 'store_settings', existing.id);
  res.json({ settings: updated });
});

// ── Users, Roles, Notifications & Audit Logs ─────────────────────────────────
router.get('/users', requireAdmin('users'), async (_req, res) => {
  const rows = await db.select().from(users).orderBy(asc(users.id));
  res.json({ users: rows });
});

router.patch('/users/:id/role', requireAdmin('users'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const role = String(req.body?.role || '');
  const validRoles = ['SUPER_ADMIN', 'ADMIN', 'STAFF', 'INVENTORY_MANAGER', 'ORDER_MANAGER', 'CONTENT_MANAGER', 'CUSTOMER'];
  if (!Number.isInteger(id) || !validRoles.includes(role)) {
    res.status(400).json({ error: 'Invalid role assignment.' });
    return;
  }
  const [updated] = await db.update(users).set({ role, updatedAt: new Date() }).where(eq(users.id, id)).returning();
  await logAudit(req, 'USER_ROLE_UPDATED', 'user', id, { role, email: updated?.email });
  res.json({ user: updated });
});

router.get('/notifications', requireAdmin(), async (_req, res) => {
  const rows = await db.select().from(notifications).orderBy(desc(notifications.createdAt)).limit(50);
  res.json({ notifications: rows });
});

router.post('/notifications/mark-read', requireAdmin(), async (_req, res) => {
  await db.update(notifications).set({ isRead: true });
  res.json({ ok: true });
});

router.get('/audit-logs', requireAdmin('users'), async (_req, res) => {
  const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);
  res.json({ logs: rows });
});

export default router;
