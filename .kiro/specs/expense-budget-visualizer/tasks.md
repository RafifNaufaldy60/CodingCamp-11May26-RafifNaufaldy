# Tasks

## Task List

- [x] 1. Project scaffold and HTML structure
  - [x] 1.1 Create `index.html` with the full page structure: header (balance display), form section, controls section, list view section, monthly summary section (hidden), and chart section
  - [x] 1.2 Create `css/styles.css` with base styles: layout, typography, form, transaction list, chart area, empty states, and error/warning banners
  - [x] 1.3 Create `js/app.js` with the module skeleton: section comments, `AppState` definition, `DEFAULT_CATEGORIES` constant, and a stub `init()` function wired to `DOMContentLoaded`
  - [x] 1.4 Add Chart.js CDN `<script>` tag to `index.html` and verify the page loads without console errors

- [x] 2. State management and persistence
  - [x] 2.1 Implement `loadState()`: read and `JSON.parse` the `"expense-visualizer-state"` key from `localStorage`; return `null` if absent; catch parse errors, call `showStorageWarning()`, and return `null`
  - [x] 2.2 Implement `saveState(state)`: `JSON.stringify` and write the state object to `localStorage` under `"expense-visualizer-state"`
  - [x] 2.3 Implement `init()`: call `loadState()`, fall back to `{ transactions: [], categories: [...DEFAULT_CATEGORIES], sortKey: "default" }` if null, store in module-level `appState`, then call `renderAll(appState)`
  - [x] 2.4 Implement `showStorageWarning()`: insert a non-blocking warning banner into the DOM indicating localStorage is unavailable

- [x] 3. Transaction validation
  - [x] 3.1 Implement `validateTransaction(name, amount)`: return `{ valid: false, errors: [...] }` when name is empty/whitespace-only or amount is not a positive number; return `{ valid: true, errors: [] }` otherwise
  - [x] 3.2 Implement `validateCategory(name, existing)`: return `{ valid: false, error: "..." }` when name is empty, whitespace-only, or already present in `existing` (case-insensitive); return `{ valid: true, error: null }` otherwise

- [x] 4. Transaction mutations
  - [x] 4.1 Implement `addTransaction(state, name, amount, category)`: return a new `AppState` with a new `Transaction` object (using `crypto.randomUUID()` or `Date.now().toString()` fallback for `id`, and `Date.now()` for `timestamp`) appended to `transactions`
  - [x] 4.2 Implement `deleteTransaction(state, id)`: return a new `AppState` with the transaction matching `id` removed from `transactions`
  - [x] 4.3 Implement `addCategory(state, name)`: return a new `AppState` with `name` appended to `categories`

- [x] 5. Rendering — balance and transaction list
  - [x] 5.1 Implement `renderBalance(total)`: update the `#balance-display` element's text content to show the formatted total (e.g., `"Total Spent: $45.50"`)
  - [x] 5.2 Implement `getSortedTransactions(transactions, sortKey)`: return a new sorted array without mutating the input; support `"amount-asc"`, `"amount-desc"`, `"category-az"`, and `"default"` (sort by `timestamp` ascending)
  - [x] 5.3 Implement `renderList(transactions, sortKey)`: clear `#transaction-list`, apply `getSortedTransactions`, and render one `<li>` per transaction showing name, amount, category, and a delete button; show the empty-state message when the array is empty
  - [x] 5.4 Wire the delete button click via event delegation on `#transaction-list`: on click, call `deleteTransaction`, `saveState`, and `renderAll`

- [x] 6. Rendering — pie chart
  - [x] 6.1 Implement `getCategoryTotals(transactions)`: return `{ [category]: number }` summing amounts per category; exclude categories with zero total
  - [x] 6.2 Implement `renderChart(categoryTotals)`: on first call, create a `Chart` instance on `#spending-chart` and store it in module-level `chartInstance`; on subsequent calls, update `chartInstance.data` and call `chartInstance.update()`; show `#chart-empty-state` and hide the canvas when `categoryTotals` is empty, and vice versa

- [x] 7. Form handling — add transaction
  - [x] 7.1 Implement the `#transaction-form` submit handler: read name, amount, and category values; call `validateTransaction`; display errors in `#form-errors` if invalid; if valid, call `addTransaction`, `saveState`, `renderAll`, and reset the form fields

- [x] 8. Rendering — full render cycle
  - [x] 8.1 Implement `renderAll(state)`: compute the balance sum, call `renderBalance`, `renderList`, `renderChart`, and `renderSummary` in sequence

- [x] 9. Custom categories
  - [x] 9.1 Implement the custom category submit flow in the form handler: read the `#custom-category` input; call `validateCategory`; if invalid, display an error; if valid, call `addCategory`, `saveState`, update the `#category-select` dropdown, and clear the custom category input
  - [x] 9.2 Implement `populateCategoryDropdown(categories)`: clear and repopulate `#category-select` with the current categories list; call this from `init()` and after adding a custom category

