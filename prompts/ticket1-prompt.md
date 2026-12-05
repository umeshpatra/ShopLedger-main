My ticket: Invoice total and GST breakdown do not match what the customer was billed.
Characterization-test step ONLY: do not fix anything.

Scope: create only test/invoice.test.js; you may read lib/invoice.js (lib/tax.js only if truly needed); lib/pricing.js, lib/tax.js, lib/coupons.js, config.js. Edit nothing else.
Rules: node:test and node:assert, no new dependencies; in-memory data only, never read or write data/db.json; pin what the code does TODAY, including behaviour that looks wrong, and start those test names with “CURRENT BEHAVIOUR:”.

Build in-memory orders modelled on #1001 (5% and 12% items, no coupon), #1002 (SAVE10), #1004 (SAVE10 on ₹2,240, so the ₹150 cap applies) and #1008 (all 18%, no coupon). For each, call invoice.computeInvoiceFigures AND pricing.computeTotals on the same items and coupon, and assert on the invoice result as it is today. Read lib/invoice.js, lib/pricing.js and config.js first so line items carry the fields the code expects (price, qty, hsn, gstRate).

Run node --test and show the output; every test must pass. Finish with a table: test name | what it pins | looks wrong (yes/no).

After the characterization tests pass, continue with the fix task:

My ticket: Invoice total and GST breakdown do not match what the customer was billed.
Correct behaviour: the invoice shows exactly what checkout billed: per-line HSN GST slab, coupon discount (with its cap) applied before tax, same subtotal, GST and total.
1. Record checksums of data/db.json and package-lock.json (or its absence). Make a temporary copy of this ZIP-extracted project using commands appropriate to my OS. Exclude node_modules. Install dependencies and run the COPY on an available port. Reproduce the bug there; never mutate the original data/db.json.
2. Add a test for the correct behaviour in test/invoice.test.js. Run it and show it failing.
3. Make the smallest fix, only in lib/invoice.js (lib/tax.js only if truly needed). No refactors or new dependencies. Ask if another source file is necessary.
4. Update only characterization tests recording the old behaviour; explain which and why.
5. Run node --test in the workshop folder; all tests must pass. Compare data/db.json and package-lock.json against checksums recorded before this step; keep both unchanged.
6. Review the changes, address findings, and verify the fixed behaviour in the temporary copy. Stop the temporary server when finished.