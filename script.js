"use strict";

const TRANSACTIONS_KEY = "spendwise.transactions";
const THEME_KEY = "spendwise.theme";
const CATEGORIES = {
  expense: ["Food & Dining", "Transport", "Housing", "Utilities", "Shopping", "Health", "Entertainment", "Other"],
  income: ["Salary", "Freelance", "Investments", "Gifts", "Other"]
};

const elements = {
  dateLabel: document.getElementById("current-date"),
  form: document.getElementById("transaction-form"),
  description: document.getElementById("description"),
  amount: document.getElementById("amount"),
  type: document.getElementById("type"),
  category: document.getElementById("category"),
  date: document.getElementById("date"),
  totalBalance: document.getElementById("total-balance"),
  totalIncome: document.getElementById("total-income"),
  totalExpenses: document.getElementById("total-expenses"),
  monthlyIncome: document.getElementById("monthly-income"),
  monthlyExpenses: document.getElementById("monthly-expenses"),
  monthHeading: document.getElementById("month-heading"),
  monthName: document.getElementById("month-name"),
  list: document.getElementById("transaction-list"),
  count: document.getElementById("transaction-count"),
  search: document.getElementById("search"),
  filters: document.querySelectorAll(".filter-button"),
  emptyState: document.getElementById("empty-state"),
  emptyTitle: document.getElementById("empty-title"),
  emptyDescription: document.getElementById("empty-description"),
  themeToggle: document.getElementById("theme-toggle"),
  toast: document.getElementById("toast")
};

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});
const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric"
});

let transactions = loadTransactions();
let activeFilter = "all";
let toastTimeout;

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  // Build a local date so YYYY-MM-DD values don't shift a day through UTC conversion.
  return dateFormatter.format(new Date(year, month - 1, day));
}

function formatCurrency(amount) {
  return currencyFormatter.format(amount);
}

function loadTransactions() {
  try {
    const saved = localStorage.getItem(TRANSACTIONS_KEY);
    if (saved === null) return [];

    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new TypeError("Saved transactions are not a list.");

    return parsed.filter((item) =>
      item &&
      typeof item.id === "string" &&
      typeof item.description === "string" &&
      Number.isFinite(item.amount) &&
      item.amount > 0 &&
      (item.type === "income" || item.type === "expense") &&
      typeof item.category === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(item.date)
    );
  } catch (error) {
    console.error("SpendWise could not load saved transactions.", error);
    window.addEventListener("DOMContentLoaded", () => {
      showToast("Saved transactions could not be read. Check browser storage.");
    }, { once: true });
    return [];
  }
}

function saveTransactions() {
  try {
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
    return true;
  } catch (error) {
    console.error("SpendWise could not save transactions.", error);
    return false;
  }
}

function showToast(message) {
  window.clearTimeout(toastTimeout);
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");
  toastTimeout = window.setTimeout(() => {
    elements.toast.classList.remove("visible");
  }, 3500);
}

function populateCategories(type, selectedCategory) {
  const categories = CATEGORIES[type];
  elements.category.replaceChildren();

  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    elements.category.append(option);
  });

  if (selectedCategory && categories.includes(selectedCategory)) {
    elements.category.value = selectedCategory;
  }
}

function updateSummary() {
  const income = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const expenses = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const currentMonth = localDateString(new Date()).slice(0, 7);
  const monthlyTransactions = transactions.filter((transaction) => transaction.date.startsWith(currentMonth));
  const monthlyIncome = monthlyTransactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const monthlyExpenses = monthlyTransactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);

  elements.totalBalance.textContent = formatCurrency(income - expenses);
  elements.totalIncome.textContent = formatCurrency(income);
  elements.totalExpenses.textContent = formatCurrency(expenses);
  elements.monthlyIncome.textContent = formatCurrency(monthlyIncome);
  elements.monthlyExpenses.textContent = formatCurrency(monthlyExpenses);
}

function createTransactionRow(transaction) {
  const row = document.createElement("tr");
  const descriptionCell = document.createElement("td");
  const descriptionWrap = document.createElement("div");
  const symbol = document.createElement("span");
  const symbolSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const symbolPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
  const description = document.createElement("span");
  const categoryCell = document.createElement("td");
  const dateCell = document.createElement("td");
  const typeCell = document.createElement("td");
  const typeBadge = document.createElement("span");
  const amountCell = document.createElement("td");
  const actionCell = document.createElement("td");
  const deleteButton = document.createElement("button");
  const deleteSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const deletePath = document.createElementNS("http://www.w3.org/2000/svg", "path");

  descriptionWrap.className = "description-cell";
  symbol.className = `transaction-symbol${transaction.type === "expense" ? " expense" : ""}`;
  symbol.setAttribute("aria-hidden", "true");
  symbolSvg.setAttribute("viewBox", "0 0 20 20");
  symbolSvg.setAttribute("fill", "none");
  symbolPath.setAttribute("d", transaction.type === "income" ? "M5 15 15 5M6 5h9v9" : "M5 5l10 10M15 5v10H5");
  symbolPath.setAttribute("stroke", "currentColor");
  symbolPath.setAttribute("stroke-width", "1.7");
  symbolPath.setAttribute("stroke-linecap", "round");
  symbolPath.setAttribute("stroke-linejoin", "round");
  symbolSvg.append(symbolPath);
  symbol.append(symbolSvg);
  description.textContent = transaction.description;
  descriptionWrap.append(symbol, description);
  descriptionCell.append(descriptionWrap);

  categoryCell.textContent = transaction.category;
  dateCell.textContent = formatDate(transaction.date);
  typeBadge.className = `type-badge${transaction.type === "expense" ? " expense" : ""}`;
  typeBadge.textContent = transaction.type === "income" ? "Income" : "Expense";
  typeCell.append(typeBadge);

  amountCell.className = `amount-cell ${transaction.type}`;
  amountCell.textContent = `${transaction.type === "income" ? "+" : "−"}${formatCurrency(transaction.amount)}`;
  amountCell.setAttribute("aria-label", `${transaction.type === "income" ? "Income" : "Expense"} ${formatCurrency(transaction.amount)}`);

  deleteButton.className = "delete-button";
  deleteButton.type = "button";
  deleteButton.setAttribute("aria-label", `Delete ${transaction.description}`);
  deleteButton.title = "Delete transaction";
  deleteSvg.setAttribute("viewBox", "0 0 20 20");
  deleteSvg.setAttribute("fill", "none");
  deletePath.setAttribute("d", "M4 6h12m-10 0 .7 10h6.6L14 6M8 6V4h4v2m-3 3v4m2-4v4");
  deletePath.setAttribute("stroke", "currentColor");
  deletePath.setAttribute("stroke-width", "1.5");
  deletePath.setAttribute("stroke-linecap", "round");
  deletePath.setAttribute("stroke-linejoin", "round");
  deleteSvg.append(deletePath);
  deleteButton.append(deleteSvg);
  deleteButton.addEventListener("click", () => deleteTransaction(transaction.id));
  actionCell.append(deleteButton);

  row.append(descriptionCell, categoryCell, dateCell, typeCell, amountCell, actionCell);
  return row;
}

