import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { SetupAdminForm } from "./SetupAdminForm";

export default async function AdminSetupPage() {
  const auth = await requireAuth("/admin/login");

  if (auth.profile.role === "admin") {
    redirect("/admin");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#070d19] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0d1628] p-7 shadow-2xl">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/40 bg-purple-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-purple-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Initial Setup
          </span>
          <Link href="/dashboard" className="text-xs text-slate-400 hover:text-slate-200">
            Back to Dashboard
          </Link>
        </div>

        <h1 className="mt-5 text-2xl font-bold text-white">
          Administrator Bootstrap
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Promote the first administrator account on this CalamityCure deployment.
          Once an administrator exists, all further role assignments must be performed inside Admin Command.
        </p>

        <SetupAdminForm userEmail={auth.email} />
      </div>
    </div>
  );
}
