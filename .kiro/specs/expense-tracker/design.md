# Design — Expense & Budget Visualizer

## Overview

The Expense & Budget Visualizer is a client-side-only single-page application (SPA) built with vanilla HTML, CSS, and JavaScript. It runs entirely in the browser with no backend — all data lives in `localStorage`. The architecture is deliberately flat: three files (`index.html`, `style.css`, `script.js`) with no build step, no module bundler, and no framework, making it trivially deployable to GitHub Pages or any static host.

The design prioritises simplicity and maintainability:
- A single **state object** (`transactions`, `customCategories`, `activeMonth`) is the source of truth.
- Every user interaction mutates state, persists to `localStorage`, then triggers a full re-render of the affected UI sections.
- No virtual DOM, no reactive bindings — just direct imperative DOM writes, which is appropriate for an app of this scope.

---

## Architecture

```
┌──────────────────────────────────────────────────────────┐
│                      Browser (Client)                     │
│                                                           │
│  ┌─────────────┐   ┌──────────────┐   ┌───────────────┐  │
│  │  index.html │   │  style.css   │   │  script.js    │  │
│  │  (structure)│   │  (styling)   │   │  (all logic)  │  │
│  └─────────────┘   └──────────────┘   └───────┬───────┘  │
│                                               │           │
│              ┌────────────────────────────────┤           │
│              │         script.js modules      │           │
│              │                                │           │
│   ┌──────────▼───────┐  ┌────────────────┐   │           │
│   │   State / Store  │  │   Persistence  │   │           │
│   │  transactions[]  │  │  localStorage  │   │           │
│   │  customCats[]    │  │  (read/write)  │   │           │
│   │  activeMonth     │  └────────────────┘   │           │
│   └──────────┬───────┘                       │           │
│              │                                │           │
│   ┌──────────▼───────────────────────────┐   │           │
│   │            Render Layer              │   │           │
│   │  renderBalance() renderList()        │   │           │
│   │  renderChart()   renderCategories()  │   │           │
│   └──────────────────────────────────────┘   │           │
│                                               │           │
│   ┌───────────────────────────────────────┐  │           │
│   │           Chart.js (CDN)             │  │           │
│   │   Pie chart — category totals        │  │           │
│   └───────────────────────────────────────┘  │           │
└──────────────────────────────────────────────────────────┘
```

**Data flow (unidirectional):**

```
User Action → Event Handler → Mutate State → Save to localStorage → renderAll()
```

---

## Components and Interfaces

`script.js` is organised into clearly delineated sections. Each section has a single responsibility.

### 1. Constants & State

```js
const STORAGE_KEY_TXN   = 'budgetTracker_transactions';
const STORAGE_KEY_CATS  = 'budgetTracker_categories';
const STORAGE_KEY_THEME = 'budgetTracker_theme';

let transactions     = [];   // Transaction[]
let customCategories = [];   // string[]
let activeMonth      = '';   // "YYYY-MM"
let chart            = null; // Chart.js instance
```

### 2. Persistence Module

| Function | Responsibility |
|---|---|
| `loadData()` | Reads `transactions` and `customCategories` from `localStorage` on startup |
| `saveTransactions()` | Serialises `transactions` to `localStorage` after any mutation |
| `saveCategories()` | Serialises `customCategories` to `localStorage` after any mutation |

### 3. Theme Module

| Function | Responsibility |
|---|---|
| `applyStoredTheme()` | Reads saved theme from `localStorage` and applies it on init |
| `setTheme(mode)` | Sets `data-theme` on `<html>`, updates toggle icon, saves to `localStorage`, refreshes chart colours |
| `toggleTheme()` | Reads current theme and calls `setTheme()` with the opposite value |
| `isDark()` | Returns `true` if current theme is `"dark"` |

### 4. Categories Module

| Function | Responsibility |
|---|---|
| `getAllCategories()` | Returns merged array: `['Food', 'Transport', 'Fun', ...customCategories]` |
| `getCategoryEmoji(cat)` | Returns emoji for a category; deterministic hash fallback for custom ones |
| `renderCategories()` | Rebuilds `<select>` options from `getAllCategories()` |
| `showCustomCategoryInput()` | Reveals inline custom-category form |
| `hideCustomCategoryInput()` | Hides and resets inline custom-category form |
| `saveCustomCategory()` | Validates, deduplicates, pushes to `customCategories`, saves, re-renders |

### 5. Validation Module

| Function | Responsibility |
|---|---|
| `clearErrors()` | Removes all error messages and `is-error` CSS classes |
| `validate()` | Checks all form fields; sets inline error messages; returns `boolean` |

