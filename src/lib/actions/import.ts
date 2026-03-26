"use server";

import { db, schema } from "@/db";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export type ImportRow = {
  amount: number;
  description: string;
  date: string;
  type: "income" | "expense";
  categoryId: number | null;
  originalCurrency: string;
  exchangeRate: number;
};

export async function importTransactions(rows: ImportRow[]): Promise<{ imported: number; skipped: number }> {
  let imported = 0;
  let skipped = 0;

  for (const row of rows) {
    const existing = db.select({ id: schema.transactions.id }).from(schema.transactions)
      .where(and(eq(schema.transactions.description, row.description), eq(schema.transactions.date, row.date), sql`ABS(amount - ${row.amount}) < 0.01`)).get();

    if (existing) { skipped++; continue; }

    db.insert(schema.transactions).values({
      amount: row.amount, originalAmount: row.amount, originalCurrency: row.originalCurrency,
      exchangeRate: row.exchangeRate, description: row.description, categoryId: row.categoryId,
      type: row.type, date: row.date,
    }).run();
    imported++;
  }

  revalidatePath("/");
  revalidatePath("/transactions");
  return { imported, skipped };
}
