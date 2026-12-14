const test = require('node:test');
const assert = require('node:assert/strict');
const {
  CATEGORY_NAMES,
  CATEGORY_KEYWORDS,
  getMerchantKey,
  categorizeTransaction
} = require('../categories.js');

test('exposes all requested categories', () => {
  assert.deepEqual(CATEGORY_NAMES, [
    'Food', 'Groceries', 'Transport', 'Subscriptions', 'Rent',
    'Shopping', 'Entertainment', 'Income', 'Other'
  ]);
});

test('matches merchant keywords case-insensitively', () => {
  assert.equal(categorizeTransaction({ Description: 'SWIGGY order', Amount: -12 }), 'Food');
  assert.equal(categorizeTransaction({ Description: 'weekly BLINKIT order', Amount: -20 }), 'Groceries');
  assert.equal(categorizeTransaction({ Description: 'college canteen lunch', Amount: -5 }), 'Food');
  assert.equal(CATEGORY_KEYWORDS.Food.includes('zomato'), true);
});

test('uses Income for positive credits and Other for unmatched spending', () => {
  assert.equal(categorizeTransaction({ Description: 'Scholarship deposit', Amount: 500 }), 'Income');
  assert.equal(categorizeTransaction({ Description: 'Unknown merchant', Amount: -17 }), 'Other');
  assert.equal(categorizeTransaction({ Description: 'Unknown merchant', Credit: '40' }), 'Income');
});

test('normalizes merchant names for manual overrides', () => {
  const key = getMerchantKey({ Description: '  Green   Code Cafe  ' });
  assert.equal(key, 'green code cafe');
  assert.equal(categorizeTransaction(
    { Description: 'Green Code Cafe', Amount: -4 },
    { [key]: 'Entertainment' }
  ), 'Entertainment');
});

test('uses the same known merchant key when descriptions contain extra details', () => {
  const first = { Description: 'Swiggy order 123', Amount: -12 };
  const later = { Description: 'UPI payment to SWIGGY order 987', Amount: -8 };
  const merchantKey = getMerchantKey(first);

  assert.equal(getMerchantKey(later), merchantKey);
  assert.equal(categorizeTransaction(later, { [merchantKey]: 'Shopping' }), 'Shopping');
});

test('categorizes the added sample and common merchant keywords', () => {
  assert.equal(categorizeTransaction({ Description: 'Campus cafe', Amount: -6.5 }), 'Food');
  assert.equal(categorizeTransaction({ Description: 'Notebook', Amount: -4.25 }), 'Shopping');
  assert.equal(categorizeTransaction({ Description: 'Carrefour market', Amount: -20 }), 'Groceries');
  assert.equal(categorizeTransaction({ Description: 'Mwasalat bus', Amount: -2 }), 'Transport');
  assert.equal(categorizeTransaction({ Description: 'Monthly bus pass', Amount: -8 }), 'Transport');
  assert.equal(categorizeTransaction({ Description: 'Netflix monthly plan', Amount: -10 }), 'Subscriptions');
  assert.equal(categorizeTransaction({ Description: 'Rent payment April', Amount: -200 }), 'Rent');
  assert.equal(categorizeTransaction({ Description: 'Cinema tickets', Amount: -8 }), 'Entertainment');
  assert.equal(categorizeTransaction({ Description: 'Amazon order', Amount: -15 }), 'Shopping');
});
