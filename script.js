/* ============================================================
   Expense & Budget Visualizer
   Features:
     MVP  : Add/delete transactions, balance, pie chart, validation
     OPT-1: Custom categories
     OPT-2: Sort by amount / category
     OPT-3: Dark / light mode toggle
   Storage: localStorage
   Chart  : Chart.js v4
   ============================================================ */

'use strict';

// ─── CONSTANTS & STATE ───────────────────────────────────────────────────────

const STORAGE_KEY_TXN     = 'budgetTracker_transactions';
const STORAGE_KEY_CATS    = 'budgetTracker_categories';
const STORAGE_KEY_THEME   = 'budgetTracker_theme';
const STORAGE_KEY_BUDGETS = 'budgetTracker_budgets';

// Category emoji map (default + user-added categories get a fallback)
const DEFAULT_EMOJI = { Food: '', Transport: '', Fun: '' };

/** @type {Array<{id: string, name: string, amount: number, category: string, date: number}>} */
let transactions = [];

/** @type {string[]} */
let customCategories = [];

/**
 * Monthly budgets keyed by "YYYY-MM".
 * @type {Object.<string, number>}
 */
let monthlyBudgets = {};

let chart = null; // Chart.js instance

/** Convert a Date object to "YYYY-MM" string */
function toYearMonth(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/** Return transactions that belong to activeMonth */
function getFilteredTransactions() {
  return transactions.filter((t) => {
    // t.date is a timestamp (ms). Convert to "YYYY-MM" and compare.
    return toYearMonth(new Date(t.date)) === activeMonth;
  });
}

/**
 * Active month in "YYYY-MM" format — controls which transactions are shown.
 * Defaults to the current month on load.
 * @type {string}
 */
let activeMonth = toYearMonth(new Date());

// ─── DOM REFS ─────────────────────────────────────────────────────────────────

const $ = (id) => document.getElementById(id);

const form             = $('transactionForm');
const inputName        = $('itemName');
const inputAmount      = $('amount');
const selectCategory   = $('category');
const totalBalanceEl   = $('totalBalance');
const transactionList  = $('transactionList');
const emptyState       = $('emptyState');
const sortBy           = $('sortBy');
const chartCanvas      = $('spendingChart');
const chartEmpty       = $('chartEmpty');
const themeToggle      = $('themeToggle');

const addCategoryBtn      = $('addCategoryBtn');
const customCategoryGroup = $('customCategoryGroup');
const customCategoryInput = $('customCategory');
const saveCategoryBtn     = $('saveCategoryBtn');
const cancelCategoryBtn   = $('cancelCategoryBtn');

// Month filter DOM refs
const monthPicker  = $('monthPicker');
const prevMonthBtn = $('prevMonth');
const nextMonthBtn = $('nextMonth');
const monthTotalEl = $('monthTotal');

// Budget DOM refs
const budgetInput          = $('budgetInput');
const saveBudgetBtn        = $('saveBudgetBtn');
const resetBudgetBtn       = $('resetBudgetBtn');
const budgetError          = $('budgetError');
const budgetSummary        = $('budgetSummary');
const budgetAmountEl       = $('budgetAmount');
const budgetSpentEl        = $('budgetSpent');
const budgetRemainingEl    = $('budgetRemaining');
const budgetRemainingLabel = $('budgetRemainingLabel');
const budgetBar            = $('budgetBar');

// Date input in form
const inputDate = $('txnDate');

// Error span refs
const errors = {
  itemName:       $('itemNameError'),
  amount:         $('amountError'),
  category:       $('categoryError'),
  txnDate:        $('txnDateError'),
  customCategory: $('customCategoryError'),
};

// ─── INIT ─────────────────────────────────────────────────────────────────────

function init() {
  loadData();
  applyStoredTheme();
  renderCategories();
  // Set default date input to today
  inputDate.value = new Date().toISOString().slice(0, 10);
  // Sync month picker to activeMonth
  monthPicker.value = activeMonth;
  renderAll();
  attachEventListeners();
}

// ─── PERSISTENCE ──────────────────────────────────────────────────────────────

function loadData() {
  try {
    transactions      = JSON.parse(localStorage.getItem(STORAGE_KEY_TXN))     || [];
    customCategories  = JSON.parse(localStorage.getItem(STORAGE_KEY_CATS))    || [];
    monthlyBudgets    = JSON.parse(localStorage.getItem(STORAGE_KEY_BUDGETS)) || {};
  } catch {
    transactions     = [];
    customCategories = [];
    monthlyBudgets   = {};
  }
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY_TXN, JSON.stringify(transactions));
}

