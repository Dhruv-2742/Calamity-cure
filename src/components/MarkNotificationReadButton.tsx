"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function MarkNotificationReadButton({
  notificationId,
}: {
  notificationId?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleMark() {
    setBusy(true);
    const supabase = createClient();
    const now = new Date().toISOString();

    if (notificationId) {
      await supabase
        .from("notifications")
        .update({ is_read: true, read_at: now })
        .eq("id", notificationId);
    } else {
      await supabase
        .from("notifications")
        .update({ is_read: true, read_at: now })
        .eq("is_read", false);
    }

    setBusy(false);
    router.refresh();
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleMark}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
    >
      {notificationId ? (
        <>
          <Check className="h-3.5 w-3.5" />
          Mark Read
        </>
      ) : (
        <>
          <CheckCheck className="h-3.5 w-3.5" />
          Mark All Read
        </>
      )}
    </button>
  );
}
