import Link from "next/link";
import GoalDial from "./components/GoalDial";
import Logo from "./components/Logo";
import { Glow } from "./components/AuthShell";
import { STAGE_COLORS, statusStyle } from "./lib/status";

const STAGES = [
  {
    color: STAGE_COLORS.apply,
    name: "Apply",
    title: "Hit your weekly target",
    body: "Pick how many applications to send each week. Every one you log fills a tick on the violet dial, and your streak keeps you honest.",
    value: 7,
    goal: 10,
  },
  {
    color: STAGE_COLORS.interview,
    name: "Interview",
    title: "Turn applications into conversations",
    body: "Move a role to Interview the moment you hear back. The amber dial shows how close you are to your interview goal.",
    value: 2,
    goal: 3,
  },
  {
    color: STAGE_COLORS.offer,
    name: "Offer",
    title: "Land the one that counts",
    body: "One offer is all it takes. The green dial is the one everything else is building toward.",
    value: 1,
    goal: 1,
  },
];

const DETAILS = [
  { title: "Autosaves as you type", body: "Edit any cell inline. Changes are batched and saved in the background." },
  { title: "Search and filter", body: "Find any company, role or note instantly, and narrow by status." },
  { title: "Your funnel, at a glance", body: "See your response rate and how applications turn into interviews and offers." },
  { title: "Export to CSV", body: "Take your data anywhere. Exports respect your current filters." },
  { title: "Private by default", body: "Row-level security means your applications are only ever visible to you." },
  { title: "Streaks and trends", body: "A seven-day view of your momentum, so a quiet week never sneaks up on you." },
];

