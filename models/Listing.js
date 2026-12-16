const mongoose = require('mongoose');

// Allowed values, written once so the schema and the README stay consistent.
const CATEGORIES = ['Electronics', 'Office', 'Home', 'Accessories'];
const STATUSES = ['open', 'pending', 'closed'];

const listingSchema = new mongoose.Schema(
  {
    // Kept as TEXT (not a number) because the data dictionary says to preserve it as text.
    listing_id: {
      type: String,
      required: [true, 'listing_id is required'],
      trim: true,
      unique: true, // enforced by MongoDB only when connected to a real database
      match: [/^LISTING-\d{4}$/, 'listing_id must look like LISTING-0001'],
    },
    provider: {
      type: String,
      required: [true, 'provider is required'],
      trim: true,
      minlength: [1, 'provider cannot be empty'],
    },
    category: {
      type: String,
      required: [true, 'category is required'],
      enum: { values: CATEGORIES, message: 'category must be one of: ' + CATEGORIES.join(', ') },
    },
    price: {
      type: Number,
      required: [true, 'price is required'],
      min: [0, 'price cannot be negative'],
    },
    status: {
      type: String,
      required: [true, 'status is required'],
      enum: { values: STATUSES, message: 'status must be one of: ' + STATUSES.join(', ') },
    },
  },
  { collection: 'listings' }
);

module.exports = mongoose.model('Listing', listingSchema);
module.exports.CATEGORIES = CATEGORIES;
module.exports.STATUSES = STATUSES;