Validation rules:
- `itemName`: non-empty after `.trim()`
- `amount`: numeric, `> 0`
- `txnDate`: non-empty ISO date string
- `category`: non-empty selection

### 6. Transactions Module

| Function | Responsibility |
|---|---|
| `addTransaction(name, amount, category, dateStr)` | Creates a transaction object, unshifts into array, saves, switches `activeMonth` if needed, calls `renderAll()` |
| `deleteTransaction(id)` | Filters transaction out of array, saves, calls `renderAll()` |

### 7. Sort Module

| Function | Responsibility |
|---|---|
| `getSortedFromList(list)` | Pure function: takes a transaction array, reads `sortBy.value`, returns a sorted copy |

Sort keys and comparators:

| `sortBy.value` | Comparator |
|---|---|
| `date-desc` | `b.date - a.date` |
| `date-asc` | `a.date - b.date` |
| `amount-desc` | `b.amount - a.amount` |
| `amount-asc` | `a.amount - b.amount` |
| `category-asc` | `a.category.localeCompare(b.category)` |
| `category-desc` | `b.category.localeCompare(a.category)` |

### 8. Render Module

| Function | Responsibility |
|---|---|
| `renderAll()` | Calls `renderBalance()`, `renderList()`, `renderChart()` |
| `renderBalance()` | Computes all-time total and active-month total; writes to DOM |
| `renderList()` | Gets filtered+sorted transactions; rebuilds `<ul>` via `innerHTML` |
| `renderChart()` | Aggregates category totals; creates or updates Chart.js pie instance |

### 9. Helpers

| Function | Responsibility |
|---|---|
| `toYearMonth(date)` | Converts `Date` → `"YYYY-MM"` string |
| `getFilteredTransactions()` | Filters `transactions` by `activeMonth` |
| `getCategoryTotals()` | Aggregates `{category: totalAmount}` from filtered transactions |
| `formatRp(amount)` | Formats number as `"Rp 1.234.567"` (Indonesian locale) |
| `formatDate(ts)` | Formats timestamp as `"DD Mon YYYY"` (Indonesian locale) |
| `escapeHtml(str)` | Escapes `&`, `<`, `>`, `"`, `'` to HTML entities |
| `categoryColor(cat, alpha)` | Deterministic color from a 10-colour palette via char-code hash |

### 10. Event Listeners

All listeners are attached in `attachEventListeners()`, called once from `init()`. Event delegation is used for the transaction list delete buttons (single listener on `<ul>` instead of per-item).

### 11. Init

`init()` is the entry point, called on `DOMContentLoaded`:
1. `loadData()`
2. `applyStoredTheme()`
3. `renderCategories()`
4. Set default date input to today
5. Sync `monthPicker.value` to `activeMonth`
6. `renderAll()`
7. `attachEventListeners()`

---

## Data Models

### Transaction Object

Stored as a JSON array under `localStorage['budgetTracker_transactions']`.

```ts
interface Transaction {
  id:       string;  // crypto.randomUUID() — globally unique
  name:     string;  // item description, trimmed, non-empty
  amount:   number;  // float > 0, in Rupiah
  category: string;  // one of getAllCategories()
  date:     number;  // Unix timestamp (ms) — stored as noon local time to avoid TZ shifts
}
```

**Date encoding rationale:** The date picker returns `"YYYY-MM-DD"`. To avoid timezone edge cases shifting the day when the browser parses a bare date string (which defaults to UTC midnight), the app appends `T12:00:00` before constructing the `Date` object, then stores `.getTime()`.

### Custom Categories

Stored as a JSON array of strings under `localStorage['budgetTracker_categories']`.

```ts
type CustomCategories = string[];  // e.g. ["Health", "Subscriptions"]
```

Default categories (`Food`, `Transport`, `Fun`) are hardcoded and never written to localStorage.

### Theme Preference

```
localStorage['budgetTracker_theme'] = "light" | "dark"
```

### Full localStorage Schema

| Key | Type | Example value |
|---|---|---|
| `budgetTracker_transactions` | `JSON string` of `Transaction[]` | `[{"id":"abc…","name":"Lunch","amount":25000,"category":"Food","date":1720000000000}]` |
| `budgetTracker_categories` | `JSON string` of `string[]` | `["Health","Gym"]` |
| `budgetTracker_theme` | `string` | `"dark"` |

---

## UI Architecture

The page is a vertical stack of sections inside a `max-width: 480px` centered container:

```
<header>          — sticky, app title + theme toggle
  <main.container>
    <section.balance-card>    — all-time total (gradient card)
    <section.card>            — Add Transaction form
    <section.card.month-filter> — prev/next buttons + month picker + monthly total
    <section.card>            — Transaction list (with sort dropdown)
    <section.card>            — Pie chart (Chart.js canvas)
  </main>
<footer>
```

