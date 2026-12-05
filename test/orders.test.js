var assert = require('assert');
var orders = require('../lib/orders');

function order(id, date, customer, status, coupon) {
  return {
    id: id,
    date: date,
    customer: customer,
    status: status,
    coupon: coupon || '',
    items: []
  };
}

var db = {
  orders: [
    order(1, '31/12/2024', 'Asha Stores', 'completed', 'NEWYEAR'),
    order(2, '01/01/2025', 'Bharat Mart', 'pending'),
    order(3, '15/02/2025', 'Asha Stores', 'cancelled'),
    order(4, '15/02/2025', 'Cedar Shop', 'completed'),
    order(5, '2025-03-01', 'Delta Shop', 'completed')
  ]
};

assert.deepStrictEqual(orders.list(db, {}).map(function (o) { return o.id; }), [5, 4, 3, 2, 1]);
assert.deepStrictEqual(orders.list(db, { from: '2025-01-01', to: '2025-02-15' }).map(function (o) { return o.id; }), [4, 3, 2]);
assert.deepStrictEqual(orders.list(db, { status: 'completed' }).map(function (o) { return o.id; }), [5, 4, 1]);
assert.deepStrictEqual(orders.list(db, { search: '  ASHA ' }).map(function (o) { return o.id; }), [3, 1]);
assert.deepStrictEqual(orders.list(db, { search: 'newyear', status: 'completed', from: '2024-12-31', to: '2024-12-31' }).map(function (o) { return o.id; }), [1]);
assert.deepStrictEqual(orders.list(db, { status: 'all', search: '999' }), []);

process.stdout.write('Order history tests passed (6 cases).\n');
