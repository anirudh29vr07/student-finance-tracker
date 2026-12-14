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
const CATEGORY_STORAGE_KEY = 'student-finance-tracker.merchant-categories';
let merchantCategoryOverrides = loadMerchantCategoryOverrides();
let currentTransactions = [];
let currentFields = [];
let categoryField = 'Category';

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
    { Date: '05/01/2026', Description: 'Missing amount example', Category: 'Other', Amount: '' }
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
  rows.forEach((row) => {
    const tableRow = document.createElement('tr');
    fields.forEach((field) => {
      const cell = document.createElement('td');
      if (field === categoryField) {
        const select = document.createElement('select');
        select.className = 'category-select';
        select.dataset.rowIndex = String(rows.indexOf(row));
        select.setAttribute('aria-label', `Category for ${StudentFinanceCategories.getDescription(row) || `transaction ${rows.indexOf(row) + 1}`}`);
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
}

function chooseFile() {
  fileInput.click();
}

browseButton.addEventListener('click', chooseFile);
sampleButton.addEventListener('click', trySampleData);
tableBody.addEventListener('change', applyCategoryChange);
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
