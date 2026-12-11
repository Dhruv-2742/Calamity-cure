import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Lock,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { getCurrentAuthContext } from "@/lib/auth";

export default async function HomePage() {
  const auth = await getCurrentAuthContext();

  return (
    <div className="min-h-screen bg-[#070d19] text-slate-100 flex flex-col">
      <header className="border-b border-slate-800/80 bg-[#0b1324]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-300">
              <Activity className="h-5 w-5" />
            </span>
            <div>
              <span className="text-lg font-bold tracking-tight text-white">
                CalamityCure
              </span>
              <span className="ml-2 hidden rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-300 sm:inline-block">
                Supabase RLS Secured
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {auth ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg border border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="rounded-lg bg-cyan-500 px-3.5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
                >
                  Citizen Signup
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-14 sm:px-6">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
            <Lock className="h-3.5 w-3.5" />
            End-to-End PostgreSQL Row Level Security & Private Evidence Storage
          </div>
          <h1 className="mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Disaster Intelligence, Triage & Verified Recovery Operations
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
            Report emergencies with encrypted private damage photographs, run automated triage &amp;
            priority scoring, coordinate field recovery tasks, and audit every operational action
            in real time on Supabase.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={auth ? "/reports/new" : "/signup"}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
            >
              {auth ? "Submit Disaster Report" : "Create Citizen Account"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/agent/login"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-5 py-2.5 text-sm font-medium text-slate-100 transition hover:border-cyan-500/50 hover:bg-slate-800"
            >
              <UserCheck className="h-4 w-4 text-cyan-300" />
              Field Agent Portal
            </Link>
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-5 py-2.5 text-sm font-medium text-slate-100 transition hover:border-purple-500/50 hover:bg-slate-800"
            >
              <ShieldAlert className="h-4 w-4 text-purple-300" />
              Administrator Command
            </Link>
          </div>
        </div>

        <section className="mt-14 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-[#0d1628] p-5">
            <Users className="h-6 w-6 text-sky-400" />
            <h2 className="mt-3 text-base font-semibold text-white">
              Citizen Incident Reporting
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Citizens submit geotagged disaster reports and private damage photos. RLS ensures
              reporters can only access their own records and task progress.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0d1628] p-5">
            <UserCheck className="h-6 w-6 text-cyan-400" />
            <h2 className="mt-3 text-base font-semibold text-white">
              Field Agent Operations
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Authorized agents access only reports and recovery tasks assigned to them, log
              real-time progress updates, and upload private recovery evidence.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0d1628] p-5">
            <ShieldCheck className="h-6 w-6 text-purple-400" />
            <h2 className="mt-3 text-base font-semibold text-white">
              Administrator Command &amp; Audit
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Administrators triage priority queues, assign agents, verify recovery evidence,
              manage staff roles, and inspect immutable database audit logs.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
