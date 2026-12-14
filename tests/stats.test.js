const test = require('node:test');
const assert = require('node:assert/strict');
const { getAvailableMonths, calculateDashboardStats } = require('../stats.js');

const transactions = [
  { Date: '2026-01-05', Description: 'Cafe', Category: 'Food', Amount: -12 },
  { Date: '2026-01-08', Description: 'Bus', Category: 'Transport', Amount: -8 },
  { Date: '2026-01-15', Description: 'Pay', Category: 'Income', Amount: 100 },
  { Date: '2026-02-02', Description: 'Books', Category: 'Shopping', Amount: -25 },
  { Date: '2026-02-10', Description: 'Pay', Category: 'Income', Amount: 80 },
  { Date: '2026-02-12', Description: 'Concert', Category: 'Entertainment', Amount: -60 }
];

test('lists available months in chronological order', () => {
  assert.deepEqual(getAvailableMonths(transactions), ['2026-01', '2026-02']);
});

test('calculates selected month totals, category totals, and top expenses', () => {
  const result = calculateDashboardStats(transactions, '2026-02');
  assert.equal(result.totalSpent, 85);
  assert.equal(result.totalIncome, 80);
  assert.equal(result.savings, -5);
  assert.deepEqual(result.spendingByCategory, [
    { category: 'Entertainment', total: 60 },
    { category: 'Shopping', total: 25 }
  ]);
  assert.deepEqual(result.topExpenses.map((expense) => expense.description), ['Concert', 'Books']);
});

test('calculates all-month totals and monthly spending series', () => {
  const result = calculateDashboardStats(transactions, 'all');
  assert.equal(result.totalSpent, 105);
  assert.equal(result.totalIncome, 180);
  assert.equal(result.savings, 75);
  assert.deepEqual(result.spendingByMonth, [
    { month: '2026-01', total: 20 },
    { month: '2026-02', total: 85 }
  ]);
});

test('sample dashboard totals match hand-calculated January and February figures', () => {
  const sampleTransactions = [
    { Date: '2026-01-05', Description: 'Campus cafe', Category: 'Food', Amount: -6.5 },
    { Date: '2026-01-05', Description: 'Notebook', Category: 'Shopping', Amount: -4.25 },
    { Date: '2026-01-10', Description: 'Bus pass', Category: 'Transport', Amount: -8 },
    { Date: '2026-01-20', Description: 'Netflix', Category: 'Subscriptions', Amount: -9.99 },
    { Date: '2026-01-20', Description: 'Spotify', Category: 'Subscriptions', Amount: -4.99 },
    { Date: '2026-01-15', Description: 'Scholarship', Category: 'Income', Amount: 100 },
    { Date: '2026-02-03', Description: 'Blinkit', Category: 'Groceries', Amount: -10 },
    { Date: '2026-02-04', Description: 'Zomato', Category: 'Food', Amount: -15 },
    { Date: '2026-02-05', Description: 'Cinema', Category: 'Entertainment', Amount: -20 },
    { Date: '2026-02-20', Description: 'Netflix', Category: 'Subscriptions', Amount: -9.99 },
    { Date: '2026-02-20', Description: 'Spotify', Category: 'Subscriptions', Amount: -4.99 },
    { Date: '2026-02-10', Description: 'Stipend', Category: 'Income', Amount: 50 }
  ];
  const january = calculateDashboardStats(sampleTransactions, '2026-01');
  const february = calculateDashboardStats(sampleTransactions, '2026-02');

  assert.deepEqual([january.totalSpent, january.totalIncome, january.savings], [33.73, 100, 66.27]);
  assert.deepEqual([february.totalSpent, february.totalIncome, february.savings], [59.98, 50, -9.98]);
});

test('returns useful empty stats when there is no valid data', () => {
  const result = calculateDashboardStats([{ Date: 'invalid', Amount: 'nope' }]);
  assert.equal(result.totalSpent, 0);
  assert.equal(result.totalIncome, 0);
  assert.equal(result.savings, 0);
  assert.equal(result.transactionCount, 0);
  assert.deepEqual(result.spendingByMonth, []);
  assert.deepEqual(result.spendingByCategory, []);
  assert.deepEqual(result.topExpenses, []);
});

test('ignores impossible calendar dates', () => {
  assert.deepEqual(getAvailableMonths([
    { Date: '2026-02-30', Amount: -5 },
    { Date: '2026-02-28', Amount: -5 }
  ]), ['2026-02']);
  assert.equal(calculateDashboardStats([{ Date: '2026-02-30', Amount: -5 }]).transactionCount, 0);
});

test('returns no more than five biggest expenses', () => {
  const rows = Array.from({ length: 7 }, (_, index) => ({
    Date: `2026-03-0${index + 1}`,
    Description: `Purchase ${index + 1}`,
    Amount: -(index + 1)
  }));
  const result = calculateDashboardStats(rows, '2026-03');
  assert.equal(result.topExpenses.length, 5);
  assert.equal(result.topExpenses[0].amount, 7);
  assert.equal(result.topExpenses[4].amount, 3);
});
