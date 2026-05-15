# Requirements Document

## Introduction

The Expense & Budget Visualizer is a client-side web application that allows users to track personal spending by adding transactions, viewing a categorized transaction list, monitoring a running total balance, and visualizing spending distribution through a pie chart. The application runs entirely in the browser using HTML, CSS, and vanilla JavaScript, with all data persisted in the browser's Local Storage. No backend server or build tooling is required.

The application also supports three optional enhancements: custom spending categories, a monthly summary view, and sorting of the transaction list.

---

## Glossary

- **App**: The Expense & Budget Visualizer web application.
- **Transaction**: A single spending record consisting of an item name, a monetary amount, and a category.
- **Category**: A label grouping transactions by type. Default categories are Food, Transport, and Fun. Users may also define custom categories.
- **Transaction List**: The scrollable UI component that displays all recorded transactions.
- **Balance**: The running total of all transaction amounts, displayed prominently in the UI.
- **Chart**: The pie chart component that visualizes spending distribution by category.
- **Local_Storage**: The browser's `localStorage` API used to persist transaction data client-side.
- **Input_Form**: The UI form used to enter a new transaction's name, amount, and category.
- **Monthly_Summary**: A view that aggregates and displays total spending per category, grouped by calendar month.
- **Sort_Control**: A UI control that allows the user to reorder the Transaction List by amount or category.
- **Spending_Limit**: A user-defined monetary threshold per category, above which the App highlights overspending.

---

## Requirements

### Requirement 1: Add a Transaction

**User Story:** As a user, I want to fill in a form and submit a new transaction, so that I can record my spending.

#### Acceptance Criteria

1. THE Input_Form SHALL contain a text field for item name, a numeric field for amount, and a dropdown for category selection.
2. WHEN the user submits the Input_Form with all fields filled and a valid positive amount, THE App SHALL add the transaction to the Transaction List and persist it to Local_Storage.
3. WHEN the user submits the Input_Form with one or more empty fields, THE App SHALL display an inline validation error identifying the missing field(s) and SHALL NOT add a transaction.
4. WHEN the user submits the Input_Form with an amount that is not a positive number, THE App SHALL display a validation error and SHALL NOT add a transaction.
5. WHEN a transaction is successfully added, THE App SHALL clear the Input_Form fields to their default empty state.

---

### Requirement 2: View and Delete Transactions

**User Story:** As a user, I want to see all my recorded transactions in a scrollable list and remove ones I no longer need, so that I can manage my spending history.

#### Acceptance Criteria

1. THE Transaction List SHALL display each transaction's item name, amount, and category.
2. WHEN the Transaction List contains more items than the visible area, THE Transaction List SHALL be scrollable to reveal all items.
3. WHEN the user activates the delete control for a transaction, THE App SHALL remove that transaction from the Transaction List and from Local_Storage.
4. WHEN all transactions are deleted, THE Transaction List SHALL display an empty-state message indicating no transactions exist.

---

### Requirement 3: Display Total Balance

**User Story:** As a user, I want to see my total spending balance at the top of the page, so that I always know how much I have spent in total.

#### Acceptance Criteria

1. THE App SHALL display the Balance at the top of the page at all times.
2. WHEN a transaction is added, THE App SHALL update the Balance to reflect the new total without requiring a page reload.
3. WHEN a transaction is deleted, THE App SHALL update the Balance to reflect the new total without requiring a page reload.
4. WHEN no transactions exist, THE App SHALL display a Balance of zero.

---

### Requirement 4: Visualize Spending by Category

**User Story:** As a user, I want to see a pie chart of my spending by category, so that I can understand where my money is going.

#### Acceptance Criteria

