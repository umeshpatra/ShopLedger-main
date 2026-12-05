# Findings: order history and Khata settlements

## Order history

The order history behavior is implemented in `lib/orders.js` (`exports.list`). It currently compares `o.date` as a string when sorting and applying the `from`/`to` filters. Stored dates are in `DD/MM/YYYY` form, while the browser date inputs submit `YYYY-MM-DD`.

- **Newest-first sort is not chronological.** Lexicographic comparison of `DD/MM/YYYY` puts the day before the month and year. For example, `02/01/2022` compares after `28/12/2021` as a string even though it is earlier. The current comparator also returns `-1` for equal dates, so it does not define a consistent tie order.
- **Date range filtering is not reliable.** `normalizeDateKey` converts the browser value into `DD/MM/YYYY`, then the list function compares those values lexicographically. This can include or exclude the wrong dates, especially across month and year boundaries. The endpoints appear intended to be inclusive (`>= from`, `<= to`), which should be preserved.

### Suggested fix

Add a date parser/key helper in `lib/dates.js` that recognizes both `DD/MM/YYYY` and `YYYY-MM-DD`, validates the calendar date, and returns a chronological sortable value (for example, `YYYYMMDD` or a UTC day number). Use that value consistently in `orders.list` for the range checks and sort. Keep the from/to comparisons inclusive. For equal order dates, use a deterministic secondary key such as descending order ID. Decide explicitly how malformed stored dates should be handled (for example, omit them from date-filtered results and place them after valid dates when unfiltered) rather than comparing malformed strings.

## Khata settlement

The settlement request originates in `public/js/app.js`, where the HTML number input's `.value` is sent as a string. In `routes/customers.js`, `body.amount` is passed directly to `ledger.recordSettlement`. That function in `lib/ledger.js` validates with `amount <= 0` (which coerces strings but lets nonnumeric strings through because comparisons with `NaN` are false), then adds the original value to `c.totalSettled` without conversion. It only converts the amount when storing the settlement record.

This means a numeric string can concatenate with an existing numeric total. For Meera, the current stored ledger values are opening balance ₹450, billed ₹1,982.01, and settled ₹1,200, giving a current balance of ₹1,232.01. A ₹500 settlement should produce `totalSettled = 1700` and balance **₹732.01**. With the current code, `1200 + "500"` becomes the string `"1200500"`, corrupting the settled total and calculated balance. Invalid strings such as `"abc"` can also pass the current amount check and contaminate ledger arithmetic.

### Suggested fix

At the API/business-logic boundary, convert the submitted amount once to a number and reject it unless it is finite and greater than zero (and, if the app's currency policy requires it, has no more than two decimal places). Use that validated numeric value for both `c.totalSettled` arithmetic and the settlement record, with the existing `round2` helper applied to the updated total and balance. Return the existing 400 error response for invalid input. Keep the existing JSON ledger unchanged until a separate data-repair decision is made; the bug fix should prevent future corruption but will not automatically repair already corrupted records.

## Scope of review

These findings are based on the current source and the checked-in `data/db.json`. No application code or data was changed, and no tests or runtime verification were performed.
