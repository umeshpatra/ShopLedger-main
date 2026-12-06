const test = require('node:test');
const assert = require('node:assert/strict');
const pricing = require('../lib/pricing');
const invoice = require('../lib/invoice');

function rice(amount) {
  return [{ id: 1, name: 'Rice', hsn: '1006', price: amount, qty: 1 }];
}

test('no automatic discount when post-coupon taxable amount is exactly ₹1,000', () => {
  const totals = pricing.computeTotals(rice(1000), '');
  assert.equal(totals.discount, 0);
  assert.equal(totals.total, 1050);
});

test('adds 5% automatic discount above ₹1,000 and applies GST after discount', () => {
  const totals = pricing.computeTotals(rice(1200), '');
  assert.equal(totals.discount, 60);
  assert.equal(totals.tax, 57);
  assert.equal(totals.total, 1197);
});

test('adds automatic discount after coupon and caps combined discount at 20% of subtotal', () => {
  const totals = pricing.computeTotals(rice(2240), 'SAVE10');
  assert.equal(totals.couponDiscount, 150);
  assert.equal(totals.automaticDiscount, 104.5);
  assert.equal(totals.discount, 254.5);
  assert.equal(totals.taxable, 1985.5);
  assert.equal(totals.tax, 99.28);
  assert.equal(totals.total, 2084.78);
});

test('does not add automatic discount if coupon leaves taxable amount at or below ₹1,000', () => {
  const totals = pricing.computeTotals(rice(1100), 'SAVE10');
  assert.equal(totals.discount, 110);
  assert.equal(totals.total, 1039.5);
});

test('invoice and checkout calculations remain identical with automatic discount', () => {
  const items = rice(1200);
  const totals = pricing.computeTotals(items, '');
  const figures = invoice.computeInvoiceFigures({ id: 1, coupon: '', pricingVersion: 2, items });
  assert.equal(figures.discount, totals.discount);
  assert.equal(figures.tax, totals.tax);
  assert.equal(figures.total, totals.total);
});
