"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/types/database";

export function ProfileForm({ profile }: { profile: Tables<"profiles"> }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.full_name);
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [organization, setOrganization] = useState(profile.organization ?? "");
  const [region, setRegion] = useState(profile.region ?? "");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);

    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        organization: organization.trim() || null,
        region: region.trim() || null,
      })
      .eq("id", profile.id);

    setBusy(false);
    if (error) {
      setFeedback({ type: "error", text: error.message });
      return;
    }

    setFeedback({ type: "success", text: "Profile updated in Supabase." });
    router.refresh();
  }

  return (
    <form onSubmit={handleSave} className="space-y-4">
      {feedback && (
        <div
          className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-400">
            Email (Managed by Supabase Auth)
          </label>
          <input
            type="text"
            disabled
            value={profile.email}
            className="mt-1.5 w-full rounded-lg border border-slate-800 bg-slate-950/40 px-3.5 py-2.5 text-sm text-slate-400"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400">
            Assigned Role (Enforced by DB Trigger)
          </label>
          <input
            type="text"
            disabled
            value={profile.role.toUpperCase()}
            className="mt-1.5 w-full rounded-lg border border-slate-800 bg-slate-950/40 px-3.5 py-2.5 text-sm font-semibold text-cyan-300"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300">
            Full Name
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300">
            Phone Number
          </label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 ..."
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300">
            Organization / Unit
          </label>
          <input
            type="text"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder="Municipal Rescue / Volunteer Corps"
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300">
            Operational Region
          </label>
          <input
            type="text"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            placeholder="Sector / District"
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
      >
        <Save className="h-4 w-4" />
        {busy ? "Saving..." : "Save Profile"}
      </button>
    </form>
  );
}
