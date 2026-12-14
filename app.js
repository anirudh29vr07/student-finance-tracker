const fileInput = document.querySelector('#file-input');
const browseButton = document.querySelector('#browse-button');
const sampleButton = document.querySelector('#sample-button');
const dropZone = document.querySelector('#drop-zone');
const statusCard = document.querySelector('#status');
const statusIcon = document.querySelector('#status-icon');
const statusTitle = document.querySelector('#status-title');
const statusMessage = document.querySelector('#status-message');
const tableWrap = document.querySelector('#table-wrap');
const tableHead = document.querySelector('#transactions-table thead');
const tableBody = document.querySelector('#transactions-table tbody');
const rowCount = document.querySelector('#row-count');
const monthFilter = document.querySelector('#month-filter');
const dashboardEmpty = document.querySelector('#dashboard-empty');
const dashboardContent = document.querySelector('#dashboard-content');
const monthlyChartCanvas = document.querySelector('#monthly-chart');
const categoryChartCanvas = document.querySelector('#category-chart');
const monthlyChartFrame = document.querySelector('#monthly-chart-frame');
const categoryChartFrame = document.querySelector('#category-chart-frame');
const monthlyChartEmpty = document.querySelector('#monthly-chart-empty');
const categoryChartEmpty = document.querySelector('#category-chart-empty');
const topExpensesList = document.querySelector('#top-expenses');
const expensesEmpty = document.querySelector('#expenses-empty');
const budgetList = document.querySelector('#budget-list');
const budgetsEmpty = document.querySelector('#budgets-empty');
const budgetPeriodLabel = document.querySelector('#budget-period-label');
const subscriptionList = document.querySelector('#subscription-list');
const subscriptionsEmpty = document.querySelector('#subscriptions-empty');
const subscriptionTotal = document.querySelector('#subscription-total');
const CATEGORY_STORAGE_KEY = 'student-finance-tracker.merchant-categories';
const BUDGET_STORAGE_KEY = 'student-finance-tracker.category-budgets';
let merchantCategoryOverrides = loadMerchantCategoryOverrides();
let categoryBudgets = loadCategoryBudgets();
let currentTransactions = [];
let currentFields = [];
let categoryField = 'Category';
let monthlyChart = null;
let categoryChart = null;

function setStatus(state, title, message, icon) {
  statusCard.className = `status-card status-${state}`;
  statusTitle.textContent = title;
  statusMessage.textContent = message;
  statusIcon.textContent = icon;
  statusCard.hidden = false;
}

function clearResults() {
  tableHead.replaceChildren();
  tableBody.replaceChildren();
  tableWrap.hidden = true;
  rowCount.hidden = true;
  currentTransactions = [];
  currentFields = [];
  populateMonthFilter();
  updateDashboard();
}

function isCsvFile(file) {
  return Boolean(file && file.name.toLowerCase().endsWith('.csv'));
}

function handleFile(file) {
  clearResults();

  if (!isCsvFile(file)) {
    setStatus('error', 'That file is not a CSV', 'Choose a file with a .csv extension and try again.', '!');
    return;
  }

  setStatus('loading', 'Reading your file…', 'Your transactions are being processed on this device.', '…');

  Papa.parse(file, {
    header: true,
    skipEmptyLines: true,
    complete: handleParseComplete,
    error: handleParseError
  });
}

function handleParseComplete(result) {
  if (!result.data || result.data.length === 0) {
    setStatus('error', 'No rows found', 'This CSV has no transaction rows. Choose another file to continue.', '!');
    return;
  }

  const fields = result.meta.fields || Object.keys(result.data[0]);
  if (fields.length === 0) {
    setStatus('error', 'No rows found', 'This CSV does not contain a header row and transaction data.', '!');
    return;
  }

  displayCleanedRows(result.data);
}

