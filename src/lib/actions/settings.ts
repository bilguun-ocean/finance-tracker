"use server";

import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function getSetting(key: string): Promise<string | null> {
  const row = db.select().from(schema.settings).where(eq(schema.settings.key, key)).get();
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string) {
  const existing = db.select().from(schema.settings).where(eq(schema.settings.key, key)).get();
  if (existing) {
    db.update(schema.settings).set({ value }).where(eq(schema.settings.key, key)).run();
  } else {
    db.insert(schema.settings).values({ key, value }).run();
  }
  revalidatePath("/");
}

export async function exportData(format: "csv" | "json"): Promise<string> {
  const transactions = db.select({
    id: schema.transactions.id, amount: schema.transactions.amount,
    originalAmount: schema.transactions.originalAmount, originalCurrency: schema.transactions.originalCurrency,
    description: schema.transactions.description, type: schema.transactions.type,
    date: schema.transactions.date, categoryName: schema.categories.name,
  }).from(schema.transactions)
    .leftJoin(schema.categories, eq(schema.transactions.categoryId, schema.categories.id)).all();

  if (format === "json") return JSON.stringify(transactions, null, 2);

  const headers = "Date,Description,Type,Amount,Currency,Category\n";
  const rows = transactions.map((t) =>
    `${t.date},"${t.description.replace(/"/g, '""')}",${t.type},${t.originalAmount},${t.originalCurrency},"${t.categoryName ?? ""}"`
  ).join("\n");
  return headers + rows;
}
