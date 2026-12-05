const { test } = require('node:test');
const assert = require('node:assert/strict');

const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function makeCustomerDb() {
  return {
    customers: [{
      id: 7,
      name: 'Meera',
      openingBalance: 0,
      totalBilled: 2432.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 1
  };
}

test('CURRENT BEHAVIOUR: orders.list sorts mixed DD/MM/YYYY dates newest first', function () {
  const db = { orders: [
    { id: 1, date: '15/03/2022' },
    { id: 2, date: '30/01/2022' },
    { id: 3, date: '28/12/2021' }
  ] };

  assert.deepEqual(orders.list(db).map((order) => order.id), [1, 2, 3]);
});

test('CURRENT BEHAVIOUR: orders.list applies YYYY-MM-DD date picker bounds inclusively', function () {
  const db = { orders: [
    { id: 1, date: '15/03/2022' },
    { id: 2, date: '30/01/2022' },
    { id: 3, date: '28/12/2021' }
  ] };

  assert.deepEqual(orders.list(db, { from: '2022-01-01', to: '2022-02-28' }).map((order) => order.id), [2]);
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey converts ISO dates and preserves other strings', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '15/03/2022');
  assert.equal(dates.normalizeDateKey('2022-3-5'), '5/3/2022');
  assert.equal(dates.normalizeDateKey(''), '');
  assert.equal(dates.normalizeDateKey('not-a-date'), 'date/a/not');
});

test('CURRENT BEHAVIOUR: numeric settlement updates Meera balance to 732.01', function () {
  const db = makeCustomerDb();
  const result = ledger.recordSettlement(db, 7, 500, 'cash', 'payment');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: string settlement is converted to a number', function () {
  const db = makeCustomerDb();
  const result = ledger.recordSettlement(db, 7, '500', 'cash', 'payment');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero and negative settlements are rejected', function () {
  for (const amount of [0, -500]) {
    const db = makeCustomerDb();
    const result = ledger.recordSettlement(db, 7, amount, 'cash', 'payment');

    assert.equal(result.ok, false);
    assert.equal(result.error, 'Settlement amount must be greater than zero');
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.settlements.length, 0);
  }
});

test('CURRENT BEHAVIOUR: non-numeric settlement is rejected without changing the ledger', function () {
  const db = makeCustomerDb();
  const result = ledger.recordSettlement(db, 7, 'not-a-number', 'cash', 'payment');

  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be greater than zero');
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('settlement fix: JSON string amounts are numeric and invalid amounts are rejected', function () {
  const db = makeCustomerDb();
  const result = ledger.recordSettlement(db, 7, '500', 'cash', 'payment');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);

  for (const amount of [0, -500, 'not-a-number']) {
    const invalidDb = makeCustomerDb();
    const invalidResult = ledger.recordSettlement(invalidDb, 7, amount, 'cash', 'payment');

    assert.equal(invalidResult.ok, false);
    assert.equal(invalidDb.customers[0].totalSettled, 1200);
    assert.equal(invalidDb.customers[0].balance, 1232.01);
    assert.equal(invalidDb.settlements.length, 0);
  }
});
