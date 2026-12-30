import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  categories,
  collections,
  coupons,
  inventoryMovements,
  productCollections,
  productImages,
  products,
  productVariants,
  siteContent,
  storeSettings,
} from './schema.ts';

const IMG_CRIMSON = '/src/assets/images/anvi_kurti_hero_crimson_1798621500362.jpg';
const IMG_IVORY_FLORAL = '/src/assets/images/anvi_kurti_hero_ivory_1798621499865.jpg';
const IMG_MAROON = '/src/assets/images/anvi_kurti_festive_maroon_1798621499649.jpg';
const IMG_CREAM_ROSE = '/src/assets/images/anvi_kurti_set_floral_cream_1798621501326.jpg';
const IMG_TERRACOTTA = '/src/assets/images/anvi_kurti_cotton_mustard_1798621500980.jpg';
const IMG_SAGE = '/src/assets/images/anvi_kurti_teal_print_1798621500680.jpg';
const IMG_IVORY_SET = '/src/assets/images/anvi_product_ivory_set_1798611729476.jpg';
const IMG_BURGUNDY = '/src/assets/images/anvi_product_burgundy_ensemble_1798611727705.jpg';
const IMG_ROSE = '/src/assets/images/anvi_product_rose_coord_1798611727036.jpg';
const IMG_ESPRESSO = '/src/assets/images/anvi_product_espresso_anarkali_1798611728465.jpg';
const IMG_FABRIC = '/src/assets/images/anvi_fabric_craft_story_1798611729221.jpg';

