import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Sparkles,
  Building2,
  User,
} from "lucide-react";
import { DuePilotLogo } from "@/components/ui/logo";
import { StatusPill } from "@/components/ui/status-pill";
import { getSessionUser } from "@/lib/auth/session";

export default async function LandingPage() {
  const user = await getSessionUser();

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F5] text-[#141A15]">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#E5E7E2] bg-[#F7F8F5]/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="focus:outline-none">
            <DuePilotLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#5C655E]">
            <a href="#workflow" className="hover:text-[#141A15] transition-colors">
              How it works
            </a>
            <a href="#workspaces" className="hover:text-[#141A15] transition-colors">
              Workspaces
            </a>
            <a href="#security" className="hover:text-[#141A15] transition-colors">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/dashboard"
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1F4529] px-4 text-sm font-medium text-white hover:bg-[#17351F] transition-colors"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center rounded-lg px-3.5 text-sm font-medium text-[#5C655E] hover:text-[#141A15] hover:bg-[#EEF2EC] transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1F4529] px-4 text-sm font-medium text-white hover:bg-[#17351F] transition-colors"
                >
                  Get started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-6 pt-16 pb-14 md:pt-24 md:pb-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E5E7E2] bg-white px-3 py-1 text-xs font-medium text-[#5C655E] mb-6">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1F4529]" />
              Never miss what matters
            </div>
            <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-[#141A15] leading-[1.12]">
              Turn important documents into actionable deadlines.
            </h1>
            <p className="mt-5 text-lg text-[#5C655E] leading-relaxed max-w-2xl">
              Upload contracts, insurance policies, leases, and warranties. DuePilot extracts key
              obligations with source evidence, lets you verify every date, and schedules
              deterministic reminders before action is required.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={user ? "/dashboard" : "/register"}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1F4529] px-5 text-sm font-medium text-white hover:bg-[#17351F] transition-colors"
              >
                {user ? "Go to workspace" : "Create free account"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#workflow"
                className="inline-flex h-10 items-center rounded-lg border border-[#E5E7E2] bg-white px-5 text-sm font-medium text-[#141A15] hover:bg-[#F3F5F1] transition-colors"
              >
                See how it works
              </a>
            </div>
          </div>

          {/* Product Surface Preview */}
          <div className="mt-14 rounded-xl border border-[#E5E7E2] bg-white shadow-sm overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E5E7E2] bg-[#F3F5F1] px-5 py-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[#5C655E]">
                <DuePilotLogo showWordmark={false} className="scale-75" />
                <span>Overview · Personal &amp; Business Engine</span>
              </div>
              <span className="text-xs text-[#7C857E]">Verified before deadlines are created</span>
            </div>

            <div className="p-6 space-y-5 bg-[#F7F8F5]">
              {/* Unified KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7E2] rounded-xl border border-[#E5E7E2] bg-white">
                <div className="p-4 flex items-center gap-3.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7E2] bg-[#F7F8F5] text-[#5C655E]">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs text-[#5C655E]">Active documents</p>
                    <p className="text-xl font-semibold tabular-nums text-[#141A15]">24</p>
                  </div>
                </div>
                <div className="p-4 flex items-center gap-3.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7E2] bg-[#F7F8F5] text-[#5C655E]">
                    <CalendarClock className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs text-[#5C655E]">Upcoming deadlines</p>
                    <p className="text-xl font-semibold tabular-nums text-[#141A15]">06</p>
                  </div>
                </div>
                <div className="p-4 flex items-center gap-3.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#F3DEC0] bg-[#FEF3E2] text-[#9A4D10]">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs text-[#5C655E]">Needs attention</p>
                    <p className="text-xl font-semibold tabular-nums text-[#9A4D10]">01</p>
                  </div>
                </div>
              </div>

              {/* Sample Rows */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                <div className="md:col-span-7 rounded-xl border border-[#E5E7E2] bg-white p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold text-[#141A15]">Upcoming deadlines</span>
                    <span className="text-xs text-[#5C655E]">Deterministic schedule</span>
                  </div>
                  <div className="divide-y divide-[#E5E7E2]">
                    {[
                      {
                        title: "Vehicle insurance renewal",
                        meta: "Personal · Renewal",
                        date: "12 Dec 2026",
                        days: "11 days",
                      },
                      {
                        title: "Office lease agreement",
                        meta: "Business · Notice period",
                        date: "18 Dec 2026",
                        days: "17 days",
                      },
                      {
                        title: "Vendor service agreement",
                        meta: "Business · Contract expiry",
                        date: "31 Jan 2027",
                        days: "61 days",
                      },
                    ].map((row) => (
                      <div key={row.title} className="flex items-center justify-between py-2.5 gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#141A15] truncate">{row.title}</p>
                          <p className="text-xs text-[#7C857E]">{row.meta}</p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs text-[#5C655E] tabular-nums hidden sm:inline">
                            {row.date}
                          </span>
                          <StatusPill tone="sage">{row.days}</StatusPill>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-5 rounded-xl border border-[#E5E7E2] bg-white p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#141A15]">
                      <Sparkles className="h-4 w-4 text-[#1F4529]" />
                      AI document review
                    </div>
                    <p className="mt-2 text-xs text-[#5C655E] leading-relaxed">
                      Every extracted date, notice period, and renewal clause includes source text
                      and requires your confirmation before creating deadlines.
                    </p>
                  </div>
                  <div className="mt-4 rounded-lg border border-[#E5E7E2] bg-[#F7F8F5] p-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-[#141A15]">MacBook_Receipt.pdf</p>
                      <p className="text-[11px] text-[#7C857E]">Warranty expiry detected</p>
                    </div>
                    <StatusPill tone="amber">Needs review</StatusPill>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section id="workflow" className="border-t border-[#E5E7E2] bg-white py-16">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-2xl font-semibold tracking-tight text-[#141A15]">
              Built for accuracy, not guesswork
            </h2>
            <p className="mt-2 text-sm text-[#5C655E] max-w-xl">
              AI assists with reading complex documents. Deterministic backend logic owns every
              date calculation and reminder.
            </p>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: "01",
                  title: "Private document vault",
                  desc: "Upload PDFs, JPGs, or PNGs into workspace-isolated private storage with full version history and short-lived signed access.",
                },
                {
                  step: "02",
                  title: "Human-verified AI extraction",
                  desc: "Gemini extracts dates, notice periods, and obligations with source snippets. Nothing becomes a deadline until you approve.",
                },
                {
                  step: "03",
                  title: "Idempotent reminder engine",
                  desc: "Backend date math calculates notice windows and dispatches scheduled 90, 60, 30, 7, and 1-day reminders with zero duplicates.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-[#E5E7E2] bg-[#F7F8F5] p-5"
                >
                  <span className="font-mono text-xs font-medium text-[#1F4529]">{item.step}</span>
                  <h3 className="mt-2 text-base font-semibold text-[#141A15]">{item.title}</h3>
                  <p className="mt-2 text-sm text-[#5C655E] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Workspaces */}
        <section id="workspaces" className="border-t border-[#E5E7E2] bg-[#F7F8F5] py-16">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-2xl font-semibold tracking-tight text-[#141A15]">
              One engine. Personal and Business workspaces.
            </h2>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-xl border border-[#E5E7E2] bg-white p-6">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-[#141A15]">
                  <User className="h-4 w-4 text-[#1F4529]" />
                  Personal Workspace
                </div>
                <p className="mt-2 text-sm text-[#5C655E]">
                  Keep household policies, leases, warranties, and renewals organized in one calm
                  view.
                </p>
                <ul className="mt-4 space-y-2 text-sm text-[#5C655E]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#1F4529]" />
                    Vehicle &amp; home insurance renewals
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#1F4529]" />
                    Appliance &amp; electronics warranties
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#1F4529]" />
                    Residential lease notice periods
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-[#E5E7E2] bg-white p-6">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-[#141A15]">
                  <Building2 className="h-4 w-4 text-[#1F4529]" />
                  Business Workspace
                </div>
                <p className="mt-2 text-sm text-[#5C655E]">
                  Isolate company contracts, compliance filings, and vendor agreements with team
                  ownership.
                </p>
                <ul className="mt-4 space-y-2 text-sm text-[#5C655E]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#1F4529]" />
                    Vendor &amp; SaaS auto-renewal tracking
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#1F4529]" />
                    Commercial lease &amp; compliance deadlines
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#1F4529]" />
                    Role-based access &amp; full audit trail
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Security */}
        <section id="security" className="border-t border-[#E5E7E2] bg-white py-14">
          <div className="mx-auto max-w-6xl px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h2 className="text-xl font-semibold text-[#141A15]">
                Strict tenant isolation &amp; private storage
              </h2>
              <p className="mt-1.5 text-sm text-[#5C655E] max-w-2xl">
                Every API request enforces server-side workspace membership. Documents reside in
                private buckets accessed only via short-lived signed URLs, with immutable activity
                logs.
              </p>
            </div>
            <Link
              href="/register"
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-[#1F4529] px-5 text-sm font-medium text-white hover:bg-[#17351F] transition-colors"
            >
              Start your workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5E7E2] bg-[#F7F8F5] py-8">
        <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#7C857E]">
          <DuePilotLogo />
          <p>© {new Date().getFullYear()} DuePilot. Never miss what matters.</p>
        </div>
      </footer>
    </div>
  );
}