function displayCleanedRows(rows) {
  const cleaned = StudentFinanceCleaning.cleanRows(rows);
  if (cleaned.transactions.length === 0) {
    setStatus('error', 'No valid transactions found', `${formatCleaningCounts(cleaned)}. Check the dates and amount columns in your CSV.`, '!');
    return;
  }

  currentFields = Object.keys(cleaned.transactions[0]);
  categoryField = currentFields.find((field) => field.toLowerCase() === 'category') || 'Category';
  if (!currentFields.includes(categoryField)) currentFields.push(categoryField);
  currentTransactions = cleaned.transactions.map((row) => ({
    ...row,
    [categoryField]: StudentFinanceCategories.categorizeTransaction(row, merchantCategoryOverrides)
  }));
  populateMonthFilter();
  updateDashboard();
  renderTable(currentFields, currentTransactions);
  const count = currentTransactions.length;
  rowCount.textContent = `${count} ${count === 1 ? 'row' : 'rows'}`;
  rowCount.hidden = false;
  setStatus('success', 'Import complete', `${formatCleaningCounts(cleaned)}. Your CSV is ready to view below.`, '✓');
}

function trySampleData() {
  clearResults();
  setStatus('loading', 'Preparing sample data…', 'Example transactions are being cleaned in your browser.', '…');
  displayCleanedRows([
    { Date: '05/01/2026', Description: 'Campus cafe', Category: 'Food', Amount: '-6.50' },
    { Date: '2026-01-05', Description: 'Campus cafe', Category: 'Food', Amount: '-6.50' },
    { Date: '5 Jan 2026', Description: 'Notebook', Category: 'Study supplies', Amount: '-4.25' },
    { Date: '2026-01-10', Description: 'Bus pass', Category: 'Transport', Amount: '-8.00' },
    { Date: '2026-01-20', Description: 'Netflix', Category: 'Subscriptions', Amount: '-9.99' },
    { Date: '2026-01-20', Description: 'Spotify', Category: 'Subscriptions', Amount: '-4.99' },
    { Date: '2026-01-15', Description: 'Scholarship', Category: 'Income', Amount: '100.00' },
    { Date: '2026-02-03', Description: 'Blinkit', Category: 'Groceries', Amount: '-10.00' },
    { Date: '2026-02-04', Description: 'Zomato', Category: 'Food', Amount: '-15.00' },
    { Date: '2026-02-05', Description: 'Cinema', Category: 'Entertainment', Amount: '-20.00' },
    { Date: '2026-02-20', Description: 'Netflix', Category: 'Subscriptions', Amount: '-9.99' },
    { Date: '2026-02-20', Description: 'Spotify', Category: 'Subscriptions', Amount: '-4.99' },
    { Date: '2026-02-10', Description: 'Stipend', Category: 'Income', Amount: '50.00' },
    { Date: '2026-02-12', Description: 'Missing amount example', Category: 'Other', Amount: '' }
  ]);
}

function formatCleaningCounts(cleaned) {
  const duplicateLabel = `${cleaned.duplicatesRemoved} duplicate${cleaned.duplicatesRemoved === 1 ? '' : 's'} removed`;
  const skippedLabel = `${cleaned.rowsSkipped} row${cleaned.rowsSkipped === 1 ? '' : 's'} skipped`;
  return `${duplicateLabel}, ${skippedLabel}`;
}

function handleParseError(error) {
  setStatus('error', 'Could not read this file', error.message || 'Try choosing a different CSV file.', '!');
}

function renderTable(fields, rows) {
  const headerRow = document.createElement('tr');
  fields.forEach((field) => {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = field;
    headerRow.append(cell);
  });
  tableHead.replaceChildren(headerRow);

  const fragment = document.createDocumentFragment();
  rows.forEach((row, rowIndex) => {
    const tableRow = document.createElement('tr');
    fields.forEach((field) => {
      const cell = document.createElement('td');
      if (field === categoryField) {
        const select = document.createElement('select');
        select.className = 'category-select';
        select.dataset.rowIndex = String(rowIndex);
        select.setAttribute('aria-label', `Category for ${StudentFinanceCategories.getDescription(row) || `transaction ${rowIndex + 1}`}`);
        StudentFinanceCategories.CATEGORY_NAMES.forEach((category) => {
          const option = document.createElement('option');
          option.value = category;
          option.textContent = category;
          option.selected = row[field] === category;
          select.append(option);
        });
        cell.append(select);
      } else {
        cell.textContent = row[field] ?? '';
      }
      tableRow.append(cell);
    });
    fragment.append(tableRow);
  });
  tableBody.replaceChildren(fragment);
  tableWrap.hidden = false;
}