function saveCategories() {
  localStorage.setItem(STORAGE_KEY_CATS, JSON.stringify(customCategories));
}

function saveBudgets() {
  localStorage.setItem(STORAGE_KEY_BUDGETS, JSON.stringify(monthlyBudgets));
}

// ─── THEME (OPT-3) ────────────────────────────────────────────────────────────

function applyStoredTheme() {
  const stored = localStorage.getItem(STORAGE_KEY_THEME) || 'light';
  setTheme(stored);
}

function setTheme(mode) {
  document.documentElement.setAttribute('data-theme', mode);
  themeToggle.textContent = mode === 'dark' ? '☀️' : '🌙';
  localStorage.setItem(STORAGE_KEY_THEME, mode);

  // Update chart colors if it exists
  if (chart) {
    updateChartTheme();
    chart.update();
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  setTheme(current === 'dark' ? 'light' : 'dark');
}

function isDark() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

// ─── CATEGORIES (OPT-1) ───────────────────────────────────────────────────────

/**
 * Returns emoji for a given category name.
 * Falls back to a generated emoji from a small set.
 */
function getCategoryEmoji(cat) {
  if (DEFAULT_EMOJI[cat]) return DEFAULT_EMOJI[cat];
  // Simple deterministic emoji fallback for custom cats
  const pool = ['','','','','','','','','',''];
  let hash = 0;
  for (let i = 0; i < cat.length; i++) hash = (hash + cat.charCodeAt(i)) % pool.length;
  return pool[hash];
}

function getAllCategories() {
  return ['Food', 'Transport', 'Fun', ...customCategories];
}

function renderCategories() {
  const current = selectCategory.value;
  // Clear except placeholder
  selectCategory.innerHTML = '<option value="">-- Select category --</option>';

  getAllCategories().forEach((cat) => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = `${getCategoryEmoji(cat)} ${cat}`;
    selectCategory.appendChild(opt);
  });

  // Restore selection if it still exists
  if (current) selectCategory.value = current;
}

function showCustomCategoryInput() {
  customCategoryGroup.hidden = false;
  customCategoryInput.focus();
  addCategoryBtn.disabled = true;
}

function hideCustomCategoryInput() {
  customCategoryGroup.hidden = true;
  customCategoryInput.value = '';
  errors.customCategory.textContent = '';
  addCategoryBtn.disabled = false;
}

function saveCustomCategory() {
  const val = customCategoryInput.value.trim();

  if (!val) {
    errors.customCategory.textContent = 'Category name cannot be empty.';
    return;
  }

  if (getAllCategories().map(c => c.toLowerCase()).includes(val.toLowerCase())) {
    errors.customCategory.textContent = 'This category already exists.';
    return;
  }

  customCategories.push(val);
  saveCategories();
  renderCategories();
  selectCategory.value = val; // auto-select the new category
  hideCustomCategoryInput();
}

// ─── VALIDATION ───────────────────────────────────────────────────────────────

function clearErrors() {
  Object.values(errors).forEach((el) => (el.textContent = ''));
  [inputName, inputAmount, inputDate, selectCategory].forEach((el) => el.classList.remove('is-error'));
}

