/* ====================================================
   0/1 KNAPSACK SOLVER — APP LOGIC
   Dynamic Programming | Bottom-Up Tabulation
   ==================================================== */

// ── State ──────────────────────────────────────────────
const state = {
  items: [],
  nextId: 1,
};

// Item color palette (cycles)
const COLORS = [
  '#8b5cf6','#38bdf8','#22d3a5','#fb923c',
  '#f472b6','#facc15','#60a5fa','#34d399',
  '#f87171','#a3e635',
];

// ── DOM refs ───────────────────────────────────────────
const capacityInput   = document.getElementById('capacity-input');
const itemNameInput   = document.getElementById('item-name');
const itemWeightInput = document.getElementById('item-weight');
const itemValueInput  = document.getElementById('item-value');
const addBtn          = document.getElementById('add-btn');
const solveBtn        = document.getElementById('solve-btn');
const clearBtn        = document.getElementById('clear-btn');
const itemsList       = document.getElementById('items-list');
const emptyState      = document.getElementById('empty-state');
const itemCountBadge  = document.getElementById('item-count');

// Stat elements
const statMaxValue       = document.querySelector('#stat-max-value .stat-value');
const statWeightUsed     = document.querySelector('#stat-weight-used .stat-value');
const statCapDisp        = document.getElementById('stat-capacity-display');
const statItemsSelected  = document.querySelector('#stat-items-selected .stat-value');
const statEfficiency     = document.querySelector('#stat-efficiency .stat-value');

// Result panels
const weightBarCard    = document.getElementById('weight-bar-card');
const selectedCard     = document.getElementById('selected-card');
const dpCard           = document.getElementById('dp-card');
const placeholderPanel = document.getElementById('placeholder-panel');
const weightBarFill    = document.getElementById('weight-bar-fill');
const weightBarLabel   = document.getElementById('weight-bar-label');
const selectedList     = document.getElementById('selected-list');
const dpTableWrapper   = document.getElementById('dp-table-wrapper');

// ── Toast ──────────────────────────────────────────────
let toastTimer;
function showToast(msg, type = '') {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.className = `toast ${type}`;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => toast.classList.add('show'));
  });
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

// ── Add Item ───────────────────────────────────────────
function addItem() {
  const name   = itemNameInput.value.trim() || `Item ${state.nextId}`;
  const weight = parseInt(itemWeightInput.value);
  const value  = parseInt(itemValueInput.value);

  if (!weight || weight <= 0) { showToast('⚠️ Enter a valid weight!', 'error'); itemWeightInput.focus(); return; }
  if (!value  || value  <= 0) { showToast('⚠️ Enter a valid value!', 'error');  itemValueInput.focus();  return; }
  if (weight > 1000) { showToast('⚠️ Weight too large (max 1000)!', 'error'); return; }

  const item = {
    id: state.nextId++,
    name,
    weight,
    value,
    color: COLORS[(state.items.length) % COLORS.length],
  };
  state.items.push(item);

  renderItemRow(item);
  updateItemCount();
  solveBtn.disabled = state.items.length === 0;

  // Clear inputs
  itemNameInput.value   = '';
  itemWeightInput.value = '';
  itemValueInput.value  = '';
  itemNameInput.focus();

  showToast(`✅ "${name}" added!`, 'success');
}

function renderItemRow(item) {
  if (emptyState) emptyState.style.display = 'none';

  const row = document.createElement('div');
  row.className = 'item-row';
  row.id = `item-row-${item.id}`;
  row.innerHTML = `
    <div class="item-color" style="background:${item.color}"></div>
    <div class="item-name" title="${item.name}">${item.name}</div>
    <div class="item-meta">
      <span class="item-w">⚖️${item.weight}kg</span>
      <span class="item-v">₹${item.value.toLocaleString()}</span>
    </div>
    <button class="item-del" title="Remove item" onclick="removeItem(${item.id})">✕</button>
  `;
  itemsList.appendChild(row);
}

function removeItem(id) {
  state.items = state.items.filter(i => i.id !== id);
  const row = document.getElementById(`item-row-${id}`);
  if (row) {
    row.style.opacity = '0';
    row.style.transform = 'translateX(20px)';
    row.style.transition = 'all 0.25s';
    setTimeout(() => row.remove(), 250);
  }
  updateItemCount();
  solveBtn.disabled = state.items.length === 0;
  if (state.items.length === 0) {
    emptyState.style.display = '';
    resetResults();
  }
}

