"use client";

import { useActionState } from "react";
import { AlertCircle, KeyRound, ShieldAlert } from "lucide-react";
import { bootstrapAdminAction, type BootstrapState } from "./actions";

const INITIAL_STATE: BootstrapState = {};

export function SetupAdminForm({ userEmail }: { userEmail: string }) {
  const [state, formAction, pending] = useActionState(
    bootstrapAdminAction,
    INITIAL_STATE
  );

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-300">
        Signed in as <span className="font-semibold text-white">{userEmail}</span>.
        This one-time action elevates your account to <span className="text-purple-300 font-semibold">Administrator</span> only if no active administrator exists yet.
      </div>

      {state.error && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
          <span>{state.error}</span>
        </div>
      )}

      <div>
        <label className="block text-xs font-medium text-slate-300">
          Server Setup Key (`CALAMITY_ADMIN_SETUP_KEY`)
        </label>
        <div className="relative mt-1.5">
          <KeyRound className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <input
            type="password"
            name="setupKey"
            required
            placeholder="Enter server setup key"
            className="w-full rounded-lg border border-slate-700 bg-slate-950/70 pl-9 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-purple-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-400 disabled:opacity-50"
      >
        <ShieldAlert className="h-4 w-4" />
        {pending ? "Verifying..." : "Provision Initial Administrator"}
      </button>
    </form>
  );
}
