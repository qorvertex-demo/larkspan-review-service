import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, index: true },
    customerRef: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, maxlength: 120 },
    body: { type: String, maxlength: 4000 },
    // Hidden when the product is withdrawn; kept, since it may come back.
    hidden: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// One review per customer per product; a second one edits the first.
reviewSchema.index({ sku: 1, customerRef: 1 }, { unique: true });

export const Review = mongoose.model('Review', reviewSchema, 'reviews');
