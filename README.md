# Prewise Request Manager

A minimal, full-stack **Request & Approval Management System** with **Gemini structured LLM extraction**, built with Next.js (App Router), TypeScript, Tailwind CSS, Zod, and Supabase (PostgreSQL + Auth + RLS).

## Features

- **Role-Based Access Control (RBAC)** — `Creator` and `Reviewer` roles enforced at both the API and Supabase RLS layers.
- **Centralized Workflow Engine** (`src/lib/workflow.ts`) — Strict backend-enforced state transitions:
  - `Draft → Submitted` (Creator)
  - `Submitted → Approved | Rejected` (Reviewer)
  - `Draft | Submitted | Rejected → Cancelled` (Creator; blocked once `Approved`)
- **AI Smart Draft + Missing-Info Detector** (`POST /api/ai/extract`) — Creators paste unstructured notes and Gemini extracts Zod-validated fields (`title`, `description`, `category`, `priority`, `estimatedBudget`, `neededBy`, `missingInfo`).
- **AI Reviewer Triage & Risk Brief** (`POST /api/requests/[id]/transition`) — Automatically generates a structured risk level, completeness score, policy flags, and recommendation when a request is submitted.
- **Responsive Dashboards** — Role-specific views with summary metrics, status filters, and detail/action pages.

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase
1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run the contents of `supabase/schema.sql`.
3. *(Optional for local testing)* Under **Authentication → Providers → Email**, you can disable "Confirm email" to sign up and test Creator/Reviewer accounts immediately.

### 3. Configure Environment Variables
Copy `.env.local.example` to `.env.local` and fill in your keys:
```bash
cp .env.local.example .env.local
```
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase Project Settings → API
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase Project Settings → API Keys (Publishable key `sb_publishable_...` or legacy `anon public` key)
- `GEMINI_API_KEY` — [Google AI Studio](https://aistudio.google.com/apikey)

### 4. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

## API Endpoints

| Method | Endpoint | Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/ai/extract` | Creator | Extract structured request JSON from unstructured text |
| `GET` | `/api/requests` | Both | List requests (Creators: own; Reviewers: non-Draft) |
| `POST` | `/api/requests` | Creator | Create a new `Draft` request |
| `GET` | `/api/requests/[id]` | Both | Fetch request details |
| `PATCH` | `/api/requests/[id]` | Creator | Update a `Draft` request |
| `POST` | `/api/requests/[id]/transition` | Both | Transition status (`Submitted`, `Approved`, `Rejected`, `Cancelled`) |

## Deployment (Vercel)
1. Push this repository to GitHub.
2. Import the repo in [Vercel](https://vercel.com).
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `GEMINI_API_KEY` in Vercel Environment Variables.
4. Deploy.
