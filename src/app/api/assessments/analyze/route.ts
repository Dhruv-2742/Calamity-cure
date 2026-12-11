import { NextResponse } from "next/server";
import {
  analyzeDamageWithVisionAI,
  isAiVisionConfigured,
} from "@/lib/ai-vision";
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

  if (!isAiVisionConfigured()) {
    return NextResponse.json(
      {
        code: "AI_INTEGRATION_REQUIRED",
        error:
          "AI vision integration is required. Configure GEMINI_API_KEY or OPENAI_API_KEY in server environment variables to run automated damage assessment.",
      },
      { status: 503 }
    );
  }

  // RLS ensures only authorized users (reporter, assigned agent, or admin) can read the report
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

  const { data: images, error: imagesError } = await supabase
    .from("report_images")
    .select("id, storage_bucket, storage_path, file_name, mime_type, caption")
    .eq("report_id", report.id)
    .order("created_at", { ascending: true })
    .limit(5);

  if (imagesError) {
    return NextResponse.json(
      { error: `Failed to fetch report images: ${imagesError.message}` },
      { status: 500 }
    );
  }

  if (!images || images.length === 0) {
    return NextResponse.json(
      {
        code: "PHOTOS_REQUIRED",
        error:
          "At least one damage photograph must be attached to run vision AI damage assessment.",
      },
      { status: 400 }
    );
  }

  const downloadedImages = [];
  for (const img of images) {
    const { data: blob, error: dlError } = await supabase.storage
      .from(img.storage_bucket)
      .download(img.storage_path);

    if (dlError || !blob) {
      return NextResponse.json(
        {
          error: `Failed to retrieve private damage photo (${img.file_name}) from storage.`,
        },
        { status: 500 }
      );
    }

    const buffer = Buffer.from(await blob.arrayBuffer());
    downloadedImages.push({
      fileName: img.file_name,
      mimeType: img.mime_type,
      base64Data: buffer.toString("base64"),
      caption: img.caption,
    });
  }

  try {
    const result = await analyzeDamageWithVisionAI(
      {
        title: report.title,
        disasterType: report.disaster_type,
        reportedSeverity: report.severity,
        locationName: report.location_name,
        affectedPeople: report.affected_people,
        infrastructureImpact: report.infrastructure_impact,
        description: report.description,
      },
      downloadedImages
    );

    const { data: assessment, error: insertAssessErr } = await supabase
      .from("ai_assessments")
      .insert({
        report_id: report.id,
        assessed_by: userId,
        provider: result.provider,
        model_version: result.modelVersion,
        visible_damage_category: result.visibleDamageCategory,
        estimated_severity: result.estimatedSeverity,
        estimated_damage_level: result.estimatedDamageLevel,
        summary: result.summary,
        safety_concerns: result.safetyConcerns,
        detected_hazards: result.safetyConcerns,
        recommended_inspection_actions: result.recommendedInspectionActions,
        recommended_actions: result.recommendedInspectionActions,
        confidence_score: result.confidenceScore,
        raw_analysis: result.rawAnalysis,
      })
      .select("*")
      .single();

    if (insertAssessErr || !assessment) {
      return NextResponse.json(
        {
          error: `AI assessment completed, but database persistence failed: ${
            insertAssessErr?.message ?? "Unknown error"
          }`,
        },
        { status: 500 }
      );
    }

    const priorityPayload = calculatePriorityBreakdown({
      severity: result.estimatedSeverity,
      disasterType: report.disaster_type,
      description: report.description,
      infrastructureImpact: report.infrastructure_impact,
      affectedPeople: report.affected_people,
      safetyConcernsCount: result.safetyConcerns.length,
    });

    const { data: existingPriority } = await supabase
      .from("priority_scores")
      .select("id, is_overridden")
      .eq("report_id", report.id)
      .maybeSingle();

    let priorityScore = null;
    if (!existingPriority?.is_overridden) {
      const { data: upserted } = await supabase
        .from("priority_scores")
        .upsert(
          {
            report_id: report.id,
            assessment_id: assessment.id,
            scored_by: userId,
            ...priorityPayload,
          },
          { onConflict: "report_id" }
        )
        .select("*")
        .single();
      priorityScore = upserted;
    }

    return NextResponse.json(
      { assessment, priorityScore },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Vision AI analysis failed.";
    if (message === "AI_INTEGRATION_REQUIRED") {
      return NextResponse.json(
        {
          code: "AI_INTEGRATION_REQUIRED",
          error:
            "AI vision integration is required. Configure GEMINI_API_KEY or OPENAI_API_KEY in server environment variables.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
