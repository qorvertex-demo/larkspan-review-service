import express from 'express';
import { summarize, validateReview } from '../lib/rating.js';

export function reviewsRouter(store) {
  const router = express.Router();

  // Reviews and the rating summary for one product, newest first.
  router.get('/api/products/:sku/reviews', async (req, res, next) => {
    try {
      const { sku } = req.params;
      const limit = Math.min(Number.parseInt(req.query.limit, 10) || 20, 100);
      const [reviews, ratings, product] = await Promise.all([
        store.visibleReviews(sku, limit),
        store.ratings(sku),
        store.product(sku),
      ]);
      res.json({
        sku,
        productName: product?.name ?? null,
        summary: summarize(ratings),
        reviews: reviews.map(({ customerRef, rating, title, body, createdAt }) => ({
          customerRef, rating, title, body, createdAt,
        })),
      });
    } catch (err) {
      next(err);
    }
  });

  // Create or replace the signed-in customer's review of a product.
  router.post('/api/products/:sku/reviews', express.json(), async (req, res, next) => {
    try {
      const { sku } = req.params;
      const problems = validateReview(req.body ?? {});
      if (problems.length) {
        return res.status(400).json({ error: 'invalid review', fields: problems });
      }
      const product = await store.product(sku);
      if (product && !product.active) {
        return res.status(409).json({ error: 'this product is no longer sold' });
      }
      const { customerRef, rating, title, body } = req.body;
      const saved = await store.upsertReview({ sku, customerRef, rating, title, body, hidden: false });
      return res.status(201).json({ sku, customerRef: saved.customerRef, rating: saved.rating });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
