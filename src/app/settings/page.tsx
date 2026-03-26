"use client";

import { useState, useEffect, useCallback } from "react";
import { getSetting, setSetting, exportData } from "@/lib/actions/settings";
import { getCategories, createCategory, deleteCategory } from "@/lib/actions/categories";

export default function SettingsPage() {
  const [defaultCurrency, setDefaultCurrency] = useState("MNT");
  const [categories, setCategories] = useState<{ id: number; name: string; emoji: string; isDefault: boolean; createdAt: string }[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [newCatEmoji, setNewCatEmoji] = useState("📦");
  const [saved, setSaved] = useState(false);

  const loadData = useCallback(async () => {
    const [currency, cats] = await Promise.all([getSetting("default_currency"), getCategories()]);
    if (currency) setDefaultCurrency(currency);
    setCategories(cats);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  async function handleSaveCurrency() {
    await setSetting("default_currency", defaultCurrency);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await createCategory({ name: newCatName.trim(), emoji: newCatEmoji });
    setNewCatName("");
    setNewCatEmoji("📦");
    loadData();
  }

  async function handleDeleteCategory(id: number) {
    await deleteCategory(id);
    loadData();
  }

  async function handleExport(format: "csv" | "json") {
    const data = await exportData(format);
    const blob = new Blob([data], { type: format === "json" ? "application/json" : "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `finance-export.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-text-primary mb-6">Settings</h1>

      <div className="card mb-4">
        <h3 className="text-sm font-semibold text-text-primary mb-3">Default Currency</h3>
        <div className="flex gap-2 items-center">
          <select value={defaultCurrency} onChange={(e) => setDefaultCurrency(e.target.value)} className="input w-32">
            <option value="MNT">MNT (₮)</option>
            <option value="USD">USD ($)</option>
          </select>
          <button onClick={handleSaveCurrency} className="btn-primary">Save</button>
          {saved && <span className="text-positive text-xs">Saved!</span>}
        </div>
      </div>

      <div className="card mb-4">
        <h3 className="text-sm font-semibold text-text-primary mb-3">Categories</h3>
        <div className="flex flex-col gap-2 mb-4">
          {categories.map((c) => (
            <div key={c.id} className="flex items-center justify-between py-1">
              <span className="text-sm text-text-primary">
                {c.emoji} {c.name}
                {c.isDefault && <span className="text-text-secondary text-xs ml-2">(default)</span>}
              </span>
              {!c.isDefault && (
                <button onClick={() => handleDeleteCategory(c.id)} className="text-negative/70 hover:text-negative text-xs">Delete</button>
              )}
            </div>
          ))}
        </div>
        <form onSubmit={handleAddCategory} className="flex gap-2">
          <input type="text" value={newCatEmoji} onChange={(e) => setNewCatEmoji(e.target.value)} className="input w-16 text-center" maxLength={4} />
          <input type="text" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="New category name" className="input flex-1" />
          <button type="submit" className="btn-primary">Add</button>
        </form>
      </div>

      <div className="card">
        <h3 className="text-sm font-semibold text-text-primary mb-3">Export Data</h3>
        <p className="text-text-secondary text-sm mb-3">Download all your transaction data.</p>
        <div className="flex gap-2">
          <button onClick={() => handleExport("csv")} className="btn-secondary">Export CSV</button>
          <button onClick={() => handleExport("json")} className="btn-secondary">Export JSON</button>
        </div>
      </div>
    </div>
  );
}