function validate() {
  let valid = true;

  if (!inputName.value.trim()) {
    errors.itemName.textContent = 'Item name is required.';
    inputName.classList.add('is-error');
    valid = false;
  }

  const amt = parseFloat(inputAmount.value);
  if (!inputAmount.value || isNaN(amt) || amt <= 0) {
    errors.amount.textContent = 'Enter a valid amount greater than 0.';
    inputAmount.classList.add('is-error');
    valid = false;
  }

  if (!inputDate.value) {
    errors.txnDate.textContent = 'Date is required.';
    inputDate.classList.add('is-error');
    valid = false;
  }

  if (!selectCategory.value) {
    errors.category.textContent = 'Please select a category.';
    selectCategory.classList.add('is-error');
    valid = false;
  }

  return valid;
}

// ─── TRANSACTIONS ─────────────────────────────────────────────────────────────

function addTransaction(name, amount, category, dateStr) {
  // dateStr is "YYYY-MM-DD". Convert to noon local time to avoid timezone shifting the day.
  const txnDate = new Date(`${dateStr}T12:00:00`);
  const txn = {
    id:       crypto.randomUUID(),
    name:     name.trim(),
    amount:   parseFloat(amount),
    category,
    date:     txnDate.getTime(),
  };
  transactions.unshift(txn);
  saveTransactions();

  // Switch active month to the month of the new transaction so user sees it immediately
  const txnMonth = toYearMonth(txnDate);
  if (activeMonth !== txnMonth) {
    activeMonth = txnMonth;
    monthPicker.value = activeMonth;
  }

  renderAll();
}

function deleteTransaction(id) {
  transactions = transactions.filter((t) => t.id !== id);
  saveTransactions();
  renderAll();
}

// ─── SORT (OPT-2) ─────────────────────────────────────────────────────────────

function getSortedTransactions() {
  return getSortedFromList(transactions);
}

function getSortedFromList(list) {
  const copy = [...list];
  const val  = sortBy.value;

  switch (val) {
    case 'date-asc':      copy.sort((a, b) => a.date     - b.date);     break;
    case 'date-desc':     copy.sort((a, b) => b.date     - a.date);     break;
    case 'amount-asc':    copy.sort((a, b) => a.amount   - b.amount);   break;
    case 'amount-desc':   copy.sort((a, b) => b.amount   - a.amount);   break;
    case 'category-asc':  copy.sort((a, b) => a.category.localeCompare(b.category)); break;
    case 'category-desc': copy.sort((a, b) => b.category.localeCompare(a.category)); break;
    default:              copy.sort((a, b) => b.date - a.date);
  }
  return copy;
}

// ─── RENDER ───────────────────────────────────────────────────────────────────

function renderAll() {
  renderBalance();
  renderList();
  renderChart();
}

function renderBalance() {
  // totalBalance shows ALL-TIME total
  const allTotal = transactions.reduce((sum, t) => sum + t.amount, 0);
  totalBalanceEl.textContent = formatRp(allTotal);

  // monthTotal shows only the active month
  const monthFiltered = getFilteredTransactions();
  const monthSum = monthFiltered.reduce((sum, t) => sum + t.amount, 0);
  monthTotalEl.textContent = formatRp(monthSum);

  renderBudget(monthSum);
}

// ─── BUDGET ───────────────────────────────────────────────────────────────────

function renderBudget(monthSpent) {
  const budget = monthlyBudgets[activeMonth];

  if (budget === undefined) {
    // No budget set for this month — show input form, hide summary
    budgetSummary.hidden = true;
    budgetInput.closest('.budget-input-group').hidden = false;
    budgetInput.value = '';
    budgetError.textContent = '';
    return;
  }

  // Budget is set — hide input form, show summary
  budgetInput.closest('.budget-input-group').hidden = true;
  budgetSummary.hidden = false;

  const remaining = budget - monthSpent;
  const isOver    = remaining < 0;
  const pct       = budget > 0 ? Math.min((monthSpent / budget) * 100, 100) : 0;

  budgetAmountEl.textContent    = formatRp(budget);
  budgetSpentEl.textContent     = formatRp(monthSpent);
  budgetRemainingEl.textContent = formatRp(Math.abs(remaining));
  budgetRemainingLabel.textContent = isOver ? 'Kelebihan' : 'Sisa';

  budgetSummary.classList.toggle('budget-summary--over', isOver);
  budgetBar.style.width = `${pct}%`;
  budgetBar.classList.toggle('budget-bar--over', isOver);
}

