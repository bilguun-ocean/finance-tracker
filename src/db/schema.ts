import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  emoji: text("emoji").notNull().default("📦"),
  isDefault: integer("is_default", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const transactions = sqliteTable("transactions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  amount: real("amount").notNull(),
  originalAmount: real("original_amount").notNull(),
  originalCurrency: text("original_currency").notNull().default("MNT"),
  exchangeRate: real("exchange_rate").notNull().default(1),
  description: text("description").notNull(),
  categoryId: integer("category_id").references(() => categories.id),
  type: text("type", { enum: ["income", "expense"] }).notNull(),
  date: text("date").notNull(),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const accounts = sqliteTable("accounts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  bankName: text("bank_name").notNull(),
  balance: real("balance").notNull().default(0),
  currency: text("currency").notNull().default("MNT"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const loans = sqliteTable("loans", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  personName: text("person_name").notNull(),
  amount: real("amount").notNull(),
  currency: text("currency").notNull().default("MNT"),
  direction: text("direction", { enum: ["i_owe", "they_owe"] }).notNull(),
  status: text("status", { enum: ["active", "paid"] }).notNull().default("active"),
  notes: text("notes").default(""),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
