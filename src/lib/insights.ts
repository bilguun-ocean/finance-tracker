import { db, schema } from "@/db";
import { eq, and, gte, sql, desc } from "drizzle-orm";
import { formatMNT } from "./format";

type Insight = {
  text: string;
  type: "info" | "warning" | "positive" | "negative";
};

export function generateInsights(): Insight[] {
  const insights: Insight[] = [];
  const now = new Date();
  const thisMonthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1).toISOString().split("T")[0];
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split("T")[0];
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split("T")[0];

  // 1. Overall spending trend (last 3 months)
  const months: { start: string; end: string; label: string }[] = [];
  for (let i = 2; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const nextD = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    months.push({ start: d.toISOString().split("T")[0], end: nextD.toISOString().split("T")[0], label: d.toLocaleDateString("en-US", { month: "long" }) });
  }

  const monthlySpends = months.map((m) => {
    const result = db.select({ total: sql<number>`COALESCE(SUM(amount), 0)` }).from(schema.transactions)
      .where(and(eq(schema.transactions.type, "expense"), gte(schema.transactions.date, m.start), sql`date <= ${m.end}`)).get();
    return { ...m, total: result?.total ?? 0 };
  });

  if (monthlySpends.every((m) => m.total > 0)) {
    const [m1, m2, m3] = monthlySpends;
    if (m3.total < m2.total && m2.total < m1.total) {
      insights.push({ text: `Your spending has been decreasing over the last 3 months. Nice trend!`, type: "positive" });
    } else if (m3.total > m2.total && m2.total > m1.total) {
      insights.push({ text: `Your spending has been increasing for 3 months straight. Consider reviewing your budget.`, type: "warning" });
    }
  }

  // 2. Category comparison vs 3-month average
  const categories = db.select().from(schema.categories).all();
  for (const cat of categories) {
    const thisMonth = db.select({ total: sql<number>`COALESCE(SUM(amount), 0)` }).from(schema.transactions)
      .where(and(eq(schema.transactions.type, "expense"), eq(schema.transactions.categoryId, cat.id), gte(schema.transactions.date, thisMonthStart))).get();
    const avg3Mo = db.select({ total: sql<number>`COALESCE(SUM(amount), 0)` }).from(schema.transactions)
      .where(and(eq(schema.transactions.type, "expense"), eq(schema.transactions.categoryId, cat.id), gte(schema.transactions.date, threeMonthsAgo), sql`date < ${thisMonthStart}`)).get();

    const thisTotal = thisMonth?.total ?? 0;
    const avgTotal = (avg3Mo?.total ?? 0) / 3;

    if (avgTotal > 0 && thisTotal > 0) {
      const pctDiff = Math.round(((thisTotal - avgTotal) / avgTotal) * 100);
      if (pctDiff > 20) {
        insights.push({ text: `Your ${cat.emoji} ${cat.name} spending is ${pctDiff}% higher than your 3-month average.`, type: "negative" });
      } else if (pctDiff < -20) {
        insights.push({ text: `You've been spending less on ${cat.emoji} ${cat.name} — down ${Math.abs(pctDiff)}% vs your average.`, type: "positive" });
      }
    }
  }

  // 3. Weekend vs weekday spending
  const allExpenses = db.select({ amount: schema.transactions.amount, date: schema.transactions.date })
    .from(schema.transactions).where(eq(schema.transactions.type, "expense")).all();

  let weekdayTotal = 0, weekdayCount = 0, weekendTotal = 0, weekendCount = 0;
  for (const t of allExpenses) {
    const day = new Date(t.date).getDay();
    if (day === 0 || day === 6) { weekendTotal += t.amount; weekendCount++; }
    else { weekdayTotal += t.amount; weekdayCount++; }
  }

  if (weekendCount > 0 && weekdayCount > 0) {
    const weekendAvg = weekendTotal / weekendCount;
    const weekdayAvg = weekdayTotal / weekdayCount;
    if (weekendAvg > weekdayAvg * 1.3) {
      insights.push({ text: `You tend to spend more on weekends — ${formatMNT(weekendAvg)} avg vs ${formatMNT(weekdayAvg)} on weekdays.`, type: "info" });
    }
  }

  // 4. Savings rate
  const thisMonthIncome = db.select({ total: sql<number>`COALESCE(SUM(amount), 0)` }).from(schema.transactions)
    .where(and(eq(schema.transactions.type, "income"), gte(schema.transactions.date, thisMonthStart))).get();
  const thisMonthExpense = db.select({ total: sql<number>`COALESCE(SUM(amount), 0)` }).from(schema.transactions)
    .where(and(eq(schema.transactions.type, "expense"), gte(schema.transactions.date, thisMonthStart))).get();

  const income = thisMonthIncome?.total ?? 0;
  const expense = thisMonthExpense?.total ?? 0;
  if (income > 0) {
    const savingsRate = Math.round(((income - expense) / income) * 100);
    if (savingsRate > 0) {
      insights.push({ text: `Your savings rate this month is ${savingsRate}% — you're keeping ${formatMNT(income - expense)} of your income.`, type: "positive" });
    } else {
      insights.push({ text: `You're spending more than you earn this month — ${formatMNT(expense - income)} over budget.`, type: "warning" });
    }
  }

  // 5. Anomaly detection
  const recentLarge = db.select({ description: schema.transactions.description, amount: schema.transactions.amount, categoryId: schema.transactions.categoryId })
    .from(schema.transactions).where(and(eq(schema.transactions.type, "expense"), gte(schema.transactions.date, thisMonthStart)))
    .orderBy(desc(schema.transactions.amount)).limit(1).get();

  if (recentLarge && recentLarge.categoryId) {
    const catAvg = db.select({ avg: sql<number>`AVG(amount)` }).from(schema.transactions)
      .where(and(eq(schema.transactions.type, "expense"), eq(schema.transactions.categoryId, recentLarge.categoryId))).get();
    if (catAvg?.avg && recentLarge.amount > catAvg.avg * 2) {
      insights.push({ text: `"${recentLarge.description}" (${formatMNT(recentLarge.amount)}) is significantly above average for its category.`, type: "info" });
    }
  }

  return insights.slice(0, 5);
}
