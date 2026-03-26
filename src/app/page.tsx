import { db, schema } from "@/db";
import { desc, eq, and, gte, sql } from "drizzle-orm";
import { SummaryCard } from "@/components/summary-card";
import { RecentTransactions } from "@/components/recent-transactions";
import { formatMNT, formatUSD, percentChange } from "@/lib/format";
import { getExchangeRate, convertFromMNT } from "@/lib/currency";

async function getDashboardData() {
  const rate = await getExchangeRate();
  const now = new Date();
  const thisMonthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
  const lastMonthStartStr = lastMonthStart.toISOString().split("T")[0];
  const lastMonthEndStr = lastMonthEnd.toISOString().split("T")[0];

  const accounts = db.select().from(schema.accounts).all();
  const totalBalance = accounts.reduce((sum, a) => {
    return sum + (a.currency === "USD" ? a.balance * rate : a.balance);
  }, 0);

  const thisMonthExpenses = db
    .select({ total: sql<number>`COALESCE(SUM(amount), 0)` })
    .from(schema.transactions)
    .where(and(eq(schema.transactions.type, "expense"), gte(schema.transactions.date, thisMonthStart)))
    .get();

  const lastMonthExpenses = db
    .select({ total: sql<number>`COALESCE(SUM(amount), 0)` })
    .from(schema.transactions)
    .where(and(eq(schema.transactions.type, "expense"), gte(schema.transactions.date, lastMonthStartStr), sql`date <= ${lastMonthEndStr}`))
    .get();

  const thisMonthIncome = db
    .select({ total: sql<number>`COALESCE(SUM(amount), 0)` })
    .from(schema.transactions)
    .where(and(eq(schema.transactions.type, "income"), gte(schema.transactions.date, thisMonthStart)))
    .get();

  const activeLoans = db.select().from(schema.loans).where(eq(schema.loans.status, "active")).all();
  const totalOwed = activeLoans.filter((l) => l.direction === "i_owe").reduce((s, l) => s + l.amount, 0);
  const loanCount = activeLoans.length;

  const recent = db
    .select({
      id: schema.transactions.id,
      amount: schema.transactions.amount,
      originalAmount: schema.transactions.originalAmount,
      originalCurrency: schema.transactions.originalCurrency,
      description: schema.transactions.description,
      type: schema.transactions.type,
      date: schema.transactions.date,
      categoryEmoji: schema.categories.emoji,
      categoryName: schema.categories.name,
    })
    .from(schema.transactions)
    .leftJoin(schema.categories, eq(schema.transactions.categoryId, schema.categories.id))
    .orderBy(desc(schema.transactions.date), desc(schema.transactions.id))
    .limit(8)
    .all();

  const thisSpend = thisMonthExpenses?.total ?? 0;
  const lastSpend = lastMonthExpenses?.total ?? 0;
  const thisIncome = thisMonthIncome?.total ?? 0;
  const spendChange = percentChange(thisSpend, lastSpend);

  return { totalBalance, thisSpend, spendChange, thisIncome, totalOwed, loanCount, recent, rate };
}

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const data = await getDashboardData();

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <SummaryCard label="Total Balance" value={formatMNT(data.totalBalance)} subtext={`≈ ${formatUSD(convertFromMNT(data.totalBalance, data.rate))}`} valueColor={data.totalBalance < 0 ? "text-negative" : "text-text-primary"} subtextColor={data.totalBalance < 0 ? "text-negative" : "text-positive"} />
        <SummaryCard label="This Month Spent" value={formatMNT(data.thisSpend)} subtext={data.spendChange !== 0 ? `${data.spendChange > 0 ? "↑" : "↓"} ${Math.abs(data.spendChange)}% vs last month` : "Same as last month"} valueColor="text-negative" subtextColor={data.spendChange > 0 ? "text-negative" : "text-positive"} />
        <SummaryCard label="This Month Income" value={formatMNT(data.thisIncome)} valueColor="text-positive" />
        <SummaryCard label="Outstanding Loans" value={formatMNT(data.totalOwed)} subtext={`${data.loanCount} active loan${data.loanCount !== 1 ? "s" : ""}`} valueColor="text-warning" />
      </div>
      <RecentTransactions transactions={data.recent} />
    </div>
  );
}
