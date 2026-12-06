# Automatic 5% Discount Test Results

## Scope

These checks validate the automatic 5% discount rule, interactions with coupons, tax calculation, and invoice consistency. The rule applies when the post-coupon amount before GST is greater than ₹1,000, with coupon and automatic discounts together capped at 20% of the original subtotal.

## Test cases and results

| # | Test case | Expected result | Result |
|---|---|---|---|
| 1 | ₹1,000 order with no coupon | Threshold is strict; no automatic discount, total ₹1,050 at 5% GST | PASS |
| 2 | ₹1,200 order with no coupon | ₹60 automatic discount; GST ₹57 after discount; total ₹1,197 | PASS |
| 3 | ₹2,240 order with `SAVE10` | Coupon discount ₹150; automatic discount ₹104.50; combined discount ₹254.50 (within cap); tax ₹99.28; total ₹2,084.78 | PASS |
| 4 | ₹1,100 order with `SAVE10` | Post-coupon amount is at/below ₹1,000; no automatic discount | PASS |
| 5 | Checkout and invoice calculations for ₹1,200 order | Discount, tax, and total match | PASS |

The runner also reported 19 other existing tests as passing, covering inventory, orders, invoice calculations, order history, dates, and customer ledger settlements.

## Execution record

Run from the repository root on 2026-12-06:

- `node --test test/*.test.js` — **PASS**, 24 tests, 0 failures.
- `npm.cmd test` — **PASS**, configured order history suite (6 cases).
- `npm test` — PowerShell could not run the unsigned `npm.ps1` shim due to the local execution policy. The equivalent `npm.cmd test` completed successfully.

## Notes

This record documents validation of the current implementation. No before-change run was performed in this validation pass; the pre-change claims in `docs/automatic-discount-qa.md` are a separate historical record.
