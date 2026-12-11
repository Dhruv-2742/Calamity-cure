"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  ClipboardPlus,
  RefreshCw,
  Upload,
  UserPlus,
} from "lucide-react";
import {
  REPORT_STATUSES,
  SEVERITY_LEVELS,
  TASK_CATEGORIES,
} from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import type {
  ReportStatus,
  SeverityLevel,
  TaskCategory,
  UserRole,
} from "@/types/database";

interface AgentOption {
  id: string;
  full_name: string;
  email: string;
}

interface ReportDetailActionsProps {
  report: {
    id: string;
    severity: SeverityLevel;
    status: ReportStatus;
    assigned_agent_id: string | null;
    reporter_id: string;
  };
  imageCount: number;
  aiConfigured: boolean;
  currentUserId: string;
  currentUserRole: UserRole;
  agents: AgentOption[];
}

export function ReportDetailActions({
  report,
  imageCount,
  aiConfigured,
  currentUserId,
  currentUserRole,
  agents,
}: ReportDetailActionsProps) {
  const router = useRouter();
  const isAdmin = currentUserRole === "admin";
  const isStaff = currentUserRole === "admin" || currentUserRole === "agent";
  const isReporter = report.reporter_id === currentUserId;

  const [status, setStatus] = useState<ReportStatus>(report.status);
  const [assignedAgentId, setAssignedAgentId] = useState(
    report.assigned_agent_id ?? ""
  );
  const [extraPhoto, setExtraPhoto] = useState<File | null>(null);
  const [photoCaption, setPhotoCaption] = useState("");

  // New recovery task fields
  const [taskTitle, setTaskTitle] = useState("");
  const [taskCategory, setTaskCategory] =
    useState<TaskCategory>("damage_verification");
  const [taskPriority, setTaskPriority] = useState<SeverityLevel>(report.severity);
  const [taskAssignee, setTaskAssignee] = useState(
    report.assigned_agent_id ?? (currentUserRole === "agent" ? currentUserId : "")
  );
  const [taskDescription, setTaskDescription] = useState("");

  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  async function handleAssignAgent(e: React.FormEvent) {
    e.preventDefault();
    setBusy("assign");
    setFeedback(null);

    const supabase = createClient();
    const { error } = await supabase
      .from("disaster_reports")
      .update({
        assigned_agent_id: assignedAgentId || null,
        status: report.status === "submitted" && assignedAgentId ? "triaged" : report.status,
      })
      .eq("id", report.id);

    setBusy(null);
    if (error) {
      setFeedback({ type: "error", text: error.message });
      return;
    }
    setFeedback({ type: "success", text: "Agent assignment updated." });
    router.refresh();
  }

  async function handleStatusUpdate(e: React.FormEvent) {
    e.preventDefault();
    setBusy("status");
    setFeedback(null);

    const supabase = createClient();
    const { error } = await supabase
      .from("disaster_reports")
      .update({ status })
      .eq("id", report.id);

    setBusy(null);
    if (error) {
      setFeedback({ type: "error", text: error.message });
      return;
    }
    setFeedback({ type: "success", text: "Report status updated." });
    router.refresh();
  }

  async function handleRunVisionAssessment() {
    setBusy("assess");
    setFeedback(null);

    const res = await fetch("/api/assessments/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId: report.id }),
    });

    const payload = (await res.json().catch(() => ({}))) as {
      error?: string;
      code?: string;
    };

    setBusy(null);
    if (!res.ok) {
      setFeedback({
        type: "error",
        text: payload.error ?? "Vision AI assessment failed.",
      });
      return;
    }

    setFeedback({
      type: "success",
      text: "Vision AI assessment saved to ai_assessments.",
    });
    router.refresh();
  }

  async function handlePhotoUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!extraPhoto) return;

    setBusy("photo");
    setFeedback(null);
    const supabase = createClient();

    const cleanName = extraPhoto.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${report.id}/${currentUserId}/${crypto.randomUUID()}-${cleanName}`;

    const { error: uploadErr } = await supabase.storage
      .from("damage-photos")
      .upload(storagePath, extraPhoto, {
        contentType: extraPhoto.type,
        upsert: false,
      });

    if (uploadErr) {
      setBusy(null);
      setFeedback({ type: "error", text: uploadErr.message });
      return;
    }

    const { error: metaErr } = await supabase.from("report_images").insert({
      report_id: report.id,
      uploaded_by: currentUserId,
      storage_bucket: "damage-photos",
      storage_path: storagePath,
      file_name: extraPhoto.name,
      mime_type: extraPhoto.type,
      file_size_bytes: extraPhoto.size,
      caption: photoCaption.trim() || null,
    });

    setBusy(null);
    if (metaErr) {
      setFeedback({ type: "error", text: metaErr.message });
      return;
    }

    setExtraPhoto(null);
    setPhotoCaption("");
    setFeedback({ type: "success", text: "Private damage photograph uploaded." });
    router.refresh();
  }

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    setBusy("task");
    setFeedback(null);

    const supabase = createClient();
    const assignee = taskAssignee || null;
    const initialStatus = assignee ? "assigned" : "pending";
    const { data: createdTask, error } = await supabase
      .from("recovery_tasks")
      .insert({
        report_id: report.id,
        created_by: currentUserId,
        assigned_to: assignee,
        title: taskTitle.trim(),
        category: taskCategory,
        priority: taskPriority,
        status: initialStatus,
        description: taskDescription.trim(),
      })
      .select("id")
      .single();

    if (error) {
      setBusy(null);
      setFeedback({ type: "error", text: error.message });
      return;
    }

    if (createdTask) {
      await supabase.from("task_updates").insert({
        task_id: createdTask.id,
        author_id: currentUserId,
        previous_status: null,
        new_status: initialStatus,
        progress_percent: 0,
        note: assignee
          ? "Recovery task created and assigned to field agent."
          : "Recovery task created in pending queue.",
      });
    }

    setBusy(null);
    setTaskTitle("");
    setTaskDescription("");
    setFeedback({ type: "success", text: "Recovery task created and dispatched." });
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

      {isAdmin && (
        <form
          onSubmit={handleAssignAgent}
          className="rounded-xl border border-purple-500/30 bg-[#0d1628] p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
            <UserPlus className="h-4 w-4" />
            Admin: Assign Field Agent
          </div>
          <select
            value={assignedAgentId}
            onChange={(e) => setAssignedAgentId(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white focus:border-purple-500 focus:outline-none"
          >
            <option value="">Unassigned</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.full_name || a.email} ({a.email})
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={busy === "assign"}
            className="w-full rounded-lg bg-purple-500 px-3 py-2 text-xs font-semibold text-white hover:bg-purple-400 disabled:opacity-50"
          >
            {busy === "assign" ? "Saving..." : "Update Agent Assignment"}
          </button>
        </form>
      )}

      {isStaff && (
        <form
          onSubmit={handleStatusUpdate}
          className="rounded-xl border border-slate-800 bg-[#0d1628] p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
            <RefreshCw className="h-4 w-4" />
            Update Incident Status
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ReportStatus)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
          >
            {REPORT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={busy === "status"}
            className="w-full rounded-lg bg-cyan-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
          >
            {busy === "status" ? "Updating..." : "Save Status"}
          </button>
        </form>
      )}

      {(isStaff || isReporter) && (
        <div className="rounded-xl border border-slate-800 bg-[#0d1628] p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
            <Brain className="h-4 w-4" />
            Vision AI Damage Assessment
          </div>
          {!aiConfigured ? (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
              Integration required: configure server-side <code>GEMINI_API_KEY</code> or{" "}
              <code>OPENAI_API_KEY</code> to analyze photographs.
            </div>
          ) : imageCount === 0 ? (
            <p className="text-xs text-slate-400">
              Upload at least one damage photograph below to run Vision AI assessment.
            </p>
          ) : (
            <>
              <p className="text-xs text-slate-400">
                Analyzes attached private damage photographs and report description via
                server-side Vision AI.
              </p>
              <button
                type="button"
                onClick={handleRunVisionAssessment}
                disabled={busy === "assess"}
                className="w-full rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
              >
                {busy === "assess"
                  ? "Analyzing Photos..."
                  : "Run Vision AI Assessment"}
              </button>
            </>
          )}
        </div>
      )}

      {(isReporter || isStaff) && (
        <form
          onSubmit={handlePhotoUpload}
          className="rounded-xl border border-slate-800 bg-[#0d1628] p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-200">
            <Upload className="h-4 w-4 text-cyan-400" />
            Add Damage Photo
          </div>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            onChange={(e) => setExtraPhoto(e.target.files?.[0] ?? null)}
            className="block w-full text-xs text-slate-300 file:mr-2 file:rounded file:border-0 file:bg-slate-800 file:px-2.5 file:py-1.5 file:text-xs file:text-white"
          />
          <input
            type="text"
            value={photoCaption}
            onChange={(e) => setPhotoCaption(e.target.value)}
            placeholder="Caption (optional)"
            className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy === "photo" || !extraPhoto}
            className="w-full rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
          >
            {busy === "photo" ? "Uploading..." : "Upload Private Photo"}
          </button>
        </form>
      )}

      {isStaff && (
        <form
          onSubmit={handleCreateTask}
          className="rounded-xl border border-slate-800 bg-[#0d1628] p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
            <ClipboardPlus className="h-4 w-4" />
            Create Recovery Task
          </div>
          <input
            type="text"
            required
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="Task title (e.g., Deploy portable water filtration)"
            className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={taskCategory}
              onChange={(e) => setTaskCategory(e.target.value as TaskCategory)}
              className="rounded-lg border border-slate-700 bg-slate-950/70 px-2.5 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
            >
              {TASK_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <select
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as SeverityLevel)}
              className="rounded-lg border border-slate-700 bg-slate-950/70 px-2.5 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
            >
              {SEVERITY_LEVELS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          {isAdmin && (
            <select
              value={taskAssignee}
              onChange={(e) => setTaskAssignee(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="">Assign later</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.full_name || a.email}
                </option>
              ))}
            </select>
          )}
          <textarea
            required
            rows={3}
            value={taskDescription}
            onChange={(e) => setTaskDescription(e.target.value)}
            placeholder="Field instructions and required equipment..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy === "task"}
            className="w-full rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            {busy === "task" ? "Dispatching..." : "Dispatch Recovery Task"}
          </button>
        </form>
      )}
    </div>
  );
}