export async function seedDatabaseIfEmpty(): Promise<{ seeded: boolean }> {
  const existingSettings = await db.select().from(storeSettings).limit(1);
  if (existingSettings.length === 0) {
    await db.insert(storeSettings).values({
      storeName: 'ANVI Clothing',
      tagline: 'Affordable Kurtis & Kurti Sets · Pan India Delivery',
      instagramUrl: 'https://www.instagram.com/anviclothing.in/',
      supportEmail: '',
      supportPhone: '',
      logoUrl: '',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      shippingConfiguration: {
        zones: [
          {
            id: 'domestic-in',
            name: 'Pan India Delivery',
            countries: 'India',
            flatRate: 0,
            freeAbove: null,
            estimatedDelivery: 'Dispatch details shared after order confirmation',
            active: true,
          },
        ],
        disclaimer:
          'Pan India delivery available on all kurtis and kurti sets. Shipping charges can be configured inside Admin → Shipping.',
      },
      taxConfiguration: {
        enabled: false,
        ratePercent: 0,
        inclusive: true,
        label: 'Taxes',
      },
      paymentConfiguration: {
        activeProvider: 'none',
        gatewayEnabled: false,
        manualMethodEnabled: true,
        manualMethodLabel: 'Order now · Payment confirmation pending',
        manualMethodInstructions:
          'Online payment gateway (Razorpay / Cashfree / Stripe) is ready to connect. Placing an order reserves your stock and generates your ANVI tracking number immediately without charging a card.',
        readinessNote:
          'Payment gateway webhook and order settlement flow are ready to activate with live merchant credentials.',
      },
      seoDefaults: {
        title: 'ANVI Clothing — Affordable Kurtis & Kurti Sets | Pan India Delivery',
        description:
          'Shop affordable everyday cotton kurtis, coordinated kurti sets, and festive kurtis from ANVI Clothing. Track orders online with Pan India delivery.',
        ogImage: IMG_CRIMSON,
      },
    });
  }

  const contentEntries: Array<{ sectionKey: string; payload: Record<string, unknown> }> = [
    {
      sectionKey: 'announcement',
      payload: {
        enabled: true,
        message: 'Affordable Kurtis & Kurti Sets · Pan India Delivery · Online Checkout & Order Tracking',
        linkText: 'Shop Now',
        linkHref: '/shop',
      },
    },
    {
      sectionKey: 'hero',
      payload: {
        eyebrow: '@anviclothing.in · Pan India Delivery',
        headline: 'Affordable Kurtis, Effortlessly Styled.',
        italicWord: 'Effortlessly',
        subheadline:
          'Discover everyday cotton kurtis, coordinated kurti sets, and graceful festive kurtis. Shop directly on our website, track your order anytime, and enjoy Pan India delivery.',
        primaryCtaLabel: 'Shop Collection',
        secondaryCtaLabel: 'Track Order',
        imageUrl: IMG_CRIMSON,
      },
    },
    {
      sectionKey: 'brandStory',
      payload: {
        eyebrow: 'About ANVI',
        headline: 'Affordable Kurtis & Kurti Sets with an Indian Soul.',
        body: 'ANVI Clothing brings together breathable everyday cotton kurtis, coordinated kurti sets, and celebratory festive kurtis at honest, approachable prices with Pan India delivery.',
        secondaryNote:
          'Follow @anviclothing.in on Instagram for new drops, U & US community moments, reviews, and seasonal offers.',
        imageUrl: IMG_IVORY_FLORAL,
      },
    },
    {
      sectionKey: 'fabricStory',
      payload: {
        eyebrow: 'Fabric & Craft',
        headline: 'Comfort-First Everyday Kurtis',
        intro:
          'Every ANVI kurti and kurti set is chosen for effortless silhouettes, easy pairing, and comfortable wear from daily routines to festive evenings.',
        pillars: [
          {
            title: 'Everyday Ease',
            detail: 'Straight-cut cotton kurtis and coordinated sets crafted for work, college, and relaxed outings.',
          },
          {
            title: 'Festive Touches',
            detail: 'Delicate neckline embroidery, subtle gold borders, and rich crimson, maroon, and burgundy shades.',
          },
          {
            title: 'Pan India Delivery',
            detail: 'Order directly online, receive your ANV tracking number immediately, and follow status updates anytime.',
          },
        ],
        careNote: 'Wash dark shades separately in cool water and dry in shade to preserve color vibrancy.',
        imageUrl: IMG_FABRIC,
      },
    },
    {
      sectionKey: 'uAndUs',
      payload: {
        eyebrow: 'U & US',
        headline: 'You & ANVI, Together',
        description:
          'Our U & US Instagram highlight celebrates everyone wearing ANVI kurtis and kurti sets across India. Follow @anviclothing.in for styling moments, reviews, offers, and fresh arrivals.',
        note: '@anviclothing.in',
      },
    },
    {
      sectionKey: 'instagramGallery',
      payload: {
        eyebrow: 'Follow Our Journey',
        headline: '@anviclothing.in',
        handle: '@anviclothing.in',
        url: 'https://www.instagram.com/anviclothing.in/',
        posts: [
          { id: 'ig-1', imageUrl: IMG_CRIMSON, caption: 'Crimson border festive kurti set', link: 'https://www.instagram.com/anviclothing.in/' },
          { id: 'ig-2', imageUrl: IMG_IVORY_FLORAL, caption: 'Everyday ivory floral cotton kurti', link: 'https://www.instagram.com/anviclothing.in/' },
          { id: 'ig-3', imageUrl: IMG_MAROON, caption: 'Deep maroon embroidered festive set', link: 'https://www.instagram.com/anviclothing.in/' },
          { id: 'ig-4', imageUrl: IMG_CREAM_ROSE, caption: 'Cream & rose paisley kurti set', link: 'https://www.instagram.com/anviclothing.in/' },
        ],
      },
    },
    {
      sectionKey: 'sizeGuide',
      payload: {
        unit: 'Inches',
        fitNotes:
          'Standard straight-fit kurti measurements for guidance. Check individual style notes or reach out on @anviclothing.in if you are between sizes.',
        columns: ['Bust', 'Waist', 'Hip', 'Length'],
        rows: [
          { size: 'XS', values: ['34', '28', '36', '44'] },
          { size: 'S', values: ['36', '30', '38', '44'] },
          { size: 'M', values: ['38', '32', '40', '45'] },
          { size: 'L', values: ['40', '34', '42', '45'] },
          { size: 'XL', values: ['42', '36', '44', '46'] },
          { size: 'XXL', values: ['44', '38', '46', '46'] },
        ],
        imageUrl: '',
      },
    },
    {
      sectionKey: 'policies',
      payload: {
        shippingPolicy:
          'ANVI Clothing offers Pan India delivery on all kurtis and kurti sets. Once your order is placed, you receive a unique ANV tracking reference to check live status updates under Track Order.',
        returnsPolicy:
          'For size exchanges or return requests on delivered orders, use your order reference and email on the Track Order page or reach out via our Contact page.',
        privacyPolicy:
          'Your contact details, delivery address, and order records are used solely to fulfill your ANVI order and provide status tracking updates.',
        termsPolicy:
          'Online payment gateway activation is ready to be connected to a live merchant account. Until enabled, orders placed on the website reserve stock and record your request with payment status Pending — no card is charged at checkout.',
      },
    },
    {
      sectionKey: 'footer',
      payload: {
        intro: 'Affordable Kurtis & Kurti Sets · Pan India Delivery · Shop online with live order tracking.',
        supportNote: 'Follow @anviclothing.in on Instagram for new drops, reviews, and offers.',
        copyrightText: 'ANVI Clothing. All rights reserved.',
      },
    },
  ];

  for (const entry of contentEntries) {
    const exists = await db
      .select({ id: siteContent.id })
      .from(siteContent)
      .where(eq(siteContent.sectionKey, entry.sectionKey))
      .limit(1);
    if (exists.length === 0) {
      await db.insert(siteContent).values(entry);
    }
  }

  const existingProducts = await db.select({ id: products.id }).from(products).limit(1);
  if (existingProducts.length > 0) {
    return { seeded: false };
  }

  const insertedCategories = await db
    .insert(categories)
    .values([
      { name: 'Cotton Kurtis', slug: 'cotton-kurtis', description: 'Breathable everyday cotton kurtis designed for all-day comfort.' },
      { name: 'Kurti Sets', slug: 'kurti-sets', description: 'Coordinated two-piece and three-piece kurti and trouser sets.' },
      { name: 'Festive Kurtis', slug: 'festive-kurtis', description: 'Graceful embroidered and bordered kurti sets for celebrations.' },
    ])
    .onConflictDoNothing()
    .returning();

  const catCotton = insertedCategories[0]?.id ?? null;
  const catSets = insertedCategories[1]?.id ?? null;
  const catFestive = insertedCategories[2]?.id ?? null;

  const insertedCollections = await db
    .insert(collections)
    .values([
      { name: 'Cotton Kurtis', slug: 'cotton-kurtis', description: 'Airy everyday straight cotton kurtis.', imageUrl: IMG_IVORY_FLORAL, sortOrder: 1, isPublished: true, isFeatured: true, isSample: false },
      { name: 'Kurti Sets', slug: 'kurti-sets', description: 'Matched kurti and trouser ensembles for work and outings.', imageUrl: IMG_CREAM_ROSE, sortOrder: 2, isPublished: true, isFeatured: true, isSample: false },
      { name: 'Festive Kurtis', slug: 'festive-kurtis', description: 'Rich crimson, maroon, and burgundy festive kurti sets.', imageUrl: IMG_CRIMSON, sortOrder: 3, isPublished: true, isFeatured: true, isSample: false },
      { name: 'New & Offers', slug: 'new-offers', description: 'Fresh kurti arrivals and featured seasonal picks.', imageUrl: IMG_MAROON, sortOrder: 4, isPublished: true, isFeatured: true, isSample: false },
    ])
    .returning();

  const colMap = new Map(insertedCollections.map((c) => [c.slug, c.id]));

  const kurtiSeed = [
    {
      name: 'Classic Ivory Straight Kurti Set',
      slug: 'classic-ivory-straight-kurti-set',
      categoryId: catSets,
      shortDescription: 'Minimal ivory straight kurti paired with matching trousers and a light bordered dupatta for effortless daytime elegance.',
      description: 'A timeless ivory straight kurti set crafted for daytime gatherings, office styling, and understated celebrations.',
      basePrice: '1199.00',
      featured: true,
      tags: ['ivory', 'kurti-set', 'everyday'],
      imageUrl: IMG_IVORY_SET,
      altText: 'Classic ivory straight kurti set with light dupatta and matching pants',
      collections: ['kurti-sets'],
      skuPrefix: 'ANV-IVR-SET',
      color: 'Warm Ivory',
      hex: '#F3EEE5',
    },
    {
      name: 'Burgundy Evening Kurti Set',
      slug: 'burgundy-evening-kurti-set',
      categoryId: catFestive,
      shortDescription: 'Rich burgundy longline kurti set with clean tailoring and fluid movement — ideal for dinners and family events.',
      description: 'A poised deep burgundy festive kurti paired with comfortable matching bottoms.',
      basePrice: '1399.00',
      featured: true,
      tags: ['burgundy', 'festive', 'new'],
      imageUrl: IMG_BURGUNDY,
      altText: 'Deep burgundy long straight kurti with matching bottom wear',
      collections: ['festive-kurtis', 'new-offers'],
      skuPrefix: 'ANV-BRG-SET',
      color: 'Burgundy',
      hex: '#782B36',
    },
    {
      name: 'Muted Rose Everyday Kurti Set',
      slug: 'muted-rose-everyday-kurti-set',
      categoryId: catSets,
      shortDescription: 'Soft rose-blush coordinated kurti set with a modern collar neckline and easy tapered bottoms.',
      description: 'Effortless two-piece coordinated kurti set in a calming muted rose shade.',
      basePrice: '999.00',
      featured: true,
      tags: ['rose', 'kurti-set', 'offer'],
      imageUrl: IMG_ROSE,
      altText: 'Muted rose cotton kurti and matching pant set',
      collections: ['kurti-sets', 'new-offers'],
      skuPrefix: 'ANV-RSE-SET',
      color: 'Muted Rose',
      hex: '#C79690',
    },
    {
      name: 'Espresso Flared Kurti & Dupatta Set',
      slug: 'espresso-flared-kurti-dupatta-set',
      categoryId: catSets,
      shortDescription: 'Graceful deep espresso flared kurti matched with slim pants and a delicately edged dupatta.',
      description: 'A flattering three-piece flared kurti ensemble finished with subtle border detailing.',
      basePrice: '1499.00',
      featured: true,
      tags: ['espresso', 'kurti-set', 'festive'],
      imageUrl: IMG_ESPRESSO,
      altText: 'Deep espresso flared kurti set with border-trimmed dupatta',
      collections: ['kurti-sets'],
      skuPrefix: 'ANV-ESP-SET',
      color: 'Deep Espresso',
      hex: '#3B2C28',
    },
    {
      name: 'Crimson Border Festive Kurti Set',
      slug: 'crimson-border-festive-kurti-set',
      categoryId: catFestive,
      shortDescription: 'Classic straight crimson kurti paired with matching trousers and delicate border detailing for festive gatherings.',
      description: 'Signature crimson straight festive kurti set with refined neckline border.',
      basePrice: '1499.00',
      featured: true,
      tags: ['crimson', 'festive', 'new'],
      imageUrl: IMG_CRIMSON,
      altText: 'Crimson red straight kurti set with subtle gold border in a cream archway',
      collections: ['festive-kurtis', 'new-offers'],
      skuPrefix: 'ANV-CRM-SET',
      color: 'Crimson Red',
      hex: '#A61C28',
    },
    {
      name: 'Ivory Maroon Block-Print Kurti',
      slug: 'ivory-maroon-block-print-kurti',
      categoryId: catCotton,
      shortDescription: 'Airy ivory cotton kurti dotted with maroon floral motifs and neat three-quarter sleeves for daily comfort.',
      description: 'Breathable everyday straight cotton kurti with delicate maroon floral motifs.',
      basePrice: '699.00',
      featured: true,
      tags: ['ivory', 'cotton', 'new'],
      imageUrl: IMG_IVORY_FLORAL,
      altText: 'Ivory cream cotton straight kurti with maroon floral motifs',
      collections: ['cotton-kurtis', 'new-offers'],
      skuPrefix: 'ANV-IVR-KRT',
      color: 'Ivory & Maroon',
      hex: '#EFE7DA',
    },
    {
      name: 'Deep Maroon Embroidered Kurti Set',
      slug: 'deep-maroon-embroidered-kurti-set',
      categoryId: catFestive,
      shortDescription: 'Rich deep maroon festive kurti detailed with fine neckline embroidery and warm cream straight trousers.',
      description: 'Refined celebratory set pairing deep maroon neckline embroidery with cream straight trousers.',
      basePrice: '1599.00',
      featured: true,
      tags: ['maroon', 'festive', 'offer'],
      imageUrl: IMG_MAROON,
      altText: 'Deep maroon straight festive kurti with neckline embroidery and cream trousers',
      collections: ['festive-kurtis', 'new-offers'],
      skuPrefix: 'ANV-MRN-SET',
      color: 'Deep Maroon',
      hex: '#5E1B24',
    },
    {
      name: 'Cream & Rose Paisley Kurti Set',
      slug: 'cream-rose-paisley-kurti-set',
      categoryId: catSets,
      shortDescription: 'Matching straight kurti and pant set featuring dainty rose-red paisley motifs over warm cream.',
      description: 'Coordinated two-piece kurti and trouser set printed with delicate rose-red paisley motifs.',
      basePrice: '1099.00',
      featured: true,
      tags: ['cream', 'rose', 'kurti-set', 'new'],
      imageUrl: IMG_CREAM_ROSE,
      altText: 'Soft cream and rose-red paisley printed cotton kurti set',
      collections: ['kurti-sets', 'new-offers'],
      skuPrefix: 'ANV-CRP-SET',
      color: 'Cream & Rose',
      hex: '#DFB6B0',
    },
    {
      name: 'Terracotta Striped Cotton Kurti',
      slug: 'terracotta-striped-cotton-kurti',
      categoryId: catCotton,
      shortDescription: 'Crisp terracotta and cream stripes with a neat collared placket and folded three-quarter sleeves.',
      description: 'Versatile everyday cotton kurti with vertical terracotta stripes and mandarin button placket.',
      basePrice: '649.00',
      featured: true,
      tags: ['terracotta', 'cotton', 'offer'],
      imageUrl: IMG_TERRACOTTA,
      altText: 'Terracotta red and cream striped straight cotton kurti with collar neckline',
      collections: ['cotton-kurtis', 'new-offers'],
      skuPrefix: 'ANV-TRC-KRT',
      color: 'Terracotta & Cream',
      hex: '#B45242',
    },
    {
      name: 'Sage Panel Block-Print Kurti',
      slug: 'sage-panel-block-print-kurti',
      categoryId: catCotton,
      shortDescription: 'Soothing sage-olive everyday kurti framed by delicate ivory border panels and soft yoke detailing.',
      description: 'Elongating panel-printed everyday cotton kurti in soothing sage-olive and warm ivory.',
      basePrice: '749.00',
      featured: false,
      tags: ['sage', 'cotton', 'everyday'],
      imageUrl: IMG_SAGE,
      altText: 'Muted sage-olive and ivory block-printed straight cotton kurti',
      collections: ['cotton-kurtis'],
      skuPrefix: 'ANV-SGE-KRT',
      color: 'Sage & Ivory',
      hex: '#8F9781',
    },
  ];

  const sizeStock = [
    { size: 'XS', qty: 5 },
    { size: 'S', qty: 8 },
    { size: 'M', qty: 10 },
    { size: 'L', qty: 7 },
    { size: 'XL', qty: 6 },
  ];

  for (const p of kurtiSeed) {
    const [inserted] = await db
      .insert(products)
      .values({
        categoryId: p.categoryId,
        name: p.name,
        slug: p.slug,
        shortDescription: p.shortDescription,
        description: p.description,
        fabricDetails: 'Soft breathable cotton blend.',
        careInstructions: 'Gentle cold wash separately. Dry in shade.',
        fitInfo: 'Regular straight fit. Refer to the Size Guide for guidance.',
        shippingNote: 'Pan India delivery available with live online order tracking.',
        returnNote: 'Submit exchange or return requests anytime via Track Order.',
        basePrice: p.basePrice,
        compareAtPrice: null,
        status: 'PUBLISHED',
        featured: p.featured,
        isSample: false,
        tags: p.tags,
      })
      .returning();

    await db.insert(productImages).values([
      { productId: inserted.id, imageUrl: p.imageUrl, altText: p.altText, sortOrder: 0 },
      { productId: inserted.id, imageUrl: IMG_FABRIC, altText: 'ANVI fabric and detailing study', sortOrder: 1 },
    ]);

    for (const cSlug of p.collections) {
      const colId = colMap.get(cSlug);
      if (colId) {
        await db.insert(productCollections).values({ productId: inserted.id, collectionId: colId });
      }
    }

    for (const s of sizeStock) {
      const [insertedVariant] = await db
        .insert(productVariants)
        .values({
          productId: inserted.id,
          sku: `${p.skuPrefix}-${s.size}`,
          size: s.size,
          color: p.color,
          colorHex: p.hex,
          stockQuantity: s.qty,
          reservedQuantity: 0,
          lowStockThreshold: 3,
          isActive: true,
        })
        .returning();

      await db.insert(inventoryMovements).values({
        productVariantId: insertedVariant.id,
        movementType: 'RESTOCK',
        quantity: s.qty,
        previousQuantity: 0,
        newQuantity: s.qty,
        reason: 'Initial kurti catalogue seed',
        referenceId: 'SEED',
        createdBy: 'system',
      });
    }
  }

  await db
    .insert(coupons)
    .values({
      code: 'ANVIEXAMPLE',
      description: 'Inactive coupon template — edit value, dates, and activate in Admin → Coupons.',
      discountType: 'PERCENTAGE',
      discountValue: '10.00',
      minimumOrderValue: '1500.00',
      usageLimit: 100,
      usedCount: 0,
      isActive: false,
    })
    .onConflictDoNothing();

  return { seeded: true };
}
