import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  ClipboardList,
  FileWarning,
  PlusCircle,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { requireAuth } from "@/lib/auth";
import {
  formatLabel,
  priorityBadgeClass,
  priorityTierLabel,
  severityBadgeClass,
  statusBadgeClass,
} from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const auth = await requireAuth();
  const params = await searchParams;
  const supabase = await createClient();

  const [reportsRes, tasksRes, notificationsRes] = await Promise.all([
    supabase
      .from("disaster_reports")
      .select(
        "id, report_code, title, disaster_type, severity, status, location_name, affected_people, created_at, priority_scores(composite_score, priority_tier)"
      )
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("recovery_tasks")
      .select("id, task_code, title, category, priority, status, due_at, report_id")
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("notifications")
      .select("id, title, message, type, is_read, created_at")
      .eq("user_id", auth.userId)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const [reportCountRes, openTaskCountRes, criticalCountRes] = await Promise.all([
    supabase
      .from("disaster_reports")
      .select("id", { count: "exact", head: true }),
    supabase
      .from("recovery_tasks")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "assigned", "in_progress", "verification_needed"]),
    supabase
      .from("disaster_reports")
      .select("id", { count: "exact", head: true })
      .in("severity", ["high", "critical"])
      .neq("status", "resolved"),
  ]);

  const reports = reportsRes.data ?? [];
  const tasks = tasksRes.data ?? [];
  const notifications = notificationsRes.data ?? [];

  return (
    <AppShell auth={auth} activePath="/dashboard">
      {params.error === "unauthorized_role" && (
        <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>
            You do not have permission to access that restricted portal. Your access is scoped to
            the <strong className="uppercase">{auth.profile.role}</strong> role.
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Operations Overview
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Live records visible to your{" "}
            <span className="font-semibold text-slate-200">
              {formatLabel(auth.profile.role)}
            </span>{" "}
            clearance under Postgres Row Level Security.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/reports/new"
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
          >
            <PlusCircle className="h-4 w-4" />
            Submit Disaster Report
          </Link>
          {(auth.profile.role === "agent" || auth.profile.role === "admin") && (
            <Link
              href="/agent"
              className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-sm font-medium text-cyan-200 transition hover:bg-cyan-500/20"
            >
              <UserCheck className="h-4 w-4" />
              Agent Workspace
            </Link>
          )}
          {auth.profile.role === "admin" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-lg border border-purple-500/40 bg-purple-500/10 px-4 py-2 text-sm font-medium text-purple-200 transition hover:bg-purple-500/20"
            >
              <ShieldAlert className="h-4 w-4" />
              Admin Command
            </Link>
          )}
        </div>
      </div>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-[#0d1628] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Authorized Reports</span>
            <FileWarning className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-white">
            {reportCountRes.count ?? 0}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0d1628] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Active High/Critical</span>
            <AlertTriangle className="h-4 w-4 text-orange-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-white">
            {criticalCountRes.count ?? 0}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0d1628] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Open Recovery Tasks</span>
            <ClipboardList className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-white">
            {openTaskCountRes.count ?? 0}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0d1628] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Unread Alerts</span>
            <Bell className="h-4 w-4 text-rose-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-white">
            {auth.unreadNotifications}
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-slate-800 bg-[#0d1628] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              Recent Disaster Reports
            </h2>
            <Link
              href="/reports"
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {reports.length === 0 ? (
            <div className="mt-6 rounded-lg border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
              No disaster reports found for your account yet.{" "}
              <Link href="/reports/new" className="text-cyan-400 hover:underline">
                Submit a report
              </Link>{" "}
              to begin.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-800/80">
              {reports.map((report) => {
                const score = Array.isArray(report.priority_scores)
                  ? report.priority_scores[0]
                  : report.priority_scores;
                return (
                  <Link
                    key={report.id}
                    href={`/reports/${report.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 transition hover:bg-slate-900/40 rounded-lg px-2 -mx-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-cyan-300">
                          {report.report_code}
                        </span>
                        <span className="truncate text-sm font-medium text-white">
                          {report.title}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        {formatLabel(report.disaster_type)} · {report.location_name} ·{" "}
                        {report.affected_people} affected
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {score && (
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${priorityBadgeClass(
                            score.priority_tier
                          )}`}
                        >
                          {priorityTierLabel(score.priority_tier)} ({score.composite_score})
                        </span>
                      )}
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${severityBadgeClass(
                          report.severity
                        )}`}
                      >
                        {formatLabel(report.severity)}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusBadgeClass(
                          report.status
                        )}`}
                      >
                        {formatLabel(report.status)}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-slate-800 bg-[#0d1628] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                Recovery Tasks
              </h2>
              <Link
                href="/tasks"
                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:underline"
              >
                All tasks <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {tasks.length === 0 ? (
              <p className="mt-4 text-xs text-slate-400">
                No recovery tasks visible for your current reports or assignments.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {tasks.map((task) => (
                  <Link
                    key={task.id}
                    href={`/tasks/${task.id}`}
                    className="block rounded-lg border border-slate-800 bg-slate-950/50 p-3 transition hover:border-slate-700"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-cyan-300">
                        {task.task_code}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusBadgeClass(
                          task.status
                        )}`}
                      >
                        {formatLabel(task.status)}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-medium text-white truncate">
                      {task.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {formatLabel(task.category)}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0d1628] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                Recent Notifications
              </h2>
              <Link
                href="/notifications"
                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:underline"
              >
                Inbox <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {notifications.length === 0 ? (
              <p className="mt-4 text-xs text-slate-400">No notifications yet.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-lg border p-2.5 text-xs ${
                      n.is_read
                        ? "border-slate-800 bg-slate-950/30 text-slate-400"
                        : "border-cyan-500/30 bg-cyan-500/5 text-slate-200"
                    }`}
                  >
                    <div className="font-semibold text-white">{n.title}</div>
                    <p className="mt-0.5 line-clamp-2 text-[11px]">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
