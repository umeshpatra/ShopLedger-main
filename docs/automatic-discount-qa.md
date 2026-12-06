# Automatic 5% Discount Change: QA Record

## Rule implemented

- The threshold is the post-coupon, pre-GST amount (`subtotal - coupon discount`).
- When that amount is greater than ₹1,000, an additional 5% discount is calculated on it.
- Coupon plus automatic discounts cannot exceed 20% of the original pre-GST subtotal.
- Discounts are applied before GST and apportioned across order lines.
- New orders are marked with pricing version 2. Invoices for older orders (without version 2) retain the previous calculation.

## Before change

Existing regression suites were run before modifying pricing logic:

- `node test/orders.test.js`: passed (6 cases).
- `node test/orders-ledger.test.js`: passed (8 cases).
- `node test/invoice.test.js`: passed (5 cases).
- `node test/inventory.test.js`: passed (5 cases).

The new acceptance cases were also run before the implementation. Three passed, and two failed as expected: the no-coupon order above ₹1,000 received no automatic discount, and SAVE10 did not include the extra discount. This confirms the cases detect the requested behavior.

## After change

- `node --test test/*.test.js`: passed (24 tests, 0 failures).
- `node test/orders.test.js`: passed (6 cases).

The added `test/automatic-discount.test.js` covers the strict ₹1,000 boundary, the 5% calculation, coupon interaction and combined-discount ceiling, no auto-discount when the coupon leaves ≤₹1,000, GST after discount, and agreement between invoice and checkout totals. Existing invoice cases also verify legacy orders retain their previous totals.
