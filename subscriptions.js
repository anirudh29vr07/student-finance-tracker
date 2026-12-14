(function (root, factory) {
  const subscriptions = factory();
  if (typeof module === 'object' && module.exports) module.exports = subscriptions;
  if (root) root.StudentFinanceSubscriptions = subscriptions;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function normalizeMerchant(value) {
    return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function readField(row, name) {
    const key = Object.keys(row || {}).find((field) => field.toLowerCase().trim() === name);
    return key ? row[key] : '';
  }

  function getMonth(value) {
    const match = String(value ?? '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return '';
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate()) return '';
    return `${match[1]}-${match[2]}`;
  }

  function detectSubscriptions(rows) {
    const merchants = new Map();
    (Array.isArray(rows) ? rows : []).forEach((row) => {
      const description = String(readField(row, 'description') || readField(row, 'merchant') || '').trim();
      const merchant = normalizeMerchant(description);
      const month = getMonth(readField(row, 'date'));
      const category = String(readField(row, 'category') ?? '').trim().toLowerCase();
      const rawAmount = String(readField(row, 'amount') ?? '').replace(/,/g, '').trim();
      const amount = Number(rawAmount);
      if (!merchant || !month || category === 'rent' || !Number.isFinite(amount) || amount >= 0) return;
      if (!merchants.has(merchant)) merchants.set(merchant, { name: description, months: new Map() });
      const item = merchants.get(merchant);
      const cost = Math.abs(amount);
      if (!item.months.has(month)) item.months.set(month, []);
      item.months.get(month).push(cost);
    });

    return [...merchants.values()].flatMap((item) => {
      if (item.months.size < 2) return [];
      const monthlyAmounts = [...item.months.values()].map((amounts) => (
        amounts.reduce((sum, amount) => sum + amount, 0)
      ));
      const average = monthlyAmounts.reduce((sum, amount) => sum + amount, 0) / monthlyAmounts.length;
      if (average <= 0 || monthlyAmounts.some((amount) => Math.abs(amount - average) / average > 0.1)) return [];
      return [{ merchant: item.name, monthlyCost: average, months: item.months.size }];
    }).sort((first, second) => second.monthlyCost - first.monthlyCost);
  }

  function getMonthlySubscriptionCost(subscriptions) {
    return (Array.isArray(subscriptions) ? subscriptions : [])
      .reduce((total, item) => total + (Number(item.monthlyCost) || 0), 0);
  }

  return { detectSubscriptions, getMonthlySubscriptionCost };
});
