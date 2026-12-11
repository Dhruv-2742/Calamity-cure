"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, CheckCircle2, Edit3, ShieldCheck } from "lucide-react";
import { SEVERITY_LEVELS } from "@/lib/constants";
import type { SeverityLevel, Tables } from "@/types/database";

export function AdminAssessmentReview({
  assessment,
}: {
  assessment: Tables<"ai_assessments">;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [visibleCategory, setVisibleCategory] = useState(
    assessment.visible_damage_category
  );
  const [severity, setSeverity] = useState<SeverityLevel>(
    assessment.estimated_severity
  );
  const [summary, setSummary] = useState(assessment.summary);
  const [safetyText, setSafetyText] = useState(
    (assessment.safety_concerns.length > 0
      ? assessment.safety_concerns
      : assessment.detected_hazards
    ).join("\n")
  );
  const [actionsText, setActionsText] = useState(
    (assessment.recommended_inspection_actions.length > 0
      ? assessment.recommended_inspection_actions
      : assessment.recommended_actions
    ).join("\n")
  );
  const [reviewNotes, setReviewNotes] = useState(assessment.review_notes ?? "");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  async function submitReview(action: "approve" | "correct") {
    setBusy(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/assessments/${assessment.id}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          visibleDamageCategory: visibleCategory,
          estimatedSeverity: severity,
          summary,
          safetyConcerns: safetyText
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
          recommendedInspectionActions: actionsText
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
          reviewNotes,
        }),
      });

      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: payload.error ?? "Failed to save assessment review.",
        });
        return;
      }

      setEditing(false);
      setFeedback({
        type: "success",
        text:
          action === "approve"
            ? "AI assessment approved and recorded in audit logs."
            : "AI assessment corrected and priority score synchronized.",
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-5 rounded-xl border border-purple-500/30 bg-purple-950/15 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
          <ShieldCheck className="h-4 w-4" />
          Administrator Assessment Review
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => submitReview("approve")}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" />
            Approve
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg bg-purple-500/20 border border-purple-500/40 px-2.5 py-1 text-[11px] font-semibold text-purple-200 hover:bg-purple-500/30 disabled:opacity-50"
          >
            <Edit3 className="h-3.5 w-3.5" />
            {editing ? "Close Editor" : "Correct Assessment"}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-lg border p-2.5 text-xs ${
            feedback.type === "error"
              ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
              : "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {editing && (
        <div className="space-y-3 pt-1 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-slate-300 font-medium">
                Visible Damage Category
              </label>
              <input
                type="text"
                value={visibleCategory}
                onChange={(e) => setVisibleCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-medium">
                Estimated Severity
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
              >
                {SEVERITY_LEVELS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium">
              Technical Summary
            </label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-slate-300 font-medium">
                Safety Concerns (one per line)
              </label>
              <textarea
                rows={3}
                value={safetyText}
                onChange={(e) => setSafetyText(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-medium">
                Recommended Inspection Actions (one per line)
              </label>
              <textarea
                rows={3}
                value={actionsText}
                onChange={(e) => setActionsText(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium">
              Administrator Review Notes
            </label>
            <input
              type="text"
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Reason for correction or verification notes..."
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => submitReview("correct")}
            className="rounded-lg bg-purple-500 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-400 disabled:opacity-50"
          >
            {busy ? "Saving Correction..." : "Save Corrected Assessment"}
          </button>
        </div>
      )}
    </div>
  );
}
