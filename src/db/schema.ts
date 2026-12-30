import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// ── Users & RBAC ─────────────────────────────────────────────────────────────
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  name: text('name').notNull().default(''),
  phone: text('phone').notNull().default(''),
  role: text('role').notNull().default('CUSTOMER'), // SUPER_ADMIN | ADMIN | STAFF | INVENTORY_MANAGER | ORDER_MANAGER | CONTENT_MANAGER | CUSTOMER
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ── Catalogue: Categories, Collections, Products, Variants, Images ───────────
export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull().default(''),
  imageUrl: text('image_url').notNull().default(''),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const collections = pgTable('collections', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull().default(''),
  imageUrl: text('image_url').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  isPublished: boolean('is_published').notNull().default(true),
  isFeatured: boolean('is_featured').notNull().default(true),
  isSample: boolean('is_sample').notNull().default(false),
  seoTitle: text('seo_title').notNull().default(''),
  seoDescription: text('seo_description').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    categoryId: integer('category_id').references(() => categories.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    shortDescription: text('short_description').notNull().default(''),
    description: text('description').notNull().default(''),
    fabricDetails: text('fabric_details').notNull().default(''),
    careInstructions: text('care_instructions').notNull().default(''),
    fitInfo: text('fit_info').notNull().default(''),
    shippingNote: text('shipping_note').notNull().default(''),
    returnNote: text('return_note').notNull().default(''),
    basePrice: numeric('base_price', { precision: 12, scale: 2 }).notNull().default('0'),
    compareAtPrice: numeric('compare_at_price', { precision: 12, scale: 2 }),
    status: text('status').notNull().default('DRAFT'), // DRAFT | PUBLISHED | ARCHIVED
    featured: boolean('featured').notNull().default(false),
    isSample: boolean('is_sample').notNull().default(false),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    videoUrl: text('video_url').notNull().default(''),
    seoTitle: text('seo_title').notNull().default(''),
    seoDescription: text('seo_description').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('products_status_idx').on(table.status), index('products_slug_idx').on(table.slug)],
);

export const productVariants = pgTable(
  'product_variants',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    sku: text('sku').notNull().unique(),
    size: text('size').notNull(),
    color: text('color').notNull(),
    colorHex: text('color_hex').notNull().default('#29211E'),
    priceOverride: numeric('price_override', { precision: 12, scale: 2 }),
    stockQuantity: integer('stock_quantity').notNull().default(0),
    reservedQuantity: integer('reserved_quantity').notNull().default(0),
    lowStockThreshold: integer('low_stock_threshold').notNull().default(3),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('variants_product_idx').on(table.productId)],
);

export const productImages = pgTable(
  'product_images',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    variantId: integer('variant_id').references(() => productVariants.id, { onDelete: 'set null' }),
    imageUrl: text('image_url').notNull(),
    altText: text('alt_text').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('product_images_product_idx').on(table.productId)],
);

export const productCollections = pgTable(
  'product_collections',
  {
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    collectionId: integer('collection_id')
      .references(() => collections.id, { onDelete: 'cascade' })
      .notNull(),
  },
  (table) => [primaryKey({ columns: [table.productId, table.collectionId] })],
);

