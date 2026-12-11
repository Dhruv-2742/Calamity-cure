"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Camera, MapPin, Upload } from "lucide-react";
import { DISASTER_TYPES, SEVERITY_LEVELS } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import type { DisasterType, SeverityLevel } from "@/types/database";

export function NewReportForm({
  userId,
  aiConfigured,
}: {
  userId: string;
  aiConfigured: boolean;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [disasterType, setDisasterType] = useState<DisasterType>("flood");
  const [severity, setSeverity] = useState<SeverityLevel>("high");
  const [locationName, setLocationName] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [affectedPeople, setAffectedPeople] = useState("0");
  const [infrastructureImpact, setInfrastructureImpact] = useState("");
  const [description, setDescription] = useState("");
  const [caption, setCaption] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    const valid = selected.filter(
      (f) =>
        ["image/jpeg", "image/png", "image/webp"].includes(f.type) &&
        f.size <= 10 * 1024 * 1024
    );
    if (valid.length !== selected.length) {
      setError("Only JPEG, PNG, or WEBP images up to 10MB each are allowed.");
    } else {
      setError(null);
    }
    setFiles(valid);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const supabase = createClient();

    try {
      const parsedAffected = Math.max(0, Number.parseInt(affectedPeople, 10) || 0);
      const latNum = latitude.trim() ? Number.parseFloat(latitude) : null;
      const lngNum = longitude.trim() ? Number.parseFloat(longitude) : null;

      const { data: report, error: reportError } = await supabase
        .from("disaster_reports")
        .insert({
          reporter_id: userId,
          title: title.trim(),
          disaster_type: disasterType,
          severity,
          location_name: locationName.trim(),
          latitude: Number.isFinite(latNum) ? latNum : null,
          longitude: Number.isFinite(lngNum) ? lngNum : null,
          affected_people: parsedAffected,
          infrastructure_impact: infrastructureImpact.trim() || null,
          description: description.trim(),
        })
        .select("*")
        .single();

      if (reportError || !report) {
        setError(reportError?.message ?? "Failed to submit disaster report.");
        return;
      }

      // Upload private damage photographs to `damage-photos/<report_id>/<user_id>/...`
      let uploadedCount = 0;
      for (const file of files) {
        const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const storagePath = `${report.id}/${userId}/${crypto.randomUUID()}-${cleanName}`;

        const { error: uploadError } = await supabase.storage
          .from("damage-photos")
          .upload(storagePath, file, {
            contentType: file.type,
            upsert: false,
          });

        if (uploadError) {
          setError(`Report created, but photo upload failed: ${uploadError.message}`);
          continue;
        }

        const { error: metaError } = await supabase.from("report_images").insert({
          report_id: report.id,
          uploaded_by: userId,
          storage_bucket: "damage-photos",
          storage_path: storagePath,
          file_name: file.name,
          mime_type: file.type,
          file_size_bytes: file.size,
          caption: caption.trim() || null,
        });

        if (!metaError) {
          uploadedCount += 1;
        }
      }

      // Always calculate initial 4-factor weighted priority score (35/30/20/15)
      await fetch("/api/priority/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId: report.id }),
      });

      let dest = `/reports/${report.id}`;
      if (uploadedCount === 0) {
        dest += "?aiStatus=photos_required";
      } else {
        const analyzeRes = await fetch("/api/assessments/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reportId: report.id }),
        });

        if (!analyzeRes.ok) {
          const payload = (await analyzeRes.json().catch(() => ({}))) as {
            code?: string;
            error?: string;
          };
          if (payload.code === "AI_INTEGRATION_REQUIRED") {
            dest += "?aiStatus=integration_required";
          } else {
            dest += `?aiError=${encodeURIComponent(
              payload.error ?? "Vision AI analysis failed."
            )}`;
          }
        }
      }

      router.push(dest);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {!aiConfigured && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
          <span>
            <strong>AI Vision Integration Required:</strong> No server-side AI API key (
            <code>GEMINI_API_KEY</code> or <code>OPENAI_API_KEY</code>) is configured. Your
            report and private photographs will still be saved to Supabase, and you can trigger
            AI assessment once an API key is configured.
          </span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-300">
            Incident Title *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Bridge abutment washout & residential flooding in Sector 4"
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300">
            Disaster Type *
          </label>
          <select
            value={disasterType}
            onChange={(e) => setDisasterType(e.target.value as DisasterType)}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          >
            {DISASTER_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300">
            Reported Severity *
          </label>
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          >
            {SEVERITY_LEVELS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300">
            Location / Address *
          </label>
          <div className="relative mt-1.5">
            <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
            <input
              type="text"
              required
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              placeholder="District, street, or landmark"
              className="w-full rounded-lg border border-slate-700 bg-slate-950/70 pl-9 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300">
            Estimated Affected People
          </label>
          <input
            type="number"
            min={0}
            value={affectedPeople}
            onChange={(e) => setAffectedPeople(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300">
            Latitude (Optional)
          </label>
          <input
            type="number"
            step="any"
            value={latitude}
            onChange={(e) => setLatitude(e.target.value)}
            placeholder="19.0760"
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300">
            Longitude (Optional)
          </label>
          <input
            type="number"
            step="any"
            value={longitude}
            onChange={(e) => setLongitude(e.target.value)}
            placeholder="72.8777"
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-300">
            Infrastructure Impact
          </label>
          <input
            type="text"
            value={infrastructureImpact}
            onChange={(e) => setInfrastructureImpact(e.target.value)}
            placeholder="e.g., Power substation offline, 2-lane road blocked, hospital backup generator active"
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-300">
            Situation Description *
          </label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe immediate hazards, trapped individuals, accessibility constraints, and urgent needs..."
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-white">
          <Camera className="h-4 w-4 text-cyan-400" />
          Private Damage Photographs (`damage-photos` bucket)
        </div>
        <p className="text-xs text-slate-400">
          Uploaded files are stored in a private Supabase Storage bucket and analyzed server-side
          alongside your description using a vision-capable AI model.
        </p>

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={handleFileChange}
          className="block w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-2 file:text-xs file:font-medium file:text-white hover:file:bg-slate-700"
        />

        {files.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs text-cyan-300">
              {files.length} image(s) selected: {files.map((f) => f.name).join(", ")}
            </div>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Optional photo caption / context"
              className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
        >
          <Upload className="h-4 w-4" />
          {submitting
            ? "Saving Report & Analyzing Photos..."
            : files.length > 0 && aiConfigured
            ? "Submit Report & Run Vision AI Assessment"
            : "Submit Disaster Report"}
        </button>
      </div>
    </form>
  );
}
