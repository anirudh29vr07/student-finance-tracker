// Edit these keyword lists to tune description-based categorization.
const CATEGORY_KEYWORDS = {
  Food: [
    'pushpa fodd and services', 'pushpa food and services', 'college canteen',
    'swiggy', 'green code cafe', 'eatclub', 'vividh trading co', 'zomato',
    'rajesh', 'shake brother', 'j m d enterprises', 'dosa inc', 'campus cafe',
    "mcdonald's", 'kfc'
  ],
  Groceries: ['blinkit', 'lulu hypermarket', 'carrefour', 'nesto'],
  Transport: ['mwasalat', 'taxi', 'bus pass'],
  Subscriptions: ['netflix', 'spotify'],
  Rent: ['rent payment'],
  Shopping: ['amazon', 'noon', 'notebook'],
  Entertainment: ['cinema'],
  Income: [],
  Other: []
};

(function (root, factory) {
  const categories = factory(CATEGORY_KEYWORDS);
  if (typeof module === 'object' && module.exports) module.exports = categories;
  if (root) root.StudentFinanceCategories = categories;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (keywordMap) {
  const CATEGORY_NAMES = Object.keys(keywordMap);
  const KNOWN_MERCHANT_KEYWORDS = Object.values(keywordMap)
    .flat()
    .map((keyword) => keyword.toLowerCase())
    .sort((first, second) => second.length - first.length);

  function getFieldValue(row, acceptedNames) {
    const field = Object.keys(row || {}).find((key) => acceptedNames.includes(key.toLowerCase().trim()));
    return field ? row[field] : '';
  }

  function getDescription(row) {
    return String(getFieldValue(row, ['description', 'merchant', 'payee', 'narration']) ?? '').trim();
  }

  function getMerchantKey(rowOrDescription) {
    const description = typeof rowOrDescription === 'string' ? rowOrDescription : getDescription(rowOrDescription);
    const normalized = description.toLowerCase().trim().replace(/\s+/g, ' ');
    return KNOWN_MERCHANT_KEYWORDS.find((keyword) => normalized.includes(keyword)) || normalized;
  }

  function getTransactionAmount(row) {
    const amountValue = getFieldValue(row, ['amount']);
    if (String(amountValue ?? '').trim() !== '') return Number(String(amountValue).replace(/,/g, '').trim());

    const creditValue = getFieldValue(row, ['credit']);
    if (String(creditValue ?? '').trim() !== '') return Number(String(creditValue).replace(/,/g, '').trim());
    return 0;
  }

  function categorizeTransaction(row, merchantOverrides = {}) {
    const merchantKey = getMerchantKey(row);
    const override = merchantKey && merchantOverrides[merchantKey];
    if (CATEGORY_NAMES.includes(override)) return override;

    const description = getDescription(row).toLowerCase();
    for (const [category, keywords] of Object.entries(keywordMap)) {
      if (category === 'Income' || category === 'Other') continue;
      if (keywords.some((keyword) => description.includes(keyword.toLowerCase()))) return category;
    }

    return getTransactionAmount(row) > 0 ? 'Income' : 'Other';
  }

  return { CATEGORY_NAMES, CATEGORY_KEYWORDS: keywordMap, getDescription, getMerchantKey, categorizeTransaction };
});
