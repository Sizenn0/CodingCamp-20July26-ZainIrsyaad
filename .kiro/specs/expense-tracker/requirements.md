# Requirements Document

## Introduction

The Expense & Budget Visualizer is a client-side single-page application (SPA) built with vanilla HTML, CSS, and JavaScript. It runs entirely in the browser with no backend — all persistent data is stored in `localStorage`. Users can record personal expense transactions, browse them by month, visualise spending by category via a pie chart, manage custom categories, sort transactions, and toggle between light and dark display themes. The application is deployed as a static site to GitHub Pages and requires no build step or server.

---

## Glossary

- **App**: The Expense & Budget Visualizer SPA running in the user's browser.
- **Transaction**: A single expense record consisting of a name, amount (in Rupiah), date, and category.
- **Transaction_Store**: The in-memory array `transactions` that holds all `Transaction` objects for the current session.
- **Form**: The "Add Transaction" HTML form (`#transactionForm`) used to input a new `Transaction`.
- **Validator**: The `validate()` function that checks all form fields before a `Transaction` is created.
- **Category**: A named classification for a `Transaction` (e.g. Food, Transport, Fun, or any user-defined name).
- **Default_Categories**: The three built-in categories: `Food`, `Transport`, `Fun`. These are hardcoded and never stored in `localStorage`.
- **Custom_Category**: A user-defined `Category` name, persisted in `localStorage` under `budgetTracker_categories`.
- **Category_Registry**: The merged list returned by `getAllCategories()` — `[Default_Categories..., Custom_Categories...]`.
- **Active_Month**: A `"YYYY-MM"` string representing the calendar month currently selected for filtering and display.
- **Month_Filter**: The UI control (prev/next buttons + month picker) that sets `Active_Month`.
- **Balance_Card**: The UI element that displays the all-time total across all transactions.
- **Month_Total**: The UI element that displays the sum of transactions belonging to `Active_Month`.
- **Pie_Chart**: The Chart.js pie chart that visualises spending totals by `Category` for `Active_Month`.
- **Sort_Control**: The `<select id="sortBy">` dropdown that controls the ordering of the `Transaction` list.
- **Persistence_Layer**: The `localStorage` read/write functions (`loadData`, `saveTransactions`, `saveCategories`).
- **Theme**: The visual colour scheme of the App — either `"light"` or `"dark"`.
- **Theme_Toggle**: The button (`#themeToggle`) that switches the `Theme` between light and dark.
- **Rp**: Indonesian Rupiah, the currency unit used throughout the App.

---

## Requirements

### Requirement 1: Add Transactions

**User Story:** As a user, I want to add expense transactions with a name, amount, date, and category, so that I can record where my money is being spent.

#### Acceptance Criteria

1. WHEN the user submits the Form with a non-empty name, a numeric amount greater than zero, a valid date, and a selected category, THE App SHALL create a new `Transaction` object with a unique `id` (via `crypto.randomUUID()`), the provided field values, and a Unix timestamp stored as noon local time for the given date.

2. WHEN the Form is submitted and the `Validator` returns `true`, THE App SHALL prepend the new `Transaction` to the `Transaction_Store` and immediately persist the updated store to `localStorage` under the key `budgetTracker_transactions`.

3. WHEN the Form is submitted successfully, THE App SHALL reset all form fields to their default values (empty name, empty amount, reset category selector, date defaulting to today) and clear all inline error messages.

4. WHEN the new `Transaction`'s date belongs to a month different from `Active_Month`, THE App SHALL update `Active_Month` to the month of the new `Transaction` so the user immediately sees the added entry.

5. WHEN the Form is submitted and any field is invalid, THE App SHALL call the `Validator`, return `false`, display an inline error message next to each failing field, apply the `is-error` CSS class to each failing input, and leave the `Transaction_Store` unchanged.

6. WHEN the user corrects a field that previously had an inline error, THE App SHALL clear that field's error message and remove its `is-error` CSS class without waiting for form resubmission.

---

### Requirement 2: Validate Transaction Inputs

**User Story:** As a user, I want the form to reject incomplete or invalid entries, so that only meaningful transactions are recorded.

#### Acceptance Criteria

1. WHEN the Form is submitted with an empty or whitespace-only item name, THE `Validator` SHALL mark the name field as invalid and set its error message to `"Item name is required."`.

2. WHEN the Form is submitted with an amount field that is empty, non-numeric, zero, or negative, THE `Validator` SHALL mark the amount field as invalid and set its error message to `"Enter a valid amount greater than 0."`.

3. WHEN the Form is submitted with no date selected, THE `Validator` SHALL mark the date field as invalid and set its error message to `"Date is required."`.

4. WHEN the Form is submitted with no category selected (placeholder option active), THE `Validator` SHALL mark the category field as invalid and set its error message to `"Please select a category."`.

5. WHEN any field fails validation, THE `Validator` SHALL return `false` and no `Transaction` SHALL be created.

6. WHEN all fields pass validation, THE `Validator` SHALL return `true`.

---

### Requirement 3: Display Balances