function saveMonthBudget() {
  const val = parseFloat(budgetInput.value);

  if (!budgetInput.value || isNaN(val) || val < 0) {
    budgetError.textContent = 'Masukkan nominal anggaran yang valid.';
    return;
  }

  budgetError.textContent = '';
  monthlyBudgets[activeMonth] = val;
  saveBudgets();

  // Re-render balance so budget summary updates
  renderBalance();
}

function resetMonthBudget() {
  delete monthlyBudgets[activeMonth];
  saveBudgets();
  renderBalance();
}

function renderList() {
  const filtered = getFilteredTransactions();
  const sorted   = getSortedFromList(filtered);

  if (sorted.length === 0) {
    transactionList.innerHTML = '';
    transactionList.appendChild(emptyState);
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  transactionList.innerHTML = '';

  sorted.forEach((txn) => {
    const li = document.createElement('li');
    li.className = 'transaction-item';
    li.dataset.id = txn.id;

    li.innerHTML = `
      <span class="transaction-item__icon" aria-hidden="true">${getCategoryEmoji(txn.category)}</span>
      <div class="transaction-item__info">
        <p class="transaction-item__name">${escapeHtml(txn.name)}</p>
        <p class="transaction-item__meta">${escapeHtml(txn.category)} · ${formatDate(txn.date)}</p>
      </div>
      <span class="transaction-item__amount">−${formatRp(txn.amount)}</span>
      <button
        class="btn btn--danger"
        aria-label="Delete ${escapeHtml(txn.name)}"
        data-id="${txn.id}"
      >🗑️</button>
    `;
    transactionList.appendChild(li);
  });
}

// ─── CHART ────────────────────────────────────────────────────────────────────

function getCategoryTotals() {
  const totals = {};
  getFilteredTransactions().forEach(({ category, amount }) => {
    totals[category] = (totals[category] || 0) + amount;
  });
  return totals;
}

/**
 * Generates a deterministic, visually distinct color for a category.
 */
function categoryColor(cat, alpha = 1) {
  const palette = [
    `rgba(79,  70, 229, ${alpha})`,  // indigo
    `rgba(239, 68, 68,  ${alpha})`,  // red
    `rgba(34, 197, 94,  ${alpha})`,  // green
    `rgba(245,158, 11,  ${alpha})`,  // amber
    `rgba(14, 165,233,  ${alpha})`,  // sky
    `rgba(168,85, 247,  ${alpha})`,  // purple
    `rgba(236,72, 153,  ${alpha})`,  // pink
    `rgba(20, 184,166,  ${alpha})`,  // teal
    `rgba(249,115,22,   ${alpha})`,  // orange
    `rgba(99, 102,241,  ${alpha})`,  // violet
  ];
  let hash = 0;
  for (let i = 0; i < cat.length; i++) hash = (hash + cat.charCodeAt(i)) % palette.length;
  return palette[hash];
}

function updateChartTheme() {
  if (!chart) return;
  const textColor = isDark() ? '#94a3b8' : '#718096';
  chart.options.plugins.legend.labels.color = textColor;
}

function renderChart() {
  const totals = getCategoryTotals();
  const labels = Object.keys(totals);
  const data   = Object.values(totals);

  if (labels.length === 0) {
    chartEmpty.hidden = false;
    chartCanvas.hidden = true;
    if (chart) {
      chart.destroy();
      chart = null;
    }
    return;
  }

  chartEmpty.hidden = true;
  chartCanvas.hidden = false;

  const bgColors     = labels.map((c) => categoryColor(c, 0.8));
  const borderColors = labels.map((c) => categoryColor(c, 1));
  const textColor    = isDark() ? '#94a3b8' : '#718096';

  if (chart) {
    // Update existing chart
    chart.data.labels             = labels;
    chart.data.datasets[0].data   = data;
    chart.data.datasets[0].backgroundColor   = bgColors;
    chart.data.datasets[0].borderColor       = borderColors;
    chart.options.plugins.legend.labels.color = textColor;
    chart.update();
  } else {
    // Create new chart
    chart = new Chart(chartCanvas, {
      type: 'pie',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: bgColors,
          borderColor:     borderColors,
          borderWidth:     2,
          hoverOffset:     8,
        }],
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color:    textColor,
              padding:  14,
              font:     { size: 12 },
              usePointStyle: true,
            },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                const pct   = ((ctx.parsed / total) * 100).toFixed(1);
                return ` ${formatRp(ctx.parsed)} (${pct}%)`;
              },
            },
          },
        },
      },
    });
  }
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function formatRp(amount) {
  return 'Rp ' + amount.toLocaleString('id-ID');
}

