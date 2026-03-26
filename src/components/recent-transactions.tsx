import Link from "next/link";
import { formatCurrency, formatDateShort } from "@/lib/format";

type Transaction = {
  id: number;
  amount: number;
  originalAmount: number;
  originalCurrency: string;
  description: string;
  type: string;
  date: string;
  categoryEmoji?: string | null;
  categoryName?: string | null;
};

export function RecentTransactions({ transactions }: { transactions: Transaction[] }) {
  if (transactions.length === 0) {
    return (
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-text-primary">Recent Transactions</h3>
          <Link href="/transactions" className="text-accent text-xs hover:text-accent-light">View all →</Link>
        </div>
        <p className="text-text-secondary text-sm text-center py-8">No transactions yet.</p>
      </div>
    );
  }

  return (
    <div className="card p-0">
      <div className="flex items-center justify-between p-4 pb-2">
        <h3 className="text-sm font-semibold text-text-primary">Recent Transactions</h3>
        <Link href="/transactions" className="text-accent text-xs hover:text-accent-light">View all →</Link>
      </div>
      <div className="flex flex-col">
        {transactions.map((t) => (
          <div key={t.id} className="flex items-center justify-between px-4 py-3 border-b border-border/50 last:border-0">
            <div className="flex items-center gap-3">
              <span className="text-lg">{t.categoryEmoji ?? "📦"}</span>
              <div>
                <p className="text-sm text-text-primary">{t.description}</p>
                <p className="text-xs text-text-secondary">{formatDateShort(t.date)}{t.categoryName ? ` · ${t.categoryName}` : ""}</p>
              </div>
            </div>
            <span className={`text-sm font-semibold ${t.type === "income" ? "text-positive" : "text-negative"}`}>
              {t.type === "income" ? "+" : "-"}{formatCurrency(Math.abs(t.originalAmount), t.originalCurrency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
