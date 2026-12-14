(function (root, factory) {
  const stats = factory();
  if (typeof module === 'object' && module.exports) module.exports = stats;
  if (root) root.StudentFinanceStats = stats;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function getField(row, name) {
    const field = Object.keys(row || {}).find((key) => key.toLowerCase().trim() === name);
    return field ? row[field] : '';
  }

  function getMonth(row) {
    const date = String(getField(row, 'date') ?? '').trim();
    const match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match || Number(match[2]) < 1 || Number(match[2]) > 12) return '';
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    if (day < 1 || day > daysInMonth) return '';
    return `${match[1]}-${match[2]}`;
  }

  function getAmount(row) {
    const rawAmount = getField(row, 'amount');
    if (typeof rawAmount === 'number') return Number.isFinite(rawAmount) ? rawAmount : null;
    const text = String(rawAmount ?? '').trim();
    if (!text || !/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(text)) return null;
    const amount = Number(text.replace(/,/g, ''));
    return Number.isFinite(amount) ? amount : null;
  }

  function roundMoney(amount) {
    return Math.round((amount + Number.EPSILON) * 100) / 100;
  }

  function getAvailableMonths(rows) {
    return [...new Set((Array.isArray(rows) ? rows : []).map(getMonth).filter(Boolean))].sort();
  }

  function calculateDashboardStats(rows, selectedMonth = 'all') {
    const transactions = (Array.isArray(rows) ? rows : [])
      .map((row) => ({ row, month: getMonth(row), amount: getAmount(row) }))
      .filter((item) => item.month && item.amount !== null);
    const selectedTransactions = selectedMonth === 'all'
      ? transactions
      : transactions.filter((item) => item.month === selectedMonth);

    const monthlyTotals = new Map();
    transactions.forEach(({ month, amount }) => {
      if (amount < 0) monthlyTotals.set(month, (monthlyTotals.get(month) || 0) - amount);
    });

    const totalSpent = roundMoney(selectedTransactions.reduce((total, item) => total + (item.amount < 0 ? -item.amount : 0), 0));
    const totalIncome = roundMoney(selectedTransactions.reduce((total, item) => total + (item.amount > 0 ? item.amount : 0), 0));
    const categoryTotals = new Map();
    selectedTransactions.forEach(({ row, amount }) => {
      if (amount >= 0) return;
      const category = String(getField(row, 'category') || 'Other').trim() || 'Other';
      categoryTotals.set(category, (categoryTotals.get(category) || 0) - amount);
    });

    const topExpenses = selectedTransactions
      .filter((item) => item.amount < 0)
      .sort((first, second) => first.amount - second.amount)
      .slice(0, 5)
      .map(({ row, amount, month }) => ({
        date: String(getField(row, 'date') ?? ''),
        description: String(getField(row, 'description') || getField(row, 'merchant') || 'Expense'),
        category: String(getField(row, 'category') || 'Other'),
        amount: roundMoney(-amount),
        month
      }));

    return {
      selectedMonth,
      totalSpent,
      totalIncome,
      savings: roundMoney(totalIncome - totalSpent),
      transactionCount: selectedTransactions.length,
      spendingByMonth: [...monthlyTotals.entries()]
        .sort(([first], [second]) => first.localeCompare(second))
        .map(([month, total]) => ({ month, total: roundMoney(total) })),
      spendingByCategory: [...categoryTotals.entries()]
        .sort(([, first], [, second]) => second - first)
        .map(([category, total]) => ({ category, total: roundMoney(total) })),
      topExpenses
    };
  }

  return { getAvailableMonths, calculateDashboardStats };
});
