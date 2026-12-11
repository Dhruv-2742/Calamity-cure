"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, RotateCcw, Sliders } from "lucide-react";
import { computeCompositeFromComponents } from "@/lib/priority";
import { priorityTierLabel } from "@/lib/constants";
import type { Tables } from "@/types/database";

export function AdminPriorityOverride({
  reportId,
  priorityScore,
}: {
  reportId: string;
  priorityScore: Tables<"priority_scores"> | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [damageScore, setDamageScore] = useState(
    String(priorityScore?.damage_severity_score ?? 50)
  );
  const [safetyScore, setSafetyScore] = useState(
    String(priorityScore?.safety_urgency_score ?? 50)
  );
  const [infraScore, setInfraScore] = useState(
    String(priorityScore?.infrastructure_importance_score ?? 50)
  );
  const [popScore, setPopScore] = useState(
    String(priorityScore?.affected_population_score ?? 50)
  );
  const [manualComposite, setManualComposite] = useState("");
  const [reason, setReason] = useState(priorityScore?.override_reason ?? "");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const preview = computeCompositeFromComponents({
    damage_severity_score: Number(damageScore) || 0,
    safety_urgency_score: Number(safetyScore) || 0,
    infrastructure_importance_score: Number(infraScore) || 0,
    affected_population_score: Number(popScore) || 0,
  });

  async function handleOverride(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);

    const res = await fetch(`/api/priority/${reportId}/override`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "override",
        damageSeverityScore: Number(damageScore),
        safetyUrgencyScore: Number(safetyScore),
        infrastructureImportanceScore: Number(infraScore),
        affectedPopulationScore: Number(popScore),
        manualCompositeScore: manualComposite.trim()
          ? Number(manualComposite)
          : null,
        overrideReason: reason,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);

    if (!res.ok) {
      setFeedback({
        type: "error",
        text: data.error ?? "Failed to override priority score.",
      });
      return;
    }

    setOpen(false);
    setFeedback({
      type: "success",
      text: "Priority score overridden and recorded in audit logs.",
    });
    router.refresh();
  }

  async function handleRecalculate() {
    setBusy(true);
    setFeedback(null);

    const res = await fetch(`/api/priority/${reportId}/override`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "recalculate" }),
    });

    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);

    if (!res.ok) {
      setFeedback({
        type: "error",
        text: data.error ?? "Failed to recalculate priority score.",
      });
      return;
    }

    setOpen(false);
    setFeedback({
      type: "success",
      text: "Priority score recalculated from weighted formula (override cleared).",
    });
    router.refresh();
  }

  return (
    <div className="mt-4 rounded-xl border border-purple-500/30 bg-purple-950/15 p-3.5 text-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-purple-300">
          <Sliders className="h-3.5 w-3.5" />
          Administrator Priority Control
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleRecalculate}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
          >
            <RotateCcw className="h-3 w-3" />
            Recalculate
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => setOpen((v) => !v)}
            className="rounded-lg border border-purple-500/40 bg-purple-500/20 px-2.5 py-1 text-[11px] font-semibold text-purple-200 hover:bg-purple-500/30 disabled:opacity-50"
          >
            {open ? "Close Override" : "Override Score"}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-lg border p-2.5 ${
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

      {open && (
        <form onSubmit={handleOverride} className="space-y-3 pt-1">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="block text-slate-300">
                Damage Severity (35%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                required
                value={damageScore}
                onChange={(e) => setDamageScore(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300">
                Safety Urgency (30%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                required
                value={safetyScore}
                onChange={(e) => setSafetyScore(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300">
                Infrastructure Importance (20%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                required
                value={infraScore}
                onChange={(e) => setInfraScore(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-300">
                Affected Population (15%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                required
                value={popScore}
                onChange={(e) => setPopScore(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-white"
              />
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 items-end">
            <div>
              <label className="block text-slate-300">
                Direct Final Score Override (Optional 0–100)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={manualComposite}
                onChange={(e) => setManualComposite(e.target.value)}
                placeholder={`Weighted: ${preview.composite_score}`}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-white placeholder-slate-500"
              />
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-slate-300">
              Preview:{" "}
              <strong className="text-white">
                {manualComposite.trim()
                  ? Number(manualComposite)
                  : preview.composite_score}
              </strong>{" "}
              ({priorityTierLabel(preview.priority_tier)})
            </div>
          </div>

          <div>
            <label className="block text-slate-300">
              Mandatory Override Reason *
            </label>
            <textarea
              required
              minLength={5}
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why the calculated priority score is being overridden..."
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-1.5 text-white placeholder-slate-500"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-purple-500 px-4 py-2 font-semibold text-white hover:bg-purple-400 disabled:opacity-50"
          >
            {busy ? "Saving Override..." : "Save Priority Override"}
          </button>
        </form>
      )}
    </div>
  );
}
