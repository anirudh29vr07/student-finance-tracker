const test = require('node:test');
const assert = require('node:assert/strict');
const { detectSubscriptions, getMonthlySubscriptionCost } = require('../subscriptions.js');

test('detects Netflix in multiple months when its amount is within ten percent', () => {
  const results = detectSubscriptions([
    { Date: '2026-01-05', Description: 'Netflix', Amount: '-15.00' },
    { Date: '2026-02-05', Description: ' Netflix ', Amount: '-16.00' },
    { Date: '2026-03-05', Description: 'NETFLIX', Amount: '-14.50' }
  ]);
  assert.equal(results.length, 1);
  assert.equal(results[0].merchant, 'Netflix');
  assert.equal(results[0].months, 3);
  assert.ok(Math.abs(results[0].monthlyCost - 15.1666666667) < 0.0001);
});

test('does not flag a one-off purchase as a subscription', () => {
  const results = detectSubscriptions([
    { Date: '2026-01-10', Description: 'Headphones', Amount: '-89.99' }
  ]);
  assert.deepEqual(results, []);
});

test('does not flag a merchant with amounts outside the ten percent range', () => {
  assert.deepEqual(detectSubscriptions([
    { Date: '2026-01-05', Description: 'Video service', Amount: '-10' },
    { Date: '2026-02-05', Description: 'Video service', Amount: '-15' }
  ]), []);
});

test('does not list monthly rent as a subscription', () => {
  assert.deepEqual(detectSubscriptions([
    { Date: '2026-01-01', Description: 'Rent payment', Category: 'Rent', Amount: '-500' },
    { Date: '2026-02-01', Description: 'Rent payment', Category: 'Rent', Amount: '-500' }
  ]), []);
});

test('totals detected monthly subscription costs', () => {
  assert.equal(getMonthlySubscriptionCost([{ monthlyCost: 12.5 }, { monthlyCost: 8 }]), 20.5);
});
