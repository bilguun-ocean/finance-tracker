"use server";

import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export type AccountInput = {
  name: string;
  bankName: string;
  balance: number;
  currency: string;
};

export async function getAccounts() {
  return db.select().from(schema.accounts).all();
}

export async function createAccount(data: AccountInput) {
  const result = db.insert(schema.accounts).values(data).returning().get();
  revalidatePath("/");
  revalidatePath("/accounts");
  return result;
}

export async function updateAccount(id: number, data: Partial<AccountInput>) {
  const result = db
    .update(schema.accounts)
    .set({ ...data, updatedAt: new Date().toISOString() })
    .where(eq(schema.accounts.id, id))
    .returning()
    .get();
  revalidatePath("/");
  revalidatePath("/accounts");
  return result;
}

export async function deleteAccount(id: number) {
  db.delete(schema.accounts).where(eq(schema.accounts.id, id)).run();
  revalidatePath("/");
  revalidatePath("/accounts");
}
