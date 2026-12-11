import type {
  DamageLevel,
  DisasterType,
  Json,
  SeverityLevel,
} from "@/types/database";

export type VisionProvider = "gemini" | "openai";

export interface VisionImageInput {
  fileName: string;
  mimeType: string;
  base64Data: string;
  caption: string | null;
}

export interface VisionReportInput {
  title: string;
  disasterType: DisasterType;
  reportedSeverity: SeverityLevel;
  locationName: string;
  affectedPeople: number;
  infrastructureImpact: string | null;
  description: string;
}

export interface VisionAssessmentResult {
  provider: VisionProvider;
  modelVersion: string;
  visibleDamageCategory: string;
  estimatedSeverity: SeverityLevel;
  estimatedDamageLevel: DamageLevel;
  summary: string;
  safetyConcerns: string[];
  recommendedInspectionActions: string[];
  confidenceScore: number;
  rawAnalysis: { [key: string]: Json | undefined };
}

interface ActiveProviderConfig {
  provider: VisionProvider;
  apiKey: string;
  model: string;
}

export function getActiveVisionProvider(): ActiveProviderConfig | null {
  const geminiKey =
    process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();
  if (geminiKey) {
    return {
      provider: "gemini",
      apiKey: geminiKey,
      model: process.env.AI_VISION_MODEL?.trim() || "gemini-2.5-flash",
    };
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    return {
      provider: "openai",
      apiKey: openaiKey,
      model: process.env.AI_VISION_MODEL?.trim() || "gpt-4o-mini",
    };
  }

  return null;
}

export function isAiVisionConfigured(): boolean {
  return getActiveVisionProvider() !== null;
}

export function severityToDamageLevel(severity: SeverityLevel): DamageLevel {
  switch (severity) {
    case "critical":
      return "catastrophic";
    case "high":
      return "severe";
    case "medium":
      return "moderate";
    default:
      return "minimal";
  }
}

function normalizeSeverity(val: unknown): SeverityLevel {
  const s = String(val ?? "").trim().toLowerCase();
  if (s === "low" || s === "medium" || s === "high" || s === "critical") {
    return s;
  }
  throw new Error(`Invalid AI severity returned: ${String(val)}`);
}

function normalizeStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => String(item ?? "").trim())
    .filter((item) => item.length > 0);
}

function buildVisionPrompt(report: VisionReportInput, images: VisionImageInput[]): string {
  const captions = images
    .map((img, idx) =>
      `Photo ${idx + 1} (${img.fileName})${img.caption ? `: ${img.caption}` : ""}`
    )
    .join("\n");

  return [
    "You are an expert structural & disaster damage assessment inspector.",
    "Analyze the attached disaster photographs alongside the field report description.",
    "Return ONLY valid JSON with these exact keys:",
    '- "visible_damage_category": short snake_case or descriptive category of the primary visible damage (e.g. "structural_collapse", "flood_inundation", "fire_and_smoke", "roof_and_facade_wind_damage", "landslide_slope_failure", "utility_and_power_damage", "roadway_and_bridge_damage", "chemical_or_hazmat", "minimal_or_unclear")',
    '- "estimated_severity": strictly one of "Low", "Medium", "High", "Critical"',
    '- "summary": concise technical damage summary grounded in what is visible in the photos and description (2-4 sentences)',
    '- "safety_concerns": array of 2-6 specific immediate safety concerns observed or implied',
    '- "recommended_inspection_actions": array of 2-6 concrete field inspection and stabilization actions',
    '- "confidence_score": number between 0 and 1',
    "",
    "--- REPORT CONTEXT ---",
    `Title: ${report.title}`,
    `Disaster Type: ${report.disasterType}`,
    `Reporter Severity Claim: ${report.reportedSeverity}`,
    `Location: ${report.locationName}`,
    `Affected People: ${report.affectedPeople}`,
    `Infrastructure Impact: ${report.infrastructureImpact ?? "None specified"}`,
    `Description: ${report.description}`,
    `Attached Photos (${images.length}):`,
    captions,
  ].join("\n");
}