function updateItemCount() {
  itemCountBadge.textContent = state.items.length;
}

function clearAll() {
  state.items = [];
  state.nextId = 1;
  itemsList.innerHTML = '';
  itemsList.appendChild(emptyState);
  emptyState.style.display = '';
  updateItemCount();
  solveBtn.disabled = true;
  resetResults();
  showToast('🗑️ All items cleared');
}

// ── 0/1 KNAPSACK DP ───────────────────────────────────
function solveKnapsack(items, capacity) {
  const n = items.length;
  // Create (n+1) x (capacity+1) table
  const dp = Array.from({ length: n + 1 }, () => new Array(capacity + 1).fill(0));

  for (let i = 1; i <= n; i++) {
    const { weight, value } = items[i - 1];
    for (let w = 0; w <= capacity; w++) {
      // Option 1: skip this item
      dp[i][w] = dp[i - 1][w];
      // Option 2: take this item (if it fits)
      if (weight <= w) {
        const withItem = dp[i - 1][w - weight] + value;
        if (withItem > dp[i][w]) dp[i][w] = withItem;
      }
    }
  }

  // Backtrack to find selected items
  const selected = [];
  let w = capacity;
  for (let i = n; i >= 1; i--) {
    if (dp[i][w] !== dp[i - 1][w]) {
      selected.push(items[i - 1]);
      w -= items[i - 1].weight;
    }
  }

  return {
    maxValue: dp[n][capacity],
    dp,
    selected: selected.reverse(),
  };
}

// ── Solve & Render ─────────────────────────────────────
function solve() {
  const capacity = parseInt(capacityInput.value);
  if (!capacity || capacity <= 0) { showToast('⚠️ Set a valid capacity!', 'error'); capacityInput.focus(); return; }
  if (state.items.length === 0)   { showToast('⚠️ Add items first!', 'error'); return; }

  solveBtn.classList.add('loading');
  solveBtn.disabled = true;

  // Slight delay for animation feel
  setTimeout(() => {
    const { maxValue, dp, selected } = solveKnapsack(state.items, capacity);
    const totalWeightUsed = selected.reduce((s, i) => s + i.weight, 0);
    const efficiency = capacity > 0 ? Math.round((totalWeightUsed / capacity) * 100) : 0;

    // Update stats
    animateNumber(statMaxValue,      0, maxValue,        '₹', '', 800);
    animateNumber(statWeightUsed,    0, totalWeightUsed, '',  'kg', 700);
    animateNumber(statItemsSelected, 0, selected.length, '',  '', 600);
    animateNumber(statEfficiency,    0, efficiency,      '',  '%', 700);
    statCapDisp.textContent = capacity;

    // Highlight stat cards
    document.querySelectorAll('.stat-card').forEach(c => c.classList.add('active'));

    // Weight bar
    weightBarCard.style.display = '';
    setTimeout(() => {
      weightBarFill.style.width = `${Math.min(efficiency, 100)}%`;
      weightBarLabel.textContent = `${totalWeightUsed} / ${capacity} kg`;
    }, 100);

    // Selected items list
    selectedCard.style.display = '';
    selectedList.innerHTML = '';
    if (selected.length === 0) {
      selectedList.innerHTML = `<div class="empty-state"><p>No items fit within the capacity.</p></div>`;
    } else {
      selected.forEach((item, idx) => {
        const el = document.createElement('div');
        el.className = 'selected-item';
        el.style.animationDelay = `${idx * 0.08}s`;
        el.innerHTML = `
          <span class="selected-check">✓</span>
          <div class="item-color" style="background:${item.color}; width:8px; height:8px; border-radius:50%;"></div>
          <div class="selected-name">${item.name}</div>
          <div class="selected-info">
            <span class="sel-w">⚖️ ${item.weight} kg</span>
            <span class="sel-v">₹ ${item.value.toLocaleString()}</span>
          </div>
        `;
        selectedList.appendChild(el);
      });
    }

    // DP table (cap display cols to keep it manageable)
    dpCard.style.display = '';
    renderDpTable(dp, state.items, capacity, selected);

    // Hide placeholder
    placeholderPanel.style.display = 'none';

    solveBtn.disabled = false;
    showToast(`🎯 Optimal value: ₹${maxValue.toLocaleString()}`, 'success');
  }, 350);
}

