"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  MessageSquarePlus,
  UserPlus,
} from "lucide-react";
import { TASK_STATUSES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import type { TaskStatus, UserRole } from "@/types/database";

interface AgentOption {
  id: string;
  full_name: string;
  email: string;
}

interface TaskDetailActionsProps {
  task: {
    id: string;
    report_id: string;
    status: TaskStatus;
    assigned_to: string | null;
  };
  currentUserId: string;
  currentUserRole: UserRole;
  agents: AgentOption[];
}

export function TaskDetailActions({
  task,
  currentUserId,
  currentUserRole,
  agents,
}: TaskDetailActionsProps) {
  const router = useRouter();
  const isAdmin = currentUserRole === "admin";
  const canOperate =
    isAdmin || (currentUserRole === "agent" && task.assigned_to === currentUserId);

  const allowedStatuses = isAdmin
    ? TASK_STATUSES
    : TASK_STATUSES.filter((s) =>
        ["accepted", "in_progress", "verification_needed"].includes(s.value)
      );

  const [newStatus, setNewStatus] = useState<TaskStatus>(
    !isAdmin && (task.status === "completed" || task.status === "cancelled")
      ? "in_progress"
      : task.status
  );
  const [progressPercent, setProgressPercent] = useState("50");
  const [note, setNote] = useState("");
  const [assignee, setAssignee] = useState(task.assigned_to ?? "");

  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [evidenceNotes, setEvidenceNotes] = useState("");
  const [requestVerification, setRequestVerification] = useState(true);

  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  if (!canOperate) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0d1628] p-4 text-xs text-slate-400">
        Read-only view. Only the assigned field agent or an administrator can accept this task,
        post progress updates, or upload completion photographs.
      </div>
    );
  }

  async function handleAcceptTask() {
    setBusy("accept");
    setFeedback(null);

    const supabase = createClient();
    const { error: taskErr } = await supabase
      .from("recovery_tasks")
      .update({
        status: "accepted",
        accepted_at: new Date().toISOString(),
        accepted_by: currentUserId,
      })
      .eq("id", task.id);

    if (taskErr) {
      setBusy(null);
      setFeedback({ type: "error", text: taskErr.message });
      return;
    }

    await supabase.from("task_updates").insert({
      task_id: task.id,
      author_id: currentUserId,
      previous_status: task.status,
      new_status: "accepted",
      progress_percent: 10,
      note: "Field agent accepted task assignment.",
    });

    setBusy(null);
    setNewStatus("in_progress");
    setFeedback({ type: "success", text: "Task accepted and logged in task history." });
    router.refresh();
  }

  async function handlePostUpdate(e: React.FormEvent) {
    e.preventDefault();
    setBusy("update");
    setFeedback(null);

    const supabase = createClient();
    const progress = Math.min(
      100,
      Math.max(0, Number.parseInt(progressPercent, 10) || 0)
    );

    const { error: taskErr } = await supabase
      .from("recovery_tasks")
      .update({
        status: newStatus,
        ...(isAdmin
          ? {
              completed_at:
                newStatus === "completed" ? new Date().toISOString() : null,
            }
          : {}),
      })
      .eq("id", task.id);

    if (taskErr) {
      setBusy(null);
      setFeedback({ type: "error", text: taskErr.message });
      return;
    }

    const { error: updateLogErr } = await supabase.from("task_updates").insert({
      task_id: task.id,
      author_id: currentUserId,
      previous_status: task.status,
      new_status: newStatus,
      progress_percent: progress,
      note: note.trim(),
    });

    setBusy(null);
    if (updateLogErr) {
      setFeedback({ type: "error", text: updateLogErr.message });
      return;
    }

    setNote("");
    setFeedback({ type: "success", text: "Task progress update recorded." });
    router.refresh();
  }

  async function handleUploadEvidence(e: React.FormEvent) {
    e.preventDefault();
    if (!evidenceFile) return;

    setBusy("evidence");
    setFeedback(null);

    const supabase = createClient();
    const cleanName = evidenceFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${task.id}/${currentUserId}/${crypto.randomUUID()}-${cleanName}`;

    const { error: uploadErr } = await supabase.storage
      .from("recovery-evidence")
      .upload(storagePath, evidenceFile, {
        contentType: evidenceFile.type,
        upsert: false,
      });

    if (uploadErr) {
      setBusy(null);
      setFeedback({ type: "error", text: uploadErr.message });
      return;
    }

    const { error: metaErr } = await supabase.from("recovery_evidence").insert({
      task_id: task.id,
      report_id: task.report_id,
      uploaded_by: currentUserId,
      storage_bucket: "recovery-evidence",
      storage_path: storagePath,
      file_name: evidenceFile.name,
      mime_type: evidenceFile.type,
      file_size_bytes: evidenceFile.size,
      notes: evidenceNotes.trim() || null,
    });

    if (metaErr) {
      setBusy(null);
      setFeedback({ type: "error", text: metaErr.message });
      return;
    }

    if (requestVerification && task.status !== "completed") {
      await supabase
        .from("recovery_tasks")
        .update({ status: "verification_needed" })
        .eq("id", task.id);

      await supabase.from("task_updates").insert({
        task_id: task.id,
        author_id: currentUserId,
        previous_status: task.status,
        new_status: "verification_needed",
        progress_percent: 95,
        note: `Uploaded completion evidence (${evidenceFile.name}) and requested administrator verification.${
          evidenceNotes.trim() ? ` Notes: ${evidenceNotes.trim()}` : ""
        }`,
      });
    } else {
      await supabase.from("task_updates").insert({
        task_id: task.id,
        author_id: currentUserId,
        previous_status: task.status,
        new_status: task.status,
        progress_percent: Number.parseInt(progressPercent, 10) || 75,
        note: `Uploaded private recovery evidence: ${evidenceFile.name}.`,
      });
    }

    setBusy(null);
    setEvidenceFile(null);
    setEvidenceNotes("");
    setFeedback({
      type: "success",
      text: requestVerification
        ? "Completion photograph uploaded and submitted for administrator verification."
        : "Private recovery evidence uploaded.",
    });
    router.refresh();
  }

  async function handleReassign(e: React.FormEvent) {
    e.preventDefault();
    setBusy("reassign");
    setFeedback(null);

    const supabase = createClient();
    const nextStatus: TaskStatus = assignee ? "assigned" : "pending";
    const { error } = await supabase
      .from("recovery_tasks")
      .update({
        assigned_to: assignee || null,
        status:
          task.status === "pending" || task.status === "assigned"
            ? nextStatus
            : task.status,
      })
      .eq("id", task.id);

    if (error) {
      setBusy(null);
      setFeedback({ type: "error", text: error.message });
      return;
    }

    await supabase.from("task_updates").insert({
      task_id: task.id,
      author_id: currentUserId,
      previous_status: task.status,
      new_status:
        task.status === "pending" || task.status === "assigned"
          ? nextStatus
          : task.status,
      progress_percent: 0,
      note: assignee
        ? "Administrator updated task agent assignment."
        : "Administrator cleared task assignment.",
    });

    setBusy(null);
    setFeedback({ type: "success", text: "Task assignee updated." });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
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

      {(task.status === "assigned" || task.status === "pending") &&
        (task.assigned_to === currentUserId || isAdmin) && (
          <div className="rounded-xl border border-teal-500/40 bg-teal-500/10 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-300">
              <ClipboardCheck className="h-4 w-4" />
              Agent Task Acceptance
            </div>
            <p className="text-xs text-slate-300">
              Confirm receipt of this field assignment to begin execution and notify command.
            </p>
            <button
              type="button"
              disabled={busy === "accept"}
              onClick={handleAcceptTask}
              className="w-full rounded-lg bg-teal-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-300 disabled:opacity-50"
            >
              {busy === "accept" ? "Accepting..." : "Accept Recovery Task"}
            </button>
          </div>
        )}

      {isAdmin && (
        <form
          onSubmit={handleReassign}
          className="rounded-xl border border-purple-500/30 bg-[#0d1628] p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
            <UserPlus className="h-4 w-4" />
            Admin: Assign Field Agent
          </div>
          <select
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white focus:border-purple-500 focus:outline-none"
          >
            <option value="">Unassigned</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.full_name || a.email}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={busy === "reassign"}
            className="w-full rounded-lg bg-purple-500 px-3 py-2 text-xs font-semibold text-white hover:bg-purple-400 disabled:opacity-50"
          >
            {busy === "reassign" ? "Saving..." : "Update Assignment"}
          </button>
        </form>
      )}

      <form
        onSubmit={handlePostUpdate}
        className="rounded-xl border border-slate-800 bg-[#0d1628] p-4 space-y-3"
      >
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
          <MessageSquarePlus className="h-4 w-4" />
          Log Field Progress Update
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] text-slate-400">New Status</label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as TaskStatus)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-2.5 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            >
              {allowedStatuses.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-400">Progress %</label>
            <input
              type="number"
              min={0}
              max={100}
              value={progressPercent}
              onChange={(e) => setProgressPercent(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-2.5 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>
        {!isAdmin && (
          <p className="text-[11px] text-slate-500">
            Tasks move to Completed only after an administrator verifies completion evidence.
          </p>
        )}
        <textarea
          required
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Field update summary, resources deployed, blockers..."
          className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy === "update"}
          className="w-full rounded-lg bg-cyan-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
        >
          {busy === "update" ? "Posting..." : "Post Task Update"}
        </button>
      </form>

      <form
        onSubmit={handleUploadEvidence}
        className="rounded-xl border border-slate-800 bg-[#0d1628] p-4 space-y-3"
      >
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
          <Camera className="h-4 w-4" />
          Upload Completion Photograph / Evidence
        </div>
        <p className="text-[11px] text-slate-400">
          Stored privately in `recovery-evidence` bucket (JPEG, PNG, WEBP, or PDF up to
          15MB).
        </p>
        <input
          type="file"
          required
          accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={(e) => setEvidenceFile(e.target.files?.[0] ?? null)}
          className="block w-full text-xs text-slate-300 file:mr-2 file:rounded file:border-0 file:bg-slate-800 file:px-2.5 file:py-1.5 file:text-xs file:text-white"
        />
        <textarea
          rows={2}
          value={evidenceNotes}
          onChange={(e) => setEvidenceNotes(e.target.value)}
          placeholder="Completion notes or inspection findings..."
          className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
        />
        <label className="flex items-center gap-2 text-[11px] text-slate-300">
          <input
            type="checkbox"
            checked={requestVerification}
            onChange={(e) => setRequestVerification(e.target.checked)}
            className="rounded border-slate-700 bg-slate-950"
          />
          <span>Mark task as Verification Needed for administrator review</span>
        </label>
        <button
          type="submit"
          disabled={busy === "evidence" || !evidenceFile}
          className="w-full rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
        >
          {busy === "evidence"
            ? "Uploading..."
            : requestVerification
            ? "Upload Photo & Request Verification"
            : "Upload Recovery Evidence"}
        </button>
      </form>
    </div>
  );
}
