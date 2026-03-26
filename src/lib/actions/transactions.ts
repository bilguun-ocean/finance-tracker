"use server";

import { db, schema } from "@/db";
import { eq, desc, and, gte, lte, like } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export type TransactionInput = {
  amount: number;
  originalAmount: number;
  originalCurrency: string;
  exchangeRate: number;
  description: string;
  categoryId: number | null;
  type: "income" | "expense";
  date: string;
};

export async function getTransactions(filters?: {
  type?: string;
  categoryId?: number;
  startDate?: string;
  endDate?: string;
  search?: string;
}) {
  let query = db
    .select({
      transaction: schema.transactions,
      category: schema.categories,
    })
    .from(schema.transactions)
    .leftJoin(
      schema.categories,
      eq(schema.transactions.categoryId, schema.categories.id)
    )
    .orderBy(desc(schema.transactions.date), desc(schema.transactions.id));

  const conditions = [];
  if (filters?.type && filters.type !== "all") {
    conditions.push(eq(schema.transactions.type, filters.type as "income" | "expense"));
  }
  if (filters?.categoryId) {
    conditions.push(eq(schema.transactions.categoryId, filters.categoryId));
  }
  if (filters?.startDate) {
    conditions.push(gte(schema.transactions.date, filters.startDate));
  }
  if (filters?.endDate) {
    conditions.push(lte(schema.transactions.date, filters.endDate));
  }
  if (filters?.search) {
    conditions.push(like(schema.transactions.description, `%${filters.search}%`));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as typeof query;
  }

  return query.all();
}

export async function createTransaction(data: TransactionInput) {
  const result = db
    .insert(schema.transactions)
    .values(data)
    .returning()
    .get();
  revalidatePath("/");
  revalidatePath("/transactions");
  return result;
}

export async function updateTransaction(id: number, data: Partial<TransactionInput>) {
  const result = db
    .update(schema.transactions)
    .set({ ...data, updatedAt: new Date().toISOString() })
    .where(eq(schema.transactions.id, id))
    .returning()
    .get();
  revalidatePath("/");
  revalidatePath("/transactions");
  return result;
}

export async function deleteTransaction(id: number) {
  db.delete(schema.transactions).where(eq(schema.transactions.id, id)).run();
  revalidatePath("/");
  revalidatePath("/transactions");
}

export async function deleteTransactions(ids: number[]) {
  for (const id of ids) {
    db.delete(schema.transactions).where(eq(schema.transactions.id, id)).run();
  }
  revalidatePath("/");
  revalidatePath("/transactions");
}

export async function recategorizeTransactions(ids: number[], categoryId: number) {
  for (const id of ids) {
    db.update(schema.transactions)
      .set({ categoryId, updatedAt: new Date().toISOString() })
      .where(eq(schema.transactions.id, id))
      .run();
  }
  revalidatePath("/");
  revalidatePath("/transactions");
}