**User Story:** As a user, I want to see my total all-time spending and my spending for the selected month, so that I can understand my financial picture at a glance.

#### Acceptance Criteria

1. THE `Balance_Card` SHALL display the sum of the `amount` field across all `Transaction` objects in the `Transaction_Store`, formatted as `"Rp N"` using the Indonesian locale (`id-ID`), regardless of `Active_Month`.

2. THE `Month_Total` SHALL display the sum of the `amount` field of all `Transaction` objects whose `toYearMonth(date)` equals `Active_Month`, formatted as `"Rp N"` using the Indonesian locale.

3. WHEN the `Transaction_Store` is empty, THE `Balance_Card` SHALL display `"Rp 0"`.

4. WHEN no transactions exist for `Active_Month`, THE `Month_Total` SHALL display `"Rp 0"`.

5. WHEN a `Transaction` is added or deleted, THE App SHALL immediately recalculate and re-render both the `Balance_Card` and the `Month_Total`.

---

### Requirement 4: Filter Transactions by Month

**User Story:** As a user, I want to navigate between months and see only the transactions for the selected month, so that I can review my spending history period by period.

#### Acceptance Criteria

1. WHEN the App initialises, THE App SHALL set `Active_Month` to the current calendar month in `"YYYY-MM"` format and synchronise the month picker input value to match.

2. WHEN the user clicks the "Prev" button, THE App SHALL set `Active_Month` to the calendar month immediately preceding the current `Active_Month`, handling year-boundary transitions correctly (e.g. January 2024 → December 2023).

3. WHEN the user clicks the "Next" button, THE App SHALL set `Active_Month` to the calendar month immediately following the current `Active_Month`, handling year-boundary transitions correctly.

4. WHEN the user changes the month picker input, THE App SHALL set `Active_Month` to the selected `"YYYY-MM"` value.

5. WHILE `Active_Month` is set to a given month `M`, THE App SHALL render the transaction list, `Month_Total`, and `Pie_Chart` using only `Transaction` objects whose `toYearMonth(date)` equals `M`.

6. WHEN `Active_Month` changes, THE App SHALL re-render the transaction list, `Month_Total`, and `Pie_Chart` without reloading the page.

---

### Requirement 5: Delete Transactions

**User Story:** As a user, I want to delete a transaction, so that I can correct mistakes or remove outdated entries.

#### Acceptance Criteria

1. WHEN the user clicks the delete button for a `Transaction` with a given `id`, THE App SHALL remove exactly that `Transaction` from the `Transaction_Store` and persist the updated store to `localStorage`.

2. WHEN a `Transaction` is deleted, THE App SHALL re-render the transaction list, `Balance_Card`, `Month_Total`, and `Pie_Chart` to reflect the removal.

3. WHEN a `Transaction` is deleted, THE App SHALL leave all other `Transaction` objects in the `Transaction_Store` unchanged.

4. WHEN the last `Transaction` in `Active_Month` is deleted, THE App SHALL display the empty-state message in the transaction list and hide the `Pie_Chart` canvas, showing the chart placeholder text instead.

---

### Requirement 6: Display Transaction List

**User Story:** As a user, I want to see a list of my transactions for the selected month, so that I can review individual entries.

#### Acceptance Criteria

1. WHILE transactions exist for `Active_Month`, THE App SHALL render a list item for each matching `Transaction` showing the category emoji, item name, category name, formatted date (`DD Mon YYYY` in `id-ID` locale), and amount formatted as `"−Rp N"`.

2. WHEN no transactions exist for `Active_Month`, THE App SHALL display the empty-state element with the text `"No transactions yet. Add one above!"` and hide all transaction list items.

3. THE App SHALL escape all user-supplied strings (name, category) through `escapeHtml()` before injecting them into the DOM to prevent cross-site scripting.

4. WHEN the delete button for a transaction is rendered, THE App SHALL set its `aria-label` attribute to `"Delete {transaction name}"` for screen reader accessibility.

---

### Requirement 7: Sort Transactions

**User Story:** As a user, I want to sort the transaction list by date, amount, or category, so that I can find and compare entries easily.

#### Acceptance Criteria

1. WHEN the user changes the `Sort_Control`, THE App SHALL re-render the transaction list ordered according to the selected sort key without altering the `Transaction_Store`.

2. THE `Sort_Control` SHALL support the following sort keys: `date-desc` (latest first), `date-asc` (oldest first), `amount-desc` (highest first), `amount-asc` (lowest first), `category-asc` (A–Z), `category-desc` (Z–A).

3. WHEN `getSortedFromList` is called with a transaction array and a sort key, THE App SHALL return a new array containing the same elements as the input, ordered by the specified comparator.

4. WHEN the `Sort_Control` is set to a date key, THE App SHALL compare transactions by their `date` timestamp.

5. WHEN the `Sort_Control` is set to an amount key, THE App SHALL compare transactions by their numeric `amount` value.

6. WHEN the `Sort_Control` is set to a category key, THE App SHALL compare transactions by their `category` string using locale-aware comparison (`localeCompare`).

---

### Requirement 8: Visualise Spending by Category