function renderTransactions() {
  const query = elements.search.value.trim().toLocaleLowerCase();
  const filtered = transactions
    .filter((transaction) => activeFilter === "all" || transaction.type === activeFilter)
    .filter((transaction) => {
      const searchable = `${transaction.description} ${transaction.category} ${transaction.date} ${transaction.type}`.toLocaleLowerCase();
      return searchable.includes(query);
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  elements.list.replaceChildren(...filtered.map(createTransactionRow));
  elements.count.textContent = `${transactions.length} ${transactions.length === 1 ? "transaction" : "transactions"}`;
  elements.emptyState.classList.toggle("visible", filtered.length === 0);

  if (filtered.length === 0 && transactions.length > 0) {
    elements.emptyTitle.textContent = "No matching transactions";
    elements.emptyDescription.textContent = "Try another search or filter to find what you’re looking for.";
  } else {
    elements.emptyTitle.textContent = "No transactions yet";
    elements.emptyDescription.textContent = "Add your first transaction to start understanding your money.";
  }
}

function deleteTransaction(id) {
  const transaction = transactions.find((item) => item.id === id);
  if (!transaction) return;
  const confirmed = window.confirm(`Delete "${transaction.description}"? This cannot be undone.`);
  if (!confirmed) return;

  transactions = transactions.filter((item) => item.id !== id);
  const saved = saveTransactions();
  updateSummary();
  renderTransactions();
  showToast(saved ? "Transaction deleted." : "Transaction deleted for this session, but could not be saved.");
}

function applyTheme(theme) {
  document.body.dataset.theme = theme;
  const nextTheme = theme === "dark" ? "light" : "dark";
  elements.themeToggle.setAttribute("aria-label", `Switch to ${nextTheme} mode`);
  elements.themeToggle.title = `Switch to ${nextTheme} mode`;
  document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#111915" : "#f5f8f6";
}

function loadTheme() {
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    return savedTheme === "dark" || savedTheme === "light" ? savedTheme : "light";
  } catch (error) {
    console.error("SpendWise could not load the saved theme.", error);
    return "light";
  }
}

function initialize() {
  const now = new Date();
  const month = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(now);
  elements.dateLabel.textContent = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(now);
  elements.date.value = localDateString(now);
  elements.monthHeading.textContent = month;
  elements.monthName.textContent = month;
  populateCategories(elements.type.value);
  applyTheme(loadTheme());
  updateSummary();
  renderTransactions();

  elements.type.addEventListener("change", () => populateCategories(elements.type.value));
  elements.form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!elements.form.reportValidity()) return;

    const amount = Number(elements.amount.value);
    if (!Number.isFinite(amount) || amount <= 0) {
      elements.amount.setCustomValidity("Enter an amount greater than zero.");
      elements.amount.reportValidity();
      elements.amount.setCustomValidity("");
      return;
    }

    const transaction = {
      id: typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      description: elements.description.value.trim(),
      amount,
      type: elements.type.value,
      category: elements.category.value,
      date: elements.date.value
    };

    if (!transaction.description || !transaction.date) {
      showToast("Please complete all transaction fields.");
      return;
    }

    transactions.push(transaction);
    const saved = saveTransactions();
    updateSummary();
    renderTransactions();
    elements.form.reset();
    elements.type.value = "expense";
    populateCategories("expense");
    elements.date.value = localDateString(new Date());
    showToast(saved ? "Transaction added successfully." : "Transaction added for this session, but could not be saved.");
  });

  elements.search.addEventListener("input", renderTransactions);
  elements.filters.forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter;
      elements.filters.forEach((filterButton) => {
        const isActive = filterButton === button;
        filterButton.classList.toggle("active", isActive);
        filterButton.setAttribute("aria-pressed", String(isActive));
      });
      renderTransactions();
    });
  });

  elements.themeToggle.addEventListener("click", () => {
    const theme = document.body.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (error) {
      console.error("SpendWise could not save the selected theme.", error);
      showToast("Theme changed, but could not be saved.");
    }
  });
}

initialize();
