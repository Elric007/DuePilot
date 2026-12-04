import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  FileText,
  Search,
  Sparkles,
  Upload,
} from "lucide-react";
import { getActiveWorkspaceContext } from "@/lib/workspace-context";
import { getWorkspaceDashboard } from "@/services/workspace.service";
import { StatusPill } from "@/components/ui/status-pill";
import { DeadlineTimeline } from "@/components/dashboard/deadline-timeline";

function formatDaysRemaining(dueDate: Date): { label: string; tone: "sage" | "amber" | "danger" } {
  const now = new Date();
  const diffMs = dueDate.getTime() - now.getTime();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days < 0) {
    return { label: `${Math.abs(days)}d overdue`, tone: "danger" };
  }
  if (days === 0) {
    return { label: "Today", tone: "amber" };
  }
  if (days <= 7) {
    return { label: `${days} days`, tone: "amber" };
  }
  return { label: `${days} days`, tone: "sage" };
}

function padTwo(n: number): string {
  return n.toString().padStart(2, "0");
}

export default async function DashboardPage() {
  const { user, activeWorkspace } = await getActiveWorkspaceContext();
  const dashboard = await getWorkspaceDashboard(user.id, activeWorkspace.id);
  const firstName = user.name.split(" ")[0];

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#141A15]">
            Good morning, {firstName}
          </h1>
          <p className="text-sm text-[#5C655E] mt-0.5">
            Here&apos;s what needs your attention.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <form action="/documents" method="GET" className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7C857E]" />
            <input
              type="search"
              name="q"
              placeholder="Search documents, deadlines..."
              className="h-9 w-full rounded-lg border border-[#E5E7E2] bg-white pl-9 pr-3 text-xs text-[#141A15] placeholder:text-[#7C857E] focus:outline-none focus:border-[#1F4529]"
            />
          </form>

          <Link
            href="/notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7E2] bg-white text-[#5C655E] hover:bg-[#F3F5F1] transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {dashboard.kpis.unreadNotifications > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#B45309]" />
            )}
          </Link>

          <Link
            href="/documents?upload=1"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1F4529] px-4 text-xs font-medium text-white hover:bg-[#17351F] transition-colors"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload document
          </Link>
        </div>
      </header>

      {/* Attention Banner */}
      {dashboard.kpis.attentionCount > 0 && (
        <Link
          href={dashboard.kpis.overdueDeadlines > 0 ? "/deadlines" : "/documents"}
          className="flex items-center justify-between rounded-xl border border-[#F3DEC0] bg-[#FEF3E2] px-4 py-3 text-xs font-medium text-[#9A4D10] hover:bg-[#FDE9CA] transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {dashboard.kpis.attentionCount}{" "}
              {dashboard.kpis.attentionCount === 1 ? "action needs" : "actions need"} your
              attention
            </span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </Link>
      )}

      {/* Unified 3-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7E2] rounded-xl border border-[#E5E7E2] bg-white">
        <div className="p-4 flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E7E2] bg-[#F7F8F5] text-[#5C655E]">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs text-[#5C655E]">Active documents</p>
            <p className="text-2xl font-semibold tabular-nums text-[#141A15]">
              {padTwo(dashboard.kpis.activeDocuments)}
            </p>
          </div>
        </div>

        <div className="p-4 flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E7E2] bg-[#F7F8F5] text-[#5C655E]">
            <Calendar className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs text-[#5C655E]">Upcoming deadlines</p>
            <p className="text-2xl font-semibold tabular-nums text-[#141A15]">
              {padTwo(dashboard.kpis.upcomingDeadlines)}
            </p>
          </div>
        </div>

        <div className="p-4 flex items-center gap-3.5">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-lg border ${
              dashboard.kpis.overdueDeadlines > 0
                ? "border-[#F3DEC0] bg-[#FEF3E2] text-[#9A4D10]"
                : "border-[#E5E7E2] bg-[#F7F8F5] text-[#5C655E]"
            }`}
          >
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs text-[#5C655E]">Overdue</p>
            <p
              className={`text-2xl font-semibold tabular-nums ${
                dashboard.kpis.overdueDeadlines > 0 ? "text-[#9A4D10]" : "text-[#141A15]"
              }`}
            >
              {padTwo(dashboard.kpis.overdueDeadlines)}
            </p>
          </div>
        </div>
      </section>

      {/* Main Asymmetric Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Upcoming Deadlines */}
        <section className="lg:col-span-7 rounded-xl border border-[#E5E7E2] bg-white p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#141A15]">Upcoming deadlines</h2>
            <Link
              href="/deadlines"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#5C655E] hover:text-[#141A15]"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {dashboard.upcomingDeadlines.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center border-t border-dashed border-[#E5E7E2]">
              <Calendar className="h-6 w-6 text-[#7C857E] mb-2" />
              <p className="text-sm font-medium text-[#141A15]">No upcoming deadlines</p>
              <p className="text-xs text-[#7C857E] mt-1 max-w-xs">
                Upload a document for AI extraction or create a deadline manually.
              </p>
              <Link
                href="/deadlines"
                className="mt-4 inline-flex h-8 items-center rounded-lg border border-[#E5E7E2] bg-white px-3 text-xs font-medium text-[#141A15] hover:bg-[#F3F5F1]"
              >
                Manage deadlines
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7E2]">
              {dashboard.upcomingDeadlines.map((deadline) => {
                const badge = formatDaysRemaining(deadline.dueDate);
                const formattedDate = deadline.dueDate.toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                });
                return (
                  <div
                    key={deadline.id}
                    className="flex items-center justify-between gap-3 py-3.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E7E2] bg-[#F7F8F5] text-[#5C655E]">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#141A15]">
                          {deadline.title}
                        </p>
                        <p className="text-xs text-[#7C857E]">
                          {activeWorkspace.type === "BUSINESS" ? "Business" : "Personal"} ·{" "}
                          {deadline.type.replace("_", " ").toLowerCase()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#5C655E] tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-[#7C857E]" />
                        {formattedDate}
                      </span>
                      <StatusPill tone={badge.tone}>{badge.label}</StatusPill>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Recently Added + AI Document Review */}
        <div className="lg:col-span-5 space-y-5">
          {/* Recently Added */}
          <section className="rounded-xl border border-[#E5E7E2] bg-white p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[#141A15]">Recently added</h2>
              <Link
                href="/documents"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#5C655E] hover:text-[#141A15]"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {dashboard.recentDocuments.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#7C857E] border-t border-dashed border-[#E5E7E2]">
                No documents uploaded yet.
              </div>
            ) : (
              <div className="divide-y divide-[#E5E7E2]">
                {dashboard.recentDocuments.map((doc) => {
                  const fileName = doc.versions[0]?.fileName ?? doc.title;
                  const uploadedDate = doc.createdAt.toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  });
                  return (
                    <Link
                      key={doc.id}
                      href={`/documents/${doc.id}`}
                      className="flex items-center justify-between gap-3 py-2.5 hover:bg-[#F7F8F5] -mx-2 px-2 rounded-lg transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#F3D8D8] bg-[#FEF2F2] text-[#B91C1C]">
                          <FileText className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-[#141A15]">
                            {fileName}
                          </p>
                          <p className="text-[11px] text-[#7C857E]">
                            Uploaded {uploadedDate}
                          </p>
                        </div>
                      </div>
                      {doc.status === "VERIFIED" ? (
                        <StatusPill tone="sage">Verified</StatusPill>
                      ) : doc.status === "NEEDS_REVIEW" ? (
                        <StatusPill tone="amber">Needs review</StatusPill>
                      ) : (
                        <StatusPill tone="neutral">{doc.status.toLowerCase()}</StatusPill>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          {/* AI Document Review Card */}
          <section className="rounded-xl border border-[#E5E7E2] bg-white p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-[#141A15]">
                  <Sparkles className="h-4 w-4 text-[#1F4529]" />
                  AI document review
                </div>
                {dashboard.pendingReviewDocument ? (
                  <>
                    <p className="text-xs font-medium text-[#141A15]">
                      One document is ready for verification
                    </p>
                    <p className="text-xs text-[#5C655E] leading-relaxed">
                      Review the extracted details for{" "}
                      <span className="font-medium text-[#141A15]">
                        {dashboard.pendingReviewDocument.title}
                      </span>{" "}
                      before creating deadlines.
                    </p>
                    <div className="pt-1">
                      <Link
                        href={`/documents/${dashboard.pendingReviewDocument.id}/review`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1F4529] px-3.5 text-xs font-medium text-white hover:bg-[#17351F] transition-colors"
                      >
                        Review extraction <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-xs text-[#5C655E] leading-relaxed">
                      All uploaded documents are verified. Upload a contract, policy, or receipt to
                      extract deadlines automatically.
                    </p>
                    <div className="pt-1">
                      <Link
                        href="/documents?upload=1"
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1F4529] px-3.5 text-xs font-medium text-white hover:bg-[#17351F] transition-colors"
                      >
                        Upload document <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </>
                )}
              </div>

              {/* Mini document card visual */}
              <div className="hidden sm:flex flex-col justify-between w-28 shrink-0 rounded-lg border border-[#E5E7E2] bg-[#F7F8F5] p-2.5">
                <p className="text-[10px] font-medium text-[#141A15] truncate">
                  {dashboard.pendingReviewDocument?.title ?? "Policy.pdf"}
                </p>
                <div className="my-2 space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-[#E5E7E2]" />
                  <div className="h-1.5 w-4/5 rounded-full bg-[#E5E7E2]" />
                  <div className="h-1.5 w-3/5 rounded-full bg-[#E5E7E2]" />
                </div>
                <div className="rounded bg-[#E6F0E8] px-1.5 py-0.5 text-[9px] font-medium text-[#1F4529] text-center">
                  AI Verified Flow
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Bottom 6-Month Timeline */}
      <DeadlineTimeline deadlines={dashboard.timelineDeadlines} />
    </div>
  );
}
