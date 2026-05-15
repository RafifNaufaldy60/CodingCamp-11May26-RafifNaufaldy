// ============================================================
// IMPORTS — pure functions live in js/pure.js
// ============================================================

import {
    validateTransaction,
    validateCategory,
    addTransaction,
    deleteTransaction,
    addCategory,
    getCategoryTotals,
    getMonthlySummary,
    getSortedTransactions,
} from "./pure.js";

// ============================================================
// STATE
// ============================================================

const DEFAULT_CATEGORIES = ["Food", "Transport", "Fun"];

/**
 * @typedef {{ id: string, name: string, amount: number, category: string, timestamp: number }} Transaction
 * @typedef {{ transactions: Transaction[], categories: string[], sortKey: string }} AppState
 */

/** @type {AppState|null} */
let appState = null;

/** @type {import('chart.js').Chart|null} */
let chartInstance = null;

// ============================================================
// PERSISTENCE
// ============================================================

function loadState() {
    try {
        const raw = localStorage.getItem("expense-visualizer-state");
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        // Defensive shape check
        if (!parsed || !Array.isArray(parsed.transactions) || !Array.isArray(parsed.categories)) {
            return null;
        }
        return parsed;
    } catch (e) {
        showStorageWarning();
        return null;
    }
}

function saveState(state) {
    try {
        localStorage.setItem("expense-visualizer-state", JSON.stringify(state));
    } catch (e) {
        // localStorage may be unavailable; silently ignore
    }
}

// (validateTransaction, validateCategory, addTransaction, deleteTransaction,
//  addCategory — all imported from ./pure.js above)

// ============================================================
// RENDERING
// ============================================================

/**
 * Format a number as Indonesian Rupiah using the id-ID locale.
 * Produces output like "Rp15.000" or "Rp150.000".
 * Whole rupiah only — IDR does not use fractional units in practice.
 */
const IDR_FORMAT = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
});

function formatIDR(amount) {
    return IDR_FORMAT.format(amount);
}

function showStorageWarning() {
    if (document.getElementById("storage-warning")) return; // already shown
    const banner = document.createElement("div");
    banner.id = "storage-warning";
    banner.setAttribute("role", "alert");
    banner.textContent =
        "Warning: localStorage is unavailable. Your data will not be saved between sessions.";
    const main = document.querySelector("main");
    if (main) {
        main.insertBefore(banner, main.firstChild);
    } else {
        document.body.insertBefore(banner, document.body.firstChild);
    }
}

function populateCategoryDropdown(categories) {
    const select = document.getElementById("category-select");
    if (!select) return;

    // Clear existing options
    select.innerHTML = "";

    // Repopulate with current categories
    categories.forEach((cat) => {
        const option = document.createElement("option");
        option.value = cat;
        option.textContent = cat;
        select.appendChild(option);
    });
}

function renderAll(state) {
    const total = state.transactions.reduce((sum, t) => sum + t.amount, 0);
    renderBalance(total);
    renderList(state.transactions, state.sortKey);
    renderChart(getCategoryTotals(state.transactions));
    renderSummary(state.transactions);
}

function renderBalance(total) {
    const el = document.getElementById("balance-display");
    if (el) {
        el.textContent = "Total Spent: " + formatIDR(total);
    }
}

