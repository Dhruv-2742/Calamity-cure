"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { ReportStatus } from "@/types/database";

interface AgentOption {
  id: string;
  full_name: string;
  email: string;
}

export function AdminAssignReportControl({
  reportId,
  currentAgentId,
  currentStatus,
  agents,
}: {
  reportId: string;
  currentAgentId: string | null;
  currentStatus: ReportStatus;
  agents: AgentOption[];
}) {
  const router = useRouter();
  const [agentId, setAgentId] = useState(currentAgentId ?? "");
  const [busy, setBusy] = useState(false);

  async function handleAssign(nextAgentId: string) {
    setAgentId(nextAgentId);
    setBusy(true);
    const supabase = createClient();
    await supabase
      .from("disaster_reports")
      .update({
        assigned_agent_id: nextAgentId || null,
        status: currentStatus === "submitted" && nextAgentId ? "triaged" : currentStatus,
      })
      .eq("id", reportId);
    setBusy(false);
    router.refresh();
  }

  return (
    <select
      disabled={busy}
      value={agentId}
      onChange={(e) => handleAssign(e.target.value)}
      className="rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-xs text-white focus:border-purple-500 focus:outline-none disabled:opacity-50"
    >
      <option value="">Unassigned</option>
      {agents.map((a) => (
        <option key={a.id} value={a.id}>
          {a.full_name || a.email}
        </option>
      ))}
    </select>
  );
}
