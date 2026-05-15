# Design Document

## Overview

The Expense & Budget Visualizer is a single-page, client-side web application built with plain HTML, CSS, and vanilla JavaScript. It lets users record spending transactions, view a running balance, browse a categorized transaction list, and visualize spending distribution through a pie chart powered by Chart.js (loaded via CDN). All data is persisted in the browser's `localStorage` — no server, no build step, no framework.

The application is delivered as three files:

| File             | Purpose                         |
| ---------------- | ------------------------------- |
| `index.html`     | Markup, layout, CDN script tags |
| `css/styles.css` | All visual styling              |
| `js/app.js`      | All application logic           |

Three optional features are included in scope: custom categories, a monthly summary view, and sort controls for the transaction list.

---

## Architecture

The application follows a simple **data → render** cycle. All state lives in a single in-memory object (`AppState`) that is the authoritative source of truth. Every user action mutates `AppState`, persists it to `localStorage`, and then triggers a full re-render of the affected UI regions.

```mermaid
flowchart TD
    User([User Action]) --> Handler[Event Handler in app.js]
    Handler --> Validate{Validate Input}
    Validate -- invalid --> ShowError[Display Inline Error]
    Validate -- valid --> Mutate[Mutate AppState]
    Mutate --> Persist[Write to localStorage]
    Persist --> Render[Re-render UI Components]
    Render --> Balance[Balance Display]
    Render --> List[Transaction List]
    Render --> Chart[Pie Chart]
    Render --> Summary[Monthly Summary]
    Load([Page Load]) --> ReadLS[Read localStorage]
    ReadLS --> Hydrate[Hydrate AppState]
    Hydrate --> Render
```

**Key design decisions:**

- **No virtual DOM / diffing**: The app re-renders affected sections on every state change. Given the expected data volume (hundreds of transactions at most), this is fast enough to meet the 100 ms NFR without any optimization layer.
- **Single JS file**: All logic — state management, validation, rendering, persistence — lives in `js/app.js`. Functions are organized into clearly named sections with comments.
- **Chart.js via CDN**: Avoids any build tooling while providing a production-quality charting library. The chart instance is stored in a module-level variable and updated (not recreated) on each state change.
- **Event delegation**: A single click listener on the transaction list container handles delete actions for all rows, avoiding per-row listener leaks.

---

## Components and Interfaces

### HTML Structure (`index.html`)

```
<body>
  <header>
    <h1>Expense & Budget Visualizer</h1>
    <div id="balance-display">Total Spent: $0.00</div>
  </header>

  <main>
    <!-- Input Form -->
    <section id="form-section">
      <form id="transaction-form">
        <input id="item-name" type="text" placeholder="Item name" />
        <input id="item-amount" type="number" min="0.01" step="0.01" />
        <select id="category-select">...</select>
        <input id="custom-category" type="text" placeholder="New category" />
        <button type="submit">Add Transaction</button>
      </form>
      <div id="form-errors" aria-live="polite"></div>
    </section>

    <!-- Controls: Sort + View Toggle -->
    <section id="controls-section">
      <select id="sort-control">
        <option value="default">Original order</option>
        <option value="amount-asc">Amount ↑</option>
        <option value="amount-desc">Amount ↓</option>
        <option value="category-az">Category A–Z</option>
      </select>
      <button id="toggle-view">Monthly Summary</button>
    </section>

    <!-- Transaction List View -->
    <section id="list-view">
      <ul id="transaction-list" aria-label="Transaction list"></ul>
    </section>

    <!-- Monthly Summary View (hidden by default) -->
    <section id="summary-view" hidden>
      <div id="monthly-summary-content"></div>
    </section>

    <!-- Chart -->
    <section id="chart-section">
      <canvas id="spending-chart" aria-label="Spending by category pie chart" role="img"></canvas>
      <p id="chart-empty-state" hidden>No transactions yet.</p>
    </section>
  </main>
</body>
```

