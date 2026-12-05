# ShopLedger onboarding notes

## What the app does

- **I am sure** ShopLedger is a browser based point of sale app for a small shop: it shows products and stock, builds a cart, and records orders.
- **I am sure** It supports customer credit accounts called Khata, payment settlements, coupons, and GST reports.
- **I am sure** Orders and related shop data are stored in a local JSON file, and the app can render a printable invoice for an order.
- **I suspect** It is intended for a single shop or a small, trusted environment; the code does not show user accounts or access controls for most operations.

## Module map

- **I am sure** [`server.js`](server.js) creates the Express app, serves `public/`, mounts the four API routers, and serves printable invoice HTML.
- **I am sure** [`config.js`](config.js) holds the port, shop details, GST rates by HSN, inventory defaults, and coupon rules.
- **I am sure** [`routes/`](routes/orders.js) contains `products.js`, `orders.js`, `customers.js`, and `reports.js`, which expose product, order, Khata, pricing preview, report, and export endpoints.
- **I am sure** [`lib/`](lib/pricing.js) contains `pricing.js`, `tax.js`, `coupons.js`, `inventory.js`, `orders.js`, `ledger.js`, `store.js`, `reports.js`, `invoice.js`, and `dates.js` for calculations, business operations, and persistence.
- **I am sure** [`public/`](public/index.html) contains the browser UI: `index.html`, `js/app.js`, and `css/style.css`.
- **I am sure** [`data/db.json`](data/db.json) is the current data file, containing products, customers, orders, settlements, ID counters, and an audit log.

## What happens when an order is placed

1. **I am sure** In `public/js/app.js`, the Place Order handler gathers cart items, coupon, customer, payment mode, and status, then sends them to `POST /api/orders`.
2. **I am sure** `server.js` mounts `routes/orders.js` at `/api`, where the `router.post('/orders', ...)` handler reads the JSON database with `store.read()`.
3. **I am sure** The handler resolves each product with `inventory.find`, builds order lines from the database’s product details, then calls `inventory.check` to check availability. It parses quantities with `parseInt`; invalid or less than one quantities become 1.
4. **I am sure** It calculates the pre discount subtotal with `pricing.subtotal`, normalizes and validates any coupon with `coupons.normalizeCode` and `coupons.validate`, then calls `pricing.computeTotals`.
5. **I am sure** For Khata payments, it looks up the customer and calls `ledger.chargeOrderToKhata` with the computed total; a missing account or exceeded credit limit returns an error. For accepted orders it calls `inventory.reserve`, then `orders.add` to append the order and increment `nextOrderId`.
6. **I am sure** The route calls `store.appendAudit` and `store.write`; `store.write` serializes the changed database back to `data/db.json`. The response contains the saved order.
7. **I am sure** The UI then offers an invoice link. `server.js` handles `GET /orders/:id/invoice`, fetches the order with `orders.get`, and passes it to `invoice.render`.

## Checkout calculations versus invoice

- **I am sure** Checkout `pricing.subtotal` adds `price × quantity` for each item and rounds to two decimals. `coupons.calculateDiscount` calculates a percent discount from that subtotal, capped by `maxDiscount`, or a flat discount capped at the subtotal; coupon validation also checks active status and minimum subtotal.
- **I am sure** `pricing.computeTotals` spreads the cart discount proportionally across lines, rounds each line’s discount and taxable amount, applies that line’s GST rate, and rounds each line’s tax. `tax.getRateForItem` uses an explicit `gstRate` if present, otherwise the HSN slab from `config.tax.hsnSlabs`, otherwise the 18% default. `tax.splitCgstSgst` splits the resulting total tax in half, with rounding.
- **I am sure** Checkout’s total is `subtotal − discount + tax` (expressed as taxable value plus tax). The order route saves only `subtotal`, `discount`, `tax`, and `total` with the item details; it does not save the computed per line tax figures or GST rate.
- **I am sure** `invoice.computeInvoiceFigures` recalculates from the saved item lines. It uses `it.gstRate` if present, otherwise `config.tax.defaultRate`; order placement saves HSN but not `gstRate`, so newly placed orders use the 18% fallback in invoice calculations instead of the HSN slabs.
- **I am sure** Invoice tax is calculated on each full line amount before coupon discount. Its percent discount is calculated on `subtotal + tax` and is not capped by `maxDiscount`; its flat discount uses the configured value directly. It does not reproduce checkout’s coupon validation or proportional line discount.
- **I am sure** `invoice.render` displays its recalculated numbers and adds a reconciliation notice when the invoice total differs from the stored order total by at least one paisa. `lib/reports.js` also compares invoice figures with stored order figures in `getGstReconciliation`.

## Risks and outdated areas

- **I am sure** `package.json` declares Express `^4.17.1` and body-parser `^1.19.0`; **I suspect** these are outdated dependency versions and should be checked against the team’s supported runtime and security policy.
- **I am sure** `lib/store.js` reads and writes the whole JSON file synchronously, and `write` does not use an atomic replacement. **I suspect** simultaneous requests or a process interruption during a write could lose or corrupt updates.
- **I am sure** `config.js` contains a hardcoded admin key, and the shown admin export route compares it directly with a query parameter. The other routes shown have no authentication checks.
- **I am sure** `inventory.check` rejects a purchase when requested quantity is greater than or equal to sellable stock, so it prevents selling the last available unit. It checks each line independently, so duplicate lines for one product can also evade the combined quantity check.
- **I am sure** `inventory.release` looks up products by `items[i].productId`, while order lines created in `routes/orders.js` use `id`; cancellation therefore appears not to restore inventory reservations as intended.
- **I am sure** `routes/orders.js` accepts arbitrary `paymentMode` and `status` values, and defaults invalid quantities to one rather than rejecting them. `routes/customers.js` passes the settlement amount from the request directly into `ledger.recordSettlement`.
- **I am sure** UI code builds HTML strings from values such as product names and server responses in `public/js/app.js`; **I suspect** untrusted or malformed data could become an HTML injection risk. `lib/invoice.js` escapes common text fields, but that does not address the UI’s separate HTML construction.
- **I am sure** checkout and invoice calculations duplicate business logic and currently disagree on tax slabs and coupon discounts. This can make printed invoices differ from saved order totals; the existing reconciliation functions expose that discrepancy.

## Architecture diagram

**I am sure** the diagram is a hand written 1200×800 SVG with a 12px minimum text size and highlights `lib/invoice.js`: [`docs/architecture.svg`](docs/architecture.svg).

**I am sure** the source inspection used directory listings and `rg` searches to verify files and exported functions before the diagram was drawn. No npm command or server start was used. **I could not verify the working tree with Git** because this workspace directory is not a Git repository.

## Questions for the team

1. Should printed invoices match the checkout totals exactly, and which calculation should be the source of truth?
2. Is this app expected to run for multiple users or on a network, and what authentication and storage guarantees are required?
3. Should cancellation restore physical stock, reserved stock, or both—and should orders be allowed to sell the last available unit?
