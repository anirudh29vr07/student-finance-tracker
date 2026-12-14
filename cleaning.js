(function (root, factory) {
  const cleaning = factory();
  if (typeof module === 'object' && module.exports) module.exports = cleaning;
  if (root) root.StudentFinanceCleaning = cleaning;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MONTHS = {
    jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3,
    apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7,
    aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10,
    october: 10, nov: 11, november: 11, dec: 12, december: 12
  };

  function formatDate(year, month, day) {
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return '';
    return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  function normalizeDate(value) {
    const text = String(value ?? '').trim();
    let parts = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (parts) return formatDate(Number(parts[1]), Number(parts[2]), Number(parts[3]));

    parts = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (parts) return formatDate(Number(parts[3]), Number(parts[2]), Number(parts[1]));

    parts = text.match(/^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i);
    if (parts) {
      const month = MONTHS[parts[2].toLowerCase()];
      return month ? formatDate(Number(parts[3]), month, Number(parts[1])) : '';
    }

    return '';
  }

  function parseAmount(value) {
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    const text = String(value ?? '').trim();
    if (!text || !/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(text)) return null;
    const amount = Number(text.replace(/,/g, ''));
    return Number.isFinite(amount) ? amount : null;
  }

  function cleanRows(rows) {
    const transactions = [];
    let duplicatesRemoved = 0;
    let rowsSkipped = 0;
    const seen = new Set();

    (Array.isArray(rows) ? rows : []).forEach((sourceRow) => {
      if (!sourceRow || typeof sourceRow !== 'object' || Array.isArray(sourceRow)) {
        rowsSkipped += 1;
        return;
      }

      const row = {};
      Object.entries(sourceRow).forEach(([key, value]) => {
        row[String(key).trim()] = typeof value === 'string' ? value.trim() : value;
      });

      const fieldNames = Object.keys(row);
      const dateField = fieldNames.find((field) => field.toLowerCase() === 'date');
      const amountField = fieldNames.find((field) => field.toLowerCase() === 'amount');
      const debitField = fieldNames.find((field) => field.toLowerCase() === 'debit');
      const creditField = fieldNames.find((field) => field.toLowerCase() === 'credit');

      if (dateField) {
        const normalizedDate = normalizeDate(row[dateField]);
        if (!normalizedDate) {
          rowsSkipped += 1;
          return;
        }
        row[dateField] = normalizedDate;
      }

      if (amountField) {
        const amount = parseAmount(row[amountField]);
        if (amount === null) {
          rowsSkipped += 1;
          return;
        }
        row[amountField] = amount;
      } else if (debitField || creditField) {
        const debitText = debitField ? row[debitField] : '';
        const creditText = creditField ? row[creditField] : '';
        const hasDebit = String(debitText ?? '').trim() !== '';
        const hasCredit = String(creditText ?? '').trim() !== '';
        const debit = hasDebit ? parseAmount(debitText) : 0;
        const credit = hasCredit ? parseAmount(creditText) : 0;
        if ((!hasDebit && !hasCredit) || debit === null || credit === null) {
          rowsSkipped += 1;
          return;
        }
        if (debitField) row[debitField] = debit;
        if (creditField) row[creditField] = credit;
        row.Amount = credit - debit;
      } else {
        rowsSkipped += 1;
        return;
      }

      const signature = JSON.stringify(Object.entries(row));
      if (seen.has(signature)) {
        duplicatesRemoved += 1;
        return;
      }
      seen.add(signature);
      transactions.push(row);
    });

    return { transactions, duplicatesRemoved, rowsSkipped };
  }

  return { normalizeDate, parseAmount, cleanRows };
});
