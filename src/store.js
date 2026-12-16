const fs = require('fs');
const path = require('path');

const csvPath = path.join(__dirname, '..', 'data', 'practice-data.csv');
const store = new Map(); // key = listing_id, value = listing object

function load() {
  store.clear();
  const lines = fs.readFileSync(csvPath, 'utf8').split(/\r?\n/).filter((l) => l.trim() !== '');
  const headers = lines[0].split(',').map((h) => h.trim());
  lines.slice(1).forEach((line) => {
    const cells = line.split(',');
    const row = {};
    headers.forEach((h, i) => (row[h] = cells[i] === undefined ? '' : cells[i].trim()));
    row.price = Number(row.price); // price is a number in the schema
    store.set(row.listing_id, row);
  });
}

load();
module.exports = { store, load };
