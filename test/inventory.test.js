var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

test('inventory.check accepts qty 1 when sellable stock is 1', function () {
  var products = [{ id: 1, name: 'Tea', stock: 1, reserved: 0 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check rejects qty 2 but accepts qty 0 against sellable stock 1', function () {
  var products = [{ id: 1, name: 'Tea', stock: 1, reserved: 0 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 2 }]), {
    ok: false,
    msg: 'Tea is out of stock (1 sellable available)'
  });
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 0 }]), { ok: true });
});

test('inventory.check accepts the one sellable unit when stock 4 has 3 reserved', function () {
  var products = [{ id: 1, name: 'Tea', stock: 4, reserved: 3 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('cancelling a reserved pending order restores its stock and leaves reserved units unchanged', function () {
  var db = {
    nextOrderId: 1001,
    products: [{ id: 1, sku: 'TEA-1', name: 'Tea', hsn: '0902', price: 12, stock: 5, reserved: 2 }],
    orders: [],
    customers: [],
    settlements: [],
    auditLog: []
  };
  var items = [{ id: 1, sku: 'TEA-1', name: 'Tea', hsn: '0902', price: 12, qty: 2 }];
  var before = { stock: db.products[0].stock, reserved: db.products[0].reserved };

  inventory.reserve(db.products, items);
  var afterReserve = { stock: db.products[0].stock, reserved: db.products[0].reserved };
  var order = orders.add(db, { status: 'pending', items: items });
  var result = orders.cancel(db, order.id, 'test cancellation');
  var afterCancel = { stock: db.products[0].stock, reserved: db.products[0].reserved };

  assert.equal(result.ok, true);
  assert.deepEqual({ before: before, afterReserve: afterReserve, afterCancel: afterCancel }, {
    before: { stock: 5, reserved: 2 },
    afterReserve: { stock: 3, reserved: 2 },
    afterCancel: { stock: 5, reserved: 2 }
  });
});

test('remaining sellable quantity can be sold and cancellation restores it exactly once', function () {
  var products = [{ id: 1, name: 'Tea', stock: 4, reserved: 3 }];
  var db = {
    nextOrderId: 1001,
    products: [{ id: 1, sku: 'TEA-1', name: 'Tea', hsn: '0902', price: 12, stock: 6, reserved: 2 }],
    orders: [],
    customers: [],
    settlements: [],
    auditLog: []
  };
  var available = [{ id: 1, sku: 'TEA-1', name: 'Tea', hsn: '0902', price: 12, qty: 1 }];
  var items = [{ id: 1, sku: 'TEA-1', name: 'Tea', hsn: '0902', price: 12, qty: 2 }];
  var before = { stock: db.products[0].stock, reserved: db.products[0].reserved };

  assert.deepEqual(inventory.check(products, available), { ok: true });
  assert.equal(inventory.check(products, [{ id: 1, qty: 2 }]).ok, false);

  inventory.reserve(db.products, items);
  var afterReserve = { stock: db.products[0].stock, reserved: db.products[0].reserved };
  var order = orders.add(db, { status: 'pending', items: items });
  assert.equal(orders.cancel(db, order.id, 'test cancellation').ok, true);
  var afterCancel = { stock: db.products[0].stock, reserved: db.products[0].reserved };
  assert.equal(orders.cancel(db, order.id, 'repeat cancellation').ok, false);

  assert.deepEqual({ before: before, afterReserve: afterReserve, afterCancel: afterCancel }, {
    before: { stock: 6, reserved: 2 },
    afterReserve: { stock: 4, reserved: 2 },
    afterCancel: { stock: 6, reserved: 2 }
  });
});