function formatDate(ts) {
  return new Date(ts).toLocaleDateString('id-ID', {
    day:   '2-digit',
    month: 'short',
    year:  'numeric',
  });
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ─── EVENT LISTENERS ──────────────────────────────────────────────────────────

function attachEventListeners() {
  // Form submit — add transaction
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors();

    if (!validate()) return;

    addTransaction(inputName.value, inputAmount.value, selectCategory.value, inputDate.value);

    // Reset form
    form.reset();
    selectCategory.value = '';
    // Reset date to today after submit
    inputDate.value = new Date().toISOString().slice(0, 10);
    clearErrors();
  });

  // Clear error on input change
  inputName.addEventListener('input', () => {
    errors.itemName.textContent = '';
    inputName.classList.remove('is-error');
  });
  inputAmount.addEventListener('input', () => {
    errors.amount.textContent = '';
    inputAmount.classList.remove('is-error');
  });
  inputDate.addEventListener('change', () => {
    errors.txnDate.textContent = '';
    inputDate.classList.remove('is-error');
  });
  selectCategory.addEventListener('change', () => {
    errors.category.textContent = '';
    selectCategory.classList.remove('is-error');
  });

  // Delete transaction (event delegation)
  transactionList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-id]');
    if (btn && btn.classList.contains('btn--danger')) {
      deleteTransaction(btn.dataset.id);
    }
  });

  // Sort change
  sortBy.addEventListener('change', () => renderList());

  // Theme toggle
  themeToggle.addEventListener('click', toggleTheme);

  // Month navigation
  monthPicker.addEventListener('change', () => {
    activeMonth = monthPicker.value;
    renderAll();
  });

  prevMonthBtn.addEventListener('click', () => {
    const [y, m] = activeMonth.split('-').map(Number);
    const d = new Date(y, m - 2); // go back 1 month (m-1 is current, m-2 is prev)
    activeMonth = toYearMonth(d);
    monthPicker.value = activeMonth;
    renderAll();
  });

  nextMonthBtn.addEventListener('click', () => {
    const [y, m] = activeMonth.split('-').map(Number);
    const d = new Date(y, m); // m is already +1 because months are 0-indexed
    activeMonth = toYearMonth(d);
    monthPicker.value = activeMonth;
    renderAll();
  });

  // Custom category controls
  addCategoryBtn.addEventListener('click', showCustomCategoryInput);

  saveCategoryBtn.addEventListener('click', saveCustomCategory);

  cancelCategoryBtn.addEventListener('click', hideCustomCategoryInput);

  customCategoryInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); saveCustomCategory(); }
    if (e.key === 'Escape') hideCustomCategoryInput();
  });

  // Budget controls
  saveBudgetBtn.addEventListener('click', saveMonthBudget);

  resetBudgetBtn.addEventListener('click', resetMonthBudget);

  budgetInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); saveMonthBudget(); }
  });

  budgetInput.addEventListener('input', () => {
    budgetError.textContent = '';
  });
}

// ─── BOOT ─────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', init);
