import Link from "next/link";
import { PlusCircle, Search } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { requireAuth } from "@/lib/auth";
import {
  DISASTER_TYPES,
  formatLabel,
  priorityBadgeClass,
  priorityTierLabel,
  REPORT_STATUSES,
  SEVERITY_LEVELS,
  severityBadgeClass,
  statusBadgeClass,
} from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import type { DisasterType, ReportStatus, SeverityLevel } from "@/types/database";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    severity?: string;
    type?: string;
    q?: string;
  }>;
}) {
  const auth = await requireAuth();
  const params = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("disaster_reports")
    .select(
      "*, priority_scores(composite_score, priority_tier), ai_assessments(estimated_damage_level, confidence_score), report_images(id)"
    )
    .order("created_at", { ascending: false });

  if (params.status && REPORT_STATUSES.some((s) => s.value === params.status)) {
    query = query.eq("status", params.status as ReportStatus);
  }
  if (params.severity && SEVERITY_LEVELS.some((s) => s.value === params.severity)) {
    query = query.eq("severity", params.severity as SeverityLevel);
  }
  if (params.type && DISASTER_TYPES.some((t) => t.value === params.type)) {
    query = query.eq("disaster_type", params.type as DisasterType);
  }
  if (params.q) {
    const term = params.q.trim();
    if (term) {
      query = query.or(
        `title.ilike.%${term}%,location_name.ilike.%${term}%,report_code.ilike.%${term}%`
      );
    }
  }

  const { data: reports, error } = await query;

  return (
    <AppShell auth={auth} activePath="/reports">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Disaster Reports</h1>
          <p className="mt-1 text-sm text-slate-400">
            Showing reports authorized for your role ({formatLabel(auth.profile.role)}).
          </p>
        </div>
        <Link
          href="/reports/new"
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
        >
          <PlusCircle className="h-4 w-4" />
          New Disaster Report
        </Link>
      </div>

      <form
        method="GET"
        className="mt-6 grid gap-3 rounded-xl border border-slate-800 bg-[#0d1628] p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Search code, title, or location..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950/70 pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <select
          name="status"
          defaultValue={params.status ?? ""}
          className="rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          {REPORT_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          name="severity"
          defaultValue={params.severity ?? ""}
          className="rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
        >
          <option value="">All Severities</option>
          {SEVERITY_LEVELS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            name="type"
            defaultValue={params.type ?? ""}
            className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
          >
            <option value="">All Types</option>
            {DISASTER_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg bg-slate-800 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            Filter
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
          Failed to load reports: {error.message}
        </div>
      )}

      <div className="mt-6 space-y-3">
        {(reports ?? []).length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-[#0d1628]/60 p-10 text-center text-sm text-slate-400">
            No matching disaster reports found.
          </div>
        ) : (
          (reports ?? []).map((report) => {
            const score = Array.isArray(report.priority_scores)
              ? report.priority_scores[0]
              : report.priority_scores;
            const imageCount = Array.isArray(report.report_images)
              ? report.report_images.length
              : 0;

            return (
              <Link
                key={report.id}
                href={`/reports/${report.id}`}
                className="block rounded-xl border border-slate-800 bg-[#0d1628] p-4 transition hover:border-cyan-500/40"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-cyan-300">
                        {report.report_code}
                      </span>
                      <h2 className="text-base font-semibold text-white">
                        {report.title}
                      </h2>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                      {report.description}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-400">
                      <span>Type: {formatLabel(report.disaster_type)}</span>
                      <span>Location: {report.location_name}</span>
                      <span>Affected: {report.affected_people}</span>
                      <span>Photos: {imageCount}</span>
                      <span>
                        Reported: {new Date(report.reported_at).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {score && (
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${priorityBadgeClass(
                          score.priority_tier
                        )}`}
                      >
                        {priorityTierLabel(score.priority_tier)} · {score.composite_score}
                      </span>
                    )}
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${severityBadgeClass(
                        report.severity
                      )}`}
                    >
                      {formatLabel(report.severity)}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(
                        report.status
                      )}`}
                    >
                      {formatLabel(report.status)}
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
