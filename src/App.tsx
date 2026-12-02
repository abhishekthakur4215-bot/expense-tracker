
import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  Pencil,
  Trash2,
  Download,
  Search,
  X,
} from "lucide-react";

type Transaction = {
  id: number;
  title: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  date: string;
};

const STORAGE_KEY = "expense-tracker-transactions";
const BUDGET_KEY = "expense-tracker-monthly-budget";

const categories = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Health",
  "Entertainment",
  "Salary",
  "Freelance",
  "Other",
];

const COLORS = [
  "#6366f1",
  "#14b8a6",
  "#f59e0b",
  "#f43f5e",
  "#8b5cf6",
  "#0ea5e9",
  "#84cc16",
  "#ec4899",
  "#64748b",
];

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const currentMonth = () => today().slice(0, 7);

const money = (amount: number) =>
  `₹${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

function loadTransactions(): Transaction[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is Transaction =>
        item !== null &&
        typeof item === "object" &&
        typeof item.id === "number" &&
        typeof item.title === "string" &&
        typeof item.amount === "number" &&
        item.amount > 0 &&
        (item.type === "income" || item.type === "expense") &&
        typeof item.category === "string" &&
        typeof item.date === "string"
    );
  } catch {
    return [];
  }
}

function App() {
  const [transactions, setTransactions] =
    useState<Transaction[]>(loadTransactions);

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] =
    useState<"income" | "expense">("expense");
  const [category, setCategory] = useState("Food");
  const [date, setDate] = useState(today());

  const [editingId, setEditingId] = useState<number | null>(null);
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterMonth, setFilterMonth] = useState("All");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const [budget, setBudget] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(BUDGET_KEY));
      return Number.isFinite(saved) && saved >= 0 ? saved : 10000;
    } catch {
      return 10000;
    }
  });

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(transactions)
    );
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem(BUDGET_KEY, String(budget));
  }, [budget]);

  const monthlyExpenses = useMemo(
    () =>
      transactions
        .filter(
          (item) =>
            item.type === "expense" &&
            item.date.startsWith(currentMonth())
        )
        .reduce((total, item) => total + item.amount, 0),
    [transactions]
  );

  const income = transactions
    .filter((item) => item.type === "income")
    .reduce((total, item) => total + item.amount, 0);

  const expenses = transactions
    .filter((item) => item.type === "expense")
    .reduce((total, item) => total + item.amount, 0);

  const balance = income - expenses;

  const filteredTransactions = useMemo(
    () =>
      transactions
        .filter(
          (item) =>
            filterCategory === "All" ||
            item.category === filterCategory
        )
        .filter(
          (item) =>
            filterMonth === "All" ||
            item.date.startsWith(filterMonth)
        )
        .filter((item) =>
          item.title.toLowerCase().includes(search.toLowerCase())
        )
        .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id),
    [transactions, filterCategory, filterMonth, search]
  );

  const chartData = useMemo(() => {
    const totals: Record<string, number> = {};

    transactions
      .filter(
        (item) =>
          item.type === "expense" &&
          item.date.startsWith(currentMonth())
      )
      .forEach((item) => {
        totals[item.category] =
          (totals[item.category] || 0) + item.amount;
      });

    return Object.entries(totals).map(([name, value]) => ({
      name,
      value,
    }));
  }, [transactions]);

  function resetForm() {
    setTitle("");
    setAmount("");
    setType("expense");
    setCategory("Food");
    setDate(today());
    setEditingId(null);
    setError("");
  }

  function saveTransaction() {
    const numericAmount = Number(amount);

    if (!title.trim()) {
      setError("Please enter a transaction title.");
      return;
    }

    if (!amount.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Amount must be greater than ₹0.");
      return;
    }

    if (!date) {
      setError("Please select a date.");
      return;
    }

    if (editingId !== null) {
      setTransactions((previous) =>
        previous.map((item) =>
          item.id === editingId
            ? {
                ...item,
                title: title.trim(),
                amount: numericAmount,
                type,
                category,
                date,
              }
            : item
        )
      );
    } else {
      const newTransaction: Transaction = {
        id: Date.now(),
        title: title.trim(),
        amount: numericAmount,
        type,
        category,
        date,
      };

      setTransactions((previous) => [
        newTransaction,
        ...previous,
      ]);
    }

    resetForm();
  }

  function editTransaction(item: Transaction) {
    setEditingId(item.id);
    setTitle(item.title);
    setAmount(String(item.amount));
    setType(item.type);
    setCategory(item.category);
    setDate(item.date);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteTransaction(id: number) {
    if (!window.confirm("Are you sure you want to delete this transaction?")) {
      return;
    }

    setTransactions((previous) =>
      previous.filter((item) => item.id !== id)
    );

    if (editingId === id) resetForm();
  }

  function exportCSV() {
    const headers = [
      "Title",
      "Type",
      "Category",
      "Amount",
      "Date",
    ];

    const escapeCSV = (value: string | number) =>
      `"${String(value).replace(/"/g, '""')}"`;

    const rows = filteredTransactions.map((item) =>
      [
        item.title,
        item.type,
        item.category,
        item.amount,
        item.date,
      ]
        .map(escapeCSV)
        .join(",")
    );

    const csv = [headers.map(escapeCSV).join(","), ...rows].join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `expenses-${today()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const inputClass =
    "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  const cardClass =
    "rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6";

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-indigo-600 p-3 text-white">
                <Wallet size={25} />
              </div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Expense Tracker
              </h1>
            </div>
            <p className="mt-3 text-sm text-slate-500">
              Manage your money, track expenses, and stay on budget.
            </p>
          </div>

          <button
            onClick={exportCSV}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold hover:bg-slate-100"
          >
            <Download size={18} />
            Export CSV
          </button>
        </header>

        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Total Balance",
              value: balance,
              icon: Wallet,
              color: "text-indigo-600",
              bg: "bg-indigo-50",
            },
            {
              label: "Total Income",
              value: income,
              icon: TrendingUp,
              color: "text-emerald-600",
              bg: "bg-emerald-50",
            },
            {
              label: "Total Expenses",
              value: expenses,
              icon: TrendingDown,
              color: "text-rose-600",
              bg: "bg-rose-50",
            },
            {
              label: "This Month",
              value: monthlyExpenses,
              icon: Wallet,
              color: "text-amber-600",
              bg: "bg-amber-50",
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <article key={stat.label} className={cardClass}>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-500">{stat.label}</p>
                  <div className={`rounded-xl p-3 ${stat.bg} ${stat.color}`}>
                    <Icon size={21} />
                  </div>
                </div>
                <p className={`mt-4 break-words text-2xl font-bold ${stat.color}`}>
                  {money(stat.value)}
                </p>
              </article>
            );
          })}
        </section>

        <section className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className={`${cardClass} lg:col-span-3`}>
            <h2 className="mb-5 text-lg font-bold">
              {editingId !== null ? "Edit Transaction" : "Add Transaction"}
            </h2>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                saveTransaction();
              }}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <label className="block text-sm font-medium">
                Title
                <input
                  className={`${inputClass} mt-2`}
                  placeholder="e.g. Grocery shopping"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </label>

              <label className="block text-sm font-medium">
                Amount (₹)
                <input
                  className={`${inputClass} mt-2`}
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="Enter amount"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
              </label>

              <label className="block text-sm font-medium">
                Type
                <select
                  className={`${inputClass} mt-2`}
                  value={type}
                  onChange={(event) =>
                    setType(event.target.value as "income" | "expense")
                  }
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </label>

              <label className="block text-sm font-medium">
                Category
                <select
                  className={`${inputClass} mt-2`}
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-medium sm:col-span-2">
                Date
                <input
                  className={`${inputClass} mt-2`}
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </label>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 sm:col-span-2"
                >
                  {error}
                </p>
              )}

              <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row">
                <button
                  type="submit"
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white transition hover:bg-indigo-700"
                >
                  <Plus size={19} />
                  {editingId !== null ? "Save Changes" : "Add Transaction"}
                </button>

                {editingId !== null && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 font-semibold hover:bg-slate-50"
                  >
                    <X size={18} />
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className={`${cardClass} lg:col-span-2`}>
            <h2 className="text-lg font-bold">Monthly Budget</h2>
            <p className="mt-1 text-sm text-slate-500">
              Set your spending limit for this month.
            </p>

            <label className="mt-5 block text-sm font-medium">
              Budget amount (₹)
              <input
                className={`${inputClass} mt-2`}
                type="number"
                min="0"
                step="0.01"
                value={budget}
                onChange={(event) => {
                  const value = event.target.value;
                  setBudget(value === "" ? 0 : Math.max(0, Number(value)));
                }}
              />
            </label>

            <div className="mt-5 flex justify-between gap-3 text-sm">
              <span className="text-slate-500">Spent this month</span>
              <span className="font-semibold">
                {money(monthlyExpenses)} / {money(budget)}
              </span>
            </div>

            <div
              className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-label="Monthly budget usage"
              aria-valuemin={0}
              aria-valuemax={budget || 1}
              aria-valuenow={Math.min(monthlyExpenses, budget)}
            >
              <div
                className={`h-full rounded-full transition-all ${
                  monthlyExpenses > budget ? "bg-rose-500" : "bg-indigo-600"
                }`}
                style={{
                  width: `${
                    budget > 0
                      ? Math.min((monthlyExpenses / budget) * 100, 100)
                      : monthlyExpenses > 0
                        ? 100
                        : 0
                  }%`,
                }}
              />
            </div>

            {monthlyExpenses > budget ? (
              <p role="status" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-700">
                Budget exceeded by {money(monthlyExpenses - budget)}.
              </p>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                {money(budget - monthlyExpenses)} remaining this month.
              </p>
            )}
          </div>
        </section>

        <section className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className={`${cardClass} lg:col-span-2`}>
            <h2 className="text-lg font-bold">Spending by Category</h2>
            <p className="mt-1 text-sm text-slate-500">
              Expense breakdown for the current month.
            </p>

            {chartData.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-sm text-slate-400">
                No expenses to display yet.
              </div>
            ) : (
              <>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={90}
                        paddingAngle={3}
                      >
                        {chartData.map((item, index) => (
                          <Cell
                            key={item.name}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => money(Number(value))} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex flex-wrap gap-3">
                  {chartData.map((item, index) => (
                    <span
                      key={item.name}
                      className="flex items-center gap-2 text-xs text-slate-600"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor: COLORS[index % COLORS.length],
                        }}
                      />
                      {item.name}: {money(item.value)}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className={`${cardClass} lg:col-span-3`}>
            <div className="mb-5">
              <h2 className="text-lg font-bold">Transactions</h2>
              <p className="mt-1 text-sm text-slate-500">
                Search, filter, edit, or remove your records.
              </p>
            </div>

            <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  className={`${inputClass} pl-9`}
                  placeholder="Search title..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <select
                className={inputClass}
                value={filterCategory}
                onChange={(event) => setFilterCategory(event.target.value)}
                aria-label="Filter by category"
              >
                <option value="All">All categories</option>
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              <select
                className={inputClass}
                value={filterMonth}
                onChange={(event) => setFilterMonth(event.target.value)}
                aria-label="Filter by month"
              >
                <option value="All">All months</option>
                {Array.from(
                  new Set(transactions.map((item) => item.date.slice(0, 7)))
                )
                  .sort((a, b) => b.localeCompare(a))
                  .map((month) => (
                    <option key={month} value={month}>
                      {new Date(`${month}-15T12:00:00`).toLocaleDateString(
                        "en-IN",
                        { month: "long", year: "numeric" }
                      )}
                    </option>
                  ))}
              </select>
            </div>

            <div className="mb-3 text-sm text-slate-500">
              {filteredTransactions.length} transaction(s)
            </div>

            {filteredTransactions.length === 0 ? (
              <div className="rounded-xl bg-slate-50 px-4 py-12 text-center">
                <Wallet className="mx-auto mb-3 text-slate-300" size={36} />
                <p className="font-medium text-slate-600">
                  No transactions found
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  Add a transaction or change your filters.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filteredTransactions.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className={`mt-1 rounded-xl p-2 ${
                          item.type === "income"
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-rose-50 text-rose-600"
                        }`}
                      >
                        {item.type === "income" ? (
                          <TrendingUp size={20} />
                        ) : (
                          <TrendingDown size={20} />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="break-words font-semibold">{item.title}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.category} · {item.date}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <p
                        className={`whitespace-nowrap font-bold ${
                          item.type === "income"
                            ? "text-emerald-600"
                            : "text-rose-600"
                        }`}
                      >
                        {item.type === "income" ? "+" : "-"}
                        {money(item.amount)}
                      </p>

                      <button
                        type="button"
                        title="Edit transaction"
                        aria-label={`Edit ${item.title}`}
                        onClick={() => editTransaction(item)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        type="button"
                        title="Delete transaction"
                        aria-label={`Delete ${item.title}`}
                        onClick={() => deleteTransaction(item.id)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <footer className="pb-4 text-center text-xs text-slate-400">
          Your transactions are stored in this browser using localStorage.
        </footer>
      </div>
    </main>
  );
}

export default App;
