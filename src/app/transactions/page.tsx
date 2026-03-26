"use client";

import { useState, useEffect, useCallback } from "react";
import { getTransactions } from "@/lib/actions/transactions";
import { getCategories } from "@/lib/actions/categories";
import { TransactionForm } from "@/components/transaction-form";
import { TransactionList } from "@/components/transaction-list";

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<{ transaction: { id: number; amount: number; originalAmount: number; originalCurrency: string; exchangeRate: number; description: string; type: "income" | "expense"; date: string; categoryId: number | null; createdAt: string; updatedAt: string }; category: { id: number; name: string; emoji: string; isDefault: boolean; createdAt: string } | null }[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string; emoji: string }[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editData, setEditData] = useState<{ id: number; amount: number; originalAmount: number; originalCurrency: string; exchangeRate: number; description: string; type: "income" | "expense"; date: string; categoryId: number | null } | null>(null);
  const [filterType, setFilterType] = useState("all");
  const [filterCategory, setFilterCategory] = useState("");
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const loadData = useCallback(async () => {
    const [txns, cats] = await Promise.all([
      getTransactions({
        type: filterType !== "all" ? filterType : undefined,
        categoryId: filterCategory ? parseInt(filterCategory) : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        search: search || undefined,
      }),
      getCategories(),
    ]);
    setTransactions(txns);
    setCategories(cats);
  }, [filterType, filterCategory, search, startDate, endDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Transactions</h1>
        <button onClick={() => { setEditData(null); setShowForm(true); }} className="btn-primary">
          + Add Transaction
        </button>
      </div>

      {/* Filters */}
      <div className="card mb-4 flex flex-wrap items-center gap-3">
        <input
          type="text"
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input w-48"
        />
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="input w-36"
        >
          <option value="all">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="input w-48"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.emoji} {c.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="input w-40"
          placeholder="From"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="input w-40"
          placeholder="To"
        />
      </div>

      <TransactionList
        transactions={transactions}
        categories={categories}
        onEdit={(t) => { setEditData(t); setShowForm(true); }}
        onRefresh={loadData}
      />

      {showForm && (
        <TransactionForm
          editData={editData}
          onClose={() => { setShowForm(false); setEditData(null); }}
          onSaved={loadData}
        />
      )}
    </div>
  );
}
