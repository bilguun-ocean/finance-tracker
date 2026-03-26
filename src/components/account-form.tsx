"use client";

import { useState } from "react";
import { createAccount, updateAccount, type AccountInput } from "@/lib/actions/accounts";

type Props = {
  editData?: { id: number; name: string; bankName: string; balance: number; currency: string } | null;
  onClose: () => void;
  onSaved: () => void;
};

export function AccountForm({ editData, onClose, onSaved }: Props) {
  const [name, setName] = useState(editData?.name ?? "");
  const [bankName, setBankName] = useState(editData?.bankName ?? "");
  const [balance, setBalance] = useState(editData?.balance?.toString() ?? "0");
  const [currency, setCurrency] = useState(editData?.currency ?? "MNT");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const data: AccountInput = { name, bankName, balance: parseFloat(balance), currency };
    if (editData) {
      await updateAccount(editData.id, data);
    } else {
      await createAccount(data);
    }
    setSaving(false);
    onSaved();
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="card w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold text-text-primary mb-4">
          {editData ? "Edit Account" : "Add Account"}
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Account name (e.g. Savings)" className="input" required />
          <input type="text" value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="Bank name (e.g. Khan Bank)" className="input" required />
          <div className="flex gap-2">
            <input type="number" step="any" value={balance} onChange={(e) => setBalance(e.target.value)} placeholder="Balance" className="input flex-1" required />
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="input w-24">
              <option value="MNT">MNT</option>
              <option value="USD">USD</option>
            </select>
          </div>
          <p className="text-text-secondary text-xs">Balance can be negative.</p>
          <div className="flex gap-2 mt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? "Saving..." : editData ? "Update" : "Add"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
