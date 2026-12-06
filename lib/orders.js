var dates = require('./dates');
var inventory = require('./inventory');
var ledger = require('./ledger');

exports.add = function (db, orderData) {
  var order = {
    id: db.nextOrderId++,
    date: orderData.date || dates.today(),
    customer: orderData.customer || 'Walk-in',
    customerId: orderData.customerId || null,
    paymentMode: orderData.paymentMode || 'cash',
    status: orderData.status || 'completed',
    items: orderData.items || [],
    coupon: orderData.coupon || '',
    pricingVersion: orderData.pricingVersion || 1,
    automaticDiscount: orderData.automaticDiscount || 0,
    subtotal: orderData.subtotal,
    discount: orderData.discount,
    tax: orderData.tax,
    total: orderData.total
  };

  db.orders.push(order);
  return order;
};

exports.get = function (db, id) {
  for (var i = 0; i < db.orders.length; i++) {
    if (db.orders[i].id == id) return db.orders[i];
  }
  return null;
};

// Added Aug 2021 (Rohit): cancel an order and release its inventory
exports.cancel = function (db, id, reason) {
  var order = exports.get(db, id);
  if (!order) return { ok: false, error: 'Order not found' };
  if (order.status === 'cancelled') {
    return { ok: false, error: 'Order #' + order.id + ' is already cancelled' };
  }

  order.status = 'cancelled';
  order.cancelledAt = dates.today();
  order.cancelReason = reason || 'Cancelled by operator';

  // Return committed order quantities to physical stock
  for (var i = 0; i < order.items.length; i++) {
    var product = inventory.find(db.products, order.items[i].id);
    if (product) {
      product.stock = Number(product.stock || 0) + Number(order.items[i].qty || 0);
    }
  }

  // If billed to customer khata, reverse the debit on their credit account
  if (order.paymentMode === 'khata' && order.customerId) {
    ledger.reverseOrderDebit(db, order.customerId, order.total);
  }

  return { ok: true, order: order };
};

function dateSortKey(value) {
  if (!value) return '';
  var parts = String(value).trim().split(/[\/-]/);
  if (parts.length !== 3) return '';

  var day;
  var month;
  var year;
  if (parts[0].length === 4) {
    year = parseInt(parts[0], 10);
    month = parseInt(parts[1], 10);
    day = parseInt(parts[2], 10);
  } else {
    day = parseInt(parts[0], 10);
    month = parseInt(parts[1], 10);
    year = parseInt(parts[2], 10);
  }

  var date = new Date(year, month - 1, day);
  if (!year || !month || !day || date.getFullYear() !== year ||
      date.getMonth() !== month - 1 || date.getDate() !== day) return '';
  return year * 10000 + month * 100 + day;
}

// Lists orders with optional search, status, and date range filters (newest first)
exports.list = function (db, filters) {
  var opts = filters || {};
  var list = db.orders.slice();

  if (opts.status && opts.status !== 'all') {
    list = list.filter(function (o) {
      return (o.status || 'completed') === opts.status;
    });
  }

  if (opts.search) {
    var q = String(opts.search).toLowerCase().trim();
    list = list.filter(function (o) {
      var idMatch = String(o.id).indexOf(q) !== -1;
      var custMatch = String(o.customer || 'Walk-in').toLowerCase().indexOf(q) !== -1;
      var couponMatch = String(o.coupon || '').toLowerCase().indexOf(q) !== -1;
      return idMatch || custMatch || couponMatch;
    });
  }

  if (opts.from) {
    var fromKey = dateSortKey(opts.from);
    list = list.filter(function (o) {
      var orderDate = dateSortKey(o.date);
      return orderDate && orderDate >= fromKey;
    });
  }

  if (opts.to) {
    var toKey = dateSortKey(opts.to);
    list = list.filter(function (o) {
      var orderDate = dateSortKey(o.date);
      return orderDate && orderDate <= toKey;
    });
  }

  // newest first
  return list.sort(function (a, b) {
    var dateA = dateSortKey(a.date);
    var dateB = dateSortKey(b.date);
    if (dateA !== dateB) return dateB - dateA;
    return (Number(b.id) || 0) - (Number(a.id) || 0);
  });
};
