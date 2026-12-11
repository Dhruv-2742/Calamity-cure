"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { EvidenceVerificationStatus, TaskStatus } from "@/types/database";

export function EvidenceReviewButtons({
  evidenceId,
  taskId,
  currentTaskStatus,
  currentStatus,
  reviewerId,
}: {
  evidenceId: string;
  taskId: string;
  currentTaskStatus?: TaskStatus;
  currentStatus: EvidenceVerificationStatus;
  reviewerId: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [rejectNote, setRejectNote] = useState("");

  async function handleReview(status: "approved" | "rejected") {
    setBusy(true);
    const supabase = createClient();
    const now = new Date().toISOString();

    const { error: evErr } = await supabase
      .from("recovery_evidence")
      .update({
        verification_status: status,
        verified_by: reviewerId,
        verified_at: now,
      })
      .eq("id", evidenceId);

    if (!evErr) {
      const nextTaskStatus: TaskStatus =
        status === "approved" ? "completed" : "in_progress";

      await supabase
        .from("recovery_tasks")
        .update({
          status: nextTaskStatus,
          completed_at: status === "approved" ? now : null,
        })
        .eq("id", taskId);

      await supabase.from("task_updates").insert({
        task_id: taskId,
        author_id: reviewerId,
        previous_status: currentTaskStatus ?? "verification_needed",
        new_status: nextTaskStatus,
        progress_percent: status === "approved" ? 100 : 60,
        note:
          status === "approved"
            ? "Administrator verified completion evidence and marked task Completed."
            : `Administrator rejected completion evidence; returned to In Progress.${
                rejectNote.trim() ? ` Reason: ${rejectNote.trim()}` : ""
              }`,
      });
    }

    setBusy(false);
    setRejectNote("");
    router.refresh();
  }

  return (
    <div className="space-y-2 pt-1">
      <input
        type="text"
        value={rejectNote}
        onChange={(e) => setRejectNote(e.target.value)}
        placeholder="Optional verification / rejection note"
        className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-[11px] text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
      />
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy || currentStatus === "approved"}
          onClick={() => handleReview("approved")}
          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-40"
        >
          <Check className="h-3.5 w-3.5" />
          Approve &amp; Complete
        </button>
        <button
          type="button"
          disabled={busy || currentStatus === "rejected"}
          onClick={() => handleReview("rejected")}
          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-rose-500/20 border border-rose-500/40 px-2.5 py-1.5 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-40"
        >
          <X className="h-3.5 w-3.5" />
          Reject
        </button>
      </div>
    </div>
  );
}