1. THE Chart SHALL render a pie chart that shows each category's share of total spending.
2. WHEN a transaction is added, THE Chart SHALL update automatically to reflect the new spending distribution.
3. WHEN a transaction is deleted, THE Chart SHALL update automatically to reflect the revised spending distribution.
4. WHEN only one category has transactions, THE Chart SHALL render a full circle representing 100% for that category.
5. WHEN no transactions exist, THE Chart SHALL display a placeholder or empty state instead of an empty chart.

---

### Requirement 5: Persist Data Across Sessions

**User Story:** As a user, I want my transactions to be saved between browser sessions, so that I do not lose my data when I close or refresh the page.

#### Acceptance Criteria

1. WHEN the App loads, THE App SHALL read all previously stored transactions from Local_Storage and render them in the Transaction List, Balance, and Chart.
2. WHEN a transaction is added or deleted, THE App SHALL write the updated transaction list to Local_Storage before updating the UI.
3. IF Local_Storage is unavailable or returns a parse error, THEN THE App SHALL initialize with an empty transaction list and display a non-blocking warning to the user.

---

### Requirement 6: Custom Categories

**User Story:** As a user, I want to create my own spending categories beyond the defaults, so that I can organize transactions in a way that fits my lifestyle.

#### Acceptance Criteria

1. THE Input_Form SHALL provide a mechanism for the user to enter a new custom category name in addition to selecting from existing categories.
2. WHEN the user submits a valid custom category name, THE App SHALL add that category to the category dropdown and make it available for future transactions.
3. WHEN a custom category is added, THE App SHALL persist the updated category list to Local_Storage.
4. WHEN the App loads, THE App SHALL restore all previously saved custom categories from Local_Storage and include them in the category dropdown.
5. IF the user submits an empty or duplicate category name, THEN THE App SHALL display a validation error and SHALL NOT add the category.

---

### Requirement 7: Monthly Summary View

**User Story:** As a user, I want to view a summary of my spending grouped by month, so that I can track how my expenses change over time.

#### Acceptance Criteria

1. THE App SHALL provide a Monthly_Summary view that groups transactions by calendar month and displays the total amount spent per category for each month.
2. WHEN the user navigates to the Monthly_Summary view, THE App SHALL display each month for which at least one transaction exists.
3. WHEN a transaction is added or deleted, THE Monthly_Summary SHALL reflect the updated totals for the affected month.
4. WHEN no transactions exist, THE Monthly_Summary SHALL display an empty-state message indicating no data is available.

---

### Requirement 8: Sort Transactions

**User Story:** As a user, I want to sort my transaction list by amount or category, so that I can quickly find and compare entries.

#### Acceptance Criteria

1. THE App SHALL provide a Sort_Control that allows the user to sort the Transaction List by amount (ascending or descending) or by category (alphabetical).
2. WHEN the user selects a sort option, THE App SHALL reorder the Transaction List according to the selected criterion without modifying the underlying stored data.
3. WHEN a new transaction is added while a sort option is active, THE App SHALL insert the new transaction into the correct position according to the active sort criterion.
4. WHEN the user clears or resets the sort, THE App SHALL display transactions in the order they were originally added.

---

## Technical Constraints

- TC-1: THE App SHALL be implemented using only HTML, CSS, and vanilla JavaScript with no frontend frameworks.
- TC-2: THE App SHALL use only one CSS file located in `css/` and only one JavaScript file located in `js/`.
- TC-3: THE App SHALL function correctly in current stable versions of Chrome, Firefox, Edge, and Safari without requiring installation or a build step.
- TC-4: THE App SHALL use the browser Local_Storage API as the sole data persistence mechanism with no backend server.

---

## Non-Functional Requirements

- NFR-1: THE App SHALL present a clean, minimal interface that requires no configuration or setup to use.
- NFR-2: WHEN the user adds or deletes a transaction, THE App SHALL update all affected UI components (Balance, Transaction List, Chart) within 100ms on a modern desktop browser.
- NFR-3: THE App SHALL apply consistent typography, spacing, and color contrast sufficient to meet WCAG 2.1 AA readability guidelines.
