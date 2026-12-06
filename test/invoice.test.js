const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

const cases = [
  {
    name: 'CURRENT BEHAVIOUR: order #1001 mixed 5% and 12% slabs without a coupon',
    order: { id: 1001, coupon: '', items: [
      { name: 'Rice', sku: 'RICE', hsn: '1006', price: 100, qty: 10, gstRate: 5 },
      { name: 'Ghee', sku: 'GHEE', hsn: '0405', price: 100, qty: 5, gstRate: 12 }
    ] },
    invoiceExpected: { subtotal: 1500, discount: 0, tax: 110, cgst: 55, sgst: 55, total: 1610 },
    pricingExpected: { subtotal: 1500, discount: 0, taxable: 1500, tax: 110, cgst: 55, sgst: 55, total: 1610 }
  },
  {
    name: 'CURRENT BEHAVIOUR: order #1002 SAVE10 coupon',
    order: { id: 1002, coupon: 'SAVE10', items: [
      { name: 'Rice', sku: 'RICE', hsn: '1006', price: 640, qty: 1, gstRate: 5 },
      { name: 'Sunflower Oil', sku: 'OIL', hsn: '1512', price: 190, qty: 2, gstRate: 5 }
    ] },
    invoiceExpected: { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9 },
    pricingExpected: { subtotal: 1020, discount: 102, taxable: 918, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9 }
  },
  {
    name: 'CURRENT BEHAVIOUR: order #1004 SAVE10 reaches its ₹150 cap on ₹2,240',
    order: { id: 1004, coupon: 'SAVE10', items: [
      { name: 'Groundnut Oil', sku: 'OIL', hsn: '1508', price: 1120, qty: 2, gstRate: 5 }
    ] },
    invoiceExpected: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 },
    pricingExpected: { subtotal: 2240, discount: 150, taxable: 2090, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 }
  },
  {
    name: 'CURRENT BEHAVIOUR: order #1008 all items at 18% without a coupon',
    order: { id: 1008, coupon: '', items: [
      { name: 'Tea', sku: 'TEA', hsn: '0902', price: 140, qty: 1, gstRate: 18 },
      { name: 'Syrup', sku: 'SYRUP', hsn: '2106', price: 180, qty: 2, gstRate: 18 }
    ] },
    invoiceExpected: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 },
    pricingExpected: { subtotal: 500, discount: 0, taxable: 500, tax: 90, cgst: 45, sgst: 45, total: 590 }
  }
];

for (const entry of cases) {
  test(entry.name, () => {
    const invoiceFigures = invoice.computeInvoiceFigures(entry.order);
    const pricingTotals = pricing.computeTotals(entry.order.items, entry.order.coupon, { disableAutomaticDiscount: true });
    for (const key of Object.keys(entry.invoiceExpected)) {
      assert.equal(invoiceFigures[key], entry.invoiceExpected[key], `invoice ${key}`);
    }
    for (const key of Object.keys(entry.pricingExpected)) {
      assert.equal(pricingTotals[key], entry.pricingExpected[key], `pricing ${key}`);
    }
  });
}

test('Invoice matches checkout for order #1004 including capped coupon and post-discount GST', () => {
  const entry = cases[2];
  const invoiceFigures = invoice.computeInvoiceFigures(entry.order);
  const pricingTotals = pricing.computeTotals(entry.order.items, entry.order.coupon, { disableAutomaticDiscount: true });

  assert.deepEqual({
    subtotal: invoiceFigures.subtotal,
    discount: invoiceFigures.discount,
    tax: invoiceFigures.tax,
    cgst: invoiceFigures.cgst,
    sgst: invoiceFigures.sgst,
    total: invoiceFigures.total
  }, {
    subtotal: pricingTotals.subtotal,
    discount: pricingTotals.discount,
    tax: pricingTotals.tax,
    cgst: pricingTotals.cgst,
    sgst: pricingTotals.sgst,
    total: pricingTotals.total
  });
  assert.equal(invoiceFigures.rows[0].gstPercent, 5);
  assert.equal(invoiceFigures.rows[0].lineTax, 104.5);
});