function renderSummary(transactions) {
    const container = document.getElementById("monthly-summary-content");
    if (!container) return;
    container.innerHTML = "";

    if (transactions.length === 0) {
        const msg = document.createElement("p");
        msg.className = "empty-state";
        msg.textContent = "No transactions yet. Add one to see your monthly summary!";
        container.appendChild(msg);
        return;
    }

    const summary = getMonthlySummary(transactions);
    // Sort months chronologically (oldest first)
    const sortedMonths = Object.keys(summary).sort();

    sortedMonths.forEach((monthKey) => {
        const block = document.createElement("div");
        block.className = "month-block";

        const heading = document.createElement("div");
        heading.className = "month-heading";
        // Format "YYYY-MM" as a readable label, e.g. "Maret 2024"
        const [year, month] = monthKey.split("-");
        const label = new Date(Number(year), Number(month) - 1, 1)
            .toLocaleString("id-ID", { month: "long", year: "numeric" });
        heading.textContent = label;

        const list = document.createElement("ul");
        list.className = "month-categories";

        const categories = summary[monthKey];
        Object.entries(categories).forEach(([cat, total]) => {
            const li = document.createElement("li");
            const catSpan = document.createElement("span");
            catSpan.textContent = cat;
            const amtSpan = document.createElement("span");
            amtSpan.textContent = formatIDR(total);
            li.appendChild(catSpan);
            li.appendChild(amtSpan);
            list.appendChild(li);
        });

        block.appendChild(heading);
        block.appendChild(list);
        container.appendChild(block);
    });
}

function renderList(transactions, sortKey) {
    const list = document.getElementById("transaction-list");
    if (!list) return;
    list.innerHTML = "";

    if (transactions.length === 0) {
        const li = document.createElement("li");
        li.className = "empty-state";
        li.textContent = "No transactions yet. Add one above!";
        list.appendChild(li);
        return;
    }

    const sorted = getSortedTransactions(transactions, sortKey);
    sorted.forEach((t) => {
        const li = document.createElement("li");
        li.dataset.id = t.id;

        const nameSpan = document.createElement("span");
        nameSpan.className = "transaction-name";
        nameSpan.textContent = t.name;

        const amountSpan = document.createElement("span");
        amountSpan.className = "transaction-amount";
        amountSpan.textContent = formatIDR(t.amount);

        const categorySpan = document.createElement("span");
        categorySpan.className = "transaction-category";
        categorySpan.textContent = t.category;

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "delete-btn";
        deleteBtn.type = "button";
        deleteBtn.dataset.id = t.id;
        deleteBtn.setAttribute("aria-label", "Delete " + t.name);
        deleteBtn.textContent = "Delete";

        li.appendChild(nameSpan);
        li.appendChild(categorySpan);
        li.appendChild(amountSpan);
        li.appendChild(deleteBtn);
        list.appendChild(li);
    });
}

// (getCategoryTotals, getMonthlySummary — imported from ./pure.js above)

function renderChart(categoryTotals) {
    const canvas = document.getElementById("spending-chart");
    const emptyState = document.getElementById("chart-empty-state");
    if (!canvas || !emptyState) return;

    const labels = Object.keys(categoryTotals);
    const data = Object.values(categoryTotals);
    const isEmpty = labels.length === 0;

    if (isEmpty) {
        canvas.hidden = true;
        emptyState.hidden = false;
        return;
    }

    canvas.hidden = false;
    emptyState.hidden = true;

    const COLORS = [
        "#4361ee", "#f72585", "#4cc9f0", "#7209b7", "#3a0ca3",
        "#f3722c", "#43aa8b", "#90be6d", "#f9c74f", "#277da1",
    ];

    if (!chartInstance) {
        chartInstance = new Chart(canvas, {
            type: "pie",
            data: {
                labels,
                datasets: [
                    {
                        data,
                        backgroundColor: labels.map((_, i) => COLORS[i % COLORS.length]),
                        borderWidth: 2,
                        borderColor: "#ffffff",
                    },
                ],
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: "bottom",
                    },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => {
                                return " " + ctx.label + ": " + formatIDR(ctx.parsed);
                            },
                        },
                    },
                },
            },
        });
    } else {
        chartInstance.data.labels = labels;
        chartInstance.data.datasets[0].data = data;
        chartInstance.data.datasets[0].backgroundColor = labels.map(
            (_, i) => COLORS[i % COLORS.length]
        );
        chartInstance.update();
    }
}

