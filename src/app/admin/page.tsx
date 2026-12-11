import Link from "next/link";
import {
  Activity,
  Brain,
  FileCheck2,
  ShieldAlert,
  Users,
} from "lucide-react";
import { AdminAssignReportControl } from "@/components/AdminAssignReportControl";
import { AdminUserRoleRow } from "@/components/AdminUserRoleRow";
import { AppShell } from "@/components/AppShell";
import { EvidenceReviewButtons } from "@/components/EvidenceReviewButtons";
import { requireRole } from "@/lib/auth";
import {
  formatLabel,
  priorityBadgeClass,
  priorityTierLabel,
  severityBadgeClass,
  statusBadgeClass,
} from "@/lib/constants";
import { createSignedAssetUrls } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

export default async function AdminCommandPage() {
  const auth = await requireRole(["admin"], "/admin/login");
  const supabase = await createClient();

  const [reportsRes, evidenceRes, profilesRes, auditLogsRes, assessmentsRes] = await Promise.all([
    supabase
      .from("disaster_reports")
      .select(
        "id, report_code, title, disaster_type, severity, status, location_name, assigned_agent_id, priority_scores(composite_score, priority_tier, is_overridden)"
      )
      .order("created_at", { ascending: false })
      .limit(25),
    supabase
      .from("recovery_evidence")
      .select("*, recovery_tasks(task_code, title, status)")
      .eq("verification_status", "pending")
      .order("created_at", { ascending: false })
      .limit(12),
    supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: true }),
    supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("ai_assessments")
      .select("id, report_id, visible_damage_category, estimated_severity, review_status, model_version, confidence_score, created_at, disaster_reports(report_code, title)")
      .eq("review_status", "pending_review")
      .order("created_at", { ascending: false })
      .limit(15),
  ]);

  const reports = reportsRes.data ?? [];
  const pendingEvidence = evidenceRes.data ?? [];
  const profiles = profilesRes.data ?? [];
  const auditLogs = auditLogsRes.data ?? [];
  const pendingAssessments = assessmentsRes.data ?? [];

  const activeAgents = profiles.filter(
    (p) => p.is_active && (p.role === "agent" || p.role === "admin")
  );

  const signedEvidenceUrls = await createSignedAssetUrls(
    "recovery-evidence",
    pendingEvidence.map((e) => e.storage_path),
    300
  );

  return (
    <AppShell auth={auth} activePath="/admin">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/40 bg-purple-500/15 px-3 py-1 text-xs font-semibold text-purple-300">
            <ShieldAlert className="h-3.5 w-3.5" />
            Administrator Command Center
          </div>
          <h1 className="mt-2 text-2xl font-bold text-white">
            Dispatch, Verification, Access Control &amp; Audit
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Privileged administrative controls enforced at the database layer via Supabase RLS.
          </p>
        </div>
      </div>

      {/* 1. Incident Triage & Agent Dispatch */}
      <section className="mt-8 rounded-2xl border border-slate-800 bg-[#0d1628] p-5">
        <h2 className="text-base font-semibold text-white">
          Incident Triage &amp; Agent Dispatch ({reports.length})
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="pb-3 pr-4">Incident</th>
                <th className="pb-3 pr-4">Priority</th>
                <th className="pb-3 pr-4">Severity</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3">Assigned Agent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {reports.map((r) => {
                const score = Array.isArray(r.priority_scores)
                  ? r.priority_scores[0]
                  : r.priority_scores;
                return (
                  <tr key={r.id}>
                    <td className="py-3 pr-4">
                      <Link
                        href={`/reports/${r.id}`}
                        className="font-semibold text-white hover:text-cyan-300"
                      >
                        <span className="font-mono text-cyan-300 mr-2">
                          {r.report_code}
                        </span>
                        {r.title}
                      </Link>
                      <div className="text-[11px] text-slate-400">
                        {formatLabel(r.disaster_type)} · {r.location_name}
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      {score ? (
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${priorityBadgeClass(
                            score.priority_tier
                          )}`}
                        >
                          {priorityTierLabel(score.priority_tier)} ({score.composite_score})
                          {score.is_overridden ? " · Override" : ""}
                        </span>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${severityBadgeClass(
                          r.severity
                        )}`}
                      >
                        {formatLabel(r.severity)}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusBadgeClass(
                          r.status
                        )}`}
                      >
                        {formatLabel(r.status)}
                      </span>
                    </td>
                    <td className="py-3">
                      <AdminAssignReportControl
                        reportId={r.id}
                        currentAgentId={r.assigned_agent_id}
                        currentStatus={r.status}
                        agents={activeAgents}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Pending AI Assessments Review */}
      <section className="mt-8 rounded-2xl border border-slate-800 bg-[#0d1628] p-5">
        <div className="flex items-center gap-2 text-base font-semibold text-white">
          <Brain className="h-4 w-4 text-cyan-400" />
          Pending AI Damage Assessment Reviews ({pendingAssessments.length})
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Review, approve, or correct Vision AI assessments on each incident&apos;s report page.
        </p>

        {pendingAssessments.length === 0 ? (
          <p className="mt-3 text-xs text-slate-400">
            No AI assessments pending administrator review.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pendingAssessments.map((a) => {
              const rep = Array.isArray(a.disaster_reports)
                ? a.disaster_reports[0]
                : a.disaster_reports;
              return (
                <Link
                  key={a.id}
                  href={`/reports/${a.report_id}`}
                  className="block rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs transition hover:border-purple-500/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-cyan-300">
                      {rep?.report_code ?? "Report"}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${severityBadgeClass(
                        a.estimated_severity
                      )}`}
                    >
                      {formatLabel(a.estimated_severity)}
                    </span>
                  </div>
                  <div className="mt-1.5 font-semibold text-white truncate">
                    {rep?.title ?? a.report_id}
                  </div>
                  <div className="mt-1 text-slate-400">
                    {formatLabel(a.visible_damage_category)} · {a.model_version} (
                    {Math.round(Number(a.confidence_score) * 100)}%)
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Pending Evidence Verification */}
      <section className="mt-8 rounded-2xl border border-slate-800 bg-[#0d1628] p-5">
        <div className="flex items-center gap-2 text-base font-semibold text-white">
          <FileCheck2 className="h-4 w-4 text-emerald-400" />
          Pending Recovery Evidence Verification ({pendingEvidence.length})
        </div>

        {pendingEvidence.length === 0 ? (
          <p className="mt-3 text-xs text-slate-400">
            No pending recovery evidence awaiting verification.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pendingEvidence.map((item) => {
              const signedUrl = signedEvidenceUrls[item.storage_path];
              const taskRef = Array.isArray(item.recovery_tasks)
                ? item.recovery_tasks[0]
                : item.recovery_tasks;
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white truncate">
                      {item.file_name}
                    </span>
                    {taskRef && (
                      <Link
                        href={`/tasks/${item.task_id}`}
                        className="font-mono text-[11px] text-cyan-300 hover:underline"
                      >
                        {taskRef.task_code}
                      </Link>
                    )}
                  </div>
                  {signedUrl && item.mime_type.startsWith("image/") && (
                    <a href={signedUrl} target="_blank" rel="noopener noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={signedUrl}
                        alt={item.file_name}
                        className="h-36 w-full rounded-lg object-cover"
                      />
                    </a>
                  )}
                  {signedUrl && !item.mime_type.startsWith("image/") && (
                    <a
                      href={signedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-cyan-400 hover:underline"
                    >
                      Inspect Signed Document
                    </a>
                  )}
                  {item.notes && <p className="text-slate-400">{item.notes}</p>}
                  <EvidenceReviewButtons
                    evidenceId={item.id}
                    taskId={item.task_id}
                    currentTaskStatus={taskRef?.status}
                    currentStatus={item.verification_status}
                    reviewerId={auth.userId}
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Role & Access Management */}
      <section className="mt-8 rounded-2xl border border-slate-800 bg-[#0d1628] p-5">
        <div className="flex items-center gap-2 text-base font-semibold text-white">
          <Users className="h-4 w-4 text-purple-400" />
          User Accounts &amp; Role Access Control ({profiles.length})
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Promote registered citizens to Field Agents or Administrators, or deactivate compromised
          accounts.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left">
            <thead className="text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="pb-3 pr-4">User</th>
                <th className="pb-3 pr-4">Current Role</th>
                <th className="pb-3 pr-4">Assign Role</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {profiles.map((u) => (
                <AdminUserRoleRow
                  key={u.id}
                  user={u}
                  currentAdminId={auth.userId}
                />
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Immutable Audit Logs */}
      <section className="mt-8 rounded-2xl border border-slate-800 bg-[#0d1628] p-5">
        <div className="flex items-center gap-2 text-base font-semibold text-white">
          <Activity className="h-4 w-4 text-cyan-400" />
          Database Audit Logs (Latest 30)
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Automatically recorded by PostgreSQL triggers across operational tables. Readable only
          by administrators.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="pb-2 pr-4">Timestamp</th>
                <th className="pb-2 pr-4">Actor Role</th>
                <th className="pb-2 pr-4">Action</th>
                <th className="pb-2 pr-4">Entity</th>
                <th className="pb-2">Entity ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2 pr-4 text-slate-400 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td className="py-2 pr-4 uppercase text-slate-300">
                    {log.actor_role ?? "system"}
                  </td>
                  <td className="py-2 pr-4 font-mono text-cyan-300">
                    {log.action}
                  </td>
                  <td className="py-2 pr-4 text-slate-200">{log.entity_type}</td>
                  <td className="py-2 font-mono text-[11px] text-slate-400">
                    {log.entity_id}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
