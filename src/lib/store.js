import { Review } from '../models/review.js';
import { ProductSnapshot } from '../models/productSnapshot.js';

/** The persistence the routes and the consumer use, backed by Mongoose. */
export const mongoStore = {
  async visibleReviews(sku, limit) {
    return Review.find({ sku, hidden: false }).sort({ createdAt: -1 }).limit(limit).lean();
  },

  async ratings(sku) {
    const rows = await Review.find({ sku, hidden: false }, { rating: 1, _id: 0 }).lean();
    return rows.map((r) => r.rating);
  },

  async upsertReview(review) {
    return Review.findOneAndUpdate(
      { sku: review.sku, customerRef: review.customerRef },
      { $set: review },
      { upsert: true, new: true, runValidators: true },
    ).lean();
  },

  async product(sku) {
    return ProductSnapshot.findById(sku).lean();
  },

  async saveProduct(snapshot) {
    await ProductSnapshot.updateOne({ _id: snapshot.sku }, {
      $set: { name: snapshot.name, active: snapshot.active, priceCents: snapshot.priceCents, updatedAt: snapshot.updatedAt },
    }, { upsert: true });
  },

  async setHidden(sku, hidden) {
    const res = await Review.updateMany({ sku }, { $set: { hidden } });
    return res.modifiedCount;
  },
};
