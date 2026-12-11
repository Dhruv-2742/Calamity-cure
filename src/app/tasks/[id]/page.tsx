import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  FileCheck2,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EvidenceReviewButtons } from "@/components/EvidenceReviewButtons";
import { TaskDetailActions } from "@/components/TaskDetailActions";
import { requireAuth } from "@/lib/auth";
import {
  formatLabel,
  severityBadgeClass,
  statusBadgeClass,
} from "@/lib/constants";
import { createSignedAssetUrls } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const auth = await requireAuth();
  const { id } = await params;
  const supabase = await createClient();

  const { data: task, error } = await supabase
    .from("recovery_tasks")
    .select(
      "*, disaster_reports(id, report_code, title, location_name, severity)"
    )
    .eq("id", id)
    .single();

  if (error || !task) {
    notFound();
  }

  const [updatesRes, evidenceRes, agentsRes] = await Promise.all([
    supabase
      .from("task_updates")
      .select("*, profiles!task_updates_author_id_fkey(full_name, email, role)")
      .eq("task_id", task.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("recovery_evidence")
      .select("*")
      .eq("task_id", task.id)
      .order("created_at", { ascending: false }),
    auth.profile.role === "admin"
      ? supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("role", ["agent", "admin"])
          .eq("is_active", true)
          .order("full_name", { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);

  const updates = updatesRes.data ?? [];
  const evidence = evidenceRes.data ?? [];
  const signedUrls = await createSignedAssetUrls(
    "recovery-evidence",
    evidence.map((ev) => ev.storage_path),
    300
  );

  const report = Array.isArray(task.disaster_reports)
    ? task.disaster_reports[0]
    : task.disaster_reports;

  return (
    <AppShell auth={auth} activePath="/tasks">
      <div className="mb-4 flex items-center justify-between">
        <Link
          href="/tasks"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Recovery Tasks
        </Link>
        <span className="font-mono text-xs text-cyan-300">{task.task_code}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-[#0d1628] p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold text-white">{task.title}</h1>
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-400">
                  <span>Category: {formatLabel(task.category)}</span>
                  {report && (
                    <Link
                      href={`/reports/${report.id}`}
                      className="text-cyan-400 hover:underline"
                    >
                      Report {report.report_code}: {report.title}
                    </Link>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${severityBadgeClass(
                    task.priority
                  )}`}
                >
                  {formatLabel(task.priority)}
                </span>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${statusBadgeClass(
                    task.status
                  )}`}
                >
                  {formatLabel(task.status)}
                </span>
              </div>
            </div>

            <p className="mt-4 text-sm text-slate-200 whitespace-pre-wrap">
              {task.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-800 pt-3 text-[11px] text-slate-400">
              <span>Created: {new Date(task.created_at).toLocaleString()}</span>
              {task.accepted_at && (
                <span className="text-teal-300">
                  Accepted: {new Date(task.accepted_at).toLocaleString()}
                </span>
              )}
              {task.completed_at && (
                <span className="text-emerald-300">
                  Verified &amp; Completed:{" "}
                  {new Date(task.completed_at).toLocaleString()}
                </span>
              )}
            </div>
          </div>

          {/* Task Updates Timeline */}
          <div className="rounded-2xl border border-slate-800 bg-[#0d1628] p-6">
            <div className="flex items-center gap-2 text-base font-semibold text-white">
              <Clock className="h-4 w-4 text-cyan-400" />
              Field Progress Timeline ({updates.length})
            </div>

            {updates.length === 0 ? (
              <p className="mt-4 text-xs text-slate-400">
                No field updates logged yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {updates.map((upd) => {
                  const author = Array.isArray(upd.profiles)
                    ? upd.profiles[0]
                    : upd.profiles;
                  return (
                    <div
                      key={upd.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-white">
                          {author?.full_name || author?.email || "Staff"}
                        </span>
                        <div className="flex items-center gap-2 text-slate-400">
                          {upd.new_status && (
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusBadgeClass(
                                upd.new_status
                              )}`}
                            >
                              {formatLabel(upd.new_status)}
                            </span>
                          )}
                          <span className="font-mono text-cyan-300">
                            {upd.progress_percent}%
                          </span>
                          <span>{new Date(upd.created_at).toLocaleString()}</span>
                        </div>
                      </div>
                      <p className="mt-2 text-slate-300 leading-relaxed">
                        {upd.note}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recovery Evidence */}
          <div className="rounded-2xl border border-slate-800 bg-[#0d1628] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-base font-semibold text-white">
                <FileCheck2 className="h-4 w-4 text-emerald-400" />
                Private Recovery Evidence ({evidence.length})
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Signed Private URLs
              </span>
            </div>

            {evidence.length === 0 ? (
              <p className="mt-4 text-xs text-slate-400">
                No recovery evidence uploaded yet.
              </p>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {evidence.map((item) => {
                  const signedUrl = signedUrls[item.storage_path];
                  const isImage = item.mime_type.startsWith("image/");
                  return (
                    <div
                      key={item.id}
                      className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/70 p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-white">
                          {item.file_name}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusBadgeClass(
                            item.verification_status
                          )}`}
                        >
                          {formatLabel(item.verification_status)}
                        </span>
                      </div>

                      {signedUrl && isImage && (
                        <a
                          href={signedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block overflow-hidden rounded-lg"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={signedUrl}
                            alt={item.file_name}
                            className="h-40 w-full object-cover"
                          />
                        </a>
                      )}

                      {signedUrl && !isImage && (
                        <a
                          href={signedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20"
                        >
                          Open Signed Document
                        </a>
                      )}

                      {item.notes && (
                        <p className="text-xs text-slate-400">{item.notes}</p>
                      )}

                      {auth.profile.role === "admin" && (
                        <EvidenceReviewButtons
                          evidenceId={item.id}
                          taskId={task.id}
                          currentTaskStatus={task.status}
                          currentStatus={item.verification_status}
                          reviewerId={auth.userId}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div>
          <TaskDetailActions
            task={task}
            currentUserId={auth.userId}
            currentUserRole={auth.profile.role}
            agents={agentsRes.data ?? []}
          />
        </div>
      </div>
    </AppShell>
  );
}