function populateMonthFilter() {
  const previousMonth = monthFilter.value || 'all';
  const availableMonths = StudentFinanceStats.getAvailableMonths(currentTransactions);
  const options = [new Option('All months', 'all')];
  availableMonths.slice().reverse().forEach((month) => options.push(new Option(formatMonth(month), month)));
  monthFilter.replaceChildren(...options);
  monthFilter.value = availableMonths.includes(previousMonth) ? previousMonth : 'all';
  monthFilter.disabled = availableMonths.length === 0;
}

function formatMonth(month) {
  const date = new Date(`${month}-01T00:00:00`);
  return new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(date);
}

function formatAmount(amount) {
  return Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function updateDashboard() {
  if (currentTransactions.length === 0) {
    dashboardEmpty.hidden = false;
    dashboardContent.hidden = true;
    destroyDashboardCharts();
    renderSubscriptions();
    return;
  }

  const stats = StudentFinanceStats.calculateDashboardStats(currentTransactions, monthFilter.value || 'all');
  if (stats.transactionCount === 0) {
    dashboardEmpty.hidden = false;
    dashboardEmpty.textContent = 'No dated transactions are available for this month.';
    dashboardContent.hidden = true;
    destroyDashboardCharts();
    renderSubscriptions();
    return;
  }

  dashboardEmpty.hidden = true;
  dashboardEmpty.textContent = 'Import a CSV or try the sample data to see your spending overview.';
  dashboardContent.hidden = false;
  document.querySelector('#total-spent').textContent = formatAmount(stats.totalSpent);
  document.querySelector('#total-income').textContent = formatAmount(stats.totalIncome);
  document.querySelector('#total-savings').textContent = formatAmount(stats.savings);
  const periodLabel = stats.selectedMonth === 'all' ? 'All months' : formatMonth(stats.selectedMonth);
  document.querySelector('#spent-period-label').textContent = periodLabel;
  document.querySelector('#income-period-label').textContent = periodLabel;
  document.querySelector('#savings-period-label').textContent = periodLabel;

  renderMonthlyChart(stats.spendingByMonth);
  renderCategoryChart(stats.spendingByCategory);
  renderTopExpenses(stats.topExpenses);
  renderBudgets(stats);
  renderSubscriptions();
}

function loadCategoryBudgets() {
  try {
    const parsed = JSON.parse(localStorage.getItem(BUDGET_STORAGE_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter(([category, limit]) => (
      StudentFinanceCategories.CATEGORY_NAMES.includes(category) && Number.isFinite(Number(limit)) && Number(limit) > 0
    )).map(([category, limit]) => [category, Number(limit)]));
  } catch {
    return {};
  }
}

function saveCategoryBudgets() {
  try {
    localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(categoryBudgets));
  } catch {
    // Keep budget editing usable when browser storage is unavailable.
  }
}

function renderBudgets(stats) {
  const selectedMonth = monthFilter.value || 'all';
  const monthCount = selectedMonth === 'all'
    ? Math.max(StudentFinanceStats.getAvailableMonths(currentTransactions).length, 1)
    : 1;
  budgetPeriodLabel.textContent = selectedMonth === 'all'
    ? `Monthly limits · ${monthCount} ${monthCount === 1 ? 'month' : 'months'}`
    : formatMonth(selectedMonth);
  const spentByCategory = new Map(stats.spendingByCategory.map((item) => [item.category, item.total]));
  const configuredCategories = StudentFinanceCategories.CATEGORY_NAMES.filter((category) => categoryBudgets[category]);
  budgetsEmpty.hidden = configuredCategories.length > 0;
  budgetList.replaceChildren();

  StudentFinanceCategories.CATEGORY_NAMES.forEach((category) => {
    const row = document.createElement('div');
    row.className = 'budget-row';
    const heading = document.createElement('div');
    heading.className = 'budget-row-heading';
    const name = document.createElement('strong');
    name.textContent = category;
    const input = document.createElement('input');
    input.className = 'budget-input';
    input.type = 'number';
    input.min = '0.01';
    input.step = '0.01';
    input.inputMode = 'decimal';
    input.placeholder = 'Set monthly limit';
    input.value = categoryBudgets[category] ? String(categoryBudgets[category]) : '';
    input.setAttribute('aria-label', `Monthly budget for ${category}`);
    input.dataset.budgetCategory = category;
    heading.append(name, input);
    row.append(heading);

    const limit = categoryBudgets[category];
    if (limit) {
      const spent = spentByCategory.get(category) || 0;
      const periodLimit = limit * monthCount;
      const ratio = spent / periodLimit;
      const progress = document.createElement('progress');
      progress.className = `budget-progress ${ratio > 1 ? 'is-over' : ratio >= 0.8 ? 'is-near' : 'is-under'}`;
      progress.max = 1;
      progress.value = Math.min(ratio, 1);
      progress.setAttribute('aria-label', `${category}: ${formatAmount(spent)} spent of ${formatAmount(periodLimit)}`);
      const amountLabel = document.createElement('span');
      amountLabel.className = 'budget-amount-label';
      amountLabel.textContent = ratio > 1
        ? `${formatAmount(spent - periodLimit)} over`
        : `${formatAmount(periodLimit - spent)} left`;
      row.append(progress, amountLabel);
    }
    budgetList.append(row);
  });
}

function saveBudgetChange(event) {
  const input = event.target.closest('input[data-budget-category]');
  if (!input) return;
  const category = input.dataset.budgetCategory;
  const limit = Number(input.value);
  if (input.value.trim() && Number.isFinite(limit) && limit > 0) {
    categoryBudgets[category] = limit;
  } else {
    delete categoryBudgets[category];
  }
  saveCategoryBudgets();
  updateDashboard();
}

function renderSubscriptions() {
  const subscriptions = StudentFinanceSubscriptions.detectSubscriptions(currentTransactions);
  subscriptionList.replaceChildren();
  subscriptionTotal.textContent = formatAmount(StudentFinanceSubscriptions.getMonthlySubscriptionCost(subscriptions));
  subscriptionsEmpty.hidden = subscriptions.length > 0;
  subscriptions.forEach((subscription) => {
    const item = document.createElement('li');
    const merchant = document.createElement('strong');
    const cost = document.createElement('span');
    merchant.textContent = subscription.merchant;
    cost.textContent = `${formatAmount(subscription.monthlyCost)} / month`;
    item.append(merchant, cost);
    subscriptionList.append(item);
  });
}

function renderMonthlyChart(months) {
  if (monthlyChart) monthlyChart.destroy();
  const hasSpending = months.length > 0;
  monthlyChartFrame.hidden = !hasSpending;
  monthlyChartEmpty.hidden = hasSpending;
  if (!hasSpending) {
    monthlyChart = null;
    return;
  }

  monthlyChart = new Chart(monthlyChartCanvas, {
    type: 'bar',
    data: {
      labels: months.map((item) => formatMonth(item.month)),
      datasets: [{
        label: 'Spending',
        data: months.map((item) => item.total),
        backgroundColor: '#4f9b73',
        borderRadius: 6,
        maxBarThickness: 42
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#edf1ed' } }
      }
    }
  });
}

function renderCategoryChart(categories) {
  if (categoryChart) categoryChart.destroy();
  const hasSpending = categories.length > 0;
  categoryChartFrame.hidden = !hasSpending;
  categoryChartEmpty.hidden = hasSpending;
  if (!hasSpending) {
    categoryChart = null;
    return;
  }

  const colors = ['#237653', '#63a77e', '#8bbd9d', '#b4d3be', '#edb95e', '#e18a68', '#8781bd', '#6c9ebf', '#a1a9a3'];
  categoryChart = new Chart(categoryChartCanvas, {
    type: 'doughnut',
    data: {
      labels: categories.map((item) => item.category),
      datasets: [{ data: categories.map((item) => item.total), backgroundColor: colors, borderColor: '#fff', borderWidth: 3 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '66%',
      plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 14 } } }
    }
  });
}

function renderTopExpenses(expenses) {
  topExpensesList.replaceChildren();
  expensesEmpty.hidden = expenses.length > 0;
  expenses.forEach((expense) => {
    const item = document.createElement('li');
    const details = document.createElement('span');
    const title = document.createElement('strong');
    const subtitle = document.createElement('small');
    const amount = document.createElement('strong');
    title.textContent = expense.description;
    subtitle.textContent = `${expense.date} · ${expense.category}`;
    amount.className = 'expense-amount';
    amount.textContent = formatAmount(expense.amount);
    details.append(title, subtitle);
    item.append(details, amount);
    topExpensesList.append(item);
  });
}

function destroyDashboardCharts() {
  if (monthlyChart) monthlyChart.destroy();
  if (categoryChart) categoryChart.destroy();
  monthlyChart = null;
  categoryChart = null;
}

function loadMerchantCategoryOverrides() {
  try {
    const stored = localStorage.getItem(CATEGORY_STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter(([, category]) => (
      StudentFinanceCategories.CATEGORY_NAMES.includes(category)
    )));
  } catch {
    return {};
  }
}

function saveMerchantCategoryOverrides() {
  try {
    localStorage.setItem(CATEGORY_STORAGE_KEY, JSON.stringify(merchantCategoryOverrides));
  } catch {
    // Keep the current page usable when browser storage is unavailable.
  }
}

function applyCategoryChange(event) {
  const select = event.target.closest('select[data-row-index]');
  if (!select) return;

  const transaction = currentTransactions[Number(select.dataset.rowIndex)];
  if (!transaction) return;
  const merchantKey = StudentFinanceCategories.getMerchantKey(transaction);
  if (merchantKey) {
    merchantCategoryOverrides[merchantKey] = select.value;
    saveMerchantCategoryOverrides();
  }

  currentTransactions.forEach((row) => {
    if (!merchantKey || StudentFinanceCategories.getMerchantKey(row) === merchantKey) {
      row[categoryField] = select.value;
    }
  });
  renderTable(currentFields, currentTransactions);
  updateDashboard();
}

function chooseFile() {
  fileInput.click();
}

browseButton.addEventListener('click', chooseFile);
sampleButton.addEventListener('click', trySampleData);
tableBody.addEventListener('change', applyCategoryChange);
budgetList.addEventListener('change', saveBudgetChange);
monthFilter.addEventListener('change', updateDashboard);
fileInput.addEventListener('change', () => {
  if (fileInput.files.length > 0) handleFile(fileInput.files[0]);
  fileInput.value = '';
});

dropZone.addEventListener('click', (event) => {
  if (event.target !== browseButton) chooseFile();
});
dropZone.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    chooseFile();
  }
});
dropZone.addEventListener('dragover', (event) => {
  event.preventDefault();
  dropZone.classList.add('is-dragging');
});
dropZone.addEventListener('dragleave', (event) => {
  if (!dropZone.contains(event.relatedTarget)) dropZone.classList.remove('is-dragging');
});
dropZone.addEventListener('drop', (event) => {
  event.preventDefault();
  dropZone.classList.remove('is-dragging');
  if (event.dataTransfer.files.length > 0) handleFile(event.dataTransfer.files[0]);
});

populateMonthFilter();
updateDashboard();
