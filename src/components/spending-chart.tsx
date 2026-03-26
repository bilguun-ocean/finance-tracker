"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { formatMNT } from "@/lib/format";

type DataPoint = {
  month: string;
  spending: number;
  income: number;
};

type Props = {
  data: DataPoint[];
  trend: "up" | "down" | "flat";
};

export function SpendingChart({ data, trend }: Props) {
  const trendLabel =
    trend === "up" ? "↑ Trending Up" : trend === "down" ? "↓ Trending Down" : "→ Stable";
  const trendColor =
    trend === "up" ? "text-negative" : trend === "down" ? "text-positive" : "text-text-secondary";

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-text-primary">Spending Trend</h3>
        <span className={`text-xs font-medium ${trendColor}`}>{trendLabel}</span>
      </div>
      {data.length === 0 ? (
        <p className="text-text-secondary text-sm text-center py-12">
          Add transactions to see your spending trend.
        </p>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
            <defs>
              <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7c6ef0" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#7c6ef0" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#4ade80" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#4ade80" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2d3a" />
            <XAxis dataKey="month" tick={{ fill: "#6b7084", fontSize: 11 }} axisLine={{ stroke: "#2a2d3a" }} tickLine={false} />
            <YAxis tick={{ fill: "#6b7084", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₮${(v / 1000).toFixed(0)}k`} />
            <Tooltip
              contentStyle={{ backgroundColor: "#161822", border: "1px solid #2a2d3a", borderRadius: "8px", color: "#e4e6f0", fontSize: "12px" }}
              formatter={(value: number, name: string) => [formatMNT(value), name === "spending" ? "Expenses" : "Income"]}
            />
            <Area type="monotone" dataKey="income" stroke="#4ade80" fill="url(#incomeGradient)" strokeWidth={2} />
            <Area type="monotone" dataKey="spending" stroke="#7c6ef0" fill="url(#spendGradient)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
