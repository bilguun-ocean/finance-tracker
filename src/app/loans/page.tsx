"use client";

import { useState, useEffect, useCallback } from "react";
import { getLoans, deleteLoan, updateLoan } from "@/lib/actions/loans";
import { LoanForm } from "@/components/loan-form";
import { formatCurrency } from "@/lib/format";

export default function LoansPage() {
  const [loans, setLoans] = useState<{ id: number; personName: string; amount: number; currency: string; direction: "i_owe" | "they_owe"; status: "active" | "paid"; notes: string | null; createdAt: string; updatedAt: string }[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editData, setEditData] = useState<{ id: number; personName: string; amount: number; currency: string; direction: "i_owe" | "they_owe"; status: "active" | "paid"; notes: string | null; createdAt: string; updatedAt: string } | null>(null);
  const [filter, setFilter] = useState<"all" | "active" | "paid">("all");

  const loadData = useCallback(async () => { setLoans(await getLoans()); }, []);
  useEffect(() => { loadData(); }, [loadData]);

  const filtered = loans.filter((l) => filter === "all" || l.status === filter);
  const activeLoans = loans.filter((l) => l.status === "active");
  const iOwe = activeLoans.filter((l) => l.direction === "i_owe").reduce((s, l) => s + l.amount, 0);
  const theyOwe = activeLoans.filter((l) => l.direction === "they_owe").reduce((s, l) => s + l.amount, 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Loans</h1>
        <button onClick={() => { setEditData(null); setShowForm(true); }} className="btn-primary">+ Add Loan</button>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card"><p className="label mb-1">I Owe</p><p className="text-xl font-bold text-negative">{formatCurrency(iOwe, "MNT")}</p></div>
        <div className="card"><p className="label mb-1">Owed to Me</p><p className="text-xl font-bold text-positive">{formatCurrency(theyOwe, "MNT")}</p></div>
        <div className="card"><p className="label mb-1">Net Position</p><p className={`text-xl font-bold ${theyOwe - iOwe >= 0 ? "text-positive" : "text-negative"}`}>{formatCurrency(theyOwe - iOwe, "MNT")}</p></div>
      </div>

      <div className="flex gap-2 mb-4">
        {(["all", "active", "paid"] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${filter === f ? "bg-accent-bg text-accent" : "text-text-secondary hover:text-text-primary"}`}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center text-text-secondary py-12">{filter === "all" ? "No loans yet." : `No ${filter} loans.`}</div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((l) => (
            <div key={l.id} className="card flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${l.direction === "i_owe" ? "bg-negative/20" : "bg-positive/20"}`}>
                  {l.direction === "i_owe" ? "↗" : "↙"}
                </div>
                <div>
                  <h3 className="text-text-primary font-medium">{l.personName}</h3>
                  <p className="text-text-secondary text-xs">{l.direction === "i_owe" ? "I owe them" : "They owe me"}{l.notes ? ` · ${l.notes}` : ""}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className={`text-lg font-bold ${l.direction === "i_owe" ? "text-negative" : "text-positive"} ${l.status === "paid" ? "line-through opacity-50" : ""}`}>
                  {formatCurrency(l.amount, l.currency)}
                </span>
                <div className="flex gap-1">
                  {l.status === "active" && <button onClick={async () => { await updateLoan(l.id, { status: "paid" }); loadData(); }} className="text-positive text-xs px-2 py-1 hover:bg-positive/10 rounded">Mark Paid</button>}
                  {l.status === "paid" && <button onClick={async () => { await updateLoan(l.id, { status: "active" }); loadData(); }} className="text-warning text-xs px-2 py-1 hover:bg-warning/10 rounded">Reopen</button>}
                  <button onClick={() => { setEditData(l); setShowForm(true); }} className="text-text-secondary hover:text-text-primary text-xs px-2 py-1">Edit</button>
                  <button onClick={async () => { await deleteLoan(l.id); loadData(); }} className="text-negative/70 hover:text-negative text-xs px-2 py-1">Del</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && <LoanForm editData={editData ? { ...editData, notes: editData.notes ?? "" } : null} onClose={() => { setShowForm(false); setEditData(null); }} onSaved={loadData} />}
    </div>
  );
}
