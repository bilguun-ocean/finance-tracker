"use client";

import { useState } from "react";
import { deleteTransaction, deleteTransactions, recategorizeTransactions } from "@/lib/actions/transactions";
import { formatCurrency, formatDateShort } from "@/lib/format";

type Transaction = {
  transaction: {
    id: number;
    amount: number;
    originalAmount: number;
    originalCurrency: string;
    exchangeRate: number;
    description: string;
    type: "income" | "expense";
    date: string;
    categoryId: number | null;
    [key: string]: unknown;
  };
  category: { id: number; name: string; emoji: string; [key: string]: unknown } | null;
};

type Props = {
  transactions: Transaction[];
  categories: { id: number; name: string; emoji: string }[];
  onEdit: (t: Transaction["transaction"]) => void;
  onRefresh: () => void;
};

export function TransactionList({ transactions, categories, onEdit, onRefresh }: Props) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulkCategory, setBulkCategory] = useState("");

  function toggleSelect(id: number) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  }

  function toggleAll() {
    if (selected.size === transactions.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(transactions.map((t) => t.transaction.id)));
    }
  }

  async function handleBulkDelete() {
    await deleteTransactions(Array.from(selected));
    setSelected(new Set());
    onRefresh();
  }

  async function handleBulkRecategorize() {
    if (!bulkCategory) return;
    await recategorizeTransactions(Array.from(selected), parseInt(bulkCategory));
    setSelected(new Set());
    setBulkCategory("");
    onRefresh();
  }

  if (transactions.length === 0) {
    return (
      <div className="card text-center text-text-secondary py-12">
        No transactions yet. Add your first one!
      </div>
    );
  }

  return (
    <div>
      {selected.size > 0 && (
        <div className="card mb-3 flex items-center gap-3">
          <span className="text-sm text-text-secondary">{selected.size} selected</span>
          <select
            value={bulkCategory}
            onChange={(e) => setBulkCategory(e.target.value)}
            className="input w-48"
          >
            <option value="">Re-categorize...</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji} {c.name}
              </option>
            ))}
          </select>
          {bulkCategory && (
            <button onClick={handleBulkRecategorize} className="btn-primary text-xs">
              Apply
            </button>
          )}
          <button onClick={handleBulkDelete} className="btn-danger text-xs ml-auto">
            Delete Selected
          </button>
        </div>
      )}

      <div className="card p-0 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border text-left">
              <th className="p-3 w-10">
                <input
                  type="checkbox"
                  checked={selected.size === transactions.length}
                  onChange={toggleAll}
                  className="accent-accent"
                />
              </th>
              <th className="p-3 label">Date</th>
              <th className="p-3 label">Description</th>
              <th className="p-3 label">Category</th>
              <th className="p-3 label text-right">Amount</th>
              <th className="p-3 label w-20"></th>
            </tr>
          </thead>
          <tbody>
            {transactions.map(({ transaction: t, category: c }) => (
              <tr
                key={t.id}
                className="border-b border-border/50 hover:bg-bg-hover transition-colors"
              >
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={selected.has(t.id)}
                    onChange={() => toggleSelect(t.id)}
                    className="accent-accent"
                  />
                </td>
                <td className="p-3 text-sm text-text-secondary">
                  {formatDateShort(t.date)}
                </td>
                <td className="p-3 text-sm text-text-primary">{t.description}</td>
                <td className="p-3 text-sm text-text-secondary">
                  {c ? `${c.emoji} ${c.name}` : "—"}
                </td>
                <td
                  className={`p-3 text-sm text-right font-medium ${
                    t.type === "income" ? "text-positive" : "text-negative"
                  }`}
                >
                  {t.type === "income" ? "+" : "-"}
                  {formatCurrency(Math.abs(t.originalAmount), t.originalCurrency)}
                </td>
                <td className="p-3 text-right">
                  <button
                    onClick={() => onEdit(t as Transaction["transaction"])}
                    className="text-text-secondary hover:text-text-primary text-xs mr-2"
                  >
                    Edit
                  </button>
                  <button
                    onClick={async () => {
                      await deleteTransaction(t.id);
                      onRefresh();
                    }}
                    className="text-negative/70 hover:text-negative text-xs"
                  >
                    Del
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
