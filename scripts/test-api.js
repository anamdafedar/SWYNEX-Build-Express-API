// scripts/test-api.js
// Starts the API on a spare port, sends real HTTP requests, and records
// expected vs observed results in output/validation-results.csv.


const fs = require('fs');
const path = require('path');
const app = require('../src/app');
const { load } = require('../src/store');

const READER = { 'x-api-key': 'demo-reader-key' };
const ADMIN = { 'x-api-key': 'demo-admin-key' };

const good = { listing_id: 'LISTING-0100', provider: 'Provider A', category: 'Home', price: 50, status: 'open' };

// Each test: what we send, and the HTTP status we expect back.
const tests = [
  { id: 'T01', name: 'Normal input: list all listings (reader key)', method: 'GET', url: '/api/listings', headers: READER, expect: 200 },
  { id: 'T02', name: 'Normal input: get one listing', method: 'GET', url: '/api/listings/LISTING-0001', headers: READER, expect: 200 },
  { id: 'T03', name: 'Normal input: filter by category and status', method: 'GET', url: '/api/listings?category=Home&status=open', headers: READER, expect: 200 },
  { id: 'T04', name: 'Normal input: admin creates a valid listing', method: 'POST', url: '/api/listings', headers: ADMIN, body: good, expect: 201 },
  { id: 'T05', name: 'Missing input: provider and price left out', method: 'POST', url: '/api/listings', headers: ADMIN, body: { listing_id: 'LISTING-0101', category: 'Home', status: 'open' }, expect: 400 },
  { id: 'T06', name: 'Constraint violation: status "sold" is not allowed', method: 'POST', url: '/api/listings', headers: ADMIN, body: { ...good, listing_id: 'LISTING-0102', status: 'sold' }, expect: 400 },
  { id: 'T07', name: 'Constraint violation: negative price', method: 'POST', url: '/api/listings', headers: ADMIN, body: { ...good, listing_id: 'LISTING-0103', price: -5 }, expect: 400 },
  { id: 'T08', name: 'Constraint violation: unknown field', method: 'POST', url: '/api/listings', headers: ADMIN, body: { ...good, listing_id: 'LISTING-0104', colour: 'red' }, expect: 400 },
  { id: 'T09', name: 'Constraint violation: duplicate listing_id', method: 'POST', url: '/api/listings', headers: ADMIN, body: good, expect: 409 },
  { id: 'T10', name: 'Constraint violation: invalid filter value', method: 'GET', url: '/api/listings?category=Food', headers: READER, expect: 400 },
  { id: 'T11', name: 'Access control: no API key', method: 'GET', url: '/api/listings', headers: {}, expect: 401 },
  { id: 'T12', name: 'Access control: reader key cannot create', method: 'POST', url: '/api/listings', headers: READER, body: { ...good, listing_id: 'LISTING-0105' }, expect: 403 },
  { id: 'T13', name: 'Access control: reader key cannot delete', method: 'DELETE', url: '/api/listings/LISTING-0001', headers: READER, expect: 403 },
  { id: 'T14', name: 'Not found: unknown listing id', method: 'GET', url: '/api/listings/LISTING-9999', headers: READER, expect: 404 },
  { id: 'T15', name: 'Normal input: admin updates price', method: 'PUT', url: '/api/listings/LISTING-0100', headers: ADMIN, body: { price: 60 }, expect: 200 },
  { id: 'T16', name: 'Normal input: admin deletes a listing', method: 'DELETE', url: '/api/listings/LISTING-0100', headers: ADMIN, expect: 200 },
];

const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';

async function main() {
  load(); // start from the original CSV data
  const server = app.listen(0);
  const base = `http://localhost:${server.address().port}`;
  const csv = ['test_id,test_case,expected,observed,pass_fail,evidence'];
  let passed = 0;

  for (const t of tests) {
    const res = await fetch(base + t.url, {
      method: t.method,
      headers: { 'Content-Type': 'application/json', ...t.headers },
      body: t.body ? JSON.stringify(t.body) : undefined,
    });
    const text = await res.text();
    const result = res.status === t.expect ? 'PASS' : 'FAIL';
    if (result === 'PASS') passed++;
    const shortBody = text.length > 160 ? text.slice(0, 160) + '...' : text;
    const evidence = `${t.method} ${t.url} -> HTTP ${res.status} ${shortBody}`;
    console.log(`${t.id} ${result}  expected ${t.expect}, got ${res.status}  | ${t.name}`);
    csv.push([t.id, q(t.name), q('HTTP ' + t.expect), q('HTTP ' + res.status), result, q(evidence)].join(','));
  }

  fs.mkdirSync(path.join(__dirname, '..', 'output'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'output', 'validation-results.csv'), csv.join('\n') + '\n');
  console.log(`\n${passed} of ${tests.length} tests passed. Results written to output/validation-results.csv`);
  server.close();
  process.exit(passed === tests.length ? 0 : 1);
}

main();
