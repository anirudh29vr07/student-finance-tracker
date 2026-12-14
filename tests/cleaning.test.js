const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeDate, parseAmount, cleanRows } = require('../cleaning.js');

test('normalizes common date formats and rejects invalid dates', () => {
  assert.equal(normalizeDate('05/01/2026'), '2026-01-05');
  assert.equal(normalizeDate('2026-01-05'), '2026-01-05');
  assert.equal(normalizeDate('5-1-2026'), '2026-01-05');
  assert.equal(normalizeDate('5 Jan 2026'), '2026-01-05');
  assert.equal(normalizeDate('31/02/2026'), '');
  assert.equal(normalizeDate('not a date'), '');
});

test('parses comma grouped and whitespace padded amounts', () => {
  assert.equal(parseAmount('1,250.50'), 1250.5);
  assert.equal(parseAmount(' 300 '), 300);
  assert.equal(parseAmount('-24.75'), -24.75);
  assert.equal(parseAmount('12,50'), null);
  assert.equal(parseAmount(''), null);
});

test('cleans amount rows, removes exact duplicates, and skips invalid rows', () => {
  const result = cleanRows([
    { Date: ' 05/01/2026 ', Description: ' Cafe ', Amount: ' -6.50 ' },
    { Date: '2026-01-05', Description: 'Cafe', Amount: '-6.50' },
    { Date: '31/02/2026', Description: 'Invalid date', Amount: '10' },
    { Date: '06/01/2026', Description: 'Invalid amount', Amount: 'ten' }
  ]);

  assert.deepEqual(result, {
    transactions: [{ Date: '2026-01-05', Description: 'Cafe', Amount: -6.5 }],
    duplicatesRemoved: 1,
    rowsSkipped: 2
  });
});

test('converts Debit and Credit columns to a signed Amount', () => {
  const result = cleanRows([
    { Date: '5 Jan 2026', Description: 'Book', Debit: ' 12.00 ', Credit: '' },
    { Date: '6 Jan 2026', Description: 'Refund', Debit: '', Credit: '3.50' }
  ]);

  assert.equal(result.transactions[0].Amount, -12);
  assert.equal(result.transactions[0].Debit, 12);
  assert.equal(result.transactions[1].Amount, 3.5);
  assert.equal(result.transactions[1].Credit, 3.5);
  assert.equal(result.rowsSkipped, 0);
});

test('does not remove rows that differ in a field', () => {
  const result = cleanRows([
    { Date: '2026-01-05', Description: 'Cafe', Amount: '5' },
    { Date: '2026-01-05', Description: 'Cafe', Amount: '6' }
  ]);
  assert.equal(result.transactions.length, 2);
  assert.equal(result.duplicatesRemoved, 0);
});

test('sample data normalizes dates and reports one duplicate and one skipped row', () => {
  const result = cleanRows([
    { Date: '05/01/2026', Description: 'Campus cafe', Category: 'Food', Amount: '-6.50' },
    { Date: '2026-01-05', Description: 'Campus cafe', Category: 'Food', Amount: '-6.50' },
    { Date: '5 Jan 2026', Description: 'Notebook', Category: 'Study supplies', Amount: '-4.25' },
    { Date: '05/01/2026', Description: 'Missing amount example', Category: 'Other', Amount: '' }
  ]);

  assert.equal(result.duplicatesRemoved, 1);
  assert.equal(result.rowsSkipped, 1);
  assert.deepEqual(result.transactions.map((row) => row.Date), ['2026-01-05', '2026-01-05']);
});
