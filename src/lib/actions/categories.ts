"use server";

import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function getCategories() {
  return db.select().from(schema.categories).all();
}

export async function createCategory(data: { name: string; emoji: string }) {
  const result = db
    .insert(schema.categories)
    .values({ name: data.name, emoji: data.emoji, isDefault: false })
    .returning()
    .get();
  revalidatePath("/");
  return result;
}

export async function deleteCategory(id: number) {
  db.delete(schema.categories).where(eq(schema.categories.id, id)).run();
  revalidatePath("/");
}
