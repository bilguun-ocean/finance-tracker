import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { sql } from "drizzle-orm";
import * as schema from "./schema";
import path from "path";
import fs from "fs";

const DB_PATH = path.join(process.cwd(), "data", "finance.db");

const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const sqlite = new Database(DB_PATH);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

export const db = drizzle(sqlite, { schema });
export { schema };

// --- Auto-migrate ---

const DEFAULT_CATEGORIES = [
  { name: "Food & Dining", emoji: "🍔", isDefault: true },
  { name: "Rent", emoji: "🏠", isDefault: true },
  { name: "Transport", emoji: "🚗", isDefault: true },
  { name: "Entertainment", emoji: "🎮", isDefault: true },
  { name: "Shopping", emoji: "🛍️", isDefault: true },
  { name: "Utilities", emoji: "💡", isDefault: true },
  { name: "Health", emoji: "🏥", isDefault: true },
  { name: "Education", emoji: "📚", isDefault: true },
  { name: "Salary", emoji: "💰", isDefault: true },
  { name: "Freelance", emoji: "💻", isDefault: true },
  { name: "Other", emoji: "📦", isDefault: true },
];

function migrate() {
  db.run(sql`CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    emoji TEXT NOT NULL DEFAULT '📦',
    is_default INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);

  db.run(sql`CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount REAL NOT NULL,
    original_amount REAL NOT NULL,
    original_currency TEXT NOT NULL DEFAULT 'MNT',
    exchange_rate REAL NOT NULL DEFAULT 1,
    description TEXT NOT NULL,
    category_id INTEGER REFERENCES categories(id),
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
    date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);

  db.run(sql`CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    bank_name TEXT NOT NULL,
    balance REAL NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'MNT',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);

  db.run(sql`CREATE TABLE IF NOT EXISTS loans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    person_name TEXT NOT NULL,
    amount REAL NOT NULL,
    currency TEXT NOT NULL DEFAULT 'MNT',
    direction TEXT NOT NULL CHECK(direction IN ('i_owe', 'they_owe')),
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'paid')),
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);

  db.run(sql`CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`);

  const existing = db.select().from(schema.categories).all();
  if (existing.length === 0) {
    for (const cat of DEFAULT_CATEGORIES) {
      db.insert(schema.categories).values(cat).run();
    }
  }

  const existingSettings = db.select().from(schema.settings).all();
  if (existingSettings.length === 0) {
    db.insert(schema.settings).values({ key: "default_currency", value: "MNT" }).run();
  }
}

migrate();
