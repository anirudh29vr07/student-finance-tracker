const fileInput = document.querySelector('#file-input');
const browseButton = document.querySelector('#browse-button');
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

  renderTable(fields, result.data);
  const count = result.data.length;
  rowCount.textContent = `${count} ${count === 1 ? 'row' : 'rows'}`;
  rowCount.hidden = false;
  statusCard.hidden = true;
  setStatus('success', 'Import complete', 'Your CSV is ready to view below.', '✓');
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
