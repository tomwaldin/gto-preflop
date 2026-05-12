const positionSelect = document.getElementById('position');
const situationSelect = document.getElementById('situation');
const rank1Select = document.getElementById('rank1');
const rank2Select = document.getElementById('rank2');
const suit1Select = document.getElementById('suit1');
const actionsContainer = document.getElementById('actions');
const loadStatus = document.getElementById('loadStatus');
const resultMessage = document.getElementById('resultMessage');
const rangeInfo = document.getElementById('rangeInfo');
const evTable = document.getElementById('evTable');
const rangesFileInput = document.getElementById('rangesFile');

let rangeData = null;
const actions = ['fold', 'call', 'raise', 'allin'];
const ranks = ['A','K','Q','J','T','9','8','7','6','5','4','3','2'];
const suitLabels = { s: 'Suited', o: 'Offsuit' };

function createSelectOptions(select, values) {
  select.innerHTML = values.map(value => `<option value="${value}">${value}</option>`).join('');
}

function normalizeHandCode(rank1, rank2, suitedFlag) {
  if (!rank1 || !rank2) return '';
  const sameRank = rank1 === rank2;
  if (sameRank) {
    return `${rank1}${rank2}`;
  }
  const sorted = ranks.indexOf(rank1) <= ranks.indexOf(rank2)
    ? [rank1, rank2]
    : [rank2, rank1];
  const suited = suitedFlag === 's' ? 's' : 'o';
  return `${sorted[0]}${sorted[1]}${suited}`;
}

function getSelectedHand() {
  return normalizeHandCode(rank1Select.value, rank2Select.value, suit1Select.value);
}

function renderSituationOptions() {
  if (!rangeData) return;
  positionSelect.innerHTML = rangeData.positions
    .map(position => `<option value="${position}">${position}</option>`)
    .join('');
  situationSelect.innerHTML = rangeData.situations
    .map(sit => `<option value="${sit.id}">${sit.description}</option>`)
    .join('');
  updateActionButtons();
}

function updateActionButtons() {
  const situationId = situationSelect.value;
  const situation = rangeData?.situations?.find(item => item.id === situationId);
  if (!situation) return;
  if (situation.position && rangeData.positions.includes(situation.position)) {
    positionSelect.value = situation.position;
  }
  actionsContainer.innerHTML = actions
    .map(action => {
      const disabled = situation.allowedActions.includes(action) ? '' : 'disabled';
      return `<button data-action="${action}" ${disabled}>${action.toUpperCase()}</button>`;
    })
    .join('');
}

function findEntry(position, situation, hand) {
  return rangeData?.entries?.find(entry =>
    entry.position === position &&
    entry.situation === situation &&
    entry.hand === hand
  );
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

function hasEvData() {
  return rangeData?.coverage?.evDataAvailable !== false;
}

function renderEvTable(entry, selectedAction) {
  if (!entry?.decisions?.length) return '<div>No decision data available.</div>';
  const selectedDecision = entry.decisions.find(d => d.action === selectedAction);
  const resultLabel = selectedDecision ? selectedDecision.label : 'unknown';
  const badgeClass = resultLabel === 'correct' ? 'correct' : resultLabel === 'mistake' ? 'mistake' : '';
  const note = hasEvData()
    ? ''
    : '<div style="margin-top:12px;color:#cbd5e1;">EV data is not available for this dataset. Labels reflect membership in the published range.</div>';

  const rows = entry.decisions
    .map(decision => {
      const isSelected = decision.action === selectedAction;
      return `
        <tr${isSelected ? ' style="font-weight:700"' : ''}>
          <td>${decision.action.toUpperCase()}</td>
          <td>${decision.label}</td>
        </tr>`;
    })
    .join('');

  const deltaText = selectedDecision
    ? 'Action labels reflect whether the source range includes this play.'
    : 'Selected action not in dataset.';

  return `
    <div class="status-badge"><span class="badge ${badgeClass}">${resultLabel.toUpperCase()}</span></div>
    <div style="margin-top:12px;">${deltaText}</div>
    ${note}
    <table class="ev-table">
      <thead><tr><th>Action</th><th>Label</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function showResult(selectedAction) {
  const position = positionSelect.value;
  const situation = situationSelect.value;
  const hand = getSelectedHand();
  if (!hand) {
    resultMessage.textContent = 'Please choose two ranks.';
    rangeInfo.innerHTML = '';
    evTable.innerHTML = '';
    return;
  }

  const entry = findEntry(position, situation, hand);
  if (!entry) {
    const coverageNote = rangeData?.coverage?.situationsNotIncluded?.length
      ? `This spot may not be covered by the dataset. Unsupported situations: ${rangeData.coverage.situationsNotIncluded.join(', ')}.`
      : 'No dataset entry found for this hand and situation.';
    resultMessage.textContent = `No dataset entry found for ${hand} in ${position} / ${situation}.`;
    rangeInfo.innerHTML = `<div style="color:#f8d7da;">${coverageNote}</div>`;
    evTable.innerHTML = '';
    return;
  }

  resultMessage.textContent = `Hand: ${hand} — Position: ${position} — Situation: ${situation}`;
  rangeInfo.innerHTML = formatRangeTable(entry);
  evTable.innerHTML = renderEvTable(entry, selectedAction);
}

function handleActionClick(event) {
  if (event.target.tagName !== 'BUTTON') return;
  const action = event.target.dataset.action;
  showResult(action);
}

function handleFileLoad(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      rangeData = JSON.parse(reader.result);
      renderSituationOptions();
      loadStatus.textContent = `Loaded ranges from ${file.name}`;
      resultMessage.textContent = 'Ranges loaded. Pick a situational hand and answer.';
      rangeInfo.innerHTML = '';
      evTable.innerHTML = '';
    } catch (error) {
      loadStatus.textContent = 'Error parsing ranges JSON file.';
      console.error(error);
    }
  };
  reader.readAsText(file);
}

function initialize() {
  createSelectOptions(rank1Select, ranks);
  createSelectOptions(rank2Select, ranks);
  createSelectOptions(positionSelect, ['UTG','UTG+1','MP','HJ','CO','BTN','SB','BB']);
  createSelectOptions(situationSelect, ['utg-open','button-folded-around']);
  actionsContainer.addEventListener('click', handleActionClick);
  situationSelect.addEventListener('change', updateActionButtons);
  rangesFileInput.addEventListener('change', handleFileLoad);
  updateActionButtons();
}

initialize();
