export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "citizen" | "agent" | "admin";
export type DisasterType =
  | "flood"
  | "earthquake"
  | "cyclone"
  | "wildfire"
  | "landslide"
  | "structural_collapse"
  | "chemical_spill"
  | "other";
export type SeverityLevel = "low" | "medium" | "high" | "critical";
export type ReportStatus =
  | "submitted"
  | "triaged"
  | "in_progress"
  | "resolved"
  | "archived";
export type TaskCategory =
  | "search_rescue"
  | "medical_aid"
  | "shelter"
  | "water_sanitation"
  | "power_comms"
  | "infrastructure_repair"
  | "supply_delivery"
  | "damage_verification";
export type TaskStatus =
  | "pending"
  | "assigned"
  | "accepted"
  | "in_progress"
  | "verification_needed"
  | "completed"
  | "cancelled";
export type PriorityTier = "P1_CRITICAL" | "P2_HIGH" | "P3_MEDIUM" | "P4_LOW";
export type EvidenceVerificationStatus = "pending" | "approved" | "rejected";
export type AssessmentReviewStatus = "pending_review" | "approved" | "corrected";
export type DamageLevel = "minimal" | "moderate" | "severe" | "catastrophic";
export type NotificationType =
  | "info"
  | "assignment"
  | "status_change"
  | "priority_alert"
  | "evidence_review"
  | "system";

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      ai_assessments: {
        Row: {
          assessed_by: string | null;
          confidence_score: number;
          created_at: string;
          detected_hazards: string[];
          estimated_damage_level: DamageLevel;
          estimated_severity: SeverityLevel;
          id: string;
          model_version: string;
          provider: string;
          raw_analysis: NonNullable<Json>;
          recommended_actions: string[];
          recommended_inspection_actions: string[];
          report_id: string;
          review_notes: string | null;
          review_status: AssessmentReviewStatus;
          reviewed_at: string | null;
          reviewed_by: string | null;
          safety_concerns: string[];
          summary: string;
          updated_at: string;
          visible_damage_category: string;
        };
        Insert: {
          assessed_by?: string | null;
          confidence_score: number;
          created_at?: string;
          detected_hazards?: string[];
          estimated_damage_level: DamageLevel;
          estimated_severity?: SeverityLevel;
          id?: string;
          model_version?: string;
          provider?: string;
          raw_analysis?: NonNullable<Json>;
          recommended_actions?: string[];
          recommended_inspection_actions?: string[];
          report_id: string;
          review_notes?: string | null;
          review_status?: AssessmentReviewStatus;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          safety_concerns?: string[];
          summary: string;
          updated_at?: string;
          visible_damage_category?: string;
        };
        Update: {
          assessed_by?: string | null;
          confidence_score?: number;
          created_at?: string;
          detected_hazards?: string[];
          estimated_damage_level?: DamageLevel;
          estimated_severity?: SeverityLevel;
          id?: string;
          model_version?: string;
          provider?: string;
          raw_analysis?: NonNullable<Json>;
          recommended_actions?: string[];
          recommended_inspection_actions?: string[];
          report_id?: string;
          review_notes?: string | null;
          review_status?: AssessmentReviewStatus;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          safety_concerns?: string[];
          summary?: string;
          updated_at?: string;
          visible_damage_category?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_assessments_assessed_by_fkey";
            columns: ["assessed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ai_assessments_report_id_fkey";
            columns: ["report_id"];
            isOneToOne: false;
            referencedRelation: "disaster_reports";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ai_assessments_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          actor_role: string | null;
          created_at: string;
          entity_id: string;
          entity_type: string;
          id: number;
          metadata: NonNullable<Json>;
        };
        Insert: {
          action: string;
          actor_id?: string | null;
          actor_role?: string | null;
          created_at?: string;
          entity_id: string;
          entity_type: string;
          id?: never;
          metadata?: NonNullable<Json>;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          actor_role?: string | null;
          created_at?: string;
          entity_id?: string;
          entity_type?: string;
          id?: never;
          metadata?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      disaster_reports: {
        Row: {
          affected_people: number;
          assigned_agent_id: string | null;
          created_at: string;
          description: string;
          disaster_type: DisasterType;
          id: string;
          infrastructure_impact: string | null;
          latitude: number | null;
          location_name: string;
          longitude: number | null;
          report_code: string;
          reported_at: string;
          reporter_id: string;
          severity: SeverityLevel;
          status: ReportStatus;
          title: string;
          updated_at: string;
        };
        Insert: {
          affected_people?: number;
          assigned_agent_id?: string | null;
          created_at?: string;
          description: string;
          disaster_type: DisasterType;
          id?: string;
          infrastructure_impact?: string | null;
          latitude?: number | null;
          location_name: string;
          longitude?: number | null;
          report_code?: string;
          reported_at?: string;
          reporter_id: string;
          severity?: SeverityLevel;
          status?: ReportStatus;
          title: string;
          updated_at?: string;
        };
        Update: {
          affected_people?: number;
          assigned_agent_id?: string | null;
          created_at?: string;
          description?: string;
          disaster_type?: DisasterType;
          id?: string;
          infrastructure_impact?: string | null;
          latitude?: number | null;
          location_name?: string;
          longitude?: number | null;
          report_code?: string;
          reported_at?: string;
          reporter_id?: string;
          severity?: SeverityLevel;
          status?: ReportStatus;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "disaster_reports_assigned_agent_id_fkey";
            columns: ["assigned_agent_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "disaster_reports_reporter_id_fkey";
            columns: ["reporter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      notifications: {
        Row: {
          created_at: string;
          id: string;
          is_read: boolean;
          message: string;
          read_at: string | null;
          related_report_id: string | null;
          related_task_id: string | null;
          title: string;
          type: NotificationType;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          is_read?: boolean;
          message: string;
          read_at?: string | null;
          related_report_id?: string | null;
          related_task_id?: string | null;
          title: string;
          type?: NotificationType;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_read?: boolean;
          message?: string;
          read_at?: string | null;
          related_report_id?: string | null;
          related_task_id?: string | null;
          title?: string;
          type?: NotificationType;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_related_report_id_fkey";
            columns: ["related_report_id"];
            isOneToOne: false;
            referencedRelation: "disaster_reports";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_related_task_id_fkey";
            columns: ["related_task_id"];
            isOneToOne: false;
            referencedRelation: "recovery_tasks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      priority_scores: {
        Row: {
          affected_population_score: number;
          assessment_id: string | null;
          composite_score: number;
          created_at: string;
          damage_severity_score: number;
          id: string;
          impact_score: number;
          infrastructure_importance_score: number;
          is_overridden: boolean;
          overridden_at: string | null;
          overridden_by: string | null;
          override_reason: string | null;
          priority_tier: PriorityTier;
          rationale: string | null;
          report_id: string;
          safety_urgency_score: number;
          scored_by: string | null;
          updated_at: string;
          urgency_score: number;
          vulnerability_score: number;
        };
        Insert: {
          affected_population_score?: number;
          assessment_id?: string | null;
          composite_score: number;
          created_at?: string;
          damage_severity_score?: number;
          id?: string;
          impact_score: number;
          infrastructure_importance_score?: number;
          is_overridden?: boolean;
          overridden_at?: string | null;
          overridden_by?: string | null;
          override_reason?: string | null;
          priority_tier: PriorityTier;
          rationale?: string | null;
          report_id: string;
          safety_urgency_score?: number;
          scored_by?: string | null;
          updated_at?: string;
          urgency_score: number;
          vulnerability_score: number;
        };
        Update: {
          affected_population_score?: number;
          assessment_id?: string | null;
          composite_score?: number;
          created_at?: string;
          damage_severity_score?: number;
          id?: string;
          impact_score?: number;
          infrastructure_importance_score?: number;
          is_overridden?: boolean;
          overridden_at?: string | null;
          overridden_by?: string | null;
          override_reason?: string | null;
          priority_tier?: PriorityTier;
          rationale?: string | null;
          report_id?: string;
          safety_urgency_score?: number;
          scored_by?: string | null;
          updated_at?: string;
          urgency_score?: number;
          vulnerability_score?: number;
        };
        Relationships: [
          {
            foreignKeyName: "priority_scores_assessment_id_fkey";
            columns: ["assessment_id"];
            isOneToOne: false;
            referencedRelation: "ai_assessments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "priority_scores_overridden_by_fkey";
            columns: ["overridden_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "priority_scores_report_id_fkey";
            columns: ["report_id"];
            isOneToOne: true;
            referencedRelation: "disaster_reports";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "priority_scores_scored_by_fkey";
            columns: ["scored_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          is_active: boolean;
          organization: string | null;
          phone: string | null;
          region: string | null;
          role: UserRole;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          email: string;
          full_name?: string;
          id: string;
          is_active?: boolean;
          organization?: string | null;
          phone?: string | null;
          region?: string | null;
          role?: UserRole;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          is_active?: boolean;
          organization?: string | null;
          phone?: string | null;
          region?: string | null;
          role?: UserRole;
          updated_at?: string;
        };
        Relationships: [];
      };
      recovery_evidence: {
        Row: {
          created_at: string;
          file_name: string;
          file_size_bytes: number;
          id: string;
          mime_type: string;
          notes: string | null;
          report_id: string;
          storage_bucket: string;
          storage_path: string;
          task_id: string;
          uploaded_by: string;
          verification_status: EvidenceVerificationStatus;
          verified_at: string | null;
          verified_by: string | null;
        };
        Insert: {
          created_at?: string;
          file_name: string;
          file_size_bytes: number;
          id?: string;
          mime_type: string;
          notes?: string | null;
          report_id: string;
          storage_bucket?: string;
          storage_path: string;
          task_id: string;
          uploaded_by: string;
          verification_status?: EvidenceVerificationStatus;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Update: {
          created_at?: string;
          file_name?: string;
          file_size_bytes?: number;
          id?: string;
          mime_type?: string;
          notes?: string | null;
          report_id?: string;
          storage_bucket?: string;
          storage_path?: string;
          task_id?: string;
          uploaded_by?: string;
          verification_status?: EvidenceVerificationStatus;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "recovery_evidence_report_id_fkey";
            columns: ["report_id"];
            isOneToOne: false;
            referencedRelation: "disaster_reports";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recovery_evidence_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "recovery_tasks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recovery_evidence_uploaded_by_fkey";
            columns: ["uploaded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recovery_evidence_verified_by_fkey";
            columns: ["verified_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      recovery_tasks: {
        Row: {
          accepted_at: string | null;
          accepted_by: string | null;
          assigned_to: string | null;
          category: TaskCategory;
          completed_at: string | null;
          created_at: string;
          created_by: string;
          description: string;
          due_at: string | null;
          id: string;
          priority: SeverityLevel;
          report_id: string;
          status: TaskStatus;
          task_code: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          assigned_to?: string | null;
          category: TaskCategory;
          completed_at?: string | null;
          created_at?: string;
          created_by: string;
          description: string;
          due_at?: string | null;
          id?: string;
          priority?: SeverityLevel;
          report_id: string;
          status?: TaskStatus;
          task_code?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          assigned_to?: string | null;
          category?: TaskCategory;
          completed_at?: string | null;
          created_at?: string;
          created_by?: string;
          description?: string;
          due_at?: string | null;
          id?: string;
          priority?: SeverityLevel;
          report_id?: string;
          status?: TaskStatus;
          task_code?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recovery_tasks_assigned_to_fkey";
            columns: ["assigned_to"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recovery_tasks_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recovery_tasks_report_id_fkey";
            columns: ["report_id"];
            isOneToOne: false;
            referencedRelation: "disaster_reports";
            referencedColumns: ["id"];
          }
        ];
      };
      report_images: {
        Row: {
          caption: string | null;
          created_at: string;
          file_name: string;
          file_size_bytes: number;
          id: string;
          mime_type: string;
          report_id: string;
          storage_bucket: string;
          storage_path: string;
          uploaded_by: string;
        };
        Insert: {
          caption?: string | null;
          created_at?: string;
          file_name: string;
          file_size_bytes: number;
          id?: string;
          mime_type: string;
          report_id: string;
          storage_bucket?: string;
          storage_path: string;
          uploaded_by: string;
        };
        Update: {
          caption?: string | null;
          created_at?: string;
          file_name?: string;
          file_size_bytes?: number;
          id?: string;
          mime_type?: string;
          report_id?: string;
          storage_bucket?: string;
          storage_path?: string;
          uploaded_by?: string;
        };
        Relationships: [
          {
            foreignKeyName: "report_images_report_id_fkey";
            columns: ["report_id"];
            isOneToOne: false;
            referencedRelation: "disaster_reports";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "report_images_uploaded_by_fkey";
            columns: ["uploaded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      task_updates: {
        Row: {
          author_id: string;
          created_at: string;
          id: string;
          new_status: string | null;
          note: string;
          previous_status: string | null;
          progress_percent: number;
          task_id: string;
        };
        Insert: {
          author_id: string;
          created_at?: string;
          id?: string;
          new_status?: string | null;
          note: string;
          previous_status?: string | null;
          progress_percent?: number;
          task_id: string;
        };
        Update: {
          author_id?: string;
          created_at?: string;
          id?: string;
          new_status?: string | null;
          note?: string;
          previous_status?: string | null;
          progress_percent?: number;
          task_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "task_updates_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "task_updates_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "recovery_tasks";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      bootstrap_initial_admin: {
        Args: { p_setup_key: string };
        Returns: boolean;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
