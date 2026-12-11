import type {
  DisasterType,
  EvidenceVerificationStatus,
  PriorityTier,
  ReportStatus,
  SeverityLevel,
  TaskCategory,
  TaskStatus,
  UserRole,
} from "@/types/database";

export const DISASTER_TYPES: { value: DisasterType; label: string }[] = [
  { value: "flood", label: "Flood" },
  { value: "earthquake", label: "Earthquake" },
  { value: "cyclone", label: "Cyclone / Hurricane" },
  { value: "wildfire", label: "Wildfire" },
  { value: "landslide", label: "Landslide" },
  { value: "structural_collapse", label: "Structural Collapse" },
  { value: "chemical_spill", label: "Chemical Spill" },
  { value: "other", label: "Other Emergency" },
];

export const SEVERITY_LEVELS: { value: SeverityLevel; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

export const REPORT_STATUSES: { value: ReportStatus; label: string }[] = [
  { value: "submitted", label: "Submitted" },
  { value: "triaged", label: "Triaged" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "archived", label: "Archived" },
];

export const TASK_CATEGORIES: { value: TaskCategory; label: string }[] = [
  { value: "search_rescue", label: "Search & Rescue" },
  { value: "medical_aid", label: "Medical Aid" },
  { value: "shelter", label: "Emergency Shelter" },
  { value: "water_sanitation", label: "Water & Sanitation" },
  { value: "power_comms", label: "Power & Comms" },
  { value: "infrastructure_repair", label: "Infrastructure Repair" },
  { value: "supply_delivery", label: "Supply Delivery" },
  { value: "damage_verification", label: "Damage Verification" },
];

export const TASK_STATUSES: { value: TaskStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "assigned", label: "Assigned" },
  { value: "accepted", label: "Accepted" },
  { value: "in_progress", label: "In Progress" },
  { value: "verification_needed", label: "Verification Needed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export function priorityTierLabel(tier: PriorityTier | string): string {
  switch (tier) {
    case "P1_CRITICAL":
      return "Critical";
    case "P2_HIGH":
      return "High";
    case "P3_MEDIUM":
      return "Medium";
    default:
      return "Low";
  }
}

export function severityBadgeClass(severity: SeverityLevel | string): string {
  switch (severity) {
    case "critical":
      return "bg-red-500/15 text-red-300 border-red-500/40";
    case "high":
      return "bg-orange-500/15 text-orange-300 border-orange-500/40";
    case "medium":
      return "bg-amber-500/15 text-amber-300 border-amber-500/40";
    default:
      return "bg-sky-500/15 text-sky-300 border-sky-500/40";
  }
}

export function priorityBadgeClass(tier: PriorityTier | string): string {
  switch (tier) {
    case "P1_CRITICAL":
      return "bg-red-500/20 text-red-300 border-red-500/40";
    case "P2_HIGH":
      return "bg-orange-500/20 text-orange-300 border-orange-500/40";
    case "P3_MEDIUM":
      return "bg-amber-500/20 text-amber-300 border-amber-500/40";
    default:
      return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40";
  }
}

export function statusBadgeClass(
  status: ReportStatus | TaskStatus | EvidenceVerificationStatus | string
): string {
  switch (status) {
    case "resolved":
    case "completed":
    case "approved":
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/40";
    case "in_progress":
    case "assigned":
    case "accepted":
    case "triaged":
      return "bg-blue-500/15 text-blue-300 border-blue-500/40";
    case "verification_needed":
    case "pending":
      return "bg-amber-500/15 text-amber-300 border-amber-500/40";
    case "rejected":
    case "cancelled":
      return "bg-rose-500/15 text-rose-300 border-rose-500/40";
    default:
      return "bg-slate-500/20 text-slate-300 border-slate-500/40";
  }
}

export function roleBadgeClass(role: UserRole | string): string {
  switch (role) {
    case "admin":
      return "bg-purple-500/20 text-purple-300 border-purple-500/40";
    case "agent":
      return "bg-cyan-500/20 text-cyan-300 border-cyan-500/40";
    default:
      return "bg-slate-600/30 text-slate-200 border-slate-500/40";
  }
}

export function formatLabel(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
