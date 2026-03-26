# Finance Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a personal finance web app for tracking expenses, income, loans, and bank account balances with charts and data insights.

**Architecture:** Next.js 14 App Router with Server Actions for mutations. SQLite via better-sqlite3 with Drizzle ORM for zero-config persistence. Recharts for data visualization. All server-side — no client-side state management needed beyond React state for forms.

**Tech Stack:** Next.js 14, TypeScript, SQLite (better-sqlite3), Drizzle ORM, Tailwind CSS v3, Recharts, Papa Parse (CSV)

---

## File Structure

```
src/
  app/
    layout.tsx                    — Root layout, dark theme, Inter font, nav
    page.tsx                      — Dashboard page
    globals.css                   — Tailwind imports + custom dark theme vars
    transactions/
      page.tsx                    — Transactions list + CRUD
    accounts/
      page.tsx                    — Accounts list + CRUD
    loans/
      page.tsx                    — Loans list + CRUD
    import/
      page.tsx                    — CSV import with column mapping
    settings/
      page.tsx                    — Settings + export
    api/
      exchange-rate/
        route.ts                  — GET /api/exchange-rate (cached MNT/USD)
  components/
    nav.tsx                       — Sidebar/top navigation
    summary-card.tsx              — Stat card (balance, spending, etc.)
    spending-chart.tsx            — Recharts line/bar chart
    category-breakdown.tsx        — Category progress bars
    recent-transactions.tsx       — Last N transactions list
    insights-panel.tsx            — Data insights display
    transaction-form.tsx          — Add/edit transaction modal/form
    transaction-list.tsx          — Filterable transaction table
    account-form.tsx              — Add/edit account modal/form
    loan-form.tsx                 — Add/edit loan modal/form
    csv-importer.tsx              — CSV upload, mapping, preview
    currency-display.tsx          — Formatted currency with conversion
  db/
    index.ts                      — Database connection singleton
    schema.ts                     — Drizzle table definitions
    migrate.ts                    — Migration runner + seed
  lib/
    actions/
      transactions.ts             — Transaction CRUD server actions
      accounts.ts                 — Account CRUD server actions
      loans.ts                    — Loan CRUD server actions
      categories.ts               — Category CRUD server actions
      import.ts                   — CSV import server action
    insights.ts                   — Data insights computation engine
    currency.ts                   — Exchange rate fetch + cache
    format.ts                     — Number/currency formatting helpers
drizzle.config.ts                 — Drizzle Kit config
tailwind.config.ts                — Tailwind config with custom colors
```

## Dependency Graph

```
Task 1 (Scaffold)
  ├─► Task 2 (Database) ──┐
  ├─► Task 3 (Utilities)──┤
  └─► Task 4 (Layout/Nav)─┤
                           ├─► Task 5 (Transactions) ─┐
                           ├─► Task 6 (Accounts)      ├─► Task 9 (Dashboard Charts)
                           ├─► Task 7 (Loans)         ├─► Task 10 (Data Insights)
                           ├─► Task 8 (Dashboard Base)─┘
                           ├─► Task 11 (CSV Import)
                           └─► Task 12 (Settings)
```

**Parallelism:** Tasks 2/3/4 run in parallel after 1. Tasks 5/6/7/8 run in parallel after 2/3/4. Tasks 9/10/11/12 run after their dependencies.

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `tsconfig.json`, `tailwind.config.ts`, `postcss.config.js`, `drizzle.config.ts`, `src/app/globals.css`, `next.config.js`

- [ ] **Step 1: Initialize Next.js project**

Run:
```bash
cd /Users/ocean/Desktop/finance/finance-tracker
npx create-next-app@14 . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --no-git
```

If it complains about existing files, answer yes to overwrite. The README and docs folder should survive.

- [ ] **Step 2: Install dependencies**

Run:
```bash
npm install better-sqlite3 drizzle-orm recharts papaparse date-fns
npm install -D drizzle-kit @types/better-sqlite3 @types/papaparse
```

- [ ] **Step 3: Configure Tailwind with custom dark theme colors**

Replace `tailwind.config.ts`:

```typescript
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: "#0f1117",
          card: "#161822",
          hover: "#1c1e2e",
        },
        border: {
          DEFAULT: "#2a2d3a",
        },
        accent: {
          DEFAULT: "#7c6ef0",
          light: "#9d92f8",
          bg: "rgba(124, 110, 240, 0.12)",
        },
        positive: "#4ade80",
        negative: "#f87171",
        warning: "#fbbf24",
        info: "#38bdf8",
        text: {
          primary: "#e4e6f0",
          secondary: "#6b7084",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
```

- [ ] **Step 4: Set up global CSS**

Replace `src/app/globals.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  body {
    @apply bg-bg-primary text-text-primary;
  }
}

@layer components {
  .btn-primary {
    @apply bg-accent hover:bg-accent-light text-white px-4 py-2 rounded-lg font-medium transition-colors text-sm;
  }
  .btn-secondary {
    @apply bg-bg-card hover:bg-bg-hover text-text-primary border border-border px-4 py-2 rounded-lg font-medium transition-colors text-sm;
  }
  .btn-danger {
    @apply bg-negative/20 hover:bg-negative/30 text-negative px-4 py-2 rounded-lg font-medium transition-colors text-sm;
  }
  .card {
    @apply bg-bg-card border border-border rounded-xl p-4;
  }
  .input {
    @apply bg-bg-primary border border-border rounded-lg px-3 py-2 text-text-primary text-sm focus:outline-none focus:border-accent transition-colors w-full;
  }
  .label {
    @apply text-text-secondary text-xs uppercase tracking-wider font-medium;
  }
}
```

- [ ] **Step 5: Configure Drizzle**

Create `drizzle.config.ts`:

```typescript
import type { Config } from "drizzle-kit";

export default {
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: {
    url: "./data/finance.db",
  },
} satisfies Config;
```

- [ ] **Step 6: Configure Next.js for better-sqlite3**

Replace `next.config.js`:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["better-sqlite3"],
  },
};

module.exports = nextConfig;
```

- [ ] **Step 7: Create data directory and update gitignore**

Run:
```bash
mkdir -p data
echo "data/*.db" >> .gitignore
```

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js project with Tailwind, Drizzle, Recharts"
```

---

### Task 2: Database Schema, Connection & Seed Data

**Depends on:** Task 1
**Files:**
- Create: `src/db/schema.ts`, `src/db/index.ts`, `src/db/migrate.ts`

- [ ] **Step 1: Create Drizzle schema**

Create `src/db/schema.ts`:

```typescript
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
```

- [ ] **Step 2: Create database connection singleton**

Create `src/db/index.ts`:

```typescript
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import path from "path";
import fs from "fs";

const DB_PATH = path.join(process.cwd(), "data", "finance.db");

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const sqlite = new Database(DB_PATH);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

export const db = drizzle(sqlite, { schema });
export { schema };
```

- [ ] **Step 3: Create migration + seed script**

Create `src/db/migrate.ts`:

```typescript
import { db, schema } from "./index";
import { sql } from "drizzle-orm";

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

export function migrate() {
  // Create tables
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

  // Seed default categories if none exist
  const existing = db.select().from(schema.categories).all();
  if (existing.length === 0) {
    for (const cat of DEFAULT_CATEGORIES) {
      db.insert(schema.categories).values(cat).run();
    }
  }

  // Seed default settings
  const existingSettings = db.select().from(schema.settings).all();
  if (existingSettings.length === 0) {
    db.insert(schema.settings).values({ key: "default_currency", value: "MNT" }).run();
  }
}
```

- [ ] **Step 4: Auto-run migration on db import**

Update `src/db/index.ts` — add at the bottom:

```typescript
// Auto-migrate on first import
import { migrate } from "./migrate";

let migrated = false;
if (!migrated) {
  migrate();
  migrated = true;
}
```

Wait — circular dependency. Instead, restructure. Replace `src/db/index.ts` with:

```typescript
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
```

Remove `src/db/migrate.ts` — it's inlined now.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add database schema, connection, auto-migration and seed data"
```

---

### Task 3: Shared Utilities — Currency, Formatting

**Depends on:** Task 1
**Files:**
- Create: `src/lib/currency.ts`, `src/lib/format.ts`, `src/app/api/exchange-rate/route.ts`

- [ ] **Step 1: Create currency service**

Create `src/lib/currency.ts`:

```typescript
let cachedRate: { rate: number; fetchedAt: number } | null = null;
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour

