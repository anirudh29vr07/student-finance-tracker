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

  const cleanedFields = Object.keys(cleaned.transactions[0]);
  renderTable(cleanedFields, cleaned.transactions);
  const count = cleaned.transactions.length;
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
      cell.textContent = row[field] ?? '';
      tableRow.append(cell);
    });
    fragment.append(tableRow);
  });
  tableBody.replaceChildren(fragment);
  tableWrap.hidden = false;
}

function chooseFile() {
  fileInput.click();
}

browseButton.addEventListener('click', chooseFile);
sampleButton.addEventListener('click', trySampleData);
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
