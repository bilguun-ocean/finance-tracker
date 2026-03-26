"use client";

import { useState, useEffect, useCallback } from "react";
import { getAccounts, deleteAccount } from "@/lib/actions/accounts";
import { AccountForm } from "@/components/account-form";
import { formatCurrency } from "@/lib/format";

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<{ id: number; name: string; bankName: string; balance: number; currency: string; createdAt: string; updatedAt: string }[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editData, setEditData] = useState<{ id: number; name: string; bankName: string; balance: number; currency: string; createdAt: string; updatedAt: string } | null>(null);
  const [rate, setRate] = useState(3450);

  const loadData = useCallback(async () => {
    const accts = await getAccounts();
    setAccounts(accts);
  }, []);

  useEffect(() => {
    loadData();
    fetch("/api/exchange-rate").then((r) => r.json()).then((d) => setRate(d.rate)).catch(() => {});
  }, [loadData]);

  const totalMNT = accounts.reduce((sum, a) => {
    return sum + (a.currency === "USD" ? a.balance * rate : a.balance);
  }, 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Accounts</h1>
          <p className={`text-sm mt-1 ${totalMNT < 0 ? "text-negative" : "text-text-secondary"}`}>
            Total: {formatCurrency(totalMNT, "MNT")}
            <span className="text-text-secondary ml-2">≈ {formatCurrency(totalMNT / rate, "USD")}</span>
          </p>
        </div>
        <button onClick={() => { setEditData(null); setShowForm(true); }} className="btn-primary">+ Add Account</button>
      </div>

      {accounts.length === 0 ? (
        <div className="card text-center text-text-secondary py-12">No accounts yet. Add your first bank account!</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts.map((a) => (
            <div key={a.id} className="card">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="text-text-primary font-semibold">{a.name}</h3>
                  <p className="text-text-secondary text-xs">{a.bankName}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => { setEditData(a); setShowForm(true); }} className="text-text-secondary hover:text-text-primary text-xs px-2 py-1">Edit</button>
                  <button onClick={async () => { await deleteAccount(a.id); loadData(); }} className="text-negative/70 hover:text-negative text-xs px-2 py-1">Del</button>
                </div>
              </div>
              <div className={`text-2xl font-bold ${a.balance < 0 ? "text-negative" : "text-text-primary"}`}>
                {formatCurrency(a.balance, a.currency)}
              </div>
              {a.currency === "USD" && <p className="text-text-secondary text-xs mt-1">≈ {formatCurrency(a.balance * rate, "MNT")}</p>}
              {a.currency === "MNT" && <p className="text-text-secondary text-xs mt-1">≈ {formatCurrency(a.balance / rate, "USD")}</p>}
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <AccountForm editData={editData} onClose={() => { setShowForm(false); setEditData(null); }} onSaved={loadData} />
      )}
    </div>
  );
}
