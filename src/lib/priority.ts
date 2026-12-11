import type {
  DisasterType,
  PriorityTier,
  SeverityLevel,
} from "@/types/database";

export interface PriorityInputs {
  severity: SeverityLevel;
  disasterType: DisasterType;
  description: string;
  infrastructureImpact: string | null;
  affectedPeople: number;
  safetyConcernsCount?: number;
}

export interface PriorityBreakdown {
  damage_severity_score: number;
  safety_urgency_score: number;
  infrastructure_importance_score: number;
  affected_population_score: number;
  urgency_score: number;
  impact_score: number;
  vulnerability_score: number;
  composite_score: number;
  priority_tier: PriorityTier;
  rationale: string;
}

const SEVERITY_SCORE_MAP: Record<SeverityLevel, number> = {
  low: 22,
  medium: 50,
  high: 76,
  critical: 95,
};

const CRITICAL_SAFETY_KEYWORDS = [
  "trapped",
  "collapse",
  "collapsed",
  "gas",
  "chemical",
  "fire",
  "injured",
  "live wire",
  "electrical",
  "submerged",
  "rising water",
  "evacuation",
  "toxic",
  "casualty",
];

const CRITICAL_INFRASTRUCTURE_KEYWORDS = [
  "hospital",
  "clinic",
  "bridge",
  "substation",
  "power",
  "grid",
  "water treatment",
  "dam",
  "highway",
  "railway",
  "school",
  "telecom",
  "communications",
  "airport",
];

export function priorityTierFromScore(score: number): PriorityTier {
  const rounded = Math.round(score);
  if (rounded >= 80) return "P1_CRITICAL";
  if (rounded >= 60) return "P2_HIGH";
  if (rounded >= 35) return "P3_MEDIUM";
  return "P4_LOW";
}

export function computeCompositeFromComponents(components: {
  damage_severity_score: number;
  safety_urgency_score: number;
  infrastructure_importance_score: number;
  affected_population_score: number;
}): { composite_score: number; priority_tier: PriorityTier } {
  const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)));
  const damage = clamp(components.damage_severity_score);
  const safety = clamp(components.safety_urgency_score);
  const infra = clamp(components.infrastructure_importance_score);
  const pop = clamp(components.affected_population_score);

  const composite_score = Math.round(
    damage * 0.35 + safety * 0.30 + infra * 0.20 + pop * 0.15
  );

  return {
    composite_score,
    priority_tier: priorityTierFromScore(composite_score),
  };
}

export function calculatePriorityBreakdown(input: PriorityInputs): PriorityBreakdown {
  const damage_severity_score = SEVERITY_SCORE_MAP[input.severity];

  const descLower = input.description.toLowerCase();
  const safetySignals = CRITICAL_SAFETY_KEYWORDS.filter((kw) =>
    descLower.includes(kw)
  ).length;
  const typeUrgencyBonus =
    input.disasterType === "structural_collapse" ||
    input.disasterType === "chemical_spill"
      ? 18
      : input.disasterType === "wildfire" || input.disasterType === "earthquake"
      ? 12
      : 6;

  const safety_urgency_score = Math.min(
    100,
    Math.max(
      10,
      Math.round(
        damage_severity_score * 0.65 +
          typeUrgencyBonus +
          (input.safetyConcernsCount ?? 0) * 6 +
          safetySignals * 7
      )
    )
  );

  const infraLower = `${input.infrastructureImpact ?? ""} ${input.description}`.toLowerCase();
  const infraSignals = CRITICAL_INFRASTRUCTURE_KEYWORDS.filter((kw) =>
    infraLower.includes(kw)
  ).length;
  const hasExplicitInfra = Boolean(input.infrastructureImpact?.trim());
  const infrastructure_importance_score = Math.min(
    100,
    Math.max(
      10,
      Math.round(
        (hasExplicitInfra ? 42 : 18) +
          infraSignals * 12 +
          damage_severity_score * 0.25
      )
    )
  );

  const people = Math.max(0, input.affectedPeople);
  let affected_population_score = 10;
  if (people > 0) {
    affected_population_score = Math.min(
      100,
      Math.max(15, Math.round(15 + Math.log10(people + 1) * 26))
    );
  }

  const { composite_score, priority_tier } = computeCompositeFromComponents({
    damage_severity_score,
    safety_urgency_score,
    infrastructure_importance_score,
    affected_population_score,
  });

  const rationale = `Weighted score ${composite_score}/100 = Damage Severity (${damage_severity_score}×35%) + Safety Urgency (${safety_urgency_score}×30%) + Infrastructure (${infrastructure_importance_score}×20%) + Affected Population (${affected_population_score}×15%).`;

  return {
    damage_severity_score,
    safety_urgency_score,
    infrastructure_importance_score,
    affected_population_score,
    urgency_score: safety_urgency_score,
    impact_score: infrastructure_importance_score,
    vulnerability_score: affected_population_score,
    composite_score,
    priority_tier,
    rationale,
  };
}