function parseAndValidateVisionJson(
  rawText: string,
  provider: VisionProvider,
  modelVersion: string,
  providerEnvelope: Json
): VisionAssessmentResult {
  let cleaned = rawText.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  }

  const parsed = JSON.parse(cleaned) as Record<string, unknown>;
  const estimatedSeverity = normalizeSeverity(parsed.estimated_severity);
  const visibleDamageCategory =
    String(parsed.visible_damage_category ?? "").trim() || "unclassified_damage";
  const summary = String(parsed.summary ?? "").trim();
  const safetyConcerns = normalizeStringArray(parsed.safety_concerns);
  const recommendedInspectionActions = normalizeStringArray(
    parsed.recommended_inspection_actions
  );

  const rawConfidence = Number(parsed.confidence_score);
  const confidenceScore = Number(
    (Number.isFinite(rawConfidence)
      ? Math.min(1, Math.max(0, rawConfidence))
      : 0.75
    ).toFixed(4)
  );

  if (!summary) {
    throw new Error("Vision AI response did not include a damage summary.");
  }

  return {
    provider,
    modelVersion,
    visibleDamageCategory,
    estimatedSeverity,
    estimatedDamageLevel: severityToDamageLevel(estimatedSeverity),
    summary,
    safetyConcerns,
    recommendedInspectionActions,
    confidenceScore,
    rawAnalysis: {
      provider,
      model: modelVersion,
      parsed: parsed as Json,
      provider_response: providerEnvelope,
    },
  };
}

export async function analyzeDamageWithVisionAI(
  report: VisionReportInput,
  images: VisionImageInput[]
): Promise<VisionAssessmentResult> {
  const cfg = getActiveVisionProvider();
  if (!cfg) {
    throw new Error("AI_INTEGRATION_REQUIRED");
  }

  const prompt = buildVisionPrompt(report, images);

  if (cfg.provider === "gemini") {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      cfg.model
    )}:generateContent`;

    const parts: Array<Record<string, unknown>> = [{ text: prompt }];
    for (const img of images) {
      parts.push({
        inline_data: {
          mime_type: img.mimeType,
          data: img.base64Data,
        },
      });
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": cfg.apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              visible_damage_category: { type: "STRING" },
              estimated_severity: {
                type: "STRING",
                enum: ["Low", "Medium", "High", "Critical"],
              },
              summary: { type: "STRING" },
              safety_concerns: { type: "ARRAY", items: { type: "STRING" } },
              recommended_inspection_actions: {
                type: "ARRAY",
                items: { type: "STRING" },
              },
              confidence_score: { type: "NUMBER" },
            },
            required: [
              "visible_damage_category",
              "estimated_severity",
              "summary",
              "safety_concerns",
              "recommended_inspection_actions",
              "confidence_score",
            ],
          },
        },
      }),
    });

    const data = (await res.json()) as Record<string, unknown>;
    if (!res.ok) {
      const errObj = data.error as { message?: string } | undefined;
      throw new Error(
        errObj?.message || `Gemini API error (${res.status})`
      );
    }

    const candidates = data.candidates as
      | Array<{ content?: { parts?: Array<{ text?: string }> } }>
      | undefined;
    const text = candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error("Gemini API returned an empty assessment response.");
    }

    return parseAndValidateVisionJson(text, "gemini", cfg.model, data as Json);
  }

  // OpenAI vision chat completions
  const content: Array<Record<string, unknown>> = [{ type: "text", text: prompt }];
  for (const img of images) {
    content.push({
      type: "image_url",
      image_url: {
        url: `data:${img.mimeType};base64,${img.base64Data}`,
      },
    });
  }

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are a structural and emergency disaster damage inspector. Always output valid JSON.",
        },
        { role: "user", content },
      ],
    }),
  });

  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    const errObj = data.error as { message?: string } | undefined;
    throw new Error(errObj?.message || `OpenAI API error (${res.status})`);
  }

  const choices = data.choices as
    | Array<{ message?: { content?: string } }>
    | undefined;
  const text = choices?.[0]?.message?.content;
  if (!text) {
    throw new Error("OpenAI API returned an empty assessment response.");
  }

  return parseAndValidateVisionJson(text, "openai", cfg.model, data as Json);
}