export async function getExchangeRate(): Promise<number> {
  if (cachedRate && Date.now() - cachedRate.fetchedAt < CACHE_DURATION) {
    return cachedRate.rate;
  }

  try {
    const res = await fetch(
      "https://open.er-api.com/v6/latest/USD",
      { next: { revalidate: 3600 } }
    );
    const data = await res.json();
    const rate = data.rates?.MNT ?? 3450;
    cachedRate = { rate, fetchedAt: Date.now() };
    return rate;
  } catch {
    return cachedRate?.rate ?? 3450;
  }
}

export function convertToMNT(amount: number, currency: string, rate: number): number {
  if (currency === "MNT") return amount;
  return amount * rate;
}

export function convertFromMNT(amountMNT: number, rate: number): number {
  return amountMNT / rate;
}
```

- [ ] **Step 2: Create formatting helpers**

Create `src/lib/format.ts`:

```typescript
export function formatMNT(amount: number): string {
  const prefix = amount < 0 ? "-" : "";
  const abs = Math.abs(Math.round(amount));
  return `${prefix}₮${abs.toLocaleString("en-US")}`;
}

export function formatUSD(amount: number): string {
  const prefix = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  return `${prefix}$${abs.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCurrency(amount: number, currency: string): string {
  return currency === "USD" ? formatUSD(amount) : formatMNT(amount);
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateShort(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function percentChange(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}
```

- [ ] **Step 3: Create exchange rate API route**

Create `src/app/api/exchange-rate/route.ts`:

```typescript
import { getExchangeRate } from "@/lib/currency";
import { NextResponse } from "next/server";

export async function GET() {
  const rate = await getExchangeRate();
  return NextResponse.json({ rate, currency: "MNT/USD" });
}
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add currency service, formatting utilities, exchange rate API"
```

---

### Task 4: Root Layout & Navigation

**Depends on:** Task 1
**Files:**
- Create: `src/components/nav.tsx`
- Modify: `src/app/layout.tsx`

- [ ] **Step 1: Create navigation component**

Create `src/components/nav.tsx`:

```typescript
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: "📊" },
  { href: "/transactions", label: "Transactions", icon: "💸" },
  { href: "/accounts", label: "Accounts", icon: "🏦" },
  { href: "/loans", label: "Loans", icon: "🤝" },
  { href: "/import", label: "Import", icon: "📥" },
  { href: "/settings", label: "Settings", icon: "⚙️" },
];

export function Nav() {
  const pathname = usePathname();
  const [rate, setRate] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/exchange-rate")
      .then((r) => r.json())
      .then((d) => setRate(d.rate))
      .catch(() => setRate(3450));
  }, []);

  return (
    <nav className="bg-bg-card border-b border-border px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-6">
        <Link href="/" className="text-lg font-bold text-accent">
          ₮ FinanceTracker
        </Link>
        <div className="flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive = item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "text-accent bg-accent-bg"
                    : "text-text-secondary hover:text-text-primary hover:bg-bg-hover"
                }`}
              >
                <span className="mr-1.5">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>
      <div className="text-text-secondary text-xs">
        {rate ? `USD/MNT: ₮${Math.round(rate).toLocaleString()}` : "Loading rate..."}
      </div>
    </nav>
  );
}
```

- [ ] **Step 2: Update root layout**

Replace `src/app/layout.tsx`:

```typescript
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/nav";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Finance Tracker",
  description: "Personal finance tracking app",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} min-h-screen bg-bg-primary`}>
        <Nav />
        <main className="max-w-7xl mx-auto px-6 py-6">{children}</main>
      </body>
    </html>
  );
}
```

- [ ] **Step 3: Create placeholder page**

Replace `src/app/page.tsx`:

```typescript
export default function Dashboard() {
  return (
    <div className="text-text-secondary">
      <h1 className="text-2xl font-bold text-text-primary mb-2">Dashboard</h1>
      <p>Loading...</p>
    </div>
  );
}
```

- [ ] **Step 4: Verify it runs**

Run:
```bash
npm run dev
```

Visit http://localhost:3000 — should see dark background, nav bar with purple accent, "Dashboard" heading. Kill the dev server after confirming.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add root layout with dark theme and navigation"
```

---

### Task 5: Transaction CRUD & Transactions Page

**Depends on:** Tasks 2, 3, 4
**Files:**
- Create: `src/lib/actions/transactions.ts`, `src/lib/actions/categories.ts`, `src/components/transaction-form.tsx`, `src/components/transaction-list.tsx`, `src/app/transactions/page.tsx`

- [ ] **Step 1: Create category server actions**

Create `src/lib/actions/categories.ts`:

```typescript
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
```

- [ ] **Step 2: Create transaction server actions**

Create `src/lib/actions/transactions.ts`:

```typescript
"use server";

import { db, schema } from "@/db";
import { eq, desc, and, gte, lte, like, sql } from "drizzle-orm";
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
```

- [ ] **Step 3: Create transaction form component**

Create `src/components/transaction-form.tsx`:

```typescript
"use client";

import { useState, useEffect } from "react";
import { createTransaction, updateTransaction, type TransactionInput } from "@/lib/actions/transactions";
import { getCategories } from "@/lib/actions/categories";

type Category = { id: number; name: string; emoji: string };

type Props = {
  editData?: {
    id: number;
    amount: number;
    originalAmount: number;
    originalCurrency: string;
    exchangeRate: number;
    description: string;
    categoryId: number | null;
    type: "income" | "expense";
    date: string;
  } | null;
  onClose: () => void;
  onSaved: () => void;
};

export function TransactionForm({ editData, onClose, onSaved }: Props) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [type, setType] = useState<"income" | "expense">(editData?.type ?? "expense");
  const [amount, setAmount] = useState(editData?.originalAmount?.toString() ?? "");
  const [currency, setCurrency] = useState(editData?.originalCurrency ?? "MNT");
  const [description, setDescription] = useState(editData?.description ?? "");
  const [categoryId, setCategoryId] = useState<string>(editData?.categoryId?.toString() ?? "");
  const [date, setDate] = useState(editData?.date ?? new Date().toISOString().split("T")[0]);
  const [rate, setRate] = useState(editData?.exchangeRate ?? 3450);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getCategories().then(setCategories);
    fetch("/api/exchange-rate")
      .then((r) => r.json())
      .then((d) => setRate(d.rate))
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const numAmount = parseFloat(amount);
    const mntAmount = currency === "USD" ? numAmount * rate : numAmount;

    const data: TransactionInput = {
      amount: mntAmount,
      originalAmount: numAmount,
      originalCurrency: currency,
      exchangeRate: rate,
      description,
      categoryId: categoryId ? parseInt(categoryId) : null,
      type,
      date,
    };

    if (editData) {
      await updateTransaction(editData.id, data);
    } else {
      await createTransaction(data);
    }

    setSaving(false);
    onSaved();
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="card w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold text-text-primary mb-4">
          {editData ? "Edit Transaction" : "Add Transaction"}
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {/* Type toggle */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setType("expense")}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                type === "expense"
                  ? "bg-negative/20 text-negative"
                  : "bg-bg-primary text-text-secondary"
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => setType("income")}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                type === "income"
                  ? "bg-positive/20 text-positive"
                  : "bg-bg-primary text-text-secondary"
              }`}
            >
              Income
            </button>
          </div>

          {/* Amount + Currency */}
          <div className="flex gap-2">
            <input
              type="number"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount"
              className="input flex-1"
              required
            />
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="input w-24"
            >
              <option value="MNT">MNT</option>
              <option value="USD">USD</option>
            </select>
          </div>

          {currency === "USD" && amount && (
            <p className="text-text-secondary text-xs">
              ≈ ₮{Math.round(parseFloat(amount || "0") * rate).toLocaleString()} at rate {rate.toLocaleString()}
            </p>
          )}

          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description"
            className="input"
            required
          />

          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="input"
          >
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji} {c.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="input"
            required
          />

          <div className="flex gap-2 mt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? "Saving..." : editData ? "Update" : "Add"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create transaction list component**

Create `src/components/transaction-list.tsx`:

```typescript
"use client";

import { useState } from "react";
import { deleteTransaction, deleteTransactions, recategorizeTransactions } from "@/lib/actions/transactions";
import { formatCurrency, formatDateShort } from "@/lib/format";

type Transaction = {
  transaction: {
    id: number;
    amount: number;
    originalAmount: number;
    originalCurrency: string;
    description: string;
    type: string;
    date: string;
    categoryId: number | null;
  };
  category: { id: number; name: string; emoji: string } | null;
};

type Props = {
  transactions: Transaction[];
  categories: { id: number; name: string; emoji: string }[];
  onEdit: (t: Transaction["transaction"]) => void;
  onRefresh: () => void;
};

