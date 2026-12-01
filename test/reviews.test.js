import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { summarize, validateReview } from '../src/lib/rating.js';
import { applyProductUpdated } from '../src/consumers/productUpdated.js';

function memoryStore() {
  const reviews = [];
  const products = new Map();
  return {
    reviews,
    products,
    async visibleReviews(sku, limit) {
      return reviews.filter((r) => r.sku === sku && !r.hidden).slice(0, limit);
    },
    async ratings(sku) {
      return reviews.filter((r) => r.sku === sku && !r.hidden).map((r) => r.rating);
    },
    async upsertReview(review) {
      const i = reviews.findIndex((r) => r.sku === review.sku && r.customerRef === review.customerRef);
      if (i >= 0) reviews[i] = { ...reviews[i], ...review };
      else reviews.push({ ...review, createdAt: new Date() });
      return review;
    },
    async product(sku) {
      return products.get(sku) ?? null;
    },
    async saveProduct(p) {
      products.set(p.sku, p);
    },
    async setHidden(sku, hidden) {
      let n = 0;
      for (const r of reviews) if (r.sku === sku && r.hidden !== hidden) { r.hidden = hidden; n += 1; }
      return n;
    },
  };
}

async function withServer(store, fn) {
  const server = createApp(store).listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    server.close();
  }
}

test('summarize averages to one decimal and ignores out-of-range values', () => {
  assert.deepEqual(summarize([5, 4, 4, 0, 6]), {
    count: 3, average: 4.3, distribution: { 1: 0, 2: 0, 3: 0, 4: 2, 5: 1 },
  });
  assert.equal(summarize([]).average, null);
});

test('validateReview names each bad field', () => {
  assert.deepEqual(validateReview({ customerRef: 'C-100245', rating: 5 }), []);
  assert.deepEqual(validateReview({ customerRef: 'bob', rating: 9, title: 'x'.repeat(121) }), ['customerRef', 'rating', 'title']);
});

test('a review is posted, then listed with the summary', async () => {
  const store = memoryStore();
  await withServer(store, async (base) => {
    const post = await fetch(`${base}/api/products/TNT-2P-ULTRA/reviews`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ customerRef: 'C-100245', rating: 4, title: 'Light, a little drafty' }),
    });
    assert.equal(post.status, 201);
    const list = await (await fetch(`${base}/api/products/TNT-2P-ULTRA/reviews`)).json();
    assert.equal(list.summary.count, 1);
    assert.equal(list.reviews[0].title, 'Light, a little drafty');
  });
});

test('a second review from the same customer replaces the first', async () => {
  const store = memoryStore();
  await withServer(store, async (base) => {
    for (const rating of [2, 5]) {
      await fetch(`${base}/api/products/TNT-2P-ULTRA/reviews`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ customerRef: 'C-100245', rating }),
      });
    }
    const list = await (await fetch(`${base}/api/products/TNT-2P-ULTRA/reviews`)).json();
    assert.deepEqual(list.summary, { count: 1, average: 5, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 } });
  });
});

test('a withdrawn product takes no new reviews', async () => {
  const store = memoryStore();
  store.products.set('JKT-RAIN-2L', { sku: 'JKT-RAIN-2L', name: 'Rain Shell', active: false });
  await withServer(store, async (base) => {
    const r = await fetch(`${base}/api/products/JKT-RAIN-2L/reviews`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ customerRef: 'C-100245', rating: 3 }),
    });
    assert.equal(r.status, 409);
  });
});

test('product.updated hides reviews when a product is withdrawn and shows them when it returns', async () => {
  const store = memoryStore();
  await store.upsertReview({ sku: 'STV-CAN-MINI', customerRef: 'C-100245', rating: 5, hidden: false });
  const base = { sku: 'STV-CAN-MINI', name: 'Canister Mini Stove', priceCents: 5495, updatedAt: '2026-03-02T10:00:00Z' };

  assert.equal(await applyProductUpdated(store, { ...base, active: false }), 1);
  assert.deepEqual(await store.ratings('STV-CAN-MINI'), []);
  assert.equal(await applyProductUpdated(store, { ...base, active: false }), 0, 'no change, nothing to do');
  assert.equal(await applyProductUpdated(store, { ...base, active: true }), 1);
  assert.deepEqual(await store.ratings('STV-CAN-MINI'), [5]);
});
