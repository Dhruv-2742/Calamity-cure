"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { roleBadgeClass } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import type { Tables, UserRole } from "@/types/database";

export function AdminUserRoleRow({
  user,
  currentAdminId,
}: {
  user: Tables<"profiles">;
  currentAdminId: string;
}) {
  const router = useRouter();
  const [role, setRole] = useState<UserRole>(user.role);
  const [isActive, setIsActive] = useState<boolean>(user.is_active);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSelf = user.id === currentAdminId;

  async function handleSave() {
    setBusy(true);
    setError(null);

    const supabase = createClient();
    const { error: updateErr } = await supabase
      .from("profiles")
      .update({ role, is_active: isActive })
      .eq("id", user.id);

    setBusy(false);
    if (updateErr) {
      setError(updateErr.message);
      return;
    }
    router.refresh();
  }

  return (
    <tr className="border-t border-slate-800/80 text-xs">
      <td className="py-3 pr-4">
        <div className="font-medium text-white">
          {user.full_name || "Unnamed User"}
        </div>
        <div className="text-[11px] text-slate-400">{user.email}</div>
        {error && <div className="mt-1 text-[11px] text-rose-400">{error}</div>}
      </td>
      <td className="py-3 pr-4">
        <span
          className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${roleBadgeClass(
            user.role
          )}`}
        >
          {user.role}
        </span>
      </td>
      <td className="py-3 pr-4">
        <select
          disabled={isSelf || busy}
          value={role}
          onChange={(e) => setRole(e.target.value as UserRole)}
          className="rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-xs text-white disabled:opacity-50"
        >
          <option value="citizen">citizen</option>
          <option value="agent">agent</option>
          <option value="admin">admin</option>
        </select>
      </td>
      <td className="py-3 pr-4">
        <label className="inline-flex items-center gap-1.5 text-slate-300">
          <input
            type="checkbox"
            disabled={isSelf || busy}
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="rounded border-slate-700 bg-slate-950"
          />
          <span>{isActive ? "Active" : "Disabled"}</span>
        </label>
      </td>
      <td className="py-3 text-right">
        <button
          type="button"
          disabled={isSelf || busy || (role === user.role && isActive === user.is_active)}
          onClick={handleSave}
          className="rounded-lg bg-purple-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-400 disabled:opacity-40"
        >
          {isSelf ? "Current Admin" : busy ? "Saving..." : "Apply"}
        </button>
      </td>
    </tr>
  );
}
