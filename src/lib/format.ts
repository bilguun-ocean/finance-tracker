export function formatMNT(amount: number): string {
  const prefix = amount < 0 ? "-" : "";
  const abs = Math.abs(Math.round(amount));
  return `${prefix}₮${abs.toLocaleString("en-US")}`;
}

export function formatUSD(amount: number): string {
  const prefix = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  return `${prefix}$${abs.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCurrency(amount: number, currency: string): string {
  return currency === "USD" ? formatUSD(amount) : formatMNT(amount);
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateShort(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function percentChange(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}
