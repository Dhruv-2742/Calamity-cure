import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { NewReportForm } from "@/components/NewReportForm";
import { isAiVisionConfigured } from "@/lib/ai-vision";
import { requireAuth } from "@/lib/auth";

export default async function NewReportPage() {
  const auth = await requireAuth();
  const aiConfigured = isAiVisionConfigured();

  return (
    <AppShell auth={auth} activePath="/reports/new">
      <div className="mb-4">
        <Link
          href="/reports"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Disaster Reports
        </Link>
      </div>

      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-800 bg-[#0d1628] p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-white">Submit Disaster Report</h1>
        <p className="mt-1 text-sm text-slate-400">
          Creates an authenticated incident record, uploads private damage photographs to
          Supabase Storage, and runs server-side Vision AI damage assessment when configured.
        </p>

        <div className="mt-6">
          <NewReportForm userId={auth.userId} aiConfigured={aiConfigured} />
        </div>
      </div>
    </AppShell>
  );
}
