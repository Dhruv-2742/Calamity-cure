import { NextResponse } from "next/server";
import {
  calculatePriorityBreakdown,
  computeCompositeFromComponents,
  priorityTierFromScore,
} from "@/lib/priority";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ reportId: string }> }
) {
  const { reportId } = await context.params;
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
      { error: "Administrator privileges are required to override priority scores." },
      { status: 403 }
    );
  }

  let body: {
    action?: "override" | "recalculate";
    damageSeverityScore?: number;
    safetyUrgencyScore?: number;
    infrastructureImportanceScore?: number;
    affectedPopulationScore?: number;
    manualCompositeScore?: number | null;
    overrideReason?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { data: report, error: reportError } = await supabase
    .from("disaster_reports")
    .select("*")
    .eq("id", reportId)
    .single();

  if (reportError || !report) {
    return NextResponse.json({ error: "Disaster report not found." }, { status: 404 });
  }

  if (body.action === "recalculate") {
    const { data: latestAssessment } = await supabase
      .from("ai_assessments")
      .select("id, estimated_severity, safety_concerns")
      .eq("report_id", report.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const breakdown = calculatePriorityBreakdown({
      severity: latestAssessment?.estimated_severity ?? report.severity,
      disasterType: report.disaster_type,
      description: report.description,
      infrastructureImpact: report.infrastructure_impact,
      affectedPeople: report.affected_people,
      safetyConcernsCount: latestAssessment?.safety_concerns?.length ?? 0,
    });

    const { data: score, error: saveErr } = await supabase
      .from("priority_scores")
      .upsert(
        {
          report_id: report.id,
          assessment_id: latestAssessment?.id ?? null,
          scored_by: adminId,
          is_overridden: false,
          override_reason: null,
          overridden_by: null,
          overridden_at: null,
          ...breakdown,
        },
        { onConflict: "report_id" }
      )
      .select("*")
      .single();

    if (saveErr || !score) {
      return NextResponse.json(
        { error: saveErr?.message ?? "Failed to recalculate priority score." },
        { status: 500 }
      );
    }

    return NextResponse.json({ priorityScore: score });
  }

  const reason = (body.overrideReason ?? "").trim();
  if (reason.length < 5) {
    return NextResponse.json(
      { error: "An override reason (at least 5 characters) is required." },
      { status: 400 }
    );
  }

  const clamp = (n: number | undefined, fallback = 50) =>
    Math.min(100, Math.max(0, Math.round(Number.isFinite(n) ? Number(n) : fallback)));

  const damage = clamp(body.damageSeverityScore);
  const safety = clamp(body.safetyUrgencyScore);
  const infra = clamp(body.infrastructureImportanceScore);
  const pop = clamp(body.affectedPopulationScore);

  const computed = computeCompositeFromComponents({
    damage_severity_score: damage,
    safety_urgency_score: safety,
    infrastructure_importance_score: infra,
    affected_population_score: pop,
  });

  const finalComposite =
    body.manualCompositeScore !== null &&
    body.manualCompositeScore !== undefined &&
    Number.isFinite(body.manualCompositeScore)
      ? clamp(body.manualCompositeScore)
      : computed.composite_score;

  const finalTier = priorityTierFromScore(finalComposite);

  const { data: score, error: saveErr } = await supabase
    .from("priority_scores")
    .upsert(
      {
        report_id: report.id,
        scored_by: adminId,
        damage_severity_score: damage,
        safety_urgency_score: safety,
        infrastructure_importance_score: infra,
        affected_population_score: pop,
        urgency_score: safety,
        impact_score: infra,
        vulnerability_score: pop,
        composite_score: finalComposite,
        priority_tier: finalTier,
        rationale: `Administrator override (${finalComposite}/100): ${reason}`,
        is_overridden: true,
        override_reason: reason,
        overridden_by: adminId,
        overridden_at: new Date().toISOString(),
      },
      { onConflict: "report_id" }
    )
    .select("*")
    .single();

  if (saveErr || !score) {
    return NextResponse.json(
      { error: saveErr?.message ?? "Failed to override priority score." },
      { status: 500 }
    );
  }

  return NextResponse.json({ priorityScore: score });
}
