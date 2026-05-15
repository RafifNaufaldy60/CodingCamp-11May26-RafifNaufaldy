// ============================================================
// PURE FUNCTIONS — exported for both app.js and tests
// ============================================================

// ============================================================
// VALIDATION
// ============================================================

export function validateTransaction(name, amount) {
    const errors = [];
    if (!name || typeof name !== "string" || name.trim() === "") {
        errors.push("Item name is required.");
    }
    const numAmount = Number(amount);
    if (amount === "" || amount === null || amount === undefined || isNaN(numAmount) || numAmount <= 0) {
        errors.push("Amount must be a positive number.");
    }
    return { valid: errors.length === 0, errors };
}

export function validateCategory(name, existing) {
    if (!name || typeof name !== "string" || name.trim() === "") {
        return { valid: false, error: "Category name cannot be empty." };
    }
    const trimmed = name.trim();
    const isDuplicate = existing.some(
        (cat) => cat.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (isDuplicate) {
        return { valid: false, error: `Category "${trimmed}" already exists.` };
    }
    return { valid: true, error: null };
}

// ============================================================
// MUTATIONS (return new state, never mutate in place)
// ============================================================

export function addTransaction(state, name, amount, category) {
    const id =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : Date.now().toString();
    const newTransaction = {
        id,
        name: name.trim(),
        amount: Number(amount),
        category,
        timestamp: Date.now(),
    };
    return {
        ...state,
        transactions: [...state.transactions, newTransaction],
    };
}

export function deleteTransaction(state, id) {
    return {
        ...state,
        transactions: state.transactions.filter((t) => t.id !== id),
    };
}

export function addCategory(state, name) {
    return {
        ...state,
        categories: [...state.categories, name.trim()],
    };
}

// ============================================================
// AGGREGATION
// ============================================================

export function getCategoryTotals(transactions) {
    const totals = {};
    transactions.forEach((t) => {
        if (t.amount > 0) {
            totals[t.category] = (totals[t.category] || 0) + t.amount;
        }
    });
    return totals;
}

export function getMonthlySummary(transactions) {
    const summary = {};
    transactions.forEach((t) => {
        const date = new Date(t.timestamp);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const key = `${year}-${month}`;
        if (!summary[key]) {
            summary[key] = {};
        }
        summary[key][t.category] = (summary[key][t.category] || 0) + t.amount;
    });
    return summary;
}

// ============================================================
// SORTING
// ============================================================

export function getSortedTransactions(transactions, sortKey) {
    const copy = [...transactions];
    switch (sortKey) {
        case "amount-asc":
            return copy.sort((a, b) => a.amount - b.amount);
        case "amount-desc":
            return copy.sort((a, b) => b.amount - a.amount);
        case "category-az":
            return copy.sort((a, b) => a.category.localeCompare(b.category));
        case "default":
        default:
            return copy.sort((a, b) => a.timestamp - b.timestamp);
    }
}