### JavaScript Module Structure (`js/app.js`)

The file is organized into the following logical sections, separated by block comments:

| Section            | Responsibility                                                             |
| ------------------ | -------------------------------------------------------------------------- |
| **State**          | `AppState` object definition and `loadState` / `saveState` helpers         |
| **Validation**     | `validateTransaction(name, amount)` and `validateCategory(name)`           |
| **Mutations**      | `addTransaction`, `deleteTransaction`, `addCategory`                       |
| **Rendering**      | `renderAll`, `renderBalance`, `renderList`, `renderChart`, `renderSummary` |
| **Sorting**        | `getSortedTransactions(transactions, sortKey)`                             |
| **Event Handlers** | Form submit, delete clicks, sort change, view toggle                       |
| **Init**           | `init()` called on `DOMContentLoaded`                                      |

#### Key Function Signatures

```js
// State
function loadState()                          // → AppState | null
function saveState(state)                     // → void

// Validation
function validateTransaction(name, amount)    // → { valid: boolean, errors: string[] }
function validateCategory(name, existing)     // → { valid: boolean, error: string | null }

// Mutations (all return updated state, do not mutate in place)
function addTransaction(state, name, amount, category)  // → AppState
function deleteTransaction(state, id)                   // → AppState
function addCategory(state, name)                       // → AppState

// Rendering
function renderAll(state)                     // → void
function renderBalance(total)                 // → void
function renderList(transactions, sortKey)    // → void
function renderChart(categoryTotals)          // → void (updates existing Chart instance)
function renderSummary(transactions)          // → void

// Sorting
function getSortedTransactions(transactions, sortKey)  // → Transaction[]

// Aggregation
function getCategoryTotals(transactions)      // → { [category: string]: number }
function getMonthlySummary(transactions)      // → { [monthKey: string]: { [category: string]: number } }
```

### Chart.js Integration

A single `Chart` instance is created on `init()` and stored in a module-level variable `chartInstance`. On each render cycle, `chartInstance.data.labels` and `chartInstance.data.datasets[0].data` are updated and `chartInstance.update()` is called — avoiding the cost of destroying and recreating the canvas element.

---

## Data Models

### `AppState`

The single in-memory state object. This is what gets serialized to and from `localStorage`.

```js
{
  transactions: Transaction[],   // ordered by insertion time (oldest first)
  categories: string[],          // includes defaults + custom; order preserved
  sortKey: string                // active sort: "default" | "amount-asc" | "amount-desc" | "category-az"
}
```

### `Transaction`

```js
{
  id: string,        // crypto.randomUUID() or Date.now().toString() fallback
  name: string,      // item name, non-empty string
  amount: number,    // positive float, stored as number (not string)
  category: string,  // must match a value in AppState.categories
  timestamp: number  // Date.now() at time of creation; used for month grouping
}
```

### Default Categories

```js
const DEFAULT_CATEGORIES = ["Food", "Transport", "Fun"];
```

### `localStorage` Schema

All data is stored under a single key:

```
Key:   "expense-visualizer-state"
Value: JSON.stringify(AppState)
```

On load, the value is parsed with `JSON.parse`. If the key is absent, `AppState` is initialized with `DEFAULT_CATEGORIES` and an empty `transactions` array. If parsing throws, the app initializes with defaults and shows a non-blocking warning banner.

### Derived Data (computed at render time, never stored)

```js
// Category totals for the pie chart
{ [category: string]: number }   // e.g. { Food: 45.50, Transport: 12.00 }

// Monthly summary
{
  "2024-03": { Food: 30.00, Transport: 10.00 },
  "2024-04": { Fun: 25.00 }
}
// monthKey format: "YYYY-MM" derived from transaction.timestamp
```

---

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: Transaction validation rejects all invalid inputs

