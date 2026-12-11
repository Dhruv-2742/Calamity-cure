import { NextResponse } from "next/server";
import { severityToDamageLevel } from "@/lib/ai-vision";
import { calculatePriorityBreakdown } from "@/lib/priority";
import { createClient } from "@/lib/supabase/server";
import type { SeverityLevel } from "@/types/database";

const VALID_SEVERITIES = new Set<SeverityLevel>([
  "low",
  "medium",
  "high",
  "critical",
]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: assessmentId } = await context.params;
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims?.sub) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const adminId = claimsData.claims.sub;
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", adminId)
    .single();

  if (!profile || !profile.is_active || profile.role !== "admin") {
    return NextResponse.json(
      { error: "Administrator privileges are required to review AI assessments." },
      { status: 403 }
    );
  }

  let body: {
    action?: "approve" | "correct";
    visibleDamageCategory?: string;
    estimatedSeverity?: string;
    summary?: string;
    safetyConcerns?: string[];
    recommendedInspectionActions?: string[];
    reviewNotes?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const { data: existing, error: fetchErr } = await supabase
    .from("ai_assessments")
    .select("*")
    .eq("id", assessmentId)
    .single();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "AI assessment not found." }, { status: 404 });
  }

  const action = body.action === "approve" ? "approve" : "correct";
  const nextSeverityRaw = (
    body.estimatedSeverity ?? existing.estimated_severity
  ).toLowerCase() as SeverityLevel;

  if (!VALID_SEVERITIES.has(nextSeverityRaw)) {
    return NextResponse.json(
      { error: "Severity must be Low, Medium, High, or Critical." },
      { status: 400 }
    );
  }

  const nextCategory =
    body.visibleDamageCategory?.trim() || existing.visible_damage_category;
  const nextSummary = body.summary?.trim() || existing.summary;
  const nextSafety = Array.isArray(body.safetyConcerns)
    ? body.safetyConcerns.map((s) => s.trim()).filter(Boolean)
    : existing.safety_concerns;
  const nextInspection = Array.isArray(body.recommendedInspectionActions)
    ? body.recommendedInspectionActions.map((s) => s.trim()).filter(Boolean)
    : existing.recommended_inspection_actions;

  const { data: updated, error: updateErr } = await supabase
    .from("ai_assessments")
    .update({
      visible_damage_category: nextCategory,
      estimated_severity: nextSeverityRaw,
      estimated_damage_level: severityToDamageLevel(nextSeverityRaw),
      summary: nextSummary,
      safety_concerns: nextSafety,
      detected_hazards: nextSafety,
      recommended_inspection_actions: nextInspection,
      recommended_actions: nextInspection,
      review_status: action === "approve" ? "approved" : "corrected",
      reviewed_by: adminId,
      reviewed_at: new Date().toISOString(),
      review_notes: body.reviewNotes?.trim() || null,
    })
    .eq("id", assessmentId)
    .select("*")
    .single();

  if (updateErr || !updated) {
    return NextResponse.json(
      { error: updateErr?.message ?? "Failed to update assessment." },
      { status: 500 }
    );
  }

  if (action === "correct") {
    const { data: report } = await supabase
      .from("disaster_reports")
      .select("disaster_type, description, affected_people, infrastructure_impact")
      .eq("id", updated.report_id)
      .single();

    if (report) {
      const priorityPayload = calculatePriorityBreakdown({
        severity: nextSeverityRaw,
        disasterType: report.disaster_type,
        description: report.description,
        infrastructureImpact: report.infrastructure_impact,
        affectedPeople: report.affected_people,
        safetyConcernsCount: nextSafety.length,
      });

      await supabase
        .from("priority_scores")
        .upsert(
          {
            report_id: updated.report_id,
            assessment_id: updated.id,
            scored_by: adminId,
            ...priorityPayload,
          },
          { onConflict: "report_id" }
        );
    }
  }

  return NextResponse.json({ assessment: updated });
}