// ── Render DP Table ────────────────────────────────────
function renderDpTable(dp, items, capacity, selected) {
  const n = items.length;
  // Limit columns for readability: show every Nth weight if large
  const MAX_COLS = 30;
  const step = capacity > MAX_COLS ? Math.ceil(capacity / MAX_COLS) : 1;
  const cols = [];
  for (let w = 0; w <= capacity; w += step) cols.push(w);
  if (cols[cols.length - 1] !== capacity) cols.push(capacity);

  // Find cells on the optimal path for highlighting
  const pathCells = new Set();
  pathCells.add(`${n},${capacity}`);
  let pw = capacity;
  for (let i = n; i >= 1; i--) {
    pathCells.add(`${i},${pw}`);
    if (dp[i][pw] !== dp[i-1][pw]) pw -= items[i-1].weight;
  }

  let html = '<table class="dp-table">';
  // Header row: capacities
  html += '<tr><th>Item \\ W</th>';
  cols.forEach(w => { html += `<th>${w}</th>`; });
  html += '</tr>';

  // Rows: 0 = base row, then each item
  for (let i = 0; i <= n; i++) {
    const label = i === 0 ? '∅ (base)' : `${i}. ${items[i-1].name} (w=${items[i-1].weight})`;
    html += `<tr><td>${label}</td>`;
    cols.forEach(w => {
      const val  = dp[i][w];
      const key  = `${i},${w}`;
      const isMax = (i === n && w === capacity);
      const isPath = pathCells.has(key);
      let cls = '';
      if (isMax)  cls = 'dp-max';
      else if (isPath) cls = 'dp-highlight';
      html += `<td class="${cls}">${val}</td>`;
    });
    html += '</tr>';
  }
  html += '</table>';
  dpTableWrapper.innerHTML = html;
}

// ── Animated number counter ─────────────────────────────
function animateNumber(el, from, to, prefix, suffix, duration) {
  const start = performance.now();
  function step(now) {
    const p = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - p, 3);
    el.textContent = prefix + Math.round(from + (to - from) * ease).toLocaleString() + suffix;
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ── Reset results ──────────────────────────────────────
function resetResults() {
  [weightBarCard, selectedCard, dpCard].forEach(c => c.style.display = 'none');
  placeholderPanel.style.display = '';
  weightBarFill.style.width = '0%';
  weightBarLabel.textContent = '';
  selectedList.innerHTML = '';
  dpTableWrapper.innerHTML = '';
  [statMaxValue, statWeightUsed, statItemsSelected, statEfficiency].forEach(el => el.textContent = '—');
  statCapDisp.textContent = '—';
  document.querySelectorAll('.stat-card').forEach(c => c.classList.remove('active'));
}

// ── Event Listeners ────────────────────────────────────
addBtn.addEventListener('click', addItem);
solveBtn.addEventListener('click', solve);
clearBtn.addEventListener('click', clearAll);

// Enter key support
[itemNameInput, itemWeightInput, itemValueInput].forEach(inp => {
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') addItem(); });
});
capacityInput.addEventListener('keydown', e => { if (e.key === 'Enter') solve(); });

// ── Preload sample items ───────────────────────────────
(function preloadSamples() {
  const samples = [
    { name: 'Laptop',   weight: 3,  value: 4000 },
    { name: 'Camera',   weight: 1,  value: 1500 },
    { name: 'Shoes',    weight: 2,  value: 800  },
    { name: 'Books',    weight: 5,  value: 600  },
    { name: 'Charger',  weight: 1,  value: 300  },
    { name: 'Headset',  weight: 2,  value: 1200 },
  ];
  samples.forEach(s => {
    itemNameInput.value   = s.name;
    itemWeightInput.value = s.weight;
    itemValueInput.value  = s.value;
    addItem();
  });
  itemNameInput.value = itemWeightInput.value = itemValueInput.value = '';
  capacityInput.value = 7; // kg capacity
})();
