import Link from "next/link";
import ActivityRings from "./components/ActivityRings";
import Logo from "./components/Logo";
import { Glow } from "./components/AuthShell";
import { RING_COLORS, statusStyle } from "./lib/status";

const RINGS = [
  {
    color: RING_COLORS.apply,
    name: "Apply",
    title: "Hit your weekly target",
    body: "Pick how many applications to send each week. The pink ring fills with every one you log, and your streak keeps you honest.",
    progress: 0.8,
  },
  {
    color: RING_COLORS.interview,
    name: "Interview",
    title: "Turn applications into conversations",
    body: "Move a role to Interview the moment you hear back. The green ring shows how close you are to your interview goal.",
    progress: 0.66,
  },
  {
    color: RING_COLORS.offer,
    name: "Offer",
    title: "Close the loop",
    body: "One offer is all it takes. The blue ring is the one you are working toward, and it's the best one to close.",
    progress: 1,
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
            className="fade-up mx-auto mt-6 max-w-3xl text-5xl font-semibold tracking-[-0.035em] text-white sm:text-7xl"
            style={{ "--delay": "0.06s" } as React.CSSProperties}
          >
            Close your rings.
            <br />
            <span className="text-zinc-500">Land the offer.</span>
          </h1>
          <p
            className="fade-up mx-auto mt-6 max-w-xl text-lg leading-relaxed text-zinc-400"
            style={{ "--delay": "0.12s" } as React.CSSProperties}
          >
            Set a weekly goal, log every application in seconds, and watch your progress fill in from applied, to interview, to offer.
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
            <div aria-hidden className="absolute -inset-x-10 -top-10 bottom-0 rounded-[48px] bg-[radial-gradient(closest-side,rgba(255,45,111,0.12),transparent)] blur-2xl" />
            <ProductPreview />
          </div>
        </section>

        {/* Three rings */}
        <section className="mx-auto max-w-6xl px-6 py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-medium text-zinc-500">How it works</p>
            <h2 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl">Three rings. One goal.</h2>
            <p className="mt-4 text-lg text-zinc-400">
              Job hunting is a numbers game you can actually win. Each ring tracks one stage, so you always know what to do next.
            </p>
          </div>
          <div className="mt-16 grid gap-4 md:grid-cols-3">
            {RINGS.map((ring) => (
              <div key={ring.name} className="rounded-3xl border border-white/6 bg-zinc-900/40 p-7">
                <ActivityRings size={64} stroke={9} animate rings={[{ progress: ring.progress, color: ring.color }]} />
                <p className="mt-6 text-sm font-semibold" style={{ color: ring.color }}>
                  {ring.name}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-white">{ring.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-zinc-400">{ring.body}</p>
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
            <div aria-hidden className="absolute left-1/2 top-0 h-64 w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(43,217,240,0.14),transparent)]" />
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
        {/* Rings card */}
        <div className="rounded-2xl border border-white/6 bg-white/2 p-5">
          <p className="text-sm font-medium text-zinc-200">Activity</p>
          <div className="mt-5 flex items-center gap-6">
            <ActivityRings
              size={132}
              stroke={15}
              gap={2.5}
              animate
              rings={[
                { progress: 0.8, color: RING_COLORS.apply },
                { progress: 0.67, color: RING_COLORS.interview },
                { progress: 1, color: RING_COLORS.offer },
              ]}
            />
            <div className="space-y-3">
              {[
                ["Apply", "8", "10", RING_COLORS.apply],
                ["Interview", "2", "3", RING_COLORS.interview],
                ["Offer", "1", "1", RING_COLORS.offer],
              ].map(([label, value, goal, color]) => (
                <div key={label}>
                  <p className="text-xs font-semibold" style={{ color }}>{label}</p>
                  <p className="text-xl font-semibold tabular-nums tracking-tight" style={{ color }}>
                    {value}
                    <span className="text-sm text-zinc-600">/{goal}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-5 flex h-14 items-end gap-1.5">
            {[2, 0, 1, 3, 1, 0, 2].map((n, i) => (
              <div
                key={i}
                className="flex-1 rounded-sm"
                style={{ height: n ? `${(n / 3) * 100}%` : 3, background: n ? RING_COLORS.apply : "rgba(255,255,255,0.07)", opacity: i === 6 ? 1 : 0.75 }}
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
