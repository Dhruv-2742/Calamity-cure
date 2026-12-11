import { NextResponse } from "next/server";
import { calculatePriorityBreakdown } from "@/lib/priority";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims?.sub) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const userId = claimsData.claims.sub;
  let body: { reportId?: string };
  try {
    body = (await request.json()) as { reportId?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const reportId = body.reportId?.trim();
  if (!reportId) {
    return NextResponse.json({ error: "reportId is required." }, { status: 400 });
  }

  const { data: report, error: reportError } = await supabase
    .from("disaster_reports")
    .select("*")
    .eq("id", reportId)
    .single();

  if (reportError || !report) {
    return NextResponse.json(
      { error: "Disaster report not found or unauthorized." },
      { status: 404 }
    );
  }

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

  const { data: existing } = await supabase
    .from("priority_scores")
    .select("id, is_overridden")
    .eq("report_id", report.id)
    .maybeSingle();

  if (existing?.is_overridden) {
    return NextResponse.json(
      { error: "Score has an active administrator override." },
      { status: 409 }
    );
  }

  const { data: score, error: upsertError } = await supabase
    .from("priority_scores")
    .upsert(
      {
        report_id: report.id,
        assessment_id: latestAssessment?.id ?? null,
        scored_by: userId,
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

  if (upsertError || !score) {
    return NextResponse.json(
      { error: upsertError?.message ?? "Failed to save priority score." },
      { status: 500 }
    );
  }

  return NextResponse.json({ priorityScore: score }, { status: 201 });
}
