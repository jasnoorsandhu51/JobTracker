# JobTracker

**Live demo:** https://jobtacker.vercel.app

A modern job application tracking system built with Next.js, Supabase, and TailwindCSS. Keep your job search organized with real-time tracking, statistics, and an intuitive interface.

## Features

- **Application Management** - Track applications with company, position, status, dates, and notes
- **Real-time Statistics** - Interactive pie chart visualizing application status distribution
- **Custom Columns** - Add and reorder custom fields to match your workflow
- **Auto-save** - Inline editing with automatic debounced saves
- **Authentication** - Secure user accounts with Supabase Auth
- **Animated UI** - Purple-themed gradient background with floating particles and mouse interactions
- **Motivational Quotes** - Daily rotating quotes at the footer to keep you motivated

## Tech Stack

- **Framework:** Next.js 16 (App Router, React 19, TypeScript)
- **Database:** Supabase (PostgreSQL with Row Level Security)
- **Styling:** TailwindCSS 4 with custom gradients and animations
- **Tables:** TanStack Table for advanced table functionality
- **Fonts:** Rubik (300-900 weights) via next/font/google

## Getting Started

### Prerequisites

- Node.js 20+
- Supabase account and project
- Environment variables:
  ```env
  NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_publishable_key
  ```
  Older projects' `NEXT_PUBLIC_SUPABASE_ANON_KEY` works too.

### Database

The schema and Row Level Security policies live in `supabase/migrations/`. To set up a hosted project, link it and push the migrations:

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

For local development, `npm run db:start` runs Postgres, Auth and the REST API in Docker with the migrations applied (`npm run db:stop` to stop). `npx supabase status` prints the local URL and anon key.

### Installation

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
npm start
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

### Testing

```bash
npm test                  # Vitest unit tests
npm run coverage          # with a coverage report in coverage/
npm run measure:autosave  # auto-save write reduction over simulated sessions

npm run db:start          # local Supabase in Docker (needed by the E2E tests)
npx playwright install chromium   # once
npm run test:e2e          # Playwright E2E tests against a production build
```

The Playwright tests (`e2e/`) run against a local Supabase stack, never a hosted project. Each test signs up its own throwaway user, so tests run in parallel. They cover sign-up, sign-in and sign-out; adding, editing, filtering, exporting and deleting applications; auto-save keeping every field edited within the debounce window; and Row Level Security, by calling the database API as one user and trying to read, change or plant another user's rows. To test a server that's already running (for example the Docker container), set `E2E_BASE_URL`.

CI (GitHub Actions) runs lint, type-check, the unit tests and a production build on every pull request; runs the E2E tests against local Supabase; and builds and smoke-tests the Docker image.

### Docker

```bash
docker build -t job-tracker .
docker run -p 3000:3000 --env-file .env.local job-tracker
```

The image uses Next.js standalone output on `node:22-alpine` and runs as a non-root user. Supabase keys are read when the container starts, not baked in at build time, so one image works with any project. With `--env-file`, write values without quotes (`KEY=value`): Docker keeps quotes as part of the value.

## Project Structure

```
app/
├── dashboard/           # Main application dashboard
│   ├── JobTrackerTable.tsx    # Core table with stats
│   ├── GradientBackground.tsx # Animated background
│   ├── QuoteFooter.tsx        # Motivational quotes
│   └── actions.ts             # Server actions (CRUD)
├── login/               # Authentication pages
├── signup/
├── lib/supabase/        # Supabase client config
└── globals.css          # Global styles & custom scrollbar
proxy.ts                 # Refreshes the Supabase session before dashboard requests
e2e/                     # Playwright end-to-end tests
supabase/migrations/     # Database schema and RLS policies
```

## Database Schema

**applications** table (see `supabase/migrations/`), with Row Level Security so each user can only read and write their own rows:
- `id` (uuid, primary key)
- `user_id` (uuid, foreign key to auth.users)
- `company` (text)
- `role` (text)
- `status` (text) - Applied, Interview, Offer, Rejected
- `applied_at` (date)
- `notes` (text)
- `custom_fields` (jsonb) - Flexible storage for custom columns

## Key Features Explained

### Auto-save System
Edits show immediately (optimistic UI) and are saved by a per-row queue (`app/dashboard/autoSaveQueue.ts`) after 1.5s without typing. The queue merges all of a row's edits into one write, runs a row's writes one at a time so they land in order, keeps and retries failed saves, and saves anything pending when the tab is hidden or closed. Over 500 simulated editing sessions it makes 90.2% fewer writes than saving every keystroke (`npm run measure:autosave`).

### Statistics View
Real-time pie chart calculates status distribution using SVG circles with `strokeDasharray`. Hover effects highlight segments and legend.

### Custom Columns
Drag-to-reorder interface stores column configuration. Data persists in `custom_fields` JSONB column.

### Animated Background
Purple gradient spheres with CSS keyframe animations, JavaScript particle system (80 ambient + mouse-triggered), parallax mouse tracking, grid overlay, and noise texture.

## Deployment

Live at **https://jobtacker.vercel.app**, deployed on Vercel from `main`.

To deploy your own copy:
1. Create a Supabase project and apply the schema: `npx supabase link --project-ref <ref>`, then `npx supabase db push --remote`.
2. Import this repository in Vercel and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. In Supabase, under Authentication → URL Configuration, set the Site URL to your Vercel domain so confirmation emails link to it.

## License

MIT