const SAMPLE_ROWS = [
  { company: "Northwind", role: "Product Engineer", status: "Offer", date: "Dec 2", hue: 250 },
  { company: "Lumen Labs", role: "Frontend Engineer", status: "Interview", date: "Dec 9", hue: 15 },
  { company: "Halcyon", role: "Software Engineer", status: "Interview", date: "Dec 11", hue: 200 },
  { company: "Acme", role: "New Grad SWE", status: "Applied", date: "Dec 14", hue: 265 },
  { company: "Globex", role: "Design Engineer", status: "Applied", date: "Dec 15", hue: 40 },
];

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-canvas text-zinc-100">
      <Glow />

      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-white/6 bg-canvas/70 backdrop-blur-xl">
        <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <Logo />
          <div className="flex items-center gap-2">
            <Link href="/login" className="rounded-full px-3.5 py-1.5 text-sm text-zinc-400 transition-colors hover:text-white">
              Sign in
            </Link>
            <Link href="/signup" className="rounded-full bg-white px-4 py-1.5 text-sm font-medium text-black transition-colors hover:bg-zinc-200">
              Get started
            </Link>
          </div>
        </nav>
      </header>

      <main className="relative">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-6 pb-20 pt-20 text-center sm:pt-28">
          <p className="fade-up inline-flex items-center gap-2 rounded-full bg-white/4 px-3 py-1 text-xs font-medium text-zinc-400 ring-1 ring-white/8">
            <span className="flex gap-1">
              <span className="size-1.5 rounded-full bg-apply" />
              <span className="size-1.5 rounded-full bg-interview" />
              <span className="size-1.5 rounded-full bg-offer" />
            </span>
            A job tracker that builds the habit
          </p>
          <h1
            className="fade-up mx-auto mt-6 max-w-4xl text-5xl font-semibold tracking-[-0.035em] text-white sm:text-7xl"
            style={{ "--delay": "0.06s" } as React.CSSProperties}
          >
            Small steps, every week.
            <br />
            <span className="text-zinc-500">Then the offer.</span>
          </h1>
          <p
            className="fade-up mx-auto mt-6 max-w-xl text-lg leading-relaxed text-zinc-400"
            style={{ "--delay": "0.12s" } as React.CSSProperties}
          >
            Set a weekly goal, log every application in seconds, and watch each one fill a tick on the way from applied, to interview, to offer.
          </p>
          <div
            className="fade-up mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
            style={{ "--delay": "0.18s" } as React.CSSProperties}
          >
            <Link
              href="/signup"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-black transition-colors hover:bg-zinc-200"
            >
              Get started for free
              <svg aria-hidden className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M5 12h14m-6-6l6 6-6 6" />
              </svg>
            </Link>
            <Link
              href="/login"
              className="inline-flex h-12 items-center rounded-full px-6 text-[15px] font-medium text-zinc-300 ring-1 ring-white/10 transition-colors hover:bg-white/4 hover:text-white"
            >
              I already have an account
            </Link>
          </div>

          {/* Product preview: the real components with sample data */}
          <div className="fade-up relative mx-auto mt-20 max-w-5xl" style={{ "--delay": "0.3s" } as React.CSSProperties}>
            <div aria-hidden className="absolute -inset-x-10 -top-10 bottom-0 rounded-[48px] bg-[radial-gradient(closest-side,rgba(157,123,255,0.12),transparent)] blur-2xl" />
            <ProductPreview />
          </div>
        </section>

        {/* Three stages */}
        <section className="mx-auto max-w-6xl px-6 py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-medium text-zinc-500">How it works</p>
            <h2 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl">Three goals. One offer.</h2>
            <p className="mt-4 text-lg text-zinc-400">
              Job hunting is a numbers game you can actually win. Each dial tracks one stage, so you always know what to do next.
            </p>
          </div>
          <div className="mt-16 grid gap-4 md:grid-cols-3">
            {STAGES.map((stage) => (
              <div key={stage.name} className="rounded-3xl border border-white/6 bg-zinc-900/40 p-7">
                <GoalDial value={stage.value} goal={stage.goal} color={stage.color} size={72} stroke={6} animate>
                  <span className="text-sm font-semibold tabular-nums text-white">
                    {stage.value}
                    <span className="text-zinc-500">/{stage.goal}</span>
                  </span>
                </GoalDial>
                <p className="mt-6 text-sm font-semibold" style={{ color: stage.color }}>
                  {stage.name}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-white">{stage.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-zinc-400">{stage.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Details */}
        <section className="mx-auto max-w-6xl px-6 py-16">
          <div className="grid gap-x-10 gap-y-10 border-t border-white/6 pt-16 sm:grid-cols-2 lg:grid-cols-3">
            {DETAILS.map((d) => (
              <div key={d.title}>
                <h3 className="flex items-center gap-2.5 text-[15px] font-semibold text-white">
                  <svg aria-hidden className="size-4 text-interview" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  {d.title}
                </h3>
                <p className="mt-2 pl-[26px] text-[15px] leading-relaxed text-zinc-400">{d.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Closing CTA */}
        <section className="mx-auto max-w-6xl px-6 py-24">
          <div className="relative overflow-hidden rounded-[32px] border border-white/6 bg-zinc-900/40 px-8 py-16 text-center">
            <div aria-hidden className="absolute left-1/2 top-0 h-64 w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(62,224,161,0.14),transparent)]" />
            <h2 className="relative text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Your next offer starts with one application.
            </h2>
            <p className="relative mt-3 text-zinc-400">Free, private, and ready in under a minute.</p>
            <Link
              href="/signup"
              className="relative mt-8 inline-flex h-12 items-center rounded-full bg-white px-6 text-[15px] font-semibold text-black transition-colors hover:bg-zinc-200"
            >
              Create your account
            </Link>
          </div>
        </section>
      </main>

      <footer className="relative border-t border-white/6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-8 text-sm text-zinc-500 sm:flex-row">
          <p>Built by a student who got tired of spreadsheets.</p>
          <p>© 2026 JobTracker</p>
        </div>
      </footer>
    </div>
  );
}

/** A static, decorative copy of the dashboard, built from the same parts. */
function ProductPreview() {
  return (
    <div
      aria-hidden
      className="relative overflow-hidden rounded-[28px] border border-white/10 bg-zinc-950/90 text-left shadow-2xl shadow-black/60 ring-1 ring-white/4 backdrop-blur"
    >
      {/* Window bar */}
      <div className="flex items-center gap-2 border-b border-white/6 px-5 py-3.5">
        <span className="size-3 rounded-full bg-white/10" />
        <span className="size-3 rounded-full bg-white/10" />
        <span className="size-3 rounded-full bg-white/10" />
        <span className="ml-4 text-xs text-zinc-500">Tuesday, December 15</span>
      </div>

      <div className="grid gap-4 p-5 md:grid-cols-[1fr_1.55fr]">
        {/* Goals card */}
        <div className="rounded-2xl border border-white/6 bg-white/[0.02] p-5">
          <p className="text-sm font-medium text-zinc-200">Goals</p>
          <div className="mt-5 grid grid-cols-3 gap-2">
            {([
              ["Apply", 8, 10, STAGE_COLORS.apply],
              ["Interview", 2, 3, STAGE_COLORS.interview],
              ["Offer", 1, 1, STAGE_COLORS.offer],
            ] as const).map(([label, value, goal, color]) => (
              <div key={label} className="flex flex-col items-center">
                <GoalDial value={value} goal={goal} color={color} size={84} stroke={7} animate>
                  <span className="text-lg font-semibold tabular-nums text-white">{value}</span>
                </GoalDial>
                <p className="mt-2 text-xs font-semibold" style={{ color }}>{label}</p>
                <p className="text-[11px] tabular-nums text-zinc-500">of {goal}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 flex h-14 items-end gap-1.5">
            {[2, 0, 1, 3, 1, 0, 2].map((n, i) => (
              <div
                key={i}
                className="flex-1 rounded-sm"
                style={{ height: n ? `${(n / 3) * 100}%` : 3, background: n ? STAGE_COLORS.apply : "rgba(255,255,255,0.07)", opacity: i === 6 ? 1 : 0.75 }}
              />
            ))}
          </div>
        </div>

        {/* Table card */}
        <div className="overflow-hidden rounded-2xl border border-white/6 bg-white/2">
          <div className="flex items-center justify-between border-b border-white/6 px-4 py-3">
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white">Applications</span>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-black">+ Add</span>
          </div>
          <div className="divide-y divide-white/4">
            {SAMPLE_ROWS.map((row) => {
              const style = statusStyle(row.status);
              return (
                <div key={row.company} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span
                    className="grid size-7 shrink-0 place-items-center rounded-lg text-xs font-semibold"
                    style={{ background: `hsl(${row.hue} 45% 18%)`, color: `hsl(${row.hue} 80% 78%)` }}
                  >
                    {row.company[0]}
                  </span>
                  <span className="w-20 truncate font-medium text-white">{row.company}</span>
                  <span className="hidden flex-1 truncate text-zinc-400 sm:block">{row.role}</span>
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.pill}`}>
                    <span className={`size-1.5 rounded-full ${style.dot}`} />
                    {row.status}
                  </span>
                  <span className="w-12 text-right text-xs tabular-nums text-zinc-500">{row.date}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
