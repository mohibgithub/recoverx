# RecoverX v2 — Gym Payment Recovery SaaS

AI-powered gym membership renewal and payment recovery tool.

---

## Setup in 5 Steps

### 1. Install dependencies
```bash
npm install
```

### 2. Create Supabase project
1. Go to [supabase.com](https://supabase.com) → New Project
2. **SQL Editor → New Query** → paste entire `supabase_schema.sql` → Run
3. Go to **Settings → API** → copy `Project URL` and `anon public` key

### 3. Get Claude API key (optional)
1. [console.anthropic.com](https://console.anthropic.com) → API Keys → Create
2. If you skip this, the app uses built-in message templates automatically

### 4. Environment variables
```bash
cp .env.example .env
```
Edit `.env`:
```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
VITE_CLAUDE_API_KEY=sk-ant-...   # optional — templates used if missing
```

### 5. Run
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173)

---

## Deploy to Vercel
```bash
npm i -g vercel && vercel
```
Add your 3 env vars in Vercel → Project → Settings → Environment Variables.

---

## CSV Import Format
```
name,phone,email,plan,due_date,due_amount
Rahul Sharma,+919876543210,rahul@ex.com,Monthly,2025-07-01,2500
Priya Mehta,+919823456789,,Quarterly,2025-06-20,6000
```
- `name` and `phone` are required; all other columns optional
- Blank rows and header rows are automatically skipped

---

## What was fixed in v2

| # | Issue | Fix |
|---|-------|-----|
| 1 | `markPaid` didn't insert into `payment_logs` | Now inserts `member_id`, `gym_id`, `amount`, `sequence_day`, `paid_at` |
| 2 | Activity log inserts missing `gym_id` — RLS failed silently | All inserts now include `gym_id` + `member_id` via shared `logMessageSent()` helper |
| 3 | Dashboard "Recovered" used member status, not payment_logs | Single source of truth: `payment_logs` only |
| 4 | Signup collected gym name but never saved it | `signUp()` now saves to new `gym_profiles` table |
| 5 | `/profile` sidebar link was dead (404) | Real `Profile.jsx` page added + `/profile` route registered |
| 6 | Claude API missing key crashed the message generator | Falls back to 9 built-in templates (Hindi/English/Hinglish × 3 tones) silently |
| 7 | CSV import crashed on blank rows / malformed data | Validates name+phone, skips blanks/headers, shows import summary |
| 8 | Duplicate `style` attributes on chart bars | Single `style` per element |
| 9 | `gym_profiles` table didn't exist | New table + RLS policy + migration SQL provided |

---

## Project Structure
```
src/
├── components/
│   ├── layout/
│   │   ├── AppLayout.jsx      # Sidebar + main wrapper
│   │   ├── Sidebar.jsx        # Nav — shows gym name from profile
│   │   └── TopBar.jsx         # Search + Add Member
│   ├── ui/
│   │   └── MemberModal.jsx    # Add/Edit member form
│   └── ProtectedRoute.jsx
├── hooks/
│   └── useData.js             # useMembers, useDashboard, useAuth + helpers
├── lib/
│   ├── supabase.js
│   └── claude.js              # AI + fallback templates
├── pages/
│   ├── Login.jsx              # Login/Signup (saves gym name)
│   ├── Dashboard.jsx          # KPIs from real DB data
│   ├── Members.jsx            # CRUD + CSV import
│   ├── Messages.jsx           # AI message generator
│   ├── Reports.jsx            # Recovery reports
│   ├── Profile.jsx            # Gym profile editor (new)
│   └── Placeholders.jsx       # Sequences, Settings
└── App.jsx                    # All routes including /profile
```
