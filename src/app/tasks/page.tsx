import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { requireAuth } from "@/lib/auth";
import {
  formatLabel,
  SEVERITY_LEVELS,
  severityBadgeClass,
  statusBadgeClass,
  TASK_STATUSES,
} from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import type { SeverityLevel, TaskStatus } from "@/types/database";

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; priority?: string }>;
}) {
  const auth = await requireAuth();
  const params = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("recovery_tasks")
    .select(
      "*, disaster_reports(id, report_code, title, location_name), profiles!recovery_tasks_assigned_to_fkey(full_name, email)"
    )
    .order("created_at", { ascending: false });

  if (params.status && TASK_STATUSES.some((s) => s.value === params.status)) {
    query = query.eq("status", params.status as TaskStatus);
  }
  if (params.priority && SEVERITY_LEVELS.some((s) => s.value === params.priority)) {
    query = query.eq("priority", params.priority as SeverityLevel);
  }

  const { data: tasks, error } = await query;

  return (
    <AppShell auth={auth} activePath="/tasks">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Recovery Tasks</h1>
          <p className="mt-1 text-sm text-slate-400">
            Tasks authorized for your role ({formatLabel(auth.profile.role)}).
          </p>
        </div>
      </div>

      <form
        method="GET"
        className="mt-6 flex flex-wrap gap-3 rounded-xl border border-slate-800 bg-[#0d1628] p-4"
      >
        <select
          name="status"
          defaultValue={params.status ?? ""}
          className="rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          {TASK_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          name="priority"
          defaultValue={params.priority ?? ""}
          className="rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
        >
          <option value="">All Priorities</option>
          {SEVERITY_LEVELS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <button
          type="submit"
          className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Apply Filters
        </button>
      </form>

      {error && (
        <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
          Failed to load tasks: {error.message}
        </div>
      )}

      <div className="mt-6 space-y-3">
        {(tasks ?? []).length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-[#0d1628]/60 p-10 text-center text-sm text-slate-400">
            <ClipboardList className="mx-auto h-6 w-6 text-slate-500" />
            <p className="mt-2">No recovery tasks available for your current filters.</p>
          </div>
        ) : (
          (tasks ?? []).map((task) => {
            const report = Array.isArray(task.disaster_reports)
              ? task.disaster_reports[0]
              : task.disaster_reports;
            const assignee = Array.isArray(task.profiles)
              ? task.profiles[0]
              : task.profiles;

            return (
              <Link
                key={task.id}
                href={`/tasks/${task.id}`}
                className="block rounded-xl border border-slate-800 bg-[#0d1628] p-4 transition hover:border-cyan-500/40"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-cyan-300">
                        {task.task_code}
                      </span>
                      <h2 className="text-base font-semibold text-white">
                        {task.title}
                      </h2>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                      {task.description}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-400">
                      <span>Category: {formatLabel(task.category)}</span>
                      {report && (
                        <span>
                          Report: {report.report_code} ({report.location_name})
                        </span>
                      )}
                      <span>
                        Assignee:{" "}
                        {assignee
                          ? assignee.full_name || assignee.email
                          : "Unassigned"}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${severityBadgeClass(
                        task.priority
                      )}`}
                    >
                      {formatLabel(task.priority)}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(
                        task.status
                      )}`}
                    >
                      {formatLabel(task.status)}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </AppShell>
  );
}
