// src/app.js
// The Express app: routes, input checks and access controls for the listings API.

const express = require('express');
const Listing = require('../models/Listing');
const { store } = require('./store');
const { requireRole } = require('./middleware/auth');

const app = express();
app.use(express.json()); // lets us read JSON request bodies

const FIELDS = ['listing_id', 'provider', 'category', 'price', 'status'];

// Check a listing object against the schema from Task 1. Returns a list of error messages.
async function validateListing(data) {
  const doc = new Listing(data);
  try {
    await doc.validate();
    const clean = doc.toObject();
    delete clean._id;
    return { errors: [], clean };
  } catch (err) {
    return { errors: Object.values(err.errors).map((e) => e.message), clean: null };
  }
}

// Reject fields we do not know about (extra input check).
function unknownFields(body) {
  return Object.keys(body).filter((k) => !FIELDS.includes(k));
}

// ---------- Routes ----------

// Health check: no key needed.
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// List listings. Optional filters: ?category= &status= &provider= &minPrice= &maxPrice=
app.get('/api/listings', requireRole('reader'), (req, res) => {
  const { category, status, provider, minPrice, maxPrice } = req.query;
  const problems = [];

  if (category && !Listing.CATEGORIES.includes(category)) problems.push('category must be one of: ' + Listing.CATEGORIES.join(', '));
  if (status && !Listing.STATUSES.includes(status)) problems.push('status must be one of: ' + Listing.STATUSES.join(', '));
  if (minPrice !== undefined && Number.isNaN(Number(minPrice))) problems.push('minPrice must be a number');
  if (maxPrice !== undefined && Number.isNaN(Number(maxPrice))) problems.push('maxPrice must be a number');
  if (problems.length) return res.status(400).json({ errors: problems });

  let results = [...store.values()];
  if (category) results = results.filter((l) => l.category === category);
  if (status) results = results.filter((l) => l.status === status);
  if (provider) results = results.filter((l) => l.provider === provider);
  if (minPrice !== undefined) results = results.filter((l) => l.price >= Number(minPrice));
  if (maxPrice !== undefined) results = results.filter((l) => l.price <= Number(maxPrice));

  res.json({ count: results.length, listings: results });
});

// Get one listing by id.
app.get('/api/listings/:id', requireRole('reader'), (req, res) => {
  const listing = store.get(req.params.id);
  if (!listing) return res.status(404).json({ error: 'Listing not found' });
  res.json(listing);
});

// Create a listing (admin only).
app.post('/api/listings', requireRole('admin'), async (req, res) => {
  const body = req.body || {};
  const extra = unknownFields(body);
  if (extra.length) return res.status(400).json({ errors: ['unknown field(s): ' + extra.join(', ')] });

  const { errors, clean } = await validateListing(body);
  if (errors.length) return res.status(400).json({ errors });
  if (store.has(clean.listing_id)) return res.status(409).json({ error: 'listing_id already exists' });

  store.set(clean.listing_id, clean);
  res.status(201).json(clean);
});

// Update a listing (admin only). The listing_id cannot be changed.
app.put('/api/listings/:id', requireRole('admin'), async (req, res) => {
  const existing = store.get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Listing not found' });

  const body = req.body || {};
  const extra = unknownFields(body);
  if (extra.length) return res.status(400).json({ errors: ['unknown field(s): ' + extra.join(', ')] });
  if (body.listing_id !== undefined && body.listing_id !== existing.listing_id) {
    return res.status(400).json({ errors: ['listing_id cannot be changed'] });
  }

  const { errors, clean } = await validateListing({ ...existing, ...body });
  if (errors.length) return res.status(400).json({ errors });

  store.set(clean.listing_id, clean);
  res.json(clean);
});

// Delete a listing (admin only).
app.delete('/api/listings/:id', requireRole('admin'), (req, res) => {
  if (!store.delete(req.params.id)) return res.status(404).json({ error: 'Listing not found' });
  res.json({ deleted: req.params.id });
});

// ---------- Error handling ----------

// Unknown route
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// Bad JSON in the request body, or any other error
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ errors: ['request body is not valid JSON'] });
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

module.exports = app;
