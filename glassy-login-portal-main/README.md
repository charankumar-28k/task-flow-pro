# TaskFlow — Task Management Application

A full-stack task management web application built with **React**, **TanStack Start**, **Supabase**, and **Tailwind CSS v4** featuring glassmorphic UI design.

---

## Features

- **User Authentication & Authorization** — Sign up, log in, forgot password, demo user access via Supabase Auth with Row Level Security
- **Full CRUD for Tasks** — Create, read, update, and delete tasks with title, description, category, priority, status, and due date
- **Real-Time Updates** — Supabase `postgres_changes` WebSocket subscription keeps all clients in sync instantly
- **Responsive Design** — Glassmorphic layout with collapsible sidebar, works on mobile and desktop
- **Task Filtering & Pagination** — Filter by status, priority, category; paginated table view
- **Calendar & Streak Tracking** — Visual calendar with daily streak marking
- **Statistics & Charts** — Pie chart overview, area chart productivity trend
- **Dark / Light Mode** — Persisted theme toggle
- **Categories View** — Tasks grouped by Work, Personal, Health
- **Notifications Panel** — Reminders and activity notifications
- **Portfolio / Profile** — Showcase skills, experience, projects, achievements
- **Friends & Teams** — Collaborate on shared tasks (localStorage-backed)
- **Daily GK Quiz** — Built-in knowledge quiz

---

## Architecture

| Feature           | How                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| **Auth**          | Supabase Auth — login, signup, forgot password, demo user                                        |
| **Authorization** | Row Level Security (RLS) — users only see/edit their own tasks                                   |
| **Real-time**     | `supabase.channel` with `postgres_changes` subscription scoped to `user_id`                      |
| **Responsive**    | Glassmorphic layout with mobile sidebar toggle (hamburger menu)                                  |
| **CRUD**          | Full create / read / update / delete via `@supabase/supabase-js` client                          |
| **Routing**       | TanStack Router v1 — file-based routes in `src/routes/`                                          |
| **State**         | React `useState` + Supabase real-time for server state; `localStorage` for streaks/friends/teams |
| **Styling**       | Tailwind CSS v4 + custom glassmorphism utilities (`glass`, `glass-strong`, `glass-soft`)         |
| **Charts**        | Recharts — `PieChart` for task overview, `AreaChart` for productivity trend                      |
| **Forms**         | Controlled React components with Radix UI primitives (`Select`, `Dialog`, `Checkbox`)            |
| **Notifications** | `sonner` toast library for success/error feedback                                                |
| **DB Migrations** | SQL migration files in `supabase/migrations/` — `profiles` and `tasks` tables with RLS           |
| **Type Safety**   | Full TypeScript — Supabase types auto-generated in `src/integrations/supabase/types.ts`          |

---

## Tech Stack

| Layer              | Technology                              |
| ------------------ | --------------------------------------- |
| Frontend Framework | React 19 + TanStack Start               |
| Language           | TypeScript 5                            |
| Styling            | Tailwind CSS v4 + tw-animate-css        |
| UI Components      | Radix UI primitives + shadcn/ui         |
| Backend / DB       | Supabase (PostgreSQL + Auth + Realtime) |
| Build Tool         | Vite 8                                  |
| Package Manager    | Bun (or npm)                            |
| Charts             | Recharts                                |
| Icons              | Lucide React                            |

---

## Database Schema

### `public.profiles`

| Column         | Type        | Notes                            |
| -------------- | ----------- | -------------------------------- |
| `id`           | UUID        | FK → `auth.users.id`             |
| `display_name` | TEXT        | Auto-filled from email on signup |
| `avatar_url`   | TEXT        |                                  |
| `created_at`   | TIMESTAMPTZ |                                  |
| `updated_at`   | TIMESTAMPTZ | Auto-updated via trigger         |

### `public.tasks`