// ── Customers & Addresses ────────────────────────────────────────────────────
export const customers = pgTable('customers', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull().default(''),
  internalNotes: text('internal_notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const addresses = pgTable('addresses', {
  id: serial('id').primaryKey(),
  customerId: integer('customer_id')
    .references(() => customers.id, { onDelete: 'cascade' })
    .notNull(),
  fullName: text('full_name').notNull(),
  phone: text('phone').notNull(),
  addressLine1: text('address_line1').notNull(),
  addressLine2: text('address_line2').notNull().default(''),
  area: text('area').notNull().default(''),
  city: text('city').notNull(),
  state: text('state').notNull(),
  postalCode: text('postal_code').notNull(),
  country: text('country').notNull().default('India'),
  isDefault: boolean('is_default').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ── Cart ─────────────────────────────────────────────────────────────────────
export const carts = pgTable('carts', {
  id: serial('id').primaryKey(),
  sessionId: text('session_id').notNull().unique(),
  customerId: integer('customer_id').references(() => customers.id, { onDelete: 'set null' }),
  couponCode: text('coupon_code'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const cartItems = pgTable(
  'cart_items',
  {
    id: serial('id').primaryKey(),
    cartId: integer('cart_id')
      .references(() => carts.id, { onDelete: 'cascade' })
      .notNull(),
    productVariantId: integer('product_variant_id')
      .references(() => productVariants.id, { onDelete: 'cascade' })
      .notNull(),
    quantity: integer('quantity').notNull().default(1),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('cart_variant_unique_idx').on(table.cartId, table.productVariantId)],
);

// ── Orders, Order Items, Order History, Payments ─────────────────────────────
export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    orderNumber: text('order_number').notNull().unique(),
    customerId: integer('customer_id')
      .references(() => customers.id, { onDelete: 'restrict' })
      .notNull(),
    customerSnapshot: jsonb('customer_snapshot')
      .$type<{ name: string; email: string; phone: string }>()
      .notNull(),
    addressSnapshot: jsonb('address_snapshot')
      .$type<{
        addressLine1: string;
        addressLine2?: string;
        area?: string;
        city: string;
        state: string;
        postalCode: string;
        country: string;
      }>()
      .notNull(),
    deliveryInstructions: text('delivery_instructions').notNull().default(''),
    subtotal: numeric('subtotal', { precision: 12, scale: 2 }).notNull(),
    discountTotal: numeric('discount_total', { precision: 12, scale: 2 }).notNull().default('0'),
    shippingTotal: numeric('shipping_total', { precision: 12, scale: 2 }).notNull().default('0'),
    taxTotal: numeric('tax_total', { precision: 12, scale: 2 }).notNull().default('0'),
    grandTotal: numeric('grand_total', { precision: 12, scale: 2 }).notNull(),
    couponCodeSnapshot: text('coupon_code_snapshot'),
    orderStatus: text('order_status').notNull().default('PENDING'),
    // PENDING | CONFIRMED | PROCESSING | PACKED | SHIPPED | OUT_FOR_DELIVERY | DELIVERED | CANCELLED | RETURN_REQUESTED | RETURNED | REFUNDED
    paymentStatus: text('payment_status').notNull().default('NOT_INITIATED'),
    // NOT_INITIATED | PENDING | AUTHORIZED | PAID | FAILED | PARTIALLY_REFUNDED | REFUNDED
    paymentMethod: text('payment_method').notNull().default('GATEWAY_DEFERRED'),
    currency: text('currency').notNull().default('INR'),
    carrierName: text('carrier_name').notNull().default(''),
    trackingNumber: text('tracking_number').notNull().default(''),
    trackingUrl: text('tracking_url').notNull().default(''),
    cancellationReason: text('cancellation_reason').notNull().default(''),
    returnReason: text('return_reason').notNull().default(''),
    stockReleased: boolean('stock_released').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('orders_status_idx').on(table.orderStatus),
    index('orders_customer_idx').on(table.customerId),
    index('orders_created_idx').on(table.createdAt),
  ],
);

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
  productVariantId: integer('product_variant_id').references(() => productVariants.id, { onDelete: 'set null' }),
  productNameSnapshot: text('product_name_snapshot').notNull(),
  skuSnapshot: text('sku_snapshot').notNull(),
  variantSnapshot: text('variant_snapshot').notNull(),
  imageUrlSnapshot: text('image_url_snapshot').notNull().default(''),
  unitPrice: numeric('unit_price', { precision: 12, scale: 2 }).notNull(),
  quantity: integer('quantity').notNull(),
  lineTotal: numeric('line_total', { precision: 12, scale: 2 }).notNull(),
});

export const orderStatusHistory = pgTable('order_status_history', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  fromStatus: text('from_status').notNull().default(''),
  toStatus: text('to_status').notNull(),
  note: text('note').notNull().default(''),
  changedBy: text('changed_by').notNull().default('system'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  provider: text('provider').notNull().default('none'), // none | manual | razorpay | cashfree | stripe
  providerPaymentId: text('provider_payment_id').notNull().default(''),
  idempotencyKey: text('idempotency_key').notNull().unique(),
  amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
  currency: text('currency').notNull().default('INR'),
  status: text('status').notNull().default('NOT_INITIATED'), // NOT_INITIATED | PENDING | VERIFIED | FAILED | REFUNDED
  transactionReference: text('transaction_reference').notNull().default(''),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ── Coupons & Inventory Movements ────────────────────────────────────────────
export const coupons = pgTable('coupons', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  description: text('description').notNull().default(''),
  discountType: text('discount_type').notNull().default('PERCENTAGE'), // PERCENTAGE | FIXED
  discountValue: numeric('discount_value', { precision: 12, scale: 2 }).notNull(),
  minimumOrderValue: numeric('minimum_order_value', { precision: 12, scale: 2 }).notNull().default('0'),
  usageLimit: integer('usage_limit'),
  usedCount: integer('used_count').notNull().default(0),
  startsAt: timestamp('starts_at'),
  expiresAt: timestamp('expires_at'),
  eligibleCollectionId: integer('eligible_collection_id').references(() => collections.id, {
    onDelete: 'set null',
  }),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const inventoryMovements = pgTable(
  'inventory_movements',
  {
    id: serial('id').primaryKey(),
    productVariantId: integer('product_variant_id')
      .references(() => productVariants.id, { onDelete: 'cascade' })
      .notNull(),
    movementType: text('movement_type').notNull(), // RESTOCK | DEDUCTION | CORRECTION | RESERVATION | RELEASE | RETURN
    quantity: integer('quantity').notNull(),
    previousQuantity: integer('previous_quantity').notNull().default(0),
    newQuantity: integer('new_quantity').notNull().default(0),
    reason: text('reason').notNull().default(''),
    referenceId: text('reference_id').notNull().default(''),
    createdBy: text('created_by').notNull().default('system'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('inv_movements_variant_idx').on(table.productVariantId)],
);

// ── Reviews, Enquiries, Newsletter ───────────────────────────────────────────
export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  customerId: integer('customer_id').references(() => customers.id, { onDelete: 'set null' }),
  productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
  displayName: text('display_name').notNull(),
  rating: integer('rating').notNull().default(5),
  content: text('content').notNull(),
  imageUrl: text('image_url').notNull().default(''),
  approvalStatus: text('approval_status').notNull().default('PENDING'), // PENDING | APPROVED | HIDDEN
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const enquiries = pgTable('enquiries', {
  id: serial('id').primaryKey(),
  customerName: text('customer_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull().default(''),
  orderNumber: text('order_number').notNull().default(''),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  type: text('type').notNull().default('GENERAL'), // GENERAL | ORDER_SUPPORT | RETURN_REQUEST | WHOLESALE
  status: text('status').notNull().default('OPEN'), // OPEN | IN_PROGRESS | RESOLVED | CLOSED
  internalNotes: text('internal_notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const newsletterSubscribers = pgTable('newsletter_subscribers', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  consent: boolean('consent').notNull().default(true),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  unsubscribedAt: timestamp('unsubscribed_at'),
});

// ── CMS Content, Store Settings, Notifications, Audit Logs ───────────────────
export const siteContent = pgTable('site_content', {
  id: serial('id').primaryKey(),
  sectionKey: text('section_key').notNull().unique(),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const storeSettings = pgTable('store_settings', {
  id: serial('id').primaryKey(),
  storeName: text('store_name').notNull().default('ANVI CLOTHING'),
  tagline: text('tagline').notNull().default('Modern Fashion with an Indian Soul'),
  instagramUrl: text('instagram_url').notNull().default('https://www.instagram.com/anviclothing.in/'),
  supportEmail: text('support_email').notNull().default(''),
  supportPhone: text('support_phone').notNull().default(''),
  logoUrl: text('logo_url').notNull().default(''),
  currency: text('currency').notNull().default('INR'),
  timezone: text('timezone').notNull().default('Asia/Kolkata'),
  shippingConfiguration: jsonb('shipping_configuration')
    .$type<{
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
    }>()
    .notNull(),
  taxConfiguration: jsonb('tax_configuration')
    .$type<{ enabled: boolean; ratePercent: number; inclusive: boolean; label: string }>()
    .notNull(),
  paymentConfiguration: jsonb('payment_configuration')
    .$type<{
      activeProvider: 'none' | 'manual' | 'razorpay' | 'cashfree' | 'stripe';
      gatewayEnabled: boolean;
      manualMethodEnabled: boolean;
      manualMethodLabel: string;
      manualMethodInstructions: string;
      readinessNote: string;
    }>()
    .notNull(),
  seoDefaults: jsonb('seo_defaults')
    .$type<{ title: string; description: string; ogImage: string }>()
    .notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  recipient: text('recipient').notNull(),
  channel: text('channel').notNull().default('DASHBOARD'), // DASHBOARD | EMAIL | WHATSAPP_FUTURE
  type: text('type').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('QUEUED'), // QUEUED | RECORDED | DELIVERED | FAILED | UNCONFIGURED
  referenceId: text('reference_id').notNull().default(''),
  isRead: boolean('is_read').notNull().default(false),
  sentAt: timestamp('sent_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    actorId: text('actor_id').notNull(),
    actorEmail: text('actor_email').notNull().default(''),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull().default(''),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('audit_logs_created_idx').on(table.createdAt)],
);

export const commerceEvents = pgTable('commerce_events', {
  id: serial('id').primaryKey(),
  eventType: text('event_type').notNull(), // product_viewed | add_to_cart | remove_from_cart | checkout_started | order_placed | search_performed
  productId: integer('product_id'),
  searchQuery: text('search_query').notNull().default(''),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
