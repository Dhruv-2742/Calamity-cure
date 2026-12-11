import Link from "next/link";
import { ClipboardList, FileWarning, UserCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { requireRole } from "@/lib/auth";
import {
  formatLabel,
  priorityBadgeClass,
  priorityTierLabel,
  severityBadgeClass,
  statusBadgeClass,
} from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

export default async function AgentWorkspacePage() {
  const auth = await requireRole(["agent", "admin"], "/agent/login");
  const supabase = await createClient();

  const [assignedReportsRes, assignedTasksRes] = await Promise.all([
    supabase
      .from("disaster_reports")
      .select(
        "id, report_code, title, disaster_type, severity, status, location_name, affected_people, priority_scores(composite_score, priority_tier)"
      )
      .eq("assigned_agent_id", auth.userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("recovery_tasks")
      .select(
        "id, task_code, title, category, priority, status, due_at, disaster_reports(report_code, location_name)"
      )
      .eq("assigned_to", auth.userId)
      .order("created_at", { ascending: false }),
  ]);

  const assignedReports = assignedReportsRes.data ?? [];
  const assignedTasks = assignedTasksRes.data ?? [];

  return (
    <AppShell auth={auth} activePath="/agent">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 text-xs font-semibold text-teal-300">
            <UserCheck className="h-3.5 w-3.5" />
            Field Agent Workspace
          </div>
          <h1 className="mt-2 text-2xl font-bold text-white">
            Assigned Incidents &amp; Field Tasks
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Showing only incidents and recovery tasks assigned to{" "}
            <span className="text-slate-200">{auth.profile.full_name || auth.email}</span>{" "}
            as enforced by Postgres RLS.
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-800 bg-[#0d1628] p-5">
          <div className="flex items-center gap-2 text-base font-semibold text-white">
            <FileWarning className="h-4 w-4 text-cyan-400" />
            Assigned Disaster Reports ({assignedReports.length})
          </div>

          {assignedReports.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">
              No disaster reports are currently assigned to you.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {assignedReports.map((r) => {
                const score = Array.isArray(r.priority_scores)
                  ? r.priority_scores[0]
                  : r.priority_scores;
                return (
                  <Link
                    key={r.id}
                    href={`/reports/${r.id}`}
                    className="block rounded-xl border border-slate-800 bg-slate-950/60 p-4 transition hover:border-cyan-500/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs text-cyan-300">
                        {r.report_code}
                      </span>
                      <div className="flex gap-1.5">
                        {score && (
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${priorityBadgeClass(
                              score.priority_tier
                            )}`}
                          >
                            {priorityTierLabel(score.priority_tier)} ({score.composite_score})
                          </span>
                        )}
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusBadgeClass(
                            r.status
                          )}`}
                        >
                          {formatLabel(r.status)}
                        </span>
                      </div>
                    </div>
                    <div className="mt-1.5 text-sm font-semibold text-white">
                      {r.title}
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      {formatLabel(r.disaster_type)} · {r.location_name} ·{" "}
                      {r.affected_people} affected
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#0d1628] p-5">
          <div className="flex items-center gap-2 text-base font-semibold text-white">
            <ClipboardList className="h-4 w-4 text-emerald-400" />
            My Recovery Tasks ({assignedTasks.length})
          </div>

          {assignedTasks.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">
              No recovery tasks are currently assigned to you.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {assignedTasks.map((t) => {
                const rep = Array.isArray(t.disaster_reports)
                  ? t.disaster_reports[0]
                  : t.disaster_reports;
                return (
                  <Link
                    key={t.id}
                    href={`/tasks/${t.id}`}
                    className="block rounded-xl border border-slate-800 bg-slate-950/60 p-4 transition hover:border-emerald-500/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs text-cyan-300">
                        {t.task_code}
                      </span>
                      <div className="flex gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${severityBadgeClass(
                            t.priority
                          )}`}
                        >
                          {formatLabel(t.priority)}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusBadgeClass(
                            t.status
                          )}`}
                        >
                          {formatLabel(t.status)}
                        </span>
                      </div>
                    </div>
                    <div className="mt-1.5 text-sm font-semibold text-white">
                      {t.title}
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      {formatLabel(t.category)}
                      {rep ? ` · ${rep.report_code} (${rep.location_name})` : ""}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
