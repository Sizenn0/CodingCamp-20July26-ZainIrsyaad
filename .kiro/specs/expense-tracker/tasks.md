# Tasks — Expense & Budget Visualizer

## Status Legend
- [x] Completed
- [ ] Not started

---

## Phase 1 — MVP Core

- [x] **Task 1**: Set up project structure
  - `index.html`, `style.css`, `script.js` in root
  - Link Chart.js via CDN

- [x] **Task 2**: Build input form
  - Fields: Item Name, Amount, Date, Category
  - Inline validation for all fields
  - Form reset after successful submission

- [x] **Task 3**: Implement transaction storage
  - Use localStorage with key `budgetTracker_transactions`
  - Load on page init, save on every add/delete

- [x] **Task 4**: Render transaction list
  - Scrollable list with name, category, date, amount
  - Delete button per item with event delegation
  - Empty state message when no transactions

- [x] **Task 5**: Display total balance
  - All-time total at the top (Balance Card)
  - Auto-updates on add/delete

- [x] **Task 6**: Pie chart by category
  - Chart.js pie chart, rendered from category totals
  - Auto-updates when data changes
  - Hidden with placeholder when no data

---

## Phase 2 — Month Filter

- [x] **Task 7**: Add month filter bar
  - `input[type=month]` picker
  - Previous Month / Next Month buttons
  - Defaults to current month on load

- [x] **Task 8**: Filter list and chart by active month
  - `getFilteredTransactions()` scopes by `activeMonth`
  - List, chart, and monthly total reflect selected month only
  - All-time total remains unaffected

- [x] **Task 9**: Monthly total display
  - Show spending sum for active month in filter bar
  - Updates on navigation and on add/delete

- [x] **Task 10**: Persist data across months
  - Navigating months does not delete data
  - Data survives page refresh and browser close

---

## Phase 3 — Optional Features

- [x] **Task 11**: Custom categories (Optional Challenge 1)
  - "+ New" button reveals inline input
  - Saved to `budgetTracker_categories` in localStorage
  - Auto-selected after creation, persists across reloads

- [x] **Task 12**: Sort transactions (Optional Challenge 2)
  - Sort dropdown: Latest, Oldest, Amount ↑↓, Category A–Z / Z–A
  - Applies to the filtered list only

- [x] **Task 13**: Dark / Light mode (Optional Challenge 3)
  - Toggle button in header (🌙 / ☀️)
  - CSS custom properties for all theme colors
  - Preference saved to `budgetTracker_theme` in localStorage

---

## Phase 4 — Deployment

- [x] **Task 14**: Push to GitHub
  - Repository includes all source files and `.kiro` folder

- [x] **Task 15**: Publish on GitHub Pages
  - Enable Pages from repository Settings → Pages → main branch root
  - Verify live URL works correctly