**User Story:** As a user, I want to see a pie chart of my spending broken down by category for the selected month, so that I can understand which areas I spend the most on.

#### Acceptance Criteria

1. WHILE transactions exist for `Active_Month`, THE `Pie_Chart` SHALL display one slice per category present in the filtered transactions, with each slice's angular size proportional to that category's total amount relative to the overall monthly total.

2. WHEN rendered, THE `Pie_Chart` SHALL label each slice with its category name and display a legend below the chart.

3. WHEN the user hovers over a slice, THE `Pie_Chart` SHALL show a tooltip containing the formatted Rp amount and the percentage of the monthly total for that category.

4. WHEN no transactions exist for `Active_Month`, THE App SHALL hide the chart canvas and display the placeholder text `"Add transactions to see your spending breakdown."`.

5. WHEN `Active_Month` changes or a `Transaction` is added or deleted, THE App SHALL update the `Pie_Chart` to reflect the new filtered category totals without reinitialising the page.

6. FOR ALL sets of filtered transactions, the sum of all slice values in the `Pie_Chart` SHALL equal the `Month_Total` for `Active_Month`.

---

### Requirement 9: Manage Custom Categories

**User Story:** As a user, I want to create custom expense categories beyond the three defaults, so that I can classify my spending with labels that match my lifestyle.

#### Acceptance Criteria

1. WHEN the user clicks the "+ New" button, THE App SHALL reveal the inline custom category input form and disable the "+ New" button until the form is dismissed.

2. WHEN the user submits a non-empty category name that does not already exist in the `Category_Registry` (case-insensitive comparison), THE App SHALL append the new name to `customCategories`, persist it to `localStorage` under `budgetTracker_categories`, re-render the category `<select>`, and auto-select the new category.

3. WHEN the user submits a category name that is empty, THE App SHALL display the error `"Category name cannot be empty."` and not add the category.

4. WHEN the user submits a category name that matches an existing entry in the `Category_Registry` (case-insensitive), THE App SHALL display the error `"This category already exists."` and not add a duplicate.

5. WHEN the user clicks the Cancel button or presses the Escape key, THE App SHALL hide the inline custom category input, clear its value and error message, and re-enable the "+ New" button.

6. WHEN the user presses Enter while focused on the custom category input, THE App SHALL attempt to save the category (same as clicking Save).

7. WHEN the App loads, THE `Category_Registry` SHALL always contain `Food`, `Transport`, and `Fun` regardless of `localStorage` contents, followed by any persisted custom categories.

---

### Requirement 10: Persist Data Across Sessions

**User Story:** As a user, I want my transactions, custom categories, and theme preference to survive page reloads, so that I do not lose my data between sessions.

#### Acceptance Criteria

1. WHEN the App initialises, THE `Persistence_Layer` SHALL read `budgetTracker_transactions` from `localStorage` and populate `Transaction_Store`; if the key is absent or unreadable, THE App SHALL initialise `Transaction_Store` to an empty array.

2. WHEN the App initialises, THE `Persistence_Layer` SHALL read `budgetTracker_categories` from `localStorage` and populate `customCategories`; if the key is absent or unreadable, THE App SHALL initialise `customCategories` to an empty array.

3. WHEN the App initialises, THE App SHALL read `budgetTracker_theme` from `localStorage` and apply the stored `Theme`; if the key is absent, THE App SHALL default to `"light"`.

4. IF `localStorage` read throws an exception (e.g. in private browsing or quota exceeded), THEN THE App SHALL catch the exception, initialise all state to empty defaults, and continue operating in-memory for the session.

5. WHEN a `Transaction` is added or deleted, THE App SHALL immediately serialise the full `Transaction_Store` as JSON and write it to `localStorage` under `budgetTracker_transactions`.

6. WHEN a custom category is saved, THE App SHALL immediately serialise `customCategories` as JSON and write it to `localStorage` under `budgetTracker_categories`.

---

### Requirement 11: Toggle Display Theme

**User Story:** As a user, I want to switch between a light and dark colour scheme, so that I can use the app comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE `Theme_Toggle` SHALL display the `🌙` icon when the current `Theme` is `"light"` and the `☀️` icon when the current `Theme` is `"dark"`.

2. WHEN the user clicks the `Theme_Toggle`, THE App SHALL switch the `Theme` from `"light"` to `"dark"` or from `"dark"` to `"light"`, update the `data-theme` attribute on the `<html>` element, update the `Theme_Toggle` icon, persist the new `Theme` to `localStorage` under `budgetTracker_theme`, and refresh the `Pie_Chart` legend and axis colours to match the new theme.

3. WHEN `toggleTheme()` is called twice starting from any `Theme` value `T`, THE App SHALL return to `Theme` value `T`.

4. WHEN `toggleTheme()` is called once starting from `Theme` value `T`, THE App SHALL apply the opposite `Theme` (light → dark, dark → light).

5. WHEN the `Theme` is applied, THE App SHALL use CSS custom properties (`data-theme` attribute on `<html>`) to propagate colour changes throughout all UI components without requiring JS class manipulation on individual elements.