### Layout principles

- `display: flex; flex-direction: column; gap: 16px` on `.container` — sections stack naturally.
- Mobile-first: the 480px max-width container is centred on desktop via `margin: 0 auto`.
- No CSS Grid needed — single-column layout throughout.

### Theme system

CSS custom properties on `:root` (light) and `[data-theme="dark"]` (dark). Toggling sets `data-theme` on `<html>`. All components inherit colours through the custom property cascade — no JS class manipulation beyond the single attribute.

### State visualised

```
activeMonth ("YYYY-MM")
     │
     ├─▶ renderList()   — shows filtered + sorted transactions
     ├─▶ renderBalance()— monthTotal is filtered sum
     └─▶ renderChart()  — pie slices from filtered category totals
```

---

## Key Algorithms

### Month Filtering

```js
function getFilteredTransactions() {
  return transactions.filter(t =>
    toYearMonth(new Date(t.date)) === activeMonth
  );
}

function toYearMonth(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
```

`activeMonth` is a `"YYYY-MM"` string. Each transaction's timestamp is converted to the same format and compared with strict equality. This avoids any locale or timezone ambiguity in the comparison.

### Month Navigation

```js
// Previous month
const [y, m] = activeMonth.split('-').map(Number);
const d = new Date(y, m - 2); // m-1 is 0-indexed current, m-2 is prev
activeMonth = toYearMonth(d);

// Next month
const d = new Date(y, m); // m (1-indexed) == m+1 in 0-indexed == next month
activeMonth = toYearMonth(d);
```

`Date` constructor handles year boundary wraps (e.g. Dec → Jan) automatically.

### Pie Chart Aggregation

```js
function getCategoryTotals() {
  const totals = {};
  getFilteredTransactions().forEach(({ category, amount }) => {
    totals[category] = (totals[category] || 0) + amount;
  });
  return totals; // { "Food": 85000, "Transport": 32000, ... }
}
```

O(n) single pass. Labels and data arrays are derived directly from `Object.keys()` / `Object.values()`.

### Sort Algorithm

`getSortedFromList(list)` creates a shallow copy of the input array (`[...list]`) before sorting to avoid mutating the source, then applies a comparator based on the current `sortBy.value`. `Array.prototype.sort` is used (browser-native, typically TimSort).

### Category Deduplication

`saveCustomCategory()` normalises both existing and incoming category names with `.toLowerCase()` before comparison, preventing case-sensitive duplicates (e.g. `"food"` blocked when `"Food"` exists).

### HTML Escaping

All user-supplied strings are passed through `escapeHtml()` before being injected into `innerHTML`, preventing XSS:

