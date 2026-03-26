"use client";

import { useState, useEffect } from "react";
import { createTransaction, updateTransaction, type TransactionInput } from "@/lib/actions/transactions";
import { getCategories } from "@/lib/actions/categories";

type Category = { id: number; name: string; emoji: string };

type Props = {
  editData?: {
    id: number;
    amount: number;
    originalAmount: number;
    originalCurrency: string;
    exchangeRate: number;
    description: string;
    categoryId: number | null;
    type: "income" | "expense";
    date: string;
  } | null;
  onClose: () => void;
  onSaved: () => void;
};

export function TransactionForm({ editData, onClose, onSaved }: Props) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [type, setType] = useState<"income" | "expense">(editData?.type ?? "expense");
  const [amount, setAmount] = useState(editData?.originalAmount?.toString() ?? "");
  const [currency, setCurrency] = useState(editData?.originalCurrency ?? "MNT");
  const [description, setDescription] = useState(editData?.description ?? "");
  const [categoryId, setCategoryId] = useState<string>(editData?.categoryId?.toString() ?? "");
  const [date, setDate] = useState(editData?.date ?? new Date().toISOString().split("T")[0]);
  const [rate, setRate] = useState(editData?.exchangeRate ?? 3450);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getCategories().then(setCategories);
    fetch("/api/exchange-rate")
      .then((r) => r.json())
      .then((d) => setRate(d.rate))
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const numAmount = parseFloat(amount);
    const mntAmount = currency === "USD" ? numAmount * rate : numAmount;

    const data: TransactionInput = {
      amount: mntAmount,
      originalAmount: numAmount,
      originalCurrency: currency,
      exchangeRate: rate,
      description,
      categoryId: categoryId ? parseInt(categoryId) : null,
      type,
      date,
    };

    if (editData) {
      await updateTransaction(editData.id, data);
    } else {
      await createTransaction(data);
    }

    setSaving(false);
    onSaved();
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="card w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold text-text-primary mb-4">
          {editData ? "Edit Transaction" : "Add Transaction"}
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {/* Type toggle */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setType("expense")}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                type === "expense"
                  ? "bg-negative/20 text-negative"
                  : "bg-bg-primary text-text-secondary"
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => setType("income")}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                type === "income"
                  ? "bg-positive/20 text-positive"
                  : "bg-bg-primary text-text-secondary"
              }`}
            >
              Income
            </button>
          </div>

          {/* Amount + Currency */}
          <div className="flex gap-2">
            <input
              type="number"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount"
              className="input flex-1"
              required
            />
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="input w-24"
            >
              <option value="MNT">MNT</option>
              <option value="USD">USD</option>
            </select>
          </div>

          {currency === "USD" && amount && (
            <p className="text-text-secondary text-xs">
              ≈ ₮{Math.round(parseFloat(amount || "0") * rate).toLocaleString()} at rate {rate.toLocaleString()}
            </p>
          )}

          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description"
            className="input"
            required
          />

          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="input"
          >
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji} {c.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="input"
            required
          />

          <div className="flex gap-2 mt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? "Saving..." : editData ? "Update" : "Add"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