// (getSortedTransactions — imported from ./pure.js above)

// ============================================================
// EVENT HANDLERS
// ============================================================

function initSortHandler() {
    const sortControl = document.getElementById("sort-control");
    if (!sortControl) return;
    sortControl.addEventListener("change", (e) => {
        appState.sortKey = e.target.value;
        saveState(appState);
        renderList(appState.transactions, appState.sortKey);
    });
}

function initToggleViewHandler() {
    const btn = document.getElementById("toggle-view");
    const listView = document.getElementById("list-view");
    const summaryView = document.getElementById("summary-view");
    if (!btn || !listView || !summaryView) return;

    btn.addEventListener("click", () => {
        const showingSummary = !summaryView.hidden;
        if (showingSummary) {
            // Switch back to list view
            summaryView.hidden = true;
            listView.hidden = false;
            btn.textContent = "Monthly Summary";
        } else {
            // Switch to summary view
            listView.hidden = true;
            summaryView.hidden = false;
            btn.textContent = "Transaction List";
        }
    });
}

function initDeleteHandler() {
    const list = document.getElementById("transaction-list");
    if (!list) return;
    list.addEventListener("click", (e) => {
        const btn = e.target.closest(".delete-btn");
        if (!btn) return;
        const id = btn.dataset.id;
        if (!id) return;
        appState = deleteTransaction(appState, id);
        saveState(appState);
        renderAll(appState);
    });
}

function initFormHandler() {
    const form = document.getElementById("transaction-form");
    const errorsEl = document.getElementById("form-errors");
    if (!form) return;

    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const name = document.getElementById("item-name").value;
        const amount = document.getElementById("item-amount").value;
        const category = document.getElementById("category-select").value;
        const customCategoryInput = document.getElementById("custom-category");
        const customCategoryName = customCategoryInput ? customCategoryInput.value.trim() : "";

        // Clear previous errors
        if (errorsEl) errorsEl.innerHTML = "";

        // Handle custom category first (if provided)
        if (customCategoryName) {
            const catResult = validateCategory(customCategoryName, appState.categories);
            if (!catResult.valid) {
                if (errorsEl) {
                    const ul = document.createElement("ul");
                    const li = document.createElement("li");
                    li.textContent = catResult.error;
                    ul.appendChild(li);
                    errorsEl.appendChild(ul);
                }
                return;
            }
            appState = addCategory(appState, customCategoryName);
            saveState(appState);
            populateCategoryDropdown(appState.categories);
            if (customCategoryInput) customCategoryInput.value = "";
            // Select the newly added category
            const select = document.getElementById("category-select");
            if (select) select.value = customCategoryName.trim();
        }

        // Validate transaction
        const result = validateTransaction(name, amount);
        if (!result.valid) {
            if (errorsEl) {
                const ul = document.createElement("ul");
                result.errors.forEach((err) => {
                    const li = document.createElement("li");
                    li.textContent = err;
                    ul.appendChild(li);
                });
                errorsEl.appendChild(ul);
            }
            return;
        }

        // Get the (possibly updated) category value
        const finalCategory = document.getElementById("category-select").value || category;

        // Add transaction
        appState = addTransaction(appState, name, amount, finalCategory);
        saveState(appState);
        renderAll(appState);

        // Reset form fields
        document.getElementById("item-name").value = "";
        document.getElementById("item-amount").value = "";
        if (errorsEl) errorsEl.innerHTML = "";
    });
}

// ============================================================
// INIT
// ============================================================

function init() {
    const saved = loadState();
    appState = saved !== null
        ? saved
        : { transactions: [], categories: [...DEFAULT_CATEGORIES], sortKey: "default" };
    populateCategoryDropdown(appState.categories);
    initDeleteHandler();
    initFormHandler();
    initSortHandler();
    initToggleViewHandler();
    renderAll(appState);
}

document.addEventListener("DOMContentLoaded", init);
