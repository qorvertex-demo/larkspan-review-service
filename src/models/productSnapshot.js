import mongoose from 'mongoose';

// The last product.updated seen per SKU, so reviews can show the current name
// without asking catalog-service on every page view.
const productSnapshotSchema = new mongoose.Schema({
  _id: { type: String }, // the SKU
  name: { type: String, required: true },
  active: { type: Boolean, required: true },
  priceCents: { type: Number },
  updatedAt: { type: Date, required: true },
});

export const ProductSnapshot = mongoose.model('ProductSnapshot', productSnapshotSchema, 'product_snapshots');
