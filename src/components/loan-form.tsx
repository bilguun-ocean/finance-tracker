"use client";

import { useState } from "react";
import { createLoan, updateLoan, type LoanInput } from "@/lib/actions/loans";

type Props = {
  editData?: { id: number; personName: string; amount: number; currency: string; direction: "i_owe" | "they_owe"; notes: string } | null;
  onClose: () => void;
  onSaved: () => void;
};

export function LoanForm({ editData, onClose, onSaved }: Props) {
  const [personName, setPersonName] = useState(editData?.personName ?? "");
  const [amount, setAmount] = useState(editData?.amount?.toString() ?? "");
  const [currency, setCurrency] = useState(editData?.currency ?? "MNT");
  const [direction, setDirection] = useState<"i_owe" | "they_owe">(editData?.direction ?? "i_owe");
  const [notes, setNotes] = useState(editData?.notes ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const data: LoanInput = { personName, amount: parseFloat(amount), currency, direction, notes };
    if (editData) { await updateLoan(editData.id, data); } else { await createLoan(data); }
    setSaving(false);
    onSaved();
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="card w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold text-text-primary mb-4">{editData ? "Edit Loan" : "Add Loan"}</h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex gap-2">
            <button type="button" onClick={() => setDirection("i_owe")} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${direction === "i_owe" ? "bg-negative/20 text-negative" : "bg-bg-primary text-text-secondary"}`}>I Owe Them</button>
            <button type="button" onClick={() => setDirection("they_owe")} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${direction === "they_owe" ? "bg-positive/20 text-positive" : "bg-bg-primary text-text-secondary"}`}>They Owe Me</button>
          </div>
          <input type="text" value={personName} onChange={(e) => setPersonName(e.target.value)} placeholder="Person or entity name" className="input" required />
          <div className="flex gap-2">
            <input type="number" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" className="input flex-1" required />
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="input w-24">
              <option value="MNT">MNT</option>
              <option value="USD">USD</option>
            </select>
          </div>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" className="input min-h-[80px] resize-y" />
          <div className="flex gap-2 mt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">{saving ? "Saving..." : editData ? "Update" : "Add"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
