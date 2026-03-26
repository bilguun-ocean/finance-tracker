"use server";

import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export type LoanInput = {
  personName: string;
  amount: number;
  currency: string;
  direction: "i_owe" | "they_owe";
  notes: string;
};

export async function getLoans() {
  return db.select().from(schema.loans).all();
}

export async function createLoan(data: LoanInput) {
  const result = db.insert(schema.loans).values(data).returning().get();
  revalidatePath("/");
  revalidatePath("/loans");
  return result;
}

export async function updateLoan(id: number, data: Partial<LoanInput & { status: string }>) {
  const result = db
    .update(schema.loans)
    .set({ ...data, updatedAt: new Date().toISOString() } as Record<string, unknown>)
    .where(eq(schema.loans.id, id))
    .returning()
    .get();
  revalidatePath("/");
  revalidatePath("/loans");
  return result;
}

export async function deleteLoan(id: number) {
  db.delete(schema.loans).where(eq(schema.loans.id, id)).run();
  revalidatePath("/");
  revalidatePath("/loans");
}