```js
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid transactions are added to the list

*For any* valid transaction input (non-empty name, amount > 0, a date, a category), after calling `addTransaction`, the resulting `transactions` array should contain exactly one more entry whose data matches the input.

**Validates: Requirements FR-1.1**

---

### Property 2: Invalid inputs are always rejected

*For any* form submission where at least one field is empty, has a non-positive amount, or has no category selected, calling `validate()` should return `false` and the `transactions` array should remain unchanged.

**Validates: Requirements FR-1.2**

---

### Property 3: Month filter returns only matching transactions

*For any* array of transactions spanning multiple months, and *for any* target month `M`, `getFilteredTransactions()` should return exactly the subset of transactions whose `toYearMonth(date)` equals `M` — no more, no fewer.

**Validates: Requirements FR-2.1, FR-4.1**

---

### Property 4: Delete removes the targeted transaction

*For any* non-empty transaction array and *for any* transaction `T` in that array, after calling `deleteTransaction(T.id)`, `T.id` should not appear in the resulting `transactions` array, and all other entries should remain intact.

**Validates: Requirements FR-2.2**

---

### Property 5: Balance computations are correct summations

*For any* array of transactions, the all-time total computed by `renderBalance` should equal the exact arithmetic sum of all `amount` values, and the monthly total should equal the sum of `amount` values only for transactions whose month matches `activeMonth`.

**Validates: Requirements FR-3.1, FR-3.2**

---

### Property 6: Sort produces a correctly ordered list

*For any* array of transactions and *for any* valid sort key (`date-asc`, `date-desc`, `amount-asc`, `amount-desc`, `category-asc`, `category-desc`), the array returned by `getSortedFromList` should be ordered according to that key, and contain the same elements as the input (no additions or removals).

**Validates: Requirements FR-6.1**

---

### Property 7: Category totals aggregate correctly

*For any* array of filtered transactions, `getCategoryTotals()` should return an object where each key is a category present in the array, and each value equals the exact sum of `amount` for all transactions in that category.

**Validates: Requirements FR-5.1**

---

### Property 8: Custom category round-trip persists correctly

*For any* valid category name (non-empty, not a duplicate of an existing category), after calling `saveCustomCategory()` and then `loadData()`, the category should appear in `customCategories` and in `getAllCategories()`.

**Validates: Requirements FR-7.1**

---

### Property 9: Theme toggle is its own inverse

*For any* starting theme `T ∈ {"light", "dark"}`, calling `toggleTheme()` twice should result in the same theme `T` being applied, and calling it once should result in the opposite theme.

**Validates: Requirements FR-8.1, FR-8.2**

---

## Error Handling

| Scenario | Handling |
|---|---|
| `localStorage` read fails (quota exceeded, private mode) | `try/catch` in `loadData()` falls back to empty arrays — app functions in-memory for the session |
| `localStorage` write fails | No explicit try/catch on writes — acceptable for a personal-use local app; data loss is limited to the session |
| Duplicate category name | `saveCustomCategory()` validates before push; shows inline error message |
| Invalid form submission | `validate()` returns `false`; inline error spans updated; `is-error` CSS class applied to inputs |
| Empty transaction list for active month | `renderList()` shows empty-state `<li>`; `renderChart()` hides canvas and shows placeholder text |
| Chart.js not loaded (CDN failure) | `chart` remains `null`; `renderChart()` would throw; mitigation: CDN is loaded in `<head>` before `script.js` |
| XSS via user input | `escapeHtml()` applied to all user strings before `innerHTML` injection |

---

## Testing Strategy

### Approach

The app contains a mix of **pure transformation functions** (suitable for property-based testing) and **UI/DOM operations** (suitable for example-based tests and integration checks).

**Dual testing approach:**
- **Property-based tests** for pure functions with large input spaces (sort, filter, aggregation, validation, theme toggle).
- **Unit tests / examples** for specific behaviors with concrete inputs (form reset after submit, empty state rendering).

### Recommended Library

**[fast-check](https://github.com/dubzzz/fast-check)** (JavaScript property-based testing library). Load via CDN or `npm install --save-dev fast-check` in a test harness.

### Property Test Configuration

Each property test must run a minimum of **100 iterations** with randomised inputs.

Tag format for each test: `Feature: expense-tracker, Property {N}: {property_text}`

### Property Test Mapping

| Design Property | Test Description | Arbitraries (fast-check) |
|---|---|---|
| Property 1 | Valid transaction addition | `fc.record({ name: fc.string({minLength:1}), amount: fc.float({min:1}), category: fc.constantFrom(...), date: fc.date() })` |
| Property 2 | Invalid inputs rejected | Generate inputs where at least one field violates rules; assert `validate()` returns `false` |
| Property 3 | Month filter correctness | `fc.array(transactionArbitrary)` + `fc.string()` for month; assert filter matches only that month |
| Property 4 | Delete correctness | `fc.array(transactionArbitrary, {minLength:1})` + random index; assert ID absent after delete, others intact |
| Property 5 | Balance summation | `fc.array(fc.float({min:0}))` for amounts; assert sum matches `reduce` |
| Property 6 | Sort order correctness | `fc.array(transactionArbitrary)` + `fc.constantFrom(...sortKeys)`; assert output is monotone by key + same elements |
| Property 7 | Category totals | `fc.array(transactionArbitrary)`; assert each key's value equals filtered `reduce` |
| Property 8 | Category round-trip | `fc.string({minLength:1})` not in existing list; assert present after save+load |
| Property 9 | Theme toggle inverse | `fc.constantFrom('light','dark')`; assert double-toggle = identity |

### Unit Test Examples

- **Form reset**: after valid submit, `inputName.value`, `inputAmount.value`, `selectCategory.value` are all empty.
- **Empty state**: when `transactions` is empty for `activeMonth`, the `<li id="emptyState">` is visible.
- **Pie chart placeholder**: when filtered transactions are empty, `#chartEmpty` is not hidden and `#spendingChart` is hidden.
- **Duplicate category rejection**: attempting to add `"food"` when `"Food"` exists shows an error and does not grow `customCategories`.
- **Month navigation boundary**: navigating from January 2024 backwards lands on December 2023.

### Running Tests

Since the project has no build tooling, tests can be run with a minimal test harness:

```bash
# Install test dependencies (one-time)
npm init -y
npm install --save-dev fast-check vitest

# Run tests (single execution, no watch mode)
npx vitest run
```

Test file: `tests/expense-tracker.test.js` — imports extracted pure functions from `script.js` (or a `lib.js` module if functions are extracted for testability).
