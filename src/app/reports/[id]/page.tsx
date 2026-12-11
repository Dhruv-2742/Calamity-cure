import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Brain,
  Camera,
  ClipboardList,
  Gauge,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { AdminAssessmentReview } from "@/components/AdminAssessmentReview";
import { AdminPriorityOverride } from "@/components/AdminPriorityOverride";
import { AppShell } from "@/components/AppShell";
import { ReportDetailActions } from "@/components/ReportDetailActions";
import { isAiVisionConfigured } from "@/lib/ai-vision";
import { requireAuth } from "@/lib/auth";
import {
  formatLabel,
  priorityBadgeClass,
  priorityTierLabel,
  severityBadgeClass,
  statusBadgeClass,
} from "@/lib/constants";
import { createSignedAssetUrls } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

export default async function ReportDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aiStatus?: string; aiError?: string }>;
}) {
  const auth = await requireAuth();
  const { id } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const aiConfigured = isAiVisionConfigured();

  const { data: report, error } = await supabase
    .from("disaster_reports")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !report) {
    notFound();
  }

  const [imagesRes, assessmentsRes, priorityRes, tasksRes, reporterRes, agentsRes] =
    await Promise.all([
      supabase
        .from("report_images")
        .select("*")
        .eq("report_id", report.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("ai_assessments")
        .select("*")
        .eq("report_id", report.id)
        .order("created_at", { ascending: false })
        .limit(1),
      supabase
        .from("priority_scores")
        .select("*")
        .eq("report_id", report.id)
        .maybeSingle(),
      supabase
        .from("recovery_tasks")
        .select("*")
        .eq("report_id", report.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("profiles")
        .select("id, full_name, email, phone")
        .eq("id", report.reporter_id)
        .maybeSingle(),
      auth.profile.role === "admin"
        ? supabase
            .from("profiles")
            .select("id, full_name, email")
            .in("role", ["agent", "admin"])
            .eq("is_active", true)
            .order("full_name", { ascending: true })
        : Promise.resolve({ data: [] }),
    ]);

  const images = imagesRes.data ?? [];
  const signedUrls = await createSignedAssetUrls(
    "damage-photos",
    images.map((img) => img.storage_path),
    300
  );

  const latestAssessment = assessmentsRes.data?.[0] ?? null;
  const priorityScore = priorityRes.data ?? null;
  const tasks = tasksRes.data ?? [];
  const reporter = reporterRes.data ?? null;
  const agents = agentsRes.data ?? [];

  const safetyConcerns = latestAssessment
    ? latestAssessment.safety_concerns.length > 0
      ? latestAssessment.safety_concerns
      : latestAssessment.detected_hazards
    : [];
  const inspectionActions = latestAssessment
    ? latestAssessment.recommended_inspection_actions.length > 0
      ? latestAssessment.recommended_inspection_actions
      : latestAssessment.recommended_actions
    : [];

  return (
    <AppShell auth={auth} activePath="/reports">
      <div className="mb-4 flex items-center justify-between">
        <Link
          href="/reports"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Disaster Reports
        </Link>
        <span className="font-mono text-xs text-cyan-300">
          {report.report_code}
        </span>
      </div>

      {query.aiStatus === "integration_required" && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
          <span>
            <strong>AI Integration Required:</strong> Report and photographs were saved, but no
            server-side AI API key (<code>GEMINI_API_KEY</code> or <code>OPENAI_API_KEY</code>)
            is configured. No synthetic assessment was created.
          </span>
        </div>
      )}

      {query.aiError && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
          <span>Vision AI analysis error: {query.aiError}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-[#0d1628] p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold text-white">{report.title}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                    {report.location_name}
                  </span>
                  {report.latitude !== null && report.longitude !== null && (
                    <span className="font-mono">
                      ({report.latitude}, {report.longitude})
                    </span>
                  )}
                  <span>Type: {formatLabel(report.disaster_type)}</span>
                  <span>Affected: {report.affected_people}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${severityBadgeClass(
                    report.severity
                  )}`}
                >
                  {formatLabel(report.severity)}
                </span>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${statusBadgeClass(
                    report.status
                  )}`}
                >
                  {formatLabel(report.status)}
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-3 text-sm text-slate-200">
              <p className="leading-relaxed whitespace-pre-wrap">
                {report.description}
              </p>
              {report.infrastructure_impact && (
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs">
                  <span className="font-semibold text-slate-300">
                    Infrastructure Impact:{" "}
                  </span>
                  <span className="text-slate-400">
                    {report.infrastructure_impact}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-5 grid gap-3 border-t border-slate-800 pt-4 text-xs text-slate-400 sm:grid-cols-2">
              <div>
                <span className="text-slate-500">Reporter:</span>{" "}
                <span className="text-slate-200">
                  {reporter?.full_name || reporter?.email || report.reporter_id}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Reported At:</span>{" "}
                <span className="text-slate-200">
                  {new Date(report.reported_at).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Vision AI Damage Assessment */}
          <div className="rounded-2xl border border-slate-800 bg-[#0d1628] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-base font-semibold text-white">
                <Brain className="h-4 w-4 text-cyan-400" />
                Vision AI Damage Assessment
              </div>
              {latestAssessment && (
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${severityBadgeClass(
                      latestAssessment.estimated_severity
                    )}`}
                  >
                    Severity: {formatLabel(latestAssessment.estimated_severity)}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      latestAssessment.review_status === "approved"
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : latestAssessment.review_status === "corrected"
                        ? "border-purple-500/40 bg-purple-500/15 text-purple-300"
                        : "border-amber-500/40 bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {formatLabel(latestAssessment.review_status)}
                  </span>
                </div>
              )}
            </div>

            {latestAssessment ? (
              <div className="mt-4 space-y-4 text-xs">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                    <div className="text-slate-400">Visible Damage Category</div>
                    <div className="mt-1 font-semibold text-white">
                      {formatLabel(latestAssessment.visible_damage_category)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                    <div className="text-slate-400">Estimated Severity</div>
                    <div className="mt-1 font-semibold text-white">
                      {formatLabel(latestAssessment.estimated_severity)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                    <div className="text-slate-400">Model &amp; Confidence</div>
                    <div className="mt-1 font-semibold text-cyan-300">
                      {latestAssessment.model_version} ·{" "}
                      {Math.round(Number(latestAssessment.confidence_score) * 100)}%
                    </div>
                  </div>
                </div>

                <div>
                  <div className="font-semibold text-slate-200 mb-1">
                    Assessment Summary
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {latestAssessment.summary}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
                    <div className="font-semibold text-rose-300">
                      Safety Concerns
                    </div>
                    {safetyConcerns.length === 0 ? (
                      <p className="mt-1 text-slate-500">None reported.</p>
                    ) : (
                      <ul className="mt-1.5 list-disc pl-4 text-slate-300 space-y-1">
                        {safetyConcerns.map((concern) => (
                          <li key={concern}>{concern}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
                    <div className="font-semibold text-emerald-300">
                      Recommended Inspection Actions
                    </div>
                    {inspectionActions.length === 0 ? (
                      <p className="mt-1 text-slate-500">None reported.</p>
                    ) : (
                      <ul className="mt-1.5 list-disc pl-4 text-slate-300 space-y-1">
                        {inspectionActions.map((act) => (
                          <li key={act}>{act}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {latestAssessment.review_notes && (
                  <div className="rounded-lg border border-purple-500/30 bg-purple-950/20 p-3 text-purple-200">
                    <span className="font-semibold">Administrator Review Note: </span>
                    {latestAssessment.review_notes}
                  </div>
                )}

                {auth.profile.role === "admin" && (
                  <AdminAssessmentReview assessment={latestAssessment} />
                )}
              </div>
            ) : !aiConfigured ? (
              <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200 space-y-1.5">
                <div className="font-semibold text-amber-100">
                  AI Integration Required
                </div>
                <p>
                  No vision-capable AI API key is configured on the server. Add{" "}
                  <code>GEMINI_API_KEY</code> or <code>OPENAI_API_KEY</code> to{" "}
                  <code>.env.local</code> (server-only, never <code>NEXT_PUBLIC_</code>) and
                  restart the server to enable automated photographic damage assessment.
                </p>
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-400">
                {images.length === 0
                  ? "Attach at least one damage photograph to run Vision AI assessment."
                  : "No AI assessment recorded yet. Use 'Run Vision AI Assessment' in the actions panel."}
              </p>
            )}
          </div>

          {/* Priority Score */}
          <div className="rounded-2xl border border-slate-800 bg-[#0d1628] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Gauge className="h-4 w-4 text-orange-400" />
                Recovery Priority Score (35 / 30 / 20 / 15)
              </div>
              <div className="flex items-center gap-2">
                {priorityScore?.is_overridden && (
                  <span className="rounded-full border border-purple-500/40 bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-purple-300">
                    Admin Overridden
                  </span>
                )}
                {priorityScore && (
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${priorityBadgeClass(
                      priorityScore.priority_tier
                    )}`}
                  >
                    {priorityTierLabel(priorityScore.priority_tier)} ·{" "}
                    {priorityScore.composite_score}/100
                  </span>
                )}
              </div>
            </div>

            {priorityScore ? (
              <div className="mt-4 space-y-3">
                <div className="text-3xl font-bold text-white">
                  {priorityScore.composite_score}
                  <span className="text-sm font-normal text-slate-400">
                    {" "}
                    / 100 ({priorityTierLabel(priorityScore.priority_tier)})
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4">
                  <div className="rounded-lg bg-slate-950/70 p-2.5">
                    <div className="text-slate-400">Damage Severity (35%)</div>
                    <div className="mt-0.5 font-semibold text-white">
                      {priorityScore.damage_severity_score}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-950/70 p-2.5">
                    <div className="text-slate-400">Safety Urgency (30%)</div>
                    <div className="mt-0.5 font-semibold text-white">
                      {priorityScore.safety_urgency_score}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-950/70 p-2.5">
                    <div className="text-slate-400">Infrastructure (20%)</div>
                    <div className="mt-0.5 font-semibold text-white">
                      {priorityScore.infrastructure_importance_score}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-950/70 p-2.5">
                    <div className="text-slate-400">Affected Pop. (15%)</div>
                    <div className="mt-0.5 font-semibold text-white">
                      {priorityScore.affected_population_score}
                    </div>
                  </div>
                </div>
                {priorityScore.is_overridden && priorityScore.override_reason && (
                  <div className="rounded-lg border border-purple-500/30 bg-purple-950/20 p-3 text-xs text-purple-200">
                    <span className="font-semibold">Override Reason: </span>
                    {priorityScore.override_reason}
                  </div>
                )}
                {priorityScore.rationale && (
                  <p className="text-xs text-slate-400">
                    {priorityScore.rationale}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-400">
                Priority score has not been calculated yet.
              </p>
            )}

            {auth.profile.role === "admin" && (
              <AdminPriorityOverride
                reportId={report.id}
                priorityScore={priorityScore}
              />
            )}
          </div>

          {/* Private Damage Photographs */}
          <div className="rounded-2xl border border-slate-800 bg-[#0d1628] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-base font-semibold text-white">
                <Camera className="h-4 w-4 text-cyan-400" />
                Private Damage Photographs ({images.length})
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Signed Private Storage URLs (5m TTL)
              </span>
            </div>

            {images.length === 0 ? (
              <p className="mt-4 text-xs text-slate-400">
                No damage photographs uploaded for this incident.
              </p>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {images.map((img) => {
                  const signedUrl = signedUrls[img.storage_path];
                  return (
                    <div
                      key={img.id}
                      className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/70"
                    >
                      {signedUrl ? (
                        <a
                          href={signedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={signedUrl}
                            alt={img.caption || img.file_name}
                            className="h-48 w-full object-cover"
                          />
                        </a>
                      ) : (
                        <div className="flex h-48 items-center justify-center text-xs text-slate-500">
                          Signed preview unavailable
                        </div>
                      )}
                      <div className="p-3 text-xs">
                        <div className="font-medium text-slate-200 truncate">
                          {img.file_name}
                        </div>
                        {img.caption && (
                          <p className="mt-0.5 text-slate-400">{img.caption}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Linked Recovery Tasks */}
          <div className="rounded-2xl border border-slate-800 bg-[#0d1628] p-6">
            <div className="flex items-center gap-2 text-base font-semibold text-white">
              <ClipboardList className="h-4 w-4 text-emerald-400" />
              Recovery Tasks ({tasks.length})
            </div>
            {tasks.length === 0 ? (
              <p className="mt-4 text-xs text-slate-400">
                No recovery tasks dispatched for this report yet.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {tasks.map((task) => (
                  <Link
                    key={task.id}
                    href={`/tasks/${task.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 transition hover:border-cyan-500/40"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-cyan-300">
                          {task.task_code}
                        </span>
                        <span className="text-sm font-medium text-white">
                          {task.title}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        {formatLabel(task.category)} · Priority:{" "}
                        {formatLabel(task.priority)}
                      </div>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(
                        task.status
                      )}`}
                    >
                      {formatLabel(task.status)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <ReportDetailActions
            report={report}
            imageCount={images.length}
            aiConfigured={aiConfigured}
            currentUserId={auth.userId}
            currentUserRole={auth.profile.role}
            agents={agents}
          />
        </div>
      </div>
    </AppShell>
  );
}
