# Finance Tracker — Design Spec

## Overview
Personal finance web app for tracking expenses, income, loans, and bank account balances. Single-user, no auth. Dark theme with purple accents. MNT primary currency with live USD conversion.

## Tech Stack
- **Framework:** Next.js 14 (App Router) + TypeScript
- **Database:** SQLite via better-sqlite3 (Drizzle ORM)
- **Styling:** Tailwind CSS
- **Charts:** Recharts
- **Currency API:** Free exchange rate API for MNT/USD

## Pages & Features

### 1. Dashboard (`/`)
- **4 summary cards:** Total Balance (supports negative, red when < 0), Monthly Spending (% change vs last month), Monthly Income, Outstanding Loans
- **Spending trend chart:** Bar/line chart starting from first transaction date, expanding over time. Shows uptrend/downtrend indicators with arrows and color coding (green = spending down, red = spending up)
- **Category breakdown:** Horizontal progress bars showing spend percentage by category
- **Recent transactions:** Last 5-10 entries with emoji categories, amounts, dates
- **Data insights panel:** AI-style textual insights generated from data:
  - "Your food spending is 23% higher than your 3-month average"
  - "You've been spending less on transport — down 15% this month"
  - "Your overall spending trend is downward over the last 60 days"
  - "You tend to spend more on weekends — ₮180,000 avg vs ₮95,000 on weekdays"
  - Pattern detection: recurring expenses, unusual spikes, category shifts

### 2. Transactions (`/transactions`)
- **Full transaction list** with search, filter by category/date range/type (income/expense)
- **Add transaction form:** amount, description, category (dropdown + custom), date, currency (MNT/USD), type (income/expense)
- **Edit/delete** existing transactions
- **Category management:** predefined categories (Food & Dining, Rent, Transport, Entertainment, Shopping, Utilities, Health, Education, Other) + ability to add custom ones
- **Bulk actions:** select multiple, delete, re-categorize

### 3. Accounts (`/accounts`)
- **List of bank accounts** with name, bank, current balance, currency
- **Add/edit/delete** accounts
- **Balance supports negative** values (red styling)
- **Total across all accounts** shown at top with USD equivalent
- **Manual balance update** (not transaction-linked, just balance tracking)

### 4. Loans (`/loans`)
- **Simple loan tracking:** who (person/entity name), amount, direction (I owe them / they owe me), status (active/paid), date created, notes
- **Add/edit/delete/mark as paid**
- **Summary:** total I owe, total owed to me, net position
- **Color coding:** red for money I owe, green for money owed to me

### 5. Import (`/import`)
- **CSV upload** with column mapping UI
- **Preview** parsed data before importing
- **Duplicate detection** (same amount + date + description)
- **Support common bank statement formats** (generic CSV with flexible column mapping)

### 6. Settings (`/settings`)
- **Default currency** preference
- **Category management** (add/edit/delete custom categories)
- **Export data** as CSV/JSON
- **Currency display preferences**

## Data Insights Engine
Server-side computation that analyzes transaction history and generates plain-text insights:
- **Trend analysis:** Compare current month vs previous months, detect upward/downward spending trends
- **Category insights:** Which categories are growing/shrinking, percentage changes
- **Habit detection:** Weekend vs weekday spending, recurring transactions, spending spikes
- **Anomaly detection:** Unusual transactions (significantly above category average)
- **Savings rate:** Income vs expenses ratio over time
- All insights computed from SQLite queries, no external AI — just math and rules

## Charts Behavior
- Charts start from the date of the first transaction and expand as new data comes in
- Time axis grows dynamically — no fixed 6M/1Y windows (though zoom controls are available)
- Trend lines with uptrend (green arrow) / downtrend (red arrow) indicators
- Hover tooltips showing exact amounts and USD conversion
- Responsive — works on different screen sizes

## Database Schema (SQLite)

### transactions
- id (INTEGER PRIMARY KEY)
- amount (REAL) — always stored in MNT
- original_amount (REAL) — amount in original currency
- original_currency (TEXT) — 'MNT' or 'USD'
- exchange_rate (REAL) — rate at time of transaction
- description (TEXT)
- category_id (INTEGER FK)
- type (TEXT) — 'income' or 'expense'
- date (TEXT) — ISO date
- created_at (TEXT)
- updated_at (TEXT)

### categories
- id (INTEGER PRIMARY KEY)
- name (TEXT)
- emoji (TEXT)
- is_default (INTEGER) — 1 for predefined, 0 for custom
- created_at (TEXT)

### accounts
- id (INTEGER PRIMARY KEY)
- name (TEXT)
- bank_name (TEXT)
- balance (REAL) — supports negative
- currency (TEXT) — 'MNT' or 'USD'
- created_at (TEXT)
- updated_at (TEXT)

### loans
- id (INTEGER PRIMARY KEY)
- person_name (TEXT)
- amount (REAL)
- currency (TEXT)
- direction (TEXT) — 'i_owe' or 'they_owe'
- status (TEXT) — 'active' or 'paid'
- notes (TEXT)
- created_at (TEXT)
- updated_at (TEXT)

## UI Design
- **Theme:** Dark background (#0f1117), card backgrounds (#161822), borders (#2a2d3a)
- **Accent:** Purple (#7c6ef0)
- **Positive:** Green (#4ade80)
- **Negative/Expense:** Red (#f87171)
- **Warning/Loans:** Yellow (#fbbf24)
- **Text:** Primary (#e4e6f0), Secondary (#6b7084)
- **Font:** System font stack (Inter if available)
- Negative balances always shown in red with minus sign

## Currency Handling
- All amounts stored in MNT internally
- USD amounts converted at time of entry using live rate
- Exchange rate cached and refreshed periodically
- Display shows primary currency with secondary conversion on hover/below
- Settings page to choose default display currency