_For any_ combination of transaction inputs where the name is empty or whitespace-only, or the amount is not a positive number (zero, negative, NaN, or non-numeric), `validateTransaction` SHALL return `valid: false` with a non-empty `errors` array, and no transaction SHALL be added to state.

**Validates: Requirements 1.3, 1.4**

---

### Property 2: Adding a valid transaction persists it to state

_For any_ valid transaction (non-empty name, positive numeric amount, existing category), calling `addTransaction` SHALL result in the transaction appearing in `state.transactions`, and the serialized state written to `localStorage` SHALL contain that transaction.

**Validates: Requirements 1.2, 5.2**

---

### Property 3: Deleting a transaction removes it from state

_For any_ state containing at least one transaction, calling `deleteTransaction` with a given transaction's `id` SHALL result in that transaction being absent from `state.transactions`, and the updated state SHALL be persisted to `localStorage`.

**Validates: Requirements 2.3**

---

### Property 4: Transaction list renders all required fields

_For any_ non-empty array of transactions, `renderList` SHALL produce DOM output where each transaction's item name, amount, and category are all present in the corresponding list item.

**Validates: Requirements 2.1**

---

### Property 5: Balance equals the sum of all transaction amounts

_For any_ state (including empty), the value displayed by `renderBalance` SHALL equal the arithmetic sum of all `transaction.amount` values in `state.transactions`. When the array is empty, the displayed balance SHALL be zero.

**Validates: Requirements 3.2, 3.3, 3.4**

---

### Property 6: Category totals correctly aggregate spending by category

_For any_ array of transactions, `getCategoryTotals` SHALL return an object where each key is a category name and each value equals the sum of `amount` for all transactions belonging to that category. No category with zero transactions SHALL appear in the result.

**Validates: Requirements 4.1**

---

### Property 7: State persistence round-trip preserves all data

_For any_ valid `AppState` (including custom categories and transactions), calling `saveState` followed by `loadState` SHALL produce an object that is deeply equal to the original state — all transactions, categories, and the sort key SHALL be preserved without loss or corruption.

**Validates: Requirements 5.1, 6.3, 6.4**

---

### Property 8: Category validation rejects empty and duplicate names

_For any_ string that is empty, composed entirely of whitespace, or already present in `state.categories` (case-insensitive), `validateCategory` SHALL return `valid: false`. _For any_ non-empty, non-duplicate category name, `validateCategory` SHALL return `valid: true` and `addCategory` SHALL append it to `state.categories`.

**Validates: Requirements 6.5, 6.2**

---

### Property 9: Monthly summary correctly groups transactions by month and category

_For any_ array of transactions, `getMonthlySummary` SHALL return an object where:

- Each key is a `"YYYY-MM"` string derived from `transaction.timestamp`
- Each month's value is an object mapping category names to the sum of amounts for transactions in that month and category
- Every month that has at least one transaction SHALL appear as a key
- No month with zero transactions SHALL appear

**Validates: Requirements 7.1, 7.2**

---

### Property 10: Sorting produces correctly ordered results without mutating input

_For any_ array of transactions and any valid sort key (`"amount-asc"`, `"amount-desc"`, `"category-az"`, `"default"`), `getSortedTransactions` SHALL:

- Return a new array (not mutate the input)
- For `"amount-asc"`: return transactions ordered by amount ascending
- For `"amount-desc"`: return transactions ordered by amount descending
- For `"category-az"`: return transactions ordered alphabetically by category
- For `"default"`: return transactions ordered by `timestamp` ascending (insertion order)

**Validates: Requirements 8.2, 8.3, 8.4**

---

## Error Handling

### localStorage Unavailability

If `localStorage` is unavailable (e.g., private browsing with storage blocked) or `JSON.parse` throws on the stored value, the app catches the error, initializes `AppState` with `DEFAULT_CATEGORIES` and an empty `transactions` array, and renders a non-blocking warning banner at the top of the page. The banner does not block interaction.

