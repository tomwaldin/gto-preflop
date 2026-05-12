const actionsContainer = document.getElementById('actions');
const loadStatus = document.getElementById('loadStatus');
const resultMessage = document.getElementById('resultMessage');
const rangeInfo = document.getElementById('rangeInfo');
const evTable = document.getElementById('evTable');
const rangesFileInput = document.getElementById('rangesFile');
const nextCardButton = document.getElementById('nextCard');
const reloadButton = document.getElementById('reloadDataset');
const currentPosition = document.getElementById('currentPosition');
const currentSituation = document.getElementById('currentSituation');
const currentHand = document.getElementById('currentHand');
const datasetSummary = document.getElementById('datasetSummary');

let rangeData = null;
let currentEntry = null;

function normalizeRangeData(data) {
  const normalized = { ...data };
  if (!Array.isArray(normalized.entries)) normalized.entries = [];
  if (!normalized.schemaVersion) normalized.schemaVersion = '1.0-ranges-only';
  if (!normalized.source) {
    normalized.source = {
      name: 'Unknown source',
      author: 'Unknown',
      url: '',
      retrieved: '',
      type: 'Ranges-only dataset'
    };
  }
  if (!normalized.coverage) {
    normalized.coverage = {
      situationsIncluded: [],
      situationsNotIncluded: [],
      evDataAvailable: false,
      evNote: 'Dataset auto-normalized by the app.'
    };
  }
  if (!Array.isArray(normalized.positions)) {
    normalized.positions = [...new Set(normalized.entries.map(e => e.position).filter(Boolean))];
  }
  if (!Array.isArray(normalized.situations)) {
    const situationMap = {};
    normalized.entries.forEach(entry => {
      if (!entry.situation) return;
      if (!situationMap[entry.situation]) {
        situationMap[entry.situation] = {
          id: entry.situation,
          description: entry.situation,
          position: entry.position || '',
          allowedActions: [...new Set((entry.decisions || []).map(d => d.action))]
        };
      }
    });
    normalized.situations = Object.values(situationMap);
  }
  return normalized;
}

function isValidRangeData(data) {
  return data && Array.isArray(data.entries) && data.entries.length > 0;
}

function renderDatasetStatus() {
  const count = rangeData?.entries?.length || 0;
  const loadedName = rangeData?.schemaVersion ? rangeData.schemaVersion : 'unknown dataset';
  datasetSummary.textContent = `Loaded ${count} entries from ${loadedName}.`;
}

function pickRandomEntry() {
  if (!rangeData?.entries?.length) {
    resultMessage.textContent = 'No entries available to study. Load a valid dataset.';
    return;
  }
  currentEntry = rangeData.entries[Math.floor(Math.random() * rangeData.entries.length)];
  renderCurrentEntry();
}

function renderCurrentEntry() {
  if (!currentEntry) {
    currentPosition.textContent = '—';
    currentSituation.textContent = '—';
    currentHand.textContent = '—';
    actionsContainer.innerHTML = '';
    resultMessage.textContent = 'Load a dataset or choose a file to begin.';
    return;
  }

  currentPosition.textContent = currentEntry.position || '—';
  currentSituation.textContent = currentEntry.situation || '—';
  currentHand.textContent = currentEntry.hand || '—';
  resultMessage.textContent = 'Choose the best action for this flash card.';
  rangeInfo.innerHTML = '';
  evTable.innerHTML = '';
  renderActionButtons();
}

function renderActionButtons() {
  if (!currentEntry?.decisions?.length) {
    actionsContainer.innerHTML = '<div>No available actions for this hand.</div>';
    return;
  }
  actionsContainer.innerHTML = currentEntry.decisions
    .map(decision => `<button data-action="${decision.action}">${decision.action.toUpperCase()}</button>`)
    .join('');
}

function formatRangeTable(entry) {
  if (!entry?.rangeTable) return '<div>No range table provided for this hand.</div>';
  const rows = Object.entries(entry.rangeTable)
    .filter(([zone]) => zone !== 'notes')
    .map(([zone, values]) => `<tr><td>${zone}</td><td>${Array.isArray(values) ? values.join(', ') : values}</td></tr>`)
    .join('');
  const notes = entry.rangeTable.notes
    ? `<div style="margin-top:12px;font-size:0.95rem;color:#cbd5e1;">${entry.rangeTable.notes}</div>`
    : '';
  return `
    <table class="range-table">
      <thead><tr><th>Range section</th><th>Hands/notation</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    ${notes}
  `;
}

function renderResult(action) {
  if (!currentEntry) return;
  const selectedDecision = currentEntry.decisions.find(d => d.action === action);
  if (!selectedDecision) {
    resultMessage.textContent = `Action ${action} is not valid for this hand.`;
    rangeInfo.innerHTML = '';
    evTable.innerHTML = '';
    return;
  }
  const badgeClass = selectedDecision.label === 'correct' ? 'correct' : 'mistake';
  const labelText = selectedDecision.label.toUpperCase();
  resultMessage.textContent = `You chose ${action.toUpperCase()}: ${labelText}`;
  rangeInfo.innerHTML = formatRangeTable(currentEntry);
  evTable.innerHTML = `
    <div class="status-badge"><span class="badge ${badgeClass}">${labelText}</span></div>
    <div style="margin-top:12px;color:#cbd5e1;">EV data is not available for this dataset. Labels reflect membership in the published range.</div>
    <table class="ev-table">
      <thead><tr><th>Action</th><th>Label</th></tr></thead>
      <tbody>${currentEntry.decisions.map(d => `<tr${d.action === action ? ' style="font-weight:700"' : ''}><td>${d.action.toUpperCase()}</td><td>${d.label}</td></tr>`).join('')}</tbody>
    </table>`;
}

function handleActionClick(event) {
  if (event.target.tagName !== 'BUTTON') return;
  const action = event.target.dataset.action;
  renderResult(action);
}

function handleFileLoad(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const json = JSON.parse(reader.result);
      loadRangeData(json, file.name);
    } catch (error) {
      loadStatus.textContent = 'Error parsing ranges JSON file.';
      console.error(error);
    }
  };
  reader.readAsText(file);
}

function loadRangeData(data, sourceName = 'external file') {
  const normalized = normalizeRangeData(data);
  if (!isValidRangeData(normalized)) {
    loadStatus.textContent = `Loaded ${sourceName}, but no valid entries were found.`;
    datasetSummary.textContent = '';
    currentEntry = null;
    renderCurrentEntry();
    return;
  }
  rangeData = normalized;
  loadStatus.textContent = `Loaded ranges from ${sourceName}.`;
  renderDatasetStatus();
  pickRandomEntry();
}

function attemptAutoLoad() {
  if (window.location.protocol === 'file:') {
    loadStatus.textContent = 'File protocol detected. Select a JSON file manually or use a local server.';
    return;
  }
  fetch('preflop-ranges.json')
    .then(response => {
      if (!response.ok) throw new Error('Dataset not found');
      return response.json();
    })
    .then(json => loadRangeData(json, 'preflop-ranges.json'))
    .catch(() => {
      loadStatus.textContent = 'Could not auto-load preflop-ranges.json. Select a JSON file manually.';
    });
}

function initialize() {
  actionsContainer.addEventListener('click', handleActionClick);
  nextCardButton.addEventListener('click', pickRandomEntry);
  reloadButton.addEventListener('click', attemptAutoLoad);
  rangesFileInput.addEventListener('change', handleFileLoad);
  renderCurrentEntry();
  attemptAutoLoad();
}

initialize();