- [x] 10. Monthly summary view
  - [x] 10.1 Implement `getMonthlySummary(transactions)`: return `{ "YYYY-MM": { [category]: number } }` by deriving the month key from `transaction.timestamp` using `new Date(timestamp)`; exclude months with no transactions
  - [x] 10.2 Implement `renderSummary(transactions)`: build and inject HTML into `#monthly-summary-content` showing each month and its per-category totals; show an empty-state message when no transactions exist
  - [x] 10.3 Wire the `#toggle-view` button: toggle visibility between `#list-view` and `#summary-view` and update the button label accordingly

- [x] 11. Sort control
  - [x] 11.1 Wire the `#sort-control` change handler: update `appState.sortKey`, call `saveState`, and call `renderList` with the new sort key (do not call `renderAll` — only the list needs to re-render)

- [x] 12. Accessibility and styling polish
  - [x] 12.1 Ensure `#form-errors` has `aria-live="polite"` and `role="alert"` in the HTML
  - [x] 12.2 Ensure the `#spending-chart` canvas has `aria-label="Spending by category pie chart"` and `role="img"`
  - [x] 12.3 Ensure all interactive elements (form inputs, buttons, select) have visible focus styles in `css/styles.css`
  - [x] 12.4 Verify color contrast for text and UI elements meets WCAG 2.1 AA in `css/styles.css`

- [x] 13. Property-based tests
  - [x] 13.1 Set up a test file (e.g., `tests/app.test.js`) and install/reference fast-check; write a test runner script that can be run with `node` or a lightweight test runner without a build step
  - [x] 13.2 Write property test `prop_validation_rejects_invalid`: generate inputs with empty/whitespace names or non-positive amounts; assert `validateTransaction` returns `valid: false` — **Feature: expense-budget-visualizer, Property 1**
  - [x] 13.3 Write property test `prop_add_transaction_persists`: generate valid (name, amount, category) tuples; assert the transaction appears in the state returned by `addTransaction` — **Feature: expense-budget-visualizer, Property 2**
  - [x] 13.4 Write property test `prop_delete_transaction_removes`: generate a state with at least one transaction; assert the deleted transaction is absent from the state returned by `deleteTransaction` — **Feature: expense-budget-visualizer, Property 3**
  - [x] 13.5 Write property test `prop_balance_equals_sum`: generate arrays of transactions with random positive amounts; assert the computed balance equals the arithmetic sum — **Feature: expense-budget-visualizer, Property 5**
  - [x] 13.6 Write property test `prop_category_totals_correct`: generate arrays of transactions; assert `getCategoryTotals` returns correct per-category sums — **Feature: expense-budget-visualizer, Property 6**
  - [x] 13.7 Write property test `prop_state_persistence_roundtrip`: generate valid `AppState` objects; assert `loadState(saveState(state))` produces a deeply equal state — **Feature: expense-budget-visualizer, Property 7**
  - [x] 13.8 Write property test `prop_category_validation`: generate empty/whitespace strings and strings already in the categories list; assert `validateCategory` returns `valid: false`; generate valid new names and assert `valid: true` — **Feature: expense-budget-visualizer, Property 8**
  - [x] 13.9 Write property test `prop_monthly_summary_correct`: generate arrays of transactions with varying timestamps; assert `getMonthlySummary` groups them correctly by `"YYYY-MM"` key and sums amounts per category — **Feature: expense-budget-visualizer, Property 9**
  - [x] 13.10 Write property test `prop_sort_correctness`: generate arrays of transactions and all four sort keys; assert `getSortedTransactions` returns correctly ordered arrays and does not mutate the input — **Feature: expense-budget-visualizer, Property 10**

- [x] 14. Example-based unit tests
  - [x] 14.1 Write test: empty transaction list shows empty-state message in `#transaction-list` (Req 2.4)
  - [x] 14.2 Write test: chart canvas is hidden and `#chart-empty-state` is shown when no transactions exist (Req 4.5)
  - [x] 14.3 Write test: when `localStorage.getItem` throws, `loadState` returns null and `showStorageWarning` is called (Req 5.3)
  - [x] 14.4 Write test: form fields are cleared after a successful transaction submission (Req 1.5)
  - [x] 14.5 Write test: monthly summary shows empty-state message when no transactions exist (Req 7.4)

- [ ] 15. Cross-browser smoke test
  - [x] 15.1 Manually verify the app loads and all core flows work in Chrome, Firefox, Edge, and Safari (TC-3)
  - [x] 15.2 Manually verify adding 200 transactions and confirming all UI updates complete within 100 ms (NFR-2)