```js
function loadState() {
  try {
    const raw = localStorage.getItem("expense-visualizer-state");
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    showStorageWarning();
    return null;
  }
}
```

### Form Validation Errors

Validation errors are displayed inline in the `#form-errors` element, which has `aria-live="polite"` so screen readers announce them. Errors are cleared on the next successful submission or when the user begins editing a field.

### Invalid Amount Input

The amount field uses `type="number"` with `min="0.01"` and `step="0.01"` for browser-native validation hints, but the app also validates in JavaScript to handle edge cases (e.g., `0`, negative values entered programmatically).

### Empty / Corrupt State

If the parsed state is missing expected fields (e.g., `transactions` is not an array), the app falls back to defaults rather than crashing. A defensive check in `loadState` validates the shape of the parsed object.

### Chart with No Data

When `state.transactions` is empty, the `<canvas>` element is hidden and a `#chart-empty-state` paragraph is shown instead. This prevents Chart.js from rendering an empty/broken chart.

---

## Testing Strategy

### Overview

The application uses a **dual testing approach**: example-based unit tests for specific behaviors and edge cases, and property-based tests for universal correctness properties. Both are run in a browser-compatible test environment (no build step required for the app itself, but tests may use a lightweight runner like [fast-check](https://github.com/dubzzz/fast-check) for property generation).

### Property-Based Testing

**Library**: [fast-check](https://github.com/dubzzz/fast-check) — a mature JavaScript PBT library with no framework dependencies.

**Configuration**: Each property test runs a minimum of **100 iterations**.

**Tag format**: Each property test is tagged with a comment:

```
// Feature: expense-budget-visualizer, Property N: <property text>
```

**Properties to implement** (one test per property):

| Test                               | Property    | Requirements  |
| ---------------------------------- | ----------- | ------------- |
| `prop_validation_rejects_invalid`  | Property 1  | 1.3, 1.4      |
| `prop_add_transaction_persists`    | Property 2  | 1.2, 5.2      |
| `prop_delete_transaction_removes`  | Property 3  | 2.3           |
| `prop_list_renders_all_fields`     | Property 4  | 2.1           |
| `prop_balance_equals_sum`          | Property 5  | 3.2, 3.3, 3.4 |
| `prop_category_totals_correct`     | Property 6  | 4.1           |
| `prop_state_persistence_roundtrip` | Property 7  | 5.1, 6.3, 6.4 |
| `prop_category_validation`         | Property 8  | 6.5, 6.2      |
| `prop_monthly_summary_correct`     | Property 9  | 7.1, 7.2      |
| `prop_sort_correctness`            | Property 10 | 8.2, 8.3, 8.4 |

### Example-Based Unit Tests

Unit tests cover specific scenarios and edge cases not captured by properties:

- **Empty state message**: Verify `#transaction-list` shows empty-state text when no transactions exist (Req 2.4)
- **Chart empty state**: Verify canvas is hidden and placeholder shown when no transactions exist (Req 4.5)
- **localStorage error handling**: Mock `localStorage` to throw; verify app initializes with defaults and shows warning (Req 5.3)
- **Form reset after add**: Verify form fields are cleared after a successful submission (Req 1.5)
- **Chart update on add/delete**: Verify `chartInstance.update()` is called after state changes (Req 4.2, 4.3)
- **Monthly summary empty state**: Verify empty-state message shown when no transactions exist (Req 7.4)

### Accessibility Testing

- Verify `aria-live="polite"` on `#form-errors` for screen reader announcements
- Verify `aria-label` on the chart canvas
- Manual check: keyboard navigation through form fields and delete buttons
- Manual check: color contrast meets WCAG 2.1 AA (NFR-3)

### Performance

- Manual smoke test: add 200 transactions and verify all UI updates complete within 100 ms (NFR-2)
- No automated performance tests are included given the simple client-side architecture