| Column        | Type        | Notes                                               |
| ------------- | ----------- | --------------------------------------------------- |
| `id`          | UUID        | Primary key, auto-generated                         |
| `user_id`     | UUID        | FK → `auth.users.id`                                |
| `title`       | TEXT        | Required                                            |
| `description` | TEXT        | Optional                                            |
| `category`    | TEXT        | `Work` / `Personal` / `Health`                      |
| `priority`    | TEXT        | `High` / `Medium` / `Low`                           |
| `status`      | TEXT        | `Pending` / `In Progress` / `Completed` / `Overdue` |
| `due_date`    | DATE        | Optional                                            |
| `created_at`  | TIMESTAMPTZ |                                                     |
| `updated_at`  | TIMESTAMPTZ | Auto-updated via trigger                            |

**Row Level Security:** All task operations are restricted to `auth.uid() = user_id`.

---

## Real-Time Flow

```
User Action (Create/Update/Delete)
        │
        ▼
Supabase Client (insert / update / delete)
        │
        ▼
PostgreSQL (tasks table)
        │
        ▼
Supabase Realtime (postgres_changes broadcast)
        │
        ▼
All subscribed clients → loadTasks() → React state update → UI re-render
```

---

## Project Structure

```
src/
├── components/
│   ├── dashboard/
│   │   └── Dashboard.tsx       # Main app — all sections, CRUD, real-time
│   ├── ui/                     # Radix UI / shadcn components
│   └── Logo.tsx
├── integrations/
│   └── supabase/
│       ├── client.ts           # Supabase browser client
│       ├── client.server.ts    # Supabase server client
│       ├── types.ts            # Auto-generated DB types
│       └── auth-middleware.ts
├── lib/
│   ├── auth-context.tsx        # AuthProvider + useAuth hook
│   └── utils.ts
├── routes/
│   ├── __root.tsx              # App shell — QueryClient + AuthProvider
│   ├── index.tsx               # / — protected, renders Dashboard
│   ├── auth.tsx                # /auth — login / signup / forgot
│   └── reset-password.tsx      # /reset-password
├── styles.css                  # Tailwind + glassmorphism utilities + animations
supabase/
└── migrations/
    ├── 20260610135144_...sql   # profiles + tasks tables + RLS + triggers
    ├── 20260610135206_...sql   # Security hardening (REVOKE)
    └── 20260611000000_...sql   # Add description column to tasks
```

---

## To Run

### Prerequisites

- [Node.js 18+](https://nodejs.org) or [Bun](https://bun.sh)
- A [Supabase](https://supabase.com) project with the migrations applied

### 1. Clone & install

```bash
cd glassy-login-portal-main

# using npm
npm install

# or using bun
bun install
```

### 2. Configure environment

Create or update `.env` at the project root:

```env
VITE_SUPABASE_URL=https://<your-project>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
```

### 3. Apply database migrations

In your Supabase project dashboard → **SQL Editor**, run each file in `supabase/migrations/` in order, or use the Supabase CLI:

```bash
supabase db push
```

### 4. Start development server

```bash
npm run dev
# or
bun run dev
```

App runs at **http://localhost:5173**

### 5. Build for production

```bash
npm run build
npm run preview
```

---

## Authentication

| Flow            | Details                                                              |
| --------------- | -------------------------------------------------------------------- |
| Sign up         | Email + password; confirmation email sent                            |
| Sign in         | Email + password                                                     |
| Forgot password | Reset link sent to email, redirects to `/reset-password`             |
| Demo user       | One-click sign in as `demo@taskflow.app` — auto-created on first use |
| Sign out        | Clears Supabase session, redirects to `/auth`                        |

---

## Available Scripts

| Script              | Description                      |
| ------------------- | -------------------------------- |
| `npm run dev`       | Start Vite dev server with HMR   |
| `npm run build`     | Production build                 |
| `npm run build:dev` | Development build                |
| `npm run preview`   | Preview production build locally |
| `npm run lint`      | ESLint check                     |
| `npm run format`    | Prettier formatting              |

---

## Expected Learning Outcomes

- Full-stack application structure with a React frontend and Supabase backend
- API integration using the Supabase JS client (CRUD + Auth + Realtime)
- Dynamic data handling with real-time WebSocket subscriptions
- Responsive UI design with Tailwind CSS and glassmorphism
- Authentication flows and authorization with Row Level Security
- TypeScript type safety across frontend and database layer