export function TransactionList({ transactions, categories, onEdit, onRefresh }: Props) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulkCategory, setBulkCategory] = useState("");

  function toggleSelect(id: number) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  }

  function toggleAll() {
    if (selected.size === transactions.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(transactions.map((t) => t.transaction.id)));
    }
  }

  async function handleBulkDelete() {
    await deleteTransactions(Array.from(selected));
    setSelected(new Set());
    onRefresh();
  }

  async function handleBulkRecategorize() {
    if (!bulkCategory) return;
    await recategorizeTransactions(Array.from(selected), parseInt(bulkCategory));
    setSelected(new Set());
    setBulkCategory("");
    onRefresh();
  }

  if (transactions.length === 0) {
    return (
      <div className="card text-center text-text-secondary py-12">
        No transactions yet. Add your first one!
      </div>
    );
  }

  return (
    <div>
      {selected.size > 0 && (
        <div className="card mb-3 flex items-center gap-3">
          <span className="text-sm text-text-secondary">{selected.size} selected</span>
          <select
            value={bulkCategory}
            onChange={(e) => setBulkCategory(e.target.value)}
            className="input w-48"
          >
            <option value="">Re-categorize...</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji} {c.name}
              </option>
            ))}
          </select>
          {bulkCategory && (
            <button onClick={handleBulkRecategorize} className="btn-primary text-xs">
              Apply
            </button>
          )}
          <button onClick={handleBulkDelete} className="btn-danger text-xs ml-auto">
            Delete Selected
          </button>
        </div>
      )}

      <div className="card p-0 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border text-left">
              <th className="p-3 w-10">
                <input
                  type="checkbox"
                  checked={selected.size === transactions.length}
                  onChange={toggleAll}
                  className="accent-accent"
                />
              </th>
              <th className="p-3 label">Date</th>
              <th className="p-3 label">Description</th>
              <th className="p-3 label">Category</th>
              <th className="p-3 label text-right">Amount</th>
              <th className="p-3 label w-20"></th>
            </tr>
          </thead>
          <tbody>
            {transactions.map(({ transaction: t, category: c }) => (
              <tr
                key={t.id}
                className="border-b border-border/50 hover:bg-bg-hover transition-colors"
              >
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={selected.has(t.id)}
                    onChange={() => toggleSelect(t.id)}
                    className="accent-accent"
                  />
                </td>
                <td className="p-3 text-sm text-text-secondary">
                  {formatDateShort(t.date)}
                </td>
                <td className="p-3 text-sm text-text-primary">{t.description}</td>
                <td className="p-3 text-sm text-text-secondary">
                  {c ? `${c.emoji} ${c.name}` : "—"}
                </td>
                <td
                  className={`p-3 text-sm text-right font-medium ${
                    t.type === "income" ? "text-positive" : "text-negative"
                  }`}
                >
                  {t.type === "income" ? "+" : "-"}
                  {formatCurrency(Math.abs(t.originalAmount), t.originalCurrency)}
                </td>
                <td className="p-3 text-right">
                  <button
                    onClick={() => onEdit(t as any)}
                    className="text-text-secondary hover:text-text-primary text-xs mr-2"
                  >
                    Edit
                  </button>
                  <button
                    onClick={async () => {
                      await deleteTransaction(t.id);
                      onRefresh();
                    }}
                    className="text-negative/70 hover:text-negative text-xs"
                  >
                    Del
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Create transactions page**

Create `src/app/transactions/page.tsx`:

```typescript
"use client";

import { useState, useEffect, useCallback } from "react";
import { getTransactions } from "@/lib/actions/transactions";
import { getCategories } from "@/lib/actions/categories";
import { TransactionForm } from "@/components/transaction-form";
import { TransactionList } from "@/components/transaction-list";

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editData, setEditData] = useState<any>(null);
  const [filterType, setFilterType] = useState("all");
  const [filterCategory, setFilterCategory] = useState("");
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const loadData = useCallback(async () => {
    const [txns, cats] = await Promise.all([
      getTransactions({
        type: filterType !== "all" ? filterType : undefined,
        categoryId: filterCategory ? parseInt(filterCategory) : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        search: search || undefined,
      }),
      getCategories(),
    ]);
    setTransactions(txns);
    setCategories(cats);
  }, [filterType, filterCategory, search, startDate, endDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Transactions</h1>
        <button onClick={() => { setEditData(null); setShowForm(true); }} className="btn-primary">
          + Add Transaction
        </button>
      </div>

      {/* Filters */}
      <div className="card mb-4 flex flex-wrap items-center gap-3">
        <input
          type="text"
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input w-48"
        />
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="input w-36"
        >
          <option value="all">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="input w-48"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.emoji} {c.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="input w-40"
          placeholder="From"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="input w-40"
          placeholder="To"
        />
      </div>

      <TransactionList
        transactions={transactions}
        categories={categories}
        onEdit={(t) => { setEditData(t); setShowForm(true); }}
        onRefresh={loadData}
      />

      {showForm && (
        <TransactionForm
          editData={editData}
          onClose={() => { setShowForm(false); setEditData(null); }}
          onSaved={loadData}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add transaction CRUD with filters, bulk actions, and form"
```

---

### Task 6: Accounts CRUD & Accounts Page

**Depends on:** Tasks 2, 3, 4
**Files:**
- Create: `src/lib/actions/accounts.ts`, `src/components/account-form.tsx`, `src/app/accounts/page.tsx`

- [ ] **Step 1: Create account server actions**

Create `src/lib/actions/accounts.ts`:

```typescript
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
```

- [ ] **Step 2: Create account form component**

Create `src/components/account-form.tsx`:

```typescript
"use client";

import { useState } from "react";
import { createAccount, updateAccount, type AccountInput } from "@/lib/actions/accounts";

type Props = {
  editData?: { id: number; name: string; bankName: string; balance: number; currency: string } | null;
  onClose: () => void;
  onSaved: () => void;
};

export function AccountForm({ editData, onClose, onSaved }: Props) {
  const [name, setName] = useState(editData?.name ?? "");
  const [bankName, setBankName] = useState(editData?.bankName ?? "");
  const [balance, setBalance] = useState(editData?.balance?.toString() ?? "0");
  const [currency, setCurrency] = useState(editData?.currency ?? "MNT");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const data: AccountInput = {
      name,
      bankName,
      balance: parseFloat(balance),
      currency,
    };
    if (editData) {
      await updateAccount(editData.id, data);
    } else {
      await createAccount(data);
    }
    setSaving(false);
    onSaved();
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="card w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold text-text-primary mb-4">
          {editData ? "Edit Account" : "Add Account"}
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Account name (e.g. Savings)"
            className="input"
            required
          />
          <input
            type="text"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            placeholder="Bank name (e.g. Khan Bank)"
            className="input"
            required
          />
          <div className="flex gap-2">
            <input
              type="number"
              step="any"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              placeholder="Balance"
              className="input flex-1"
              required
            />
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="input w-24"
            >
              <option value="MNT">MNT</option>
              <option value="USD">USD</option>
            </select>
          </div>
          <p className="text-text-secondary text-xs">Balance can be negative.</p>
          <div className="flex gap-2 mt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? "Saving..." : editData ? "Update" : "Add"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create accounts page**

Create `src/app/accounts/page.tsx`:

```typescript
"use client";

import { useState, useEffect, useCallback } from "react";
import { getAccounts, deleteAccount } from "@/lib/actions/accounts";
import { AccountForm } from "@/components/account-form";
import { formatCurrency } from "@/lib/format";

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editData, setEditData] = useState<any>(null);
  const [rate, setRate] = useState(3450);

  const loadData = useCallback(async () => {
    const accts = await getAccounts();
    setAccounts(accts);
  }, []);

  useEffect(() => {
    loadData();
    fetch("/api/exchange-rate")
      .then((r) => r.json())
      .then((d) => setRate(d.rate))
      .catch(() => {});
  }, [loadData]);

  const totalMNT = accounts.reduce((sum, a) => {
    return sum + (a.currency === "USD" ? a.balance * rate : a.balance);
  }, 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Accounts</h1>
          <p className={`text-sm mt-1 ${totalMNT < 0 ? "text-negative" : "text-text-secondary"}`}>
            Total: {formatCurrency(totalMNT, "MNT")}
            <span className="text-text-secondary ml-2">
              ≈ {formatCurrency(totalMNT / rate, "USD")}
            </span>
          </p>
        </div>
        <button onClick={() => { setEditData(null); setShowForm(true); }} className="btn-primary">
          + Add Account
        </button>
      </div>

      {accounts.length === 0 ? (
        <div className="card text-center text-text-secondary py-12">
          No accounts yet. Add your first bank account!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts.map((a) => (
            <div key={a.id} className="card">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="text-text-primary font-semibold">{a.name}</h3>
                  <p className="text-text-secondary text-xs">{a.bankName}</p>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => { setEditData(a); setShowForm(true); }}
                    className="text-text-secondary hover:text-text-primary text-xs px-2 py-1"
                  >
                    Edit
                  </button>
                  <button
                    onClick={async () => { await deleteAccount(a.id); loadData(); }}
                    className="text-negative/70 hover:text-negative text-xs px-2 py-1"
                  >
                    Del
                  </button>
                </div>
              </div>
              <div className={`text-2xl font-bold ${a.balance < 0 ? "text-negative" : "text-text-primary"}`}>
                {formatCurrency(a.balance, a.currency)}
              </div>
              {a.currency === "USD" && (
                <p className="text-text-secondary text-xs mt-1">
                  ≈ {formatCurrency(a.balance * rate, "MNT")}
                </p>
              )}
              {a.currency === "MNT" && (
                <p className="text-text-secondary text-xs mt-1">
                  ≈ {formatCurrency(a.balance / rate, "USD")}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <AccountForm
          editData={editData}
          onClose={() => { setShowForm(false); setEditData(null); }}
          onSaved={loadData}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add accounts CRUD with balance tracking and currency conversion"
```

---

### Task 7: Loans CRUD & Loans Page

**Depends on:** Tasks 2, 3, 4
**Files:**
- Create: `src/lib/actions/loans.ts`, `src/components/loan-form.tsx`, `src/app/loans/page.tsx`

- [ ] **Step 1: Create loan server actions**

Create `src/lib/actions/loans.ts`:

```typescript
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
    .set({ ...data, updatedAt: new Date().toISOString() } as any)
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
```

- [ ] **Step 2: Create loan form component**

Create `src/components/loan-form.tsx`:

```typescript
"use client";

import { useState } from "react";
import { createLoan, updateLoan, type LoanInput } from "@/lib/actions/loans";

type Props = {
  editData?: {
    id: number;
    personName: string;
    amount: number;
    currency: string;
    direction: "i_owe" | "they_owe";
    notes: string;
  } | null;
  onClose: () => void;
  onSaved: () => void;
};

export function LoanForm({ editData, onClose, onSaved }: Props) {
  const [personName, setPersonName] = useState(editData?.personName ?? "");
  const [amount, setAmount] = useState(editData?.amount?.toString() ?? "");
  const [currency, setCurrency] = useState(editData?.currency ?? "MNT");
  const [direction, setDirection] = useState<"i_owe" | "they_owe">(editData?.direction ?? "i_owe");
  const [notes, setNotes] = useState(editData?.notes ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const data: LoanInput = {
      personName,
      amount: parseFloat(amount),
      currency,
      direction,
      notes,
    };
    if (editData) {
      await updateLoan(editData.id, data);
    } else {
      await createLoan(data);
    }
    setSaving(false);
    onSaved();
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="card w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold text-text-primary mb-4">
          {editData ? "Edit Loan" : "Add Loan"}
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDirection("i_owe")}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                direction === "i_owe"
                  ? "bg-negative/20 text-negative"
                  : "bg-bg-primary text-text-secondary"
              }`}
            >
              I Owe Them
            </button>
            <button
              type="button"
              onClick={() => setDirection("they_owe")}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                direction === "they_owe"
                  ? "bg-positive/20 text-positive"
                  : "bg-bg-primary text-text-secondary"
              }`}
            >
              They Owe Me
            </button>
          </div>

          <input
            type="text"
            value={personName}
            onChange={(e) => setPersonName(e.target.value)}
            placeholder="Person or entity name"
            className="input"
            required
          />

          <div className="flex gap-2">
            <input
              type="number"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount"
              className="input flex-1"
              required
            />
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="input w-24"
            >
              <option value="MNT">MNT</option>
              <option value="USD">USD</option>
            </select>
          </div>

          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes (optional)"
            className="input min-h-[80px] resize-y"
          />

          <div className="flex gap-2 mt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? "Saving..." : editData ? "Update" : "Add"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create loans page**

Create `src/app/loans/page.tsx`:

```typescript
"use client";

import { useState, useEffect, useCallback } from "react";
import { getLoans, deleteLoan, updateLoan } from "@/lib/actions/loans";
import { LoanForm } from "@/components/loan-form";
import { formatCurrency } from "@/lib/format";

export default function LoansPage() {
  const [loans, setLoans] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editData, setEditData] = useState<any>(null);
  const [filter, setFilter] = useState<"all" | "active" | "paid">("all");

  const loadData = useCallback(async () => {
    const data = await getLoans();
    setLoans(data);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = loans.filter((l) => filter === "all" || l.status === filter);
  const activeLoans = loans.filter((l) => l.status === "active");
  const iOwe = activeLoans.filter((l) => l.direction === "i_owe").reduce((s, l) => s + l.amount, 0);
  const theyOwe = activeLoans.filter((l) => l.direction === "they_owe").reduce((s, l) => s + l.amount, 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Loans</h1>
        <button onClick={() => { setEditData(null); setShowForm(true); }} className="btn-primary">
          + Add Loan
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="card">
          <p className="label mb-1">I Owe</p>
          <p className="text-xl font-bold text-negative">{formatCurrency(iOwe, "MNT")}</p>
        </div>
        <div className="card">
          <p className="label mb-1">Owed to Me</p>
          <p className="text-xl font-bold text-positive">{formatCurrency(theyOwe, "MNT")}</p>
        </div>
        <div className="card">
          <p className="label mb-1">Net Position</p>
          <p className={`text-xl font-bold ${theyOwe - iOwe >= 0 ? "text-positive" : "text-negative"}`}>
            {formatCurrency(theyOwe - iOwe, "MNT")}
          </p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-4">
        {(["all", "active", "paid"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filter === f ? "bg-accent-bg text-accent" : "text-text-secondary hover:text-text-primary"
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center text-text-secondary py-12">
          {filter === "all" ? "No loans yet." : `No ${filter} loans.`}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((l) => (
            <div key={l.id} className="card flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                    l.direction === "i_owe" ? "bg-negative/20" : "bg-positive/20"
                  }`}
                >
                  {l.direction === "i_owe" ? "↗" : "↙"}
                </div>
                <div>
                  <h3 className="text-text-primary font-medium">{l.personName}</h3>
                  <p className="text-text-secondary text-xs">
                    {l.direction === "i_owe" ? "I owe them" : "They owe me"}
                    {l.notes ? ` · ${l.notes}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span
                  className={`text-lg font-bold ${
                    l.direction === "i_owe" ? "text-negative" : "text-positive"
                  } ${l.status === "paid" ? "line-through opacity-50" : ""}`}
                >
                  {formatCurrency(l.amount, l.currency)}
                </span>
                <div className="flex gap-1">
                  {l.status === "active" && (
                    <button
                      onClick={async () => {
                        await updateLoan(l.id, { status: "paid" });
                        loadData();
                      }}
                      className="text-positive text-xs px-2 py-1 hover:bg-positive/10 rounded"
                    >
                      Mark Paid
                    </button>
                  )}
                  {l.status === "paid" && (
                    <button
                      onClick={async () => {
                        await updateLoan(l.id, { status: "active" });
                        loadData();
                      }}
                      className="text-warning text-xs px-2 py-1 hover:bg-warning/10 rounded"
                    >
                      Reopen
                    </button>
                  )}
                  <button
                    onClick={() => { setEditData(l); setShowForm(true); }}
                    className="text-text-secondary hover:text-text-primary text-xs px-2 py-1"
                  >
                    Edit
                  </button>
                  <button
                    onClick={async () => { await deleteLoan(l.id); loadData(); }}
                    className="text-negative/70 hover:text-negative text-xs px-2 py-1"
                  >
                    Del
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <LoanForm
          editData={editData}
          onClose={() => { setShowForm(false); setEditData(null); }}
          onSaved={loadData}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add loans CRUD with summary, status management, and filtering"
```

---

### Task 8: Dashboard — Summary Cards & Recent Transactions

**Depends on:** Tasks 2, 3, 4, 5
**Files:**
- Create: `src/components/summary-card.tsx`, `src/components/recent-transactions.tsx`
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Create summary card component**

Create `src/components/summary-card.tsx`:

```typescript
type Props = {
  label: string;
  value: string;
  subtext?: string;
  valueColor?: string;
  subtextColor?: string;
};

export function SummaryCard({ label, value, subtext, valueColor, subtextColor }: Props) {
  return (
    <div className="card">
      <p className="label mb-1">{label}</p>
      <p className={`text-2xl font-bold ${valueColor ?? "text-text-primary"}`}>{value}</p>
      {subtext && (
        <p className={`text-xs mt-1 ${subtextColor ?? "text-text-secondary"}`}>{subtext}</p>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Create recent transactions component**

Create `src/components/recent-transactions.tsx`:

```typescript
import Link from "next/link";
import { formatCurrency, formatDateShort } from "@/lib/format";

type Transaction = {
  id: number;
  amount: number;
  originalAmount: number;
  originalCurrency: string;
  description: string;
  type: string;
  date: string;
  categoryEmoji?: string;
  categoryName?: string;
};

export function RecentTransactions({ transactions }: { transactions: Transaction[] }) {
  if (transactions.length === 0) {
    return (
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-text-primary">Recent Transactions</h3>
          <Link href="/transactions" className="text-accent text-xs hover:text-accent-light">
            View all →
          </Link>
        </div>
        <p className="text-text-secondary text-sm text-center py-8">No transactions yet.</p>
      </div>
    );
  }

  return (
    <div className="card p-0">
      <div className="flex items-center justify-between p-4 pb-2">
        <h3 className="text-sm font-semibold text-text-primary">Recent Transactions</h3>
        <Link href="/transactions" className="text-accent text-xs hover:text-accent-light">
          View all →
        </Link>
      </div>
      <div className="flex flex-col">
        {transactions.map((t) => (
          <div
            key={t.id}
            className="flex items-center justify-between px-4 py-3 border-b border-border/50 last:border-0"
          >
            <div className="flex items-center gap-3">
              <span className="text-lg">{t.categoryEmoji ?? "📦"}</span>
              <div>
                <p className="text-sm text-text-primary">{t.description}</p>
                <p className="text-xs text-text-secondary">
                  {formatDateShort(t.date)}
                  {t.categoryName ? ` · ${t.categoryName}` : ""}
                </p>
              </div>
            </div>
            <span
              className={`text-sm font-semibold ${
                t.type === "income" ? "text-positive" : "text-negative"
              }`}
            >
              {t.type === "income" ? "+" : "-"}
              {formatCurrency(Math.abs(t.originalAmount), t.originalCurrency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create dashboard data fetcher and page**

Replace `src/app/page.tsx`:

```typescript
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

  // Accounts total
  const accounts = db.select().from(schema.accounts).all();
  const totalBalance = accounts.reduce((sum, a) => {
    return sum + (a.currency === "USD" ? a.balance * rate : a.balance);
  }, 0);

  // This month spending
  const thisMonthExpenses = db
    .select({ total: sql<number>`COALESCE(SUM(amount), 0)` })
    .from(schema.transactions)
    .where(
      and(
        eq(schema.transactions.type, "expense"),
        gte(schema.transactions.date, thisMonthStart)
      )
    )
    .get();

  // Last month spending
  const lastMonthExpenses = db
    .select({ total: sql<number>`COALESCE(SUM(amount), 0)` })
    .from(schema.transactions)
    .where(
      and(
        eq(schema.transactions.type, "expense"),
        gte(schema.transactions.date, lastMonthStartStr),
        sql`date <= ${lastMonthEndStr}`
      )
    )
    .get();

  // This month income
  const thisMonthIncome = db
    .select({ total: sql<number>`COALESCE(SUM(amount), 0)` })
    .from(schema.transactions)
    .where(
      and(
        eq(schema.transactions.type, "income"),
        gte(schema.transactions.date, thisMonthStart)
      )
    )
    .get();

  // Active loans
  const activeLoans = db
    .select()
    .from(schema.loans)
    .where(eq(schema.loans.status, "active"))
    .all();
  const totalOwed = activeLoans
    .filter((l) => l.direction === "i_owe")
    .reduce((s, l) => s + l.amount, 0);
  const loanCount = activeLoans.length;

  // Recent transactions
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

  return {
    totalBalance,
    thisSpend,
    spendChange,
    thisIncome,
    totalOwed,
    loanCount,
    recent,
    rate,
  };
}

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const data = await getDashboardData();

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Dashboard</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <SummaryCard
          label="Total Balance"
          value={formatMNT(data.totalBalance)}
          subtext={`≈ ${formatUSD(convertFromMNT(data.totalBalance, data.rate))}`}
          valueColor={data.totalBalance < 0 ? "text-negative" : "text-text-primary"}
          subtextColor={data.totalBalance < 0 ? "text-negative" : "text-positive"}
        />
        <SummaryCard
          label="This Month Spent"
          value={formatMNT(data.thisSpend)}
          subtext={
            data.spendChange !== 0
              ? `${data.spendChange > 0 ? "↑" : "↓"} ${Math.abs(data.spendChange)}% vs last month`
              : "Same as last month"
          }
          valueColor="text-negative"
          subtextColor={data.spendChange > 0 ? "text-negative" : "text-positive"}
        />
        <SummaryCard
          label="This Month Income"
          value={formatMNT(data.thisIncome)}
          valueColor="text-positive"
        />
        <SummaryCard
          label="Outstanding Loans"
          value={formatMNT(data.totalOwed)}
          subtext={`${data.loanCount} active loan${data.loanCount !== 1 ? "s" : ""}`}
          valueColor="text-warning"
        />
      </div>

      {/* Recent Transactions */}
      <RecentTransactions transactions={data.recent} />
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add dashboard with summary cards and recent transactions"
```

---

### Task 9: Dashboard Charts — Spending Trend & Category Breakdown

**Depends on:** Task 8
**Files:**
- Create: `src/components/spending-chart.tsx`, `src/components/category-breakdown.tsx`
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Create spending chart component**

Create `src/components/spending-chart.tsx`:

```typescript
"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { formatMNT } from "@/lib/format";

type DataPoint = {
  month: string;
  spending: number;
  income: number;
};

type Props = {
  data: DataPoint[];
  trend: "up" | "down" | "flat";
};

export function SpendingChart({ data, trend }: Props) {
  const trendLabel =
    trend === "up" ? "↑ Trending Up" : trend === "down" ? "↓ Trending Down" : "→ Stable";
  const trendColor =
    trend === "up" ? "text-negative" : trend === "down" ? "text-positive" : "text-text-secondary";

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-text-primary">Spending Trend</h3>
        <span className={`text-xs font-medium ${trendColor}`}>{trendLabel}</span>
      </div>
      {data.length === 0 ? (
        <p className="text-text-secondary text-sm text-center py-12">
          Add transactions to see your spending trend.
        </p>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
            <defs>
              <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7c6ef0" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#7c6ef0" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#4ade80" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#4ade80" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2d3a" />
            <XAxis
              dataKey="month"
              tick={{ fill: "#6b7084", fontSize: 11 }}
              axisLine={{ stroke: "#2a2d3a" }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#6b7084", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `₮${(v / 1000).toFixed(0)}k`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#161822",
                border: "1px solid #2a2d3a",
                borderRadius: "8px",
                color: "#e4e6f0",
                fontSize: "12px",
              }}
              formatter={(value: number, name: string) => [
                formatMNT(value),
                name === "spending" ? "Expenses" : "Income",
              ]}
            />
            <Area
              type="monotone"
              dataKey="income"
              stroke="#4ade80"
              fill="url(#incomeGradient)"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="spending"
              stroke="#7c6ef0"
              fill="url(#spendGradient)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Create category breakdown component**

Create `src/components/category-breakdown.tsx`:

```typescript
type CategoryData = {
  name: string;
  emoji: string;
  amount: number;
  percentage: number;
};

const COLORS = ["#f87171", "#7c6ef0", "#fbbf24", "#4ade80", "#38bdf8", "#f472b6", "#a78bfa", "#fb923c"];

export function CategoryBreakdown({ data }: { data: CategoryData[] }) {
  if (data.length === 0) {
    return (
      <div className="card">
        <h3 className="text-sm font-semibold text-text-primary mb-4">By Category</h3>
        <p className="text-text-secondary text-sm text-center py-8">No expense data yet.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h3 className="text-sm font-semibold text-text-primary mb-4">By Category</h3>
      <div className="flex flex-col gap-3">
        {data.map((cat, i) => (
          <div key={cat.name}>
            <div className="flex justify-between mb-1">
              <span className="text-text-primary text-xs">
                {cat.emoji} {cat.name}
              </span>
              <span className="text-text-secondary text-xs">{cat.percentage}%</span>
            </div>
            <div className="h-1.5 bg-bg-primary rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${cat.percentage}%`,
                  backgroundColor: COLORS[i % COLORS.length],
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Add chart data queries and update dashboard page**

Update `src/app/page.tsx` — add these functions and update the component. Add to imports:

```typescript
import { SpendingChart } from "@/components/spending-chart";
import { CategoryBreakdown } from "@/components/category-breakdown";
```

Add to `getDashboardData()` function, before the `return` statement:

```typescript
  // Monthly spending/income data — from first transaction to now
  const firstTxn = db
    .select({ date: schema.transactions.date })
    .from(schema.transactions)
    .orderBy(schema.transactions.date)
    .limit(1)
    .get();

  const monthlyData: { month: string; spending: number; income: number }[] = [];
  if (firstTxn) {
    const start = new Date(firstTxn.date);
    const current = new Date();
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1);

    while (cursor <= current) {
      const monthStart = cursor.toISOString().split("T")[0];
      const nextMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
      const monthEnd = new Date(nextMonth.getTime() - 1).toISOString().split("T")[0];
      const label = cursor.toLocaleDateString("en-US", { month: "short", year: "2-digit" });

      const expenses = db
        .select({ total: sql<number>`COALESCE(SUM(amount), 0)` })
        .from(schema.transactions)
        .where(
          and(
            eq(schema.transactions.type, "expense"),
            gte(schema.transactions.date, monthStart),
            sql`date <= ${monthEnd}`
          )
        )
        .get();

      const income = db
        .select({ total: sql<number>`COALESCE(SUM(amount), 0)` })
        .from(schema.transactions)
        .where(
          and(
            eq(schema.transactions.type, "income"),
            gte(schema.transactions.date, monthStart),
            sql`date <= ${monthEnd}`
          )
        )
        .get();

      monthlyData.push({
        month: label,
        spending: expenses?.total ?? 0,
        income: income?.total ?? 0,
      });

      cursor.setMonth(cursor.getMonth() + 1);
    }
  }

  // Spending trend (compare last 3 months)
  let trend: "up" | "down" | "flat" = "flat";
  if (monthlyData.length >= 2) {
    const last = monthlyData[monthlyData.length - 1].spending;
    const prev = monthlyData[monthlyData.length - 2].spending;
    if (last > prev * 1.05) trend = "up";
    else if (last < prev * 0.95) trend = "down";
  }

  // Category breakdown (this month)
  const categorySpending = db
    .select({
      name: schema.categories.name,
      emoji: schema.categories.emoji,
      total: sql<number>`COALESCE(SUM(${schema.transactions.amount}), 0)`,
    })
    .from(schema.transactions)
    .leftJoin(schema.categories, eq(schema.transactions.categoryId, schema.categories.id))
    .where(
      and(
        eq(schema.transactions.type, "expense"),
        gte(schema.transactions.date, thisMonthStart)
      )
    )
    .groupBy(schema.categories.id)
    .all();

  const totalCatSpend = categorySpending.reduce((s, c) => s + c.total, 0);
  const categoryData = categorySpending
    .map((c) => ({
      name: c.name ?? "Uncategorized",
      emoji: c.emoji ?? "📦",
      amount: c.total,
      percentage: totalCatSpend > 0 ? Math.round((c.total / totalCatSpend) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
```

Add to the return object:

```typescript
    monthlyData,
    trend,
    categoryData,
```

Update the Dashboard component JSX — add between the summary cards grid and RecentTransactions:

```typescript
      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2">
          <SpendingChart data={data.monthlyData} trend={data.trend} />
        </div>
        <CategoryBreakdown data={data.categoryData} />
      </div>
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add spending trend chart and category breakdown to dashboard"
```

---

### Task 10: Data Insights Engine

**Depends on:** Tasks 5, 8
**Files:**
- Create: `src/lib/insights.ts`, `src/components/insights-panel.tsx`
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Create insights computation engine**

Create `src/lib/insights.ts`:

```typescript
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
  const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1)
    .toISOString()
    .split("T")[0];
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    .toISOString()
    .split("T")[0];
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)
    .toISOString()
    .split("T")[0];

  // 1. Overall spending trend (last 3 months)
  const months: { start: string; end: string; label: string }[] = [];
  for (let i = 2; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const nextD = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    months.push({
      start: d.toISOString().split("T")[0],
      end: nextD.toISOString().split("T")[0],
      label: d.toLocaleDateString("en-US", { month: "long" }),
    });
  }

  const monthlySpends = months.map((m) => {
    const result = db
      .select({ total: sql<number>`COALESCE(SUM(amount), 0)` })
      .from(schema.transactions)
      .where(
        and(
          eq(schema.transactions.type, "expense"),
          gte(schema.transactions.date, m.start),
          sql`date <= ${m.end}`
        )
      )
      .get();
    return { ...m, total: result?.total ?? 0 };
  });

  if (monthlySpends.every((m) => m.total > 0)) {
    const [m1, m2, m3] = monthlySpends;
    if (m3.total < m2.total && m2.total < m1.total) {
      insights.push({
        text: `Your spending has been decreasing over the last 3 months. Nice trend!`,
        type: "positive",
      });
    } else if (m3.total > m2.total && m2.total > m1.total) {
      insights.push({
        text: `Your spending has been increasing for 3 months straight. Consider reviewing your budget.`,
        type: "warning",
      });
    }
  }

  // 2. Category comparison vs 3-month average
  const categories = db.select().from(schema.categories).all();
  for (const cat of categories) {
    const thisMonth = db
      .select({ total: sql<number>`COALESCE(SUM(amount), 0)` })
      .from(schema.transactions)
      .where(
        and(
          eq(schema.transactions.type, "expense"),
          eq(schema.transactions.categoryId, cat.id),
          gte(schema.transactions.date, thisMonthStart)
        )
      )
      .get();

    const avg3Mo = db
      .select({ total: sql<number>`COALESCE(SUM(amount), 0)` })
      .from(schema.transactions)
      .where(
        and(
          eq(schema.transactions.type, "expense"),
          eq(schema.transactions.categoryId, cat.id),
          gte(schema.transactions.date, threeMonthsAgo),
          sql`date < ${thisMonthStart}`
        )
      )
      .get();

    const thisTotal = thisMonth?.total ?? 0;
    const avgTotal = (avg3Mo?.total ?? 0) / 3;

    if (avgTotal > 0 && thisTotal > 0) {
      const pctDiff = Math.round(((thisTotal - avgTotal) / avgTotal) * 100);
      if (pctDiff > 20) {
        insights.push({
          text: `Your ${cat.emoji} ${cat.name} spending is ${pctDiff}% higher than your 3-month average.`,
          type: "negative",
        });
      } else if (pctDiff < -20) {
        insights.push({
          text: `You've been spending less on ${cat.emoji} ${cat.name} — down ${Math.abs(pctDiff)}% vs your average.`,
          type: "positive",
        });
      }
    }
  }

  // 3. Weekend vs weekday spending
  const allExpenses = db
    .select({
      amount: schema.transactions.amount,
      date: schema.transactions.date,
    })
    .from(schema.transactions)
    .where(eq(schema.transactions.type, "expense"))
    .all();

  let weekdayTotal = 0,
    weekdayCount = 0,
    weekendTotal = 0,
    weekendCount = 0;
  for (const t of allExpenses) {
    const day = new Date(t.date).getDay();
    if (day === 0 || day === 6) {
      weekendTotal += t.amount;
      weekendCount++;
    } else {
      weekdayTotal += t.amount;
      weekdayCount++;
    }
  }

  if (weekendCount > 0 && weekdayCount > 0) {
    const weekendAvg = weekendTotal / weekendCount;
    const weekdayAvg = weekdayTotal / weekdayCount;
    if (weekendAvg > weekdayAvg * 1.3) {
      insights.push({
        text: `You tend to spend more on weekends — ${formatMNT(weekendAvg)} avg vs ${formatMNT(weekdayAvg)} on weekdays.`,
        type: "info",
      });
    }
  }

  // 4. Savings rate
  const thisMonthIncome = db
    .select({ total: sql<number>`COALESCE(SUM(amount), 0)` })
    .from(schema.transactions)
    .where(
      and(
        eq(schema.transactions.type, "income"),
        gte(schema.transactions.date, thisMonthStart)
      )
    )
    .get();

  const thisMonthExpense = db
    .select({ total: sql<number>`COALESCE(SUM(amount), 0)` })
    .from(schema.transactions)
    .where(
      and(
        eq(schema.transactions.type, "expense"),
        gte(schema.transactions.date, thisMonthStart)
      )
    )
    .get();

  const income = thisMonthIncome?.total ?? 0;
  const expense = thisMonthExpense?.total ?? 0;
  if (income > 0) {
    const savingsRate = Math.round(((income - expense) / income) * 100);
    if (savingsRate > 0) {
      insights.push({
        text: `Your savings rate this month is ${savingsRate}% — you're keeping ${formatMNT(income - expense)} of your income.`,
        type: "positive",
      });
    } else {
      insights.push({
        text: `You're spending more than you earn this month — ${formatMNT(expense - income)} over budget.`,
        type: "warning",
      });
    }
  }

  // 5. Anomaly detection — unusually large transactions
  const recentLarge = db
    .select({
      description: schema.transactions.description,
      amount: schema.transactions.amount,
      categoryId: schema.transactions.categoryId,
    })
    .from(schema.transactions)
    .where(
      and(
        eq(schema.transactions.type, "expense"),
        gte(schema.transactions.date, thisMonthStart)
      )
    )
    .orderBy(desc(schema.transactions.amount))
    .limit(1)
    .get();

  if (recentLarge && recentLarge.categoryId) {
    const catAvg = db
      .select({ avg: sql<number>`AVG(amount)` })
      .from(schema.transactions)
      .where(
        and(
          eq(schema.transactions.type, "expense"),
          eq(schema.transactions.categoryId, recentLarge.categoryId)
        )
      )
      .get();

    if (catAvg?.avg && recentLarge.amount > catAvg.avg * 2) {
      insights.push({
        text: `"${recentLarge.description}" (${formatMNT(recentLarge.amount)}) is significantly above average for its category.`,
        type: "info",
      });
    }
  }

  return insights.slice(0, 5); // Max 5 insights
}
```

- [ ] **Step 2: Create insights panel component**

Create `src/components/insights-panel.tsx`:

```typescript
type Insight = {
  text: string;
  type: "info" | "warning" | "positive" | "negative";
};

const ICONS = {
  info: "💡",
  warning: "⚠️",
  positive: "✅",
  negative: "📈",
};

const COLORS = {
  info: "border-info/30 bg-info/5",
  warning: "border-warning/30 bg-warning/5",
  positive: "border-positive/30 bg-positive/5",
  negative: "border-negative/30 bg-negative/5",
};

export function InsightsPanel({ insights }: { insights: Insight[] }) {
  if (insights.length === 0) {
    return (
      <div className="card">
        <h3 className="text-sm font-semibold text-text-primary mb-3">Data Insights</h3>
        <p className="text-text-secondary text-sm text-center py-4">
          Add more transactions to unlock insights about your spending habits.
        </p>
      </div>
    );
  }

  return (
    <div className="card">
      <h3 className="text-sm font-semibold text-text-primary mb-3">Data Insights</h3>
      <div className="flex flex-col gap-2">
        {insights.map((insight, i) => (
          <div
            key={i}
            className={`border rounded-lg px-3 py-2.5 text-sm text-text-primary ${COLORS[insight.type]}`}
          >
            <span className="mr-2">{ICONS[insight.type]}</span>
            {insight.text}
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Add insights to dashboard**

Update `src/app/page.tsx`:

Add import:
```typescript
import { generateInsights } from "@/lib/insights";
import { InsightsPanel } from "@/components/insights-panel";
```

Add to `getDashboardData()`, before the return:
```typescript
  const insights = generateInsights();
```

Add `insights` to the return object.

Add to Dashboard JSX, after the charts grid and before RecentTransactions:
```typescript
      {/* Insights */}
      <div className="mb-6">
        <InsightsPanel insights={data.insights} />
      </div>
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add data insights engine with trend, category, habit, and anomaly analysis"
```

---

### Task 11: CSV Import Page

**Depends on:** Tasks 2, 3, 4, 5
**Files:**
- Create: `src/lib/actions/import.ts`, `src/components/csv-importer.tsx`, `src/app/import/page.tsx`

- [ ] **Step 1: Create import server action**

Create `src/lib/actions/import.ts`:

```typescript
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

export async function importTransactions(rows: ImportRow[]): Promise<{
  imported: number;
  skipped: number;
}> {
  let imported = 0;
  let skipped = 0;

  for (const row of rows) {
    // Duplicate check: same amount + date + description
    const existing = db
      .select({ id: schema.transactions.id })
      .from(schema.transactions)
      .where(
        and(
          eq(schema.transactions.description, row.description),
          eq(schema.transactions.date, row.date),
          sql`ABS(amount - ${row.amount}) < 0.01`
        )
      )
      .get();

    if (existing) {
      skipped++;
      continue;
    }

    db.insert(schema.transactions)
      .values({
        amount: row.amount,
        originalAmount: row.amount,
        originalCurrency: row.originalCurrency,
        exchangeRate: row.exchangeRate,
        description: row.description,
        categoryId: row.categoryId,
        type: row.type,
        date: row.date,
      })
      .run();
    imported++;
  }

  revalidatePath("/");
  revalidatePath("/transactions");
  return { imported, skipped };
}
```

- [ ] **Step 2: Create CSV importer component**

Create `src/components/csv-importer.tsx`:

```typescript
"use client";

import { useState, useRef } from "react";
import Papa from "papaparse";
import { importTransactions, type ImportRow } from "@/lib/actions/import";
import { formatCurrency } from "@/lib/format";

type ColumnMapping = {
  amount: string;
  description: string;
  date: string;
  type: string;
};

type Props = {
  categories: { id: number; name: string; emoji: string }[];
};

export function CsvImporter({ categories }: Props) {
  const [step, setStep] = useState<"upload" | "map" | "preview" | "done">("upload");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawData, setRawData] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({ amount: "", description: "", date: "", type: "" });
  const [defaultType, setDefaultType] = useState<"income" | "expense">("expense");
  const [defaultCategory, setDefaultCategory] = useState("");
  const [preview, setPreview] = useState<ImportRow[]>([]);
  const [result, setResult] = useState<{ imported: number; skipped: number } | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete(results) {
        const data = results.data as Record<string, string>[];
        if (data.length > 0) {
          setHeaders(Object.keys(data[0]));
          setRawData(data);
          setStep("map");
        }
      },
    });
  }

  function buildPreview() {
    const rows: ImportRow[] = rawData.map((row) => {
      let amount = parseFloat(row[mapping.amount]?.replace(/[^0-9.-]/g, "") || "0");
      let type = defaultType;

      if (mapping.type && row[mapping.type]) {
        const val = row[mapping.type].toLowerCase();
        if (val.includes("income") || val.includes("credit") || val.includes("in")) {
          type = "income";
        } else {
          type = "expense";
        }
      } else if (amount < 0) {
        type = "expense";
        amount = Math.abs(amount);
      }

      return {
        amount: Math.abs(amount),
        description: row[mapping.description] || "No description",
        date: normalizeDate(row[mapping.date] || ""),
        type,
        categoryId: defaultCategory ? parseInt(defaultCategory) : null,
        originalCurrency: "MNT",
        exchangeRate: 1,
      };
    });

    setPreview(rows.filter((r) => r.amount > 0));
    setStep("preview");
  }

  function normalizeDate(dateStr: string): string {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return new Date().toISOString().split("T")[0];
    return date.toISOString().split("T")[0];
  }

  async function handleImport() {
    setImporting(true);
    const res = await importTransactions(preview);
    setResult(res);
    setImporting(false);
    setStep("done");
  }

  function reset() {
    setStep("upload");
    setHeaders([]);
    setRawData([]);
    setMapping({ amount: "", description: "", date: "", type: "" });
    setPreview([]);
    setResult(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div>
      {step === "upload" && (
        <div className="card text-center py-12">
          <p className="text-text-secondary mb-4">Upload a CSV file from your bank statement</p>
          <input
            ref={fileRef}
            type="file"
            accept=".csv"
            onChange={handleFileUpload}
            className="input max-w-xs mx-auto"
          />
        </div>
      )}

      {step === "map" && (
        <div className="card">
          <h3 className="text-lg font-semibold text-text-primary mb-4">
            Map Columns ({rawData.length} rows found)
          </h3>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <p className="label mb-1">Amount Column *</p>
              <select value={mapping.amount} onChange={(e) => setMapping({ ...mapping, amount: e.target.value })} className="input">
                <option value="">Select...</option>
                {headers.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
            <div>
              <p className="label mb-1">Description Column *</p>
              <select value={mapping.description} onChange={(e) => setMapping({ ...mapping, description: e.target.value })} className="input">
                <option value="">Select...</option>
                {headers.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
            <div>
              <p className="label mb-1">Date Column *</p>
              <select value={mapping.date} onChange={(e) => setMapping({ ...mapping, date: e.target.value })} className="input">
                <option value="">Select...</option>
                {headers.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
            <div>
              <p className="label mb-1">Type Column (optional)</p>
              <select value={mapping.type} onChange={(e) => setMapping({ ...mapping, type: e.target.value })} className="input">
                <option value="">Auto-detect from amount sign</option>
                {headers.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <p className="label mb-1">Default Type (if no type column)</p>
              <select value={defaultType} onChange={(e) => setDefaultType(e.target.value as any)} className="input">
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div>
              <p className="label mb-1">Default Category</p>
              <select value={defaultCategory} onChange={(e) => setDefaultCategory(e.target.value)} className="input">
                <option value="">None</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={reset} className="btn-secondary">Back</button>
            <button
              onClick={buildPreview}
              disabled={!mapping.amount || !mapping.description || !mapping.date}
              className="btn-primary"
            >
              Preview Import
            </button>
          </div>
        </div>
      )}

      {step === "preview" && (
        <div>
          <div className="card mb-4">
            <h3 className="text-lg font-semibold text-text-primary mb-2">
              Preview ({preview.length} transactions)
            </h3>
            <p className="text-text-secondary text-sm mb-4">Duplicates will be automatically skipped.</p>
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="p-2 label">Date</th>
                    <th className="p-2 label">Description</th>
                    <th className="p-2 label">Type</th>
                    <th className="p-2 label text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.slice(0, 50).map((row, i) => (
                    <tr key={i} className="border-b border-border/30">
                      <td className="p-2 text-text-secondary">{row.date}</td>
                      <td className="p-2 text-text-primary">{row.description}</td>
                      <td className="p-2">
                        <span className={row.type === "income" ? "text-positive" : "text-negative"}>
                          {row.type}
                        </span>
                      </td>
                      <td className={`p-2 text-right font-medium ${row.type === "income" ? "text-positive" : "text-negative"}`}>
                        {formatCurrency(row.amount, row.originalCurrency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preview.length > 50 && (
                <p className="text-text-secondary text-xs p-2">...and {preview.length - 50} more</p>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setStep("map")} className="btn-secondary">Back</button>
            <button onClick={handleImport} disabled={importing} className="btn-primary">
              {importing ? "Importing..." : `Import ${preview.length} Transactions`}
            </button>
          </div>
        </div>
      )}

      {step === "done" && result && (
        <div className="card text-center py-12">
          <p className="text-2xl mb-2">✅</p>
          <p className="text-text-primary font-semibold text-lg">Import Complete</p>
          <p className="text-text-secondary mt-2">
            {result.imported} imported, {result.skipped} duplicates skipped
          </p>
          <button onClick={reset} className="btn-primary mt-4">Import Another</button>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Create import page**

Create `src/app/import/page.tsx`:

```typescript
import { CsvImporter } from "@/components/csv-importer";
import { db, schema } from "@/db";

export const dynamic = "force-dynamic";

export default async function ImportPage() {
  const categories = db.select().from(schema.categories).all();

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Import Transactions</h1>
      <CsvImporter categories={categories} />
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add CSV import with column mapping, preview, and duplicate detection"
```

---

### Task 12: Settings Page & Data Export

**Depends on:** Tasks 2, 3, 4
**Files:**
- Create: `src/lib/actions/settings.ts`, `src/app/settings/page.tsx`

- [ ] **Step 1: Create settings server actions**

Create `src/lib/actions/settings.ts`:

```typescript
"use server";

import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function getSetting(key: string): Promise<string | null> {
  const row = db
    .select()
    .from(schema.settings)
    .where(eq(schema.settings.key, key))
    .get();
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string) {
  const existing = db
    .select()
    .from(schema.settings)
    .where(eq(schema.settings.key, key))
    .get();

  if (existing) {
    db.update(schema.settings)
      .set({ value })
      .where(eq(schema.settings.key, key))
      .run();
  } else {
    db.insert(schema.settings).values({ key, value }).run();
  }
  revalidatePath("/");
}

export async function exportData(format: "csv" | "json"): Promise<string> {
  const transactions = db
    .select({
      id: schema.transactions.id,
      amount: schema.transactions.amount,
      originalAmount: schema.transactions.originalAmount,
      originalCurrency: schema.transactions.originalCurrency,
      description: schema.transactions.description,
      type: schema.transactions.type,
      date: schema.transactions.date,
      categoryName: schema.categories.name,
    })
    .from(schema.transactions)
    .leftJoin(schema.categories, eq(schema.transactions.categoryId, schema.categories.id))
    .all();

  if (format === "json") {
    return JSON.stringify(transactions, null, 2);
  }

  // CSV
  const headers = "Date,Description,Type,Amount,Currency,Category\n";
  const rows = transactions
    .map(
      (t) =>
        `${t.date},"${t.description.replace(/"/g, '""')}",${t.type},${t.originalAmount},${t.originalCurrency},"${t.categoryName ?? ""}"`
    )
    .join("\n");
  return headers + rows;
}
```

- [ ] **Step 2: Create settings page**

Create `src/app/settings/page.tsx`:

```typescript
"use client";

import { useState, useEffect, useCallback } from "react";
import { getSetting, setSetting, exportData } from "@/lib/actions/settings";
import { getCategories, createCategory, deleteCategory } from "@/lib/actions/categories";

export default function SettingsPage() {
  const [defaultCurrency, setDefaultCurrency] = useState("MNT");
  const [categories, setCategories] = useState<any[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [newCatEmoji, setNewCatEmoji] = useState("📦");
  const [saved, setSaved] = useState(false);

  const loadData = useCallback(async () => {
    const [currency, cats] = await Promise.all([
      getSetting("default_currency"),
      getCategories(),
    ]);
    if (currency) setDefaultCurrency(currency);
    setCategories(cats);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSaveCurrency() {
    await setSetting("default_currency", defaultCurrency);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await createCategory({ name: newCatName.trim(), emoji: newCatEmoji });
    setNewCatName("");
    setNewCatEmoji("📦");
    loadData();
  }

  async function handleDeleteCategory(id: number) {
    await deleteCategory(id);
    loadData();
  }

  async function handleExport(format: "csv" | "json") {
    const data = await exportData(format);
    const blob = new Blob([data], {
      type: format === "json" ? "application/json" : "text/csv",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `finance-export.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-text-primary mb-6">Settings</h1>

      {/* Currency */}
      <div className="card mb-4">
        <h3 className="text-sm font-semibold text-text-primary mb-3">Default Currency</h3>
        <div className="flex gap-2 items-center">
          <select
            value={defaultCurrency}
            onChange={(e) => setDefaultCurrency(e.target.value)}
            className="input w-32"
          >
            <option value="MNT">MNT (₮)</option>
            <option value="USD">USD ($)</option>
          </select>
          <button onClick={handleSaveCurrency} className="btn-primary">
            Save
          </button>
          {saved && <span className="text-positive text-xs">Saved!</span>}
        </div>
      </div>

      {/* Categories */}
      <div className="card mb-4">
        <h3 className="text-sm font-semibold text-text-primary mb-3">Categories</h3>
        <div className="flex flex-col gap-2 mb-4">
          {categories.map((c) => (
            <div key={c.id} className="flex items-center justify-between py-1">
              <span className="text-sm text-text-primary">
                {c.emoji} {c.name}
                {c.isDefault && (
                  <span className="text-text-secondary text-xs ml-2">(default)</span>
                )}
              </span>
              {!c.isDefault && (
                <button
                  onClick={() => handleDeleteCategory(c.id)}
                  className="text-negative/70 hover:text-negative text-xs"
                >
                  Delete
                </button>
              )}
            </div>
          ))}
        </div>
        <form onSubmit={handleAddCategory} className="flex gap-2">
          <input
            type="text"
            value={newCatEmoji}
            onChange={(e) => setNewCatEmoji(e.target.value)}
            className="input w-16 text-center"
            maxLength={4}
          />
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="New category name"
            className="input flex-1"
          />
          <button type="submit" className="btn-primary">Add</button>
        </form>
      </div>

      {/* Export */}
      <div className="card">
        <h3 className="text-sm font-semibold text-text-primary mb-3">Export Data</h3>
        <p className="text-text-secondary text-sm mb-3">Download all your transaction data.</p>
        <div className="flex gap-2">
          <button onClick={() => handleExport("csv")} className="btn-secondary">
            Export CSV
          </button>
          <button onClick={() => handleExport("json")} className="btn-secondary">
            Export JSON
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add settings page with currency prefs, category management, and data export"
```

---

### Task 13: Final Integration & Polish

**Depends on:** All previous tasks
**Files:**
- Verify all pages, fix any import issues, test the full flow

- [ ] **Step 1: Verify the app starts without errors**

Run:
```bash
npm run dev
```

Visit each page: `/`, `/transactions`, `/accounts`, `/loans`, `/import`, `/settings`. Fix any TypeScript or runtime errors.

- [ ] **Step 2: Build check**

Run:
```bash
npm run build
```

Fix any build errors.

- [ ] **Step 3: Final commit**

```bash
git add -A
git commit -m "feat: complete finance tracker app with all pages and features"
```
