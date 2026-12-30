import test from 'node:test';
import assert from 'node:assert/strict';
import type { CollectionDTO, ProductDTO } from '../types/domain';
import {
  BRAND,
  FAQS,
  HOW_TO_ORDER_STEPS,
  INSTAGRAM_HIGHLIGHTS,
  REELS_GALLERY,
  filterStoreProducts,
  getProductCategoryLabel,
  getProductTagBadge,
} from './anviCatalog';

const mockCollections: CollectionDTO[] = [
  { id: 1, name: 'Cotton Kurtis', slug: 'cotton-kurtis', description: '', imageUrl: '', sortOrder: 1, isPublished: true, isFeatured: true, isSample: false },
  { id: 2, name: 'Kurti Sets', slug: 'kurti-sets', description: '', imageUrl: '', sortOrder: 2, isPublished: true, isFeatured: true, isSample: false },
  { id: 3, name: 'Festive Kurtis', slug: 'festive-kurtis', description: '', imageUrl: '', sortOrder: 3, isPublished: true, isFeatured: true, isSample: false },
  { id: 4, name: 'New & Offers', slug: 'new-offers', description: '', imageUrl: '', sortOrder: 4, isPublished: true, isFeatured: true, isSample: false },
];

function makeProduct(overrides: Partial<ProductDTO> & Pick<ProductDTO, 'id' | 'name' | 'collectionIds' | 'tags'>): ProductDTO {
  return {
    categoryId: 1,
    slug: `slug-${overrides.id}`,
    shortDescription: '',
    description: '',
    fabricDetails: '',
    careInstructions: '',
    fitInfo: '',
    shippingNote: '',
    returnNote: '',
    basePrice: '999.00',
    compareAtPrice: null,
    status: 'PUBLISHED',
    featured: true,
    isSample: false,
    videoUrl: '',
    seoTitle: '',
    seoDescription: '',
    createdAt: new Date().toISOString(),
    variants: [],
    images: [],
    ...overrides,
  };
}

const sampleProducts: ProductDTO[] = [
  makeProduct({ id: 1, name: 'Ivory Cotton Kurti', collectionIds: [1, 4], tags: ['cotton', 'new'] }),
  makeProduct({ id: 2, name: 'Rose Kurti Set', collectionIds: [2], tags: ['kurti-set'] }),
  makeProduct({ id: 3, name: 'Crimson Festive Set', collectionIds: [3, 4], tags: ['festive', 'offer'] }),
];

test('filterStoreProducts filters collections accurately across all tabs', () => {
  assert.equal(filterStoreProducts(sampleProducts, mockCollections, 'All').length, 3);
  assert.deepEqual(filterStoreProducts(sampleProducts, mockCollections, 'Cotton Kurtis').map((p) => p.id), [1]);
  assert.deepEqual(filterStoreProducts(sampleProducts, mockCollections, 'Kurti Sets').map((p) => p.id), [2]);
  assert.deepEqual(filterStoreProducts(sampleProducts, mockCollections, 'Festive Kurtis').map((p) => p.id), [3]);
  assert.deepEqual(filterStoreProducts(sampleProducts, mockCollections, 'New & Offers').map((p) => p.id), [1, 3]);
});

test('category label and badge helpers map correctly', () => {
  assert.equal(getProductCategoryLabel(sampleProducts[0], mockCollections), 'Cotton Kurtis');
  assert.equal(getProductCategoryLabel(sampleProducts[1], mockCollections), 'Kurti Sets');
  assert.equal(getProductCategoryLabel(sampleProducts[2], mockCollections), 'Festive Kurtis');
  assert.equal(getProductTagBadge(sampleProducts[0]), 'New');
  assert.equal(getProductTagBadge(sampleProducts[1]), null);
  assert.equal(getProductTagBadge(sampleProducts[2]), 'Offer');
});

test('brand highlights, reels, website order steps, and FAQs stay accurate', () => {
  assert.deepEqual(INSTAGRAM_HIGHLIGHTS.map((h) => h.title), ['U & US', 'Review', 'Offer', 'New']);
  assert.equal(BRAND.instagramHandle, '@anviclothing.in');
  assert.equal(BRAND.orderLabel, 'Shop Online');
  assert.equal(HOW_TO_ORDER_STEPS.length, 3);
  assert.ok(FAQS.length >= 4);
  for (const reel of REELS_GALLERY) {
    assert.match(reel.imageUrl, /^\/src\/assets\/images\/.+\.jpg$/);
    assert.ok(!/saree|salwar|kids/i.test(reel.caption));
  }
});
