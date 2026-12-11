"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Lock, ShieldAlert, UserCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "citizen-login" | "citizen-signup" | "agent-login" | "admin-login";

interface AuthPortalFormProps {
  mode: AuthMode;
  nextPath?: string;
  initialError?: string;
}

const MODE_CONFIG: Record<
  AuthMode,
  {
    title: string;
    subtitle: string;
    buttonText: string;
    accentClass: string;
    badgeText: string;
  }
> = {
  "citizen-login": {
    title: "Sign In to CalamityCure",
    subtitle: "Access your disaster reports, recovery updates, and notifications.",
    buttonText: "Sign In",
    accentClass: "bg-cyan-500 hover:bg-cyan-400 text-slate-950",
    badgeText: "Citizen & General Portal",
  },
  "citizen-signup": {
    title: "Create Citizen Account",
    subtitle: "Register to submit disaster reports and track recovery progress.",
    buttonText: "Create Account",
    accentClass: "bg-cyan-500 hover:bg-cyan-400 text-slate-950",
    badgeText: "Citizen Registration",
  },
  "agent-login": {
    title: "Field Agent Portal",
    subtitle: "Restricted to verified Field Agents and Administrators.",
    buttonText: "Sign In as Agent",
    accentClass: "bg-teal-400 hover:bg-teal-300 text-slate-950",
    badgeText: "Authorized Agent Access",
  },
  "admin-login": {
    title: "Administrator Command",
    subtitle: "Restricted to authorized CalamityCure Administrators.",
    buttonText: "Sign In as Administrator",
    accentClass: "bg-purple-500 hover:bg-purple-400 text-white",
    badgeText: "Privileged Admin Access",
  },
};

export function AuthPortalForm({
  mode,
  nextPath,
  initialError,
}: AuthPortalFormProps) {
  const router = useRouter();
  const cfg = MODE_CONFIG[mode];

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    const supabase = createClient();

    try {
      if (mode === "citizen-signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          return;
        }

        if (data.session) {
          router.push("/dashboard");
          router.refresh();
          return;
        }

        setNotice(
          "Account created. Please check your email inbox to confirm your address before signing in."
        );
        return;
      }

      const { data: signInData, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (signInError || !signInData.user) {
        setError(signInError?.message ?? "Invalid email or password.");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", signInData.user.id)
        .single();

      if (profileError || !profile) {
        await supabase.auth.signOut();
        setError("Account profile could not be verified. Contact an administrator.");
        return;
      }

      if (!profile.is_active) {
        await supabase.auth.signOut();
        setError("This account has been deactivated by an administrator.");
        return;
      }

      if (mode === "agent-login" && profile.role !== "agent" && profile.role !== "admin") {
        await supabase.auth.signOut();
        setError(
          "Access denied: your account has the 'citizen' role. Field Agent or Administrator role is required."
        );
        return;
      }

      if (mode === "admin-login" && profile.role !== "admin") {
        await supabase.auth.signOut();
        setError(
          `Access denied: your account has the '${profile.role}' role. Administrator privileges are required.`
        );
        return;
      }

      const defaultDest =
        mode === "admin-login"
          ? "/admin"
          : mode === "agent-login"
          ? "/agent"
          : profile.role === "admin"
          ? "/admin"
          : profile.role === "agent"
          ? "/agent"
          : "/dashboard";

      router.push(nextPath || defaultDest);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#070d19] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0d1628] p-7 shadow-2xl">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            {mode === "admin-login" ? (
              <ShieldAlert className="h-3.5 w-3.5 text-purple-400" />
            ) : mode === "agent-login" ? (
              <UserCheck className="h-3.5 w-3.5 text-teal-400" />
            ) : (
              <Lock className="h-3.5 w-3.5 text-cyan-400" />
            )}
            {cfg.badgeText}
          </span>
          <Link href="/" className="text-xs text-slate-400 hover:text-slate-200">
            Home
          </Link>
        </div>

        <h1 className="mt-5 text-2xl font-bold text-white">{cfg.title}</h1>
        <p className="mt-1.5 text-sm text-slate-400">{cfg.subtitle}</p>

        {error && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === "citizen-signup" && (
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Full Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Sharma"
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.org"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${cfg.accentClass}`}
          >
            {loading ? "Authenticating..." : cfg.buttonText}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-800 pt-4 text-xs text-slate-400 space-y-2">
          {mode === "citizen-login" && (
            <p>
              Need a citizen account?{" "}
              <Link href="/signup" className="text-cyan-400 hover:underline">
                Register here
              </Link>
            </p>
          )}
          {mode === "citizen-signup" && (
            <p>
              Already have an account?{" "}
              <Link href="/login" className="text-cyan-400 hover:underline">
                Sign in
              </Link>
            </p>
          )}
          <div className="flex flex-wrap gap-3 pt-1">
            {mode !== "citizen-login" && (
              <Link href="/login" className="hover:text-slate-200">
                Citizen Sign-In
              </Link>
            )}
            {mode !== "agent-login" && (
              <Link href="/agent/login" className="hover:text-teal-300">
                Agent Portal
              </Link>
            )}
            {mode !== "admin-login" && (
              <Link href="/admin/login" className="hover:text-purple-300">
                Admin Command
              </Link>
            )}
            {mode === "admin-login" && (
              <Link href="/admin/setup" className="text-purple-300 hover:underline">
                Initial Admin Bootstrap
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
