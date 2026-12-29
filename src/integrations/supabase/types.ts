export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      _import_sql_staging: {
        Row: {
          body: string
          id: number
        }
        ComputedFields: never
        Insert: {
          body: string
          id: number
        }
        Update: {
          body?: string
          id?: number
        }
        Relationships: []
      }
      admin_audit_log: {
        Row: {
          action: string
          at: string
          client_id: string | null
          id: number
          new_value: Json | null
          old_value: Json | null
          organization_id: string | null
          target_id: string | null
          target_table: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          at?: string
          client_id?: string | null
          id?: never
          new_value?: Json | null
          old_value?: Json | null
          organization_id?: string | null
          target_id?: string | null
          target_table: string
          user_id?: string | null
        }
        Update: {
          action?: string
          at?: string
          client_id?: string | null
          id?: never
          new_value?: Json | null
          old_value?: Json | null
          organization_id?: string | null
          target_id?: string | null
          target_table?: string
          user_id?: string | null
        }
        Relationships: []
      }
      admin_jobs: {
        Row: {
          attempts: number
          client_id: string | null
          created_at: string
          created_by: string | null
          error: string | null
          finished_at: string | null
          id: string
          job_type: string
          locked_until: string | null
          max_attempts: number
          organization_id: string
          progress: number
          result: Json | null
          started_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          error?: string | null
          finished_at?: string | null
          id?: string
          job_type: string
          locked_until?: string | null
          max_attempts?: number
          organization_id: string
          progress?: number
          result?: Json | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          error?: string | null
          finished_at?: string | null
          id?: string
          job_type?: string
          locked_until?: string | null
          max_attempts?: number
          organization_id?: string
          progress?: number
          result?: Json | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      ads_approvals: {
        Row: {
          action_id: string
          changelog_id: string | null
          client_id: string
          created_at: string
          current_value: string | null
          customer_id: string
          decided_at: string | null
          decided_by: string | null
          entity: string | null
          estimated_impact: string | null
          expires_at: string | null
          id: string
          payload: NonNullable<Json>
          proposed_value: string | null
          rationale: string | null
          run_id: string
          status: string
          type: string
        }
        ComputedFields: never
        Insert: {
          action_id: string
          changelog_id?: string | null
          client_id: string
          created_at?: string
          current_value?: string | null
          customer_id: string
          decided_at?: string | null
          decided_by?: string | null
          entity?: string | null
          estimated_impact?: string | null
          expires_at?: string | null
          id?: string
          payload?: NonNullable<Json>
          proposed_value?: string | null
          rationale?: string | null
          run_id: string
          status?: string
          type: string
        }
        Update: {
          action_id?: string
          changelog_id?: string | null
          client_id?: string
          created_at?: string
          current_value?: string | null
          customer_id?: string
          decided_at?: string | null
          decided_by?: string | null
          entity?: string | null
          estimated_impact?: string | null
          expires_at?: string | null
          id?: string
          payload?: NonNullable<Json>
          proposed_value?: string | null
          rationale?: string | null
          run_id?: string
          status?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ads_approvals_changelog_id_fkey"
            columns: ["changelog_id"]
            isOneToOne: false
            referencedRelation: "ads_changelog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ads_approvals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ads_autopilot_config: {
        Row: {
          autonomy_level: number
          client_id: string
          conversion_lag_days: number
          industry: string
          kill_switch: boolean
          languages: string[]
          min_conversions_baseline: number
          min_conversions_for_budget_rec: number
          monthly_budget_chf: number
          no_touch_campaigns: string[]
          notes: string | null
          notes_updated_at: string | null
          observe_only: boolean
          season_high: string[]
          season_low: string[]
          target_cpa_chf: number | null
          target_roas: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          autonomy_level?: number
          client_id: string
          conversion_lag_days?: number
          industry?: string
          kill_switch?: boolean
          languages?: string[]
          min_conversions_baseline?: number
          min_conversions_for_budget_rec?: number
          monthly_budget_chf?: number
          no_touch_campaigns?: string[]
          notes?: string | null
          notes_updated_at?: string | null
          observe_only?: boolean
          season_high?: string[]
          season_low?: string[]
          target_cpa_chf?: number | null
          target_roas?: number | null
          updated_at?: string
        }
        Update: {
          autonomy_level?: number
          client_id?: string
          conversion_lag_days?: number
          industry?: string
          kill_switch?: boolean
          languages?: string[]
          min_conversions_baseline?: number
          min_conversions_for_budget_rec?: number
          monthly_budget_chf?: number
          no_touch_campaigns?: string[]
          notes?: string | null
          notes_updated_at?: string | null
          observe_only?: boolean
          season_high?: string[]
          season_low?: string[]
          target_cpa_chf?: number | null
          target_roas?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ads_autopilot_config_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ads_change_events: {
        Row: {
          campaign: string | null
          changed_fields: string
          client_id: string
          created_at: string
          customer_id: string
          event_resource: string
          id: string
          is_bidding_change: boolean
          occurred_at: string
          resource_type: string
          source: string
          user_email: string
        }
        ComputedFields: never
        Insert: {
          campaign?: string | null
          changed_fields?: string
          client_id: string
          created_at?: string
          customer_id: string
          event_resource: string
          id?: string
          is_bidding_change?: boolean
          occurred_at: string
          resource_type: string
          source?: string
          user_email?: string
        }
        Update: {
          campaign?: string | null
          changed_fields?: string
          client_id?: string
          created_at?: string
          customer_id?: string
          event_resource?: string
          id?: string
          is_bidding_change?: boolean
          occurred_at?: string
          resource_type?: string
          source?: string
          user_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "ads_change_events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ads_changelog: {
        Row: {
          action_class: string
          action_type: string
          after_value: string | null
          approved_by: string | null
          before_value: string | null
          client_id: string
          created_at: string
          customer_id: string
          entity: string | null
          id: string
          rationale: string | null
          recommendation: string | null
          run_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          action_class: string
          action_type: string
          after_value?: string | null
          approved_by?: string | null
          before_value?: string | null
          client_id: string
          created_at?: string
          customer_id: string
          entity?: string | null
          id?: string
          rationale?: string | null
          recommendation?: string | null
          run_id: string
          status?: string
        }
        Update: {
          action_class?: string
          action_type?: string
          after_value?: string | null
          approved_by?: string | null
          before_value?: string | null
          client_id?: string
          created_at?: string
          customer_id?: string
          entity?: string | null
          id?: string
          rationale?: string | null
          recommendation?: string | null
          run_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ads_changelog_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ads_guardian_log: {
        Row: {
          checked_at: string
          client_id: string
          findings: NonNullable<Json>
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          client_id: string
          findings?: NonNullable<Json>
          id?: string
          status: string
        }
        Update: {
          checked_at?: string
          client_id?: string
          findings?: NonNullable<Json>
          id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "ads_guardian_log_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ads_outcome_reviews: {
        Row: {
          action_type: string
          avoided_waste_chf: number | null
          changelog_id: string
          client_id: string
          confounders: NonNullable<Json>
          id: string
          metric_after: NonNullable<Json>
          metric_before: NonNullable<Json>
          review_window: string
          reviewed_at: string
          verdict: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          avoided_waste_chf?: number | null
          changelog_id: string
          client_id: string
          confounders?: NonNullable<Json>
          id?: string
          metric_after?: NonNullable<Json>
          metric_before?: NonNullable<Json>
          review_window: string
          reviewed_at?: string
          verdict: string
        }
        Update: {
          action_type?: string
          avoided_waste_chf?: number | null
          changelog_id?: string
          client_id?: string
          confounders?: NonNullable<Json>
          id?: string
          metric_after?: NonNullable<Json>
          metric_before?: NonNullable<Json>
          review_window?: string
          reviewed_at?: string
          verdict?: string
        }
        Relationships: [
          {
            foreignKeyName: "ads_outcome_reviews_changelog_id_fkey"
            columns: ["changelog_id"]
            isOneToOne: false
            referencedRelation: "ads_changelog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ads_outcome_reviews_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ads_recommendation_outcomes: {
        Row: {
          after_value: number | null
          before_value: number | null
          campaign: string | null
          client_id: string
          delta_pct: number | null
          id: string
          measured_at: string
          metric_primary: string
          metrics: NonNullable<Json>
          reason: string
          recommendation_id: string
          verdict: string
          window_days: number
        }
        ComputedFields: never
        Insert: {
          after_value?: number | null
          before_value?: number | null
          campaign?: string | null
          client_id: string
          delta_pct?: number | null
          id?: string
          measured_at?: string
          metric_primary: string
          metrics?: NonNullable<Json>
          reason?: string
          recommendation_id: string
          verdict: string
          window_days: number
        }
        Update: {
          after_value?: number | null
          before_value?: number | null
          campaign?: string | null
          client_id?: string
          delta_pct?: number | null
          id?: string
          measured_at?: string
          metric_primary?: string
          metrics?: NonNullable<Json>
          reason?: string
          recommendation_id?: string
          verdict?: string
          window_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "ads_recommendation_outcomes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ads_recommendation_outcomes_recommendation_id_fkey"
            columns: ["recommendation_id"]
            isOneToOne: false
            referencedRelation: "ads_recommendations"
            referencedColumns: ["id"]
          },
        ]
      }
      ads_recommendations: {
        Row: {
          client_id: string
          created_at: string
          entity: string
          expected_impact: string | null
          id: string
          implementation_note: string | null
          implemented_at: string | null
          implemented_by: string | null
          last_seen_run: string
          rationale: string
          recommendation_type: string
          run_id: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          entity: string
          expected_impact?: string | null
          id?: string
          implementation_note?: string | null
          implemented_at?: string | null
          implemented_by?: string | null
          last_seen_run: string
          rationale?: string
          recommendation_type: string
          run_id: string
          status?: string
          title: string
        }
        Update: {
          client_id?: string
          created_at?: string
          entity?: string
          expected_impact?: string | null
          id?: string
          implementation_note?: string | null
          implemented_at?: string | null
          implemented_by?: string | null
          last_seen_run?: string
          rationale?: string
          recommendation_type?: string
          run_id?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "ads_recommendations_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_runs: {
        Row: {
          agent_name: string
          client_id: string
          created_at: string
          deploy_count: number
          duration_ms: number | null
          error_message: string | null
          health_score: number | null
          id: string
          metadata: NonNullable<Json>
          organization_id: string
          run_at: string
          status: string
          summary: string | null
        }
        ComputedFields: never
        Insert: {
          agent_name: string
          client_id: string
          created_at?: string
          deploy_count?: number
          duration_ms?: number | null
          error_message?: string | null
          health_score?: number | null
          id?: string
          metadata?: NonNullable<Json>
          organization_id: string
          run_at?: string
          status?: string
          summary?: string | null
        }
        Update: {
          agent_name?: string
          client_id?: string
          created_at?: string
          deploy_count?: number
          duration_ms?: number | null
          error_message?: string | null
          health_score?: number | null
          id?: string
          metadata?: NonNullable<Json>
          organization_id?: string
          run_at?: string
          status?: string
          summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_runs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ahrefs_cache: {
        Row: {
          endpoint: string
          fetched_at: string
          params: NonNullable<Json>
          params_hash: string
          response: NonNullable<Json>
          units: number
        }
        ComputedFields: never
        Insert: {
          endpoint: string
          fetched_at?: string
          params: NonNullable<Json>
          params_hash: string
          response: NonNullable<Json>
          units?: number
        }
        Update: {
          endpoint?: string
          fetched_at?: string
          params?: NonNullable<Json>
          params_hash?: string
          response?: NonNullable<Json>
          units?: number
        }
        Relationships: []
      }
      ai_crawler_hits: {
        Row: {
          at: string
          bot: string
          client_id: string
          hit_hash: string | null
          id: number
          organization_id: string
          status: number | null
          url: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          bot: string
          client_id: string
          hit_hash?: string | null
          id?: never
          organization_id: string
          status?: number | null
          url: string
        }
        Update: {
          at?: string
          bot?: string
          client_id?: string
          hit_hash?: string | null
          id?: never
          organization_id?: string
          status?: number | null
          url?: string
        }
        Relationships: []
      }
      ai_opportunity_states: {
        Row: {
          assignee: string | null
          assignee_user_id: string | null
          client_id: string
          created_at: string
          fingerprint: string
          id: string
          note: string | null
          organization_id: string
          resurface_on: string | null
          source: string | null
          status: string
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignee?: string | null
          assignee_user_id?: string | null
          client_id: string
          created_at?: string
          fingerprint: string
          id?: string
          note?: string | null
          organization_id: string
          resurface_on?: string | null
          source?: string | null
          status?: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          assignee?: string | null
          assignee_user_id?: string | null
          client_id?: string
          created_at?: string
          fingerprint?: string
          id?: string
          note?: string | null
          organization_id?: string
          resurface_on?: string | null
          source?: string | null
          status?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_opportunity_states_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_visibility_attribution: {
        Row: {
          client_id: string
          conversions: number | null
          engine: string
          events: NonNullable<Json>
          id: string
          report_id: string
          sessions: number | null
          updated_at: string
          visitors: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          client_id: string
          conversions?: number | null
          engine: string
          events?: NonNullable<Json>
          id?: string
          report_id: string
          sessions?: number | null
          updated_at?: string
          visitors?: NonNullable<Json>
        }
        Update: {
          client_id?: string
          conversions?: number | null
          engine?: string
          events?: NonNullable<Json>
          id?: string
          report_id?: string
          sessions?: number | null
          updated_at?: string
          visitors?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "ai_visibility_attribution_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_visibility_attribution_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "ai_visibility_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_visibility_brand_facts: {
        Row: {
          client_id: string
          facts: NonNullable<Json>
          needs_review: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          facts: NonNullable<Json>
          needs_review?: boolean
          updated_at?: string
        }
        Update: {
          client_id?: string
          facts?: NonNullable<Json>
          needs_review?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_visibility_brand_facts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_visibility_brand_history: {
        Row: {
          client_id: string
          data: NonNullable<Json>
          id: string
          point_date: string
          provider: string
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          data: NonNullable<Json>
          id?: string
          point_date: string
          provider?: string
          source: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          data?: NonNullable<Json>
          id?: string
          point_date?: string
          provider?: string
          source?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_visibility_brand_history_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_visibility_competitors: {
        Row: {
          active: boolean | null
          client_id: string
          created_at: string | null
          id: string
          name: string
          source: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          client_id: string
          created_at?: string | null
          id?: string
          name: string
          source?: string | null
        }
        Update: {
          active?: boolean | null
          client_id?: string
          created_at?: string | null
          id?: string
          name?: string
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_visibility_competitors_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_visibility_model_country: {
        Row: {
          client_id: string
          country: string
          id: string
          mentions: number | null
          model_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          country: string
          id?: string
          mentions?: number | null
          model_id: string
        }
        Update: {
          client_id?: string
          country?: string
          id?: string
          mentions?: number | null
          model_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_visibility_model_country_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_visibility_model_country_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "ai_visibility_models"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_visibility_models: {
        Row: {
          client_id: string
          id: string
          layer: string | null
          mentions: number | null
          model_name: string
          report_id: string
          sov: number | null
        }
        ComputedFields: never
        Insert: {
          client_id: string
          id?: string
          layer?: string | null
          mentions?: number | null
          model_name: string
          report_id: string
          sov?: number | null
        }
        Update: {
          client_id?: string
          id?: string
          layer?: string | null
          mentions?: number | null
          model_name?: string
          report_id?: string
          sov?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_visibility_models_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_visibility_models_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "ai_visibility_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_visibility_prompt_defs: {
        Row: {
          active: boolean | null
          client_id: string
          country: string | null
          created_at: string | null
          id: string
          intent: string | null
          language: string | null
          needs_review: boolean
          origin: string
          prompt: string
          prompt_type: string
          topic: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          client_id: string
          country?: string | null
          created_at?: string | null
          id?: string
          intent?: string | null
          language?: string | null
          needs_review?: boolean
          origin?: string
          prompt: string
          prompt_type?: string
          topic?: string | null
        }
        Update: {
          active?: boolean | null
          client_id?: string
          country?: string | null
          created_at?: string | null
          id?: string
          intent?: string | null
          language?: string | null
          needs_review?: boolean
          origin?: string
          prompt?: string
          prompt_type?: string
          topic?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_visibility_prompt_defs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_visibility_prompts: {
        Row: {
          brand_eval: Json | null
          brands_count: number | null
          checked_at: string | null
          client_id: string
          comp_positions: Json | null
          competitors: string[] | null
          country: string | null
          id: string
          intent: string | null
          is_opportunity: boolean | null
          platform: string | null
          position: string | null
          prompt: string
          prompt_type: string
          report_id: string
          response: string | null
          sentiment: string | null
          source_urls: string[] | null
          sources_count: number | null
          status: string | null
          topic: string | null
        }
        ComputedFields: never
        Insert: {
          brand_eval?: Json | null
          brands_count?: number | null
          checked_at?: string | null
          client_id: string
          comp_positions?: Json | null
          competitors?: string[] | null
          country?: string | null
          id?: string
          intent?: string | null
          is_opportunity?: boolean | null
          platform?: string | null
          position?: string | null
          prompt: string
          prompt_type?: string
          report_id: string
          response?: string | null
          sentiment?: string | null
          source_urls?: string[] | null
          sources_count?: number | null
          status?: string | null
          topic?: string | null
        }
        Update: {
          brand_eval?: Json | null
          brands_count?: number | null
          checked_at?: string | null
          client_id?: string
          comp_positions?: Json | null
          competitors?: string[] | null
          country?: string | null
          id?: string
          intent?: string | null
          is_opportunity?: boolean | null
          platform?: string | null
          position?: string | null
          prompt?: string
          prompt_type?: string
          report_id?: string
          response?: string | null
          sentiment?: string | null
          source_urls?: string[] | null
          sources_count?: number | null
          status?: string | null
          topic?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_visibility_prompts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_visibility_prompts_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "ai_visibility_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_visibility_reports: {
        Row: {
          citations: number | null
          citations_delta: number | null
          cited_pages: number | null
          cited_pages_delta: number | null
          client_id: string
          created_at: string | null
          id: string
          market: string | null
          measurement_version: string | null
          mentions: number | null
          mentions_delta: number | null
          parts: Json | null
          score: number
          score_delta: number | null
          score_raw: number | null
          snapshot_date: string
        }
        ComputedFields: never
        Insert: {
          citations?: number | null
          citations_delta?: number | null
          cited_pages?: number | null
          cited_pages_delta?: number | null
          client_id: string
          created_at?: string | null
          id?: string
          market?: string | null
          measurement_version?: string | null
          mentions?: number | null
          mentions_delta?: number | null
          parts?: Json | null
          score: number
          score_delta?: number | null
          score_raw?: number | null
          snapshot_date: string
        }
        Update: {
          citations?: number | null
          citations_delta?: number | null
          cited_pages?: number | null
          cited_pages_delta?: number | null
          client_id?: string
          created_at?: string | null
          id?: string
          market?: string | null
          measurement_version?: string | null
          mentions?: number | null
          mentions_delta?: number | null
          parts?: Json | null
          score?: number
          score_delta?: number | null
          score_raw?: number | null
          snapshot_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_visibility_reports_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_visibility_sources: {
        Row: {
          client_id: string
          domain: string
          id: string
          layer: string | null
          mentions: number | null
          report_id: string
          share: number | null
          traffic: number | null
          urls: number | null
        }
        ComputedFields: never
        Insert: {
          client_id: string
          domain: string
          id?: string
          layer?: string | null
          mentions?: number | null
          report_id: string
          share?: number | null
          traffic?: number | null
          urls?: number | null
        }
        Update: {
          client_id?: string
          domain?: string
          id?: string
          layer?: string | null
          mentions?: number | null
          report_id?: string
          share?: number | null
          traffic?: number | null
          urls?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_visibility_sources_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_visibility_sources_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "ai_visibility_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_visibility_sov: {
        Row: {
          brand: string
          client_id: string
          id: string
          is_self: boolean | null
          mentions: number | null
          report_id: string
          share: number | null
        }
        ComputedFields: never
        Insert: {
          brand: string
          client_id: string
          id?: string
          is_self?: boolean | null
          mentions?: number | null
          report_id: string
          share?: number | null
        }
        Update: {
          brand?: string
          client_id?: string
          id?: string
          is_self?: boolean | null
          mentions?: number | null
          report_id?: string
          share?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_visibility_sov_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_visibility_sov_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "ai_visibility_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_visibility_sync_runs: {
        Row: {
          clients: Json | null
          error: string | null
          finished_at: string | null
          id: string
          params: Json | null
          result: Json | null
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          clients?: Json | null
          error?: string | null
          finished_at?: string | null
          id: string
          params?: Json | null
          result?: Json | null
          started_at?: string
          status?: string
        }
        Update: {
          clients?: Json | null
          error?: string | null
          finished_at?: string | null
          id?: string
          params?: Json | null
          result?: Json | null
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      ai_visibility_topics: {
        Row: {
          client_id: string
          id: string
          intent: string | null
          mentions: number | null
          report_id: string
          topic: string
          visibility: number | null
          volume: number | null
        }
        ComputedFields: never
        Insert: {
          client_id: string
          id?: string
          intent?: string | null
          mentions?: number | null
          report_id: string
          topic: string
          visibility?: number | null
          volume?: number | null
        }
        Update: {
          client_id?: string
          id?: string
          intent?: string | null
          mentions?: number | null
          report_id?: string
          topic?: string
          visibility?: number | null
          volume?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_visibility_topics_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_visibility_topics_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "ai_visibility_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      analyse_worker_heartbeat: {
        Row: {
          consecutive_error_ticks: number
          duration_ms: number
          errors: number
          id: number
          jobs_processed: number
          last_error: string | null
          last_run_at: string
          last_sweep_at: string | null
          lease_holder: string | null
          lease_until: string | null
          source: string | null
        }
        ComputedFields: never
        Insert: {
          consecutive_error_ticks?: number
          duration_ms?: number
          errors?: number
          id?: number
          jobs_processed?: number
          last_error?: string | null
          last_run_at?: string
          last_sweep_at?: string | null
          lease_holder?: string | null
          lease_until?: string | null
          source?: string | null
        }
        Update: {
          consecutive_error_ticks?: number
          duration_ms?: number
          errors?: number
          id?: number
          jobs_processed?: number
          last_error?: string | null
          last_run_at?: string
          last_sweep_at?: string | null
          lease_holder?: string | null
          lease_until?: string | null
          source?: string | null
        }
        Relationships: []
      }
      api_cost_daily: {
        Row: {
          calls: number
          cost_usd: number
          day: string
          provider: string
          tokens_in: number
          tokens_out: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calls?: number
          cost_usd?: number
          day: string
          provider: string
          tokens_in?: number
          tokens_out?: number
          updated_at?: string
        }
        Update: {
          calls?: number
          cost_usd?: number
          day?: string
          provider?: string
          tokens_in?: number
          tokens_out?: number
          updated_at?: string
        }
        Relationships: []
      }
      app_access: {
        Row: {
          app: string
          created_at: string
          organization_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app: string
          created_at?: string
          organization_id: string
          user_id: string
        }
        Update: {
          app?: string
          created_at?: string
          organization_id?: string
          user_id?: string
        }
        Relationships: []
      }
      app_notifications: {
        Row: {
          body: string | null
          client_id: string | null
          created_at: string
          dedupe_key: string | null
          id: string
          kind: string
          link_section: string | null
          organization_id: string
          read_at: string | null
          recipient_user_id: string | null
          severity: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          client_id?: string | null
          created_at?: string
          dedupe_key?: string | null
          id?: string
          kind: string
          link_section?: string | null
          organization_id: string
          read_at?: string | null
          recipient_user_id?: string | null
          severity?: string
          title: string
        }
        Update: {
          body?: string | null
          client_id?: string | null
          created_at?: string
          dedupe_key?: string | null
          id?: string
          kind?: string
          link_section?: string | null
          organization_id?: string
          read_at?: string | null
          recipient_user_id?: string | null
          severity?: string
          title?: string
        }
        Relationships: []
      }
      app_users: {
        Row: {
          created_at: string
          id: string
          invited_by: string | null
          organization_id: string
          role: Database["public"]["Enums"]["org_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invited_by?: string | null
          organization_id: string
          role?: Database["public"]["Enums"]["org_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invited_by?: string | null
          organization_id?: string
          role?: Database["public"]["Enums"]["org_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_users_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      article_claims: {
        Row: {
          article_id: string
          claim_text: string
          claim_type: string | null
          client_id: string
          created_at: string
          id: string
          note: string | null
          project_id: string
          source_url: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          claim_text: string
          claim_type?: string | null
          client_id: string
          created_at?: string
          id?: string
          note?: string | null
          project_id: string
          source_url?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          article_id?: string
          claim_text?: string
          claim_type?: string | null
          client_id?: string
          created_at?: string
          id?: string
          note?: string | null
          project_id?: string
          source_url?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "article_claims_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "blog_articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_claims_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_claims_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "blog_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      article_versions: {
        Row: {
          article_id: string
          client_id: string
          content_html: string
          created_at: string
          created_by: string | null
          id: string
          project_id: string
          reason: string | null
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          article_id: string
          client_id: string
          content_html: string
          created_at?: string
          created_by?: string | null
          id?: string
          project_id: string
          reason?: string | null
          updated_at?: string
          version: number
        }
        Update: {
          article_id?: string
          client_id?: string
          content_html?: string
          created_at?: string
          created_by?: string | null
          id?: string
          project_id?: string
          reason?: string | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "article_versions_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "blog_articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_versions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_versions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "blog_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_runs: {
        Row: {
          audit_type: string
          client_id: string
          created_at: string
          error: string | null
          finished_at: string | null
          id: string
          input: NonNullable<Json>
          organization_id: string
          result: Json | null
          started_at: string | null
          status: Database["public"]["Enums"]["audit_status"]
          triggered_by: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audit_type?: string
          client_id: string
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          input?: NonNullable<Json>
          organization_id: string
          result?: Json | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["audit_status"]
          triggered_by: string
          updated_at?: string
        }
        Update: {
          audit_type?: string
          client_id?: string
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          input?: NonNullable<Json>
          organization_id?: string
          result?: Json | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["audit_status"]
          triggered_by?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_runs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_analysis_runs: {
        Row: {
          attempts: number
          client_id: string
          created_at: string
          created_by: string | null
          error: string | null
          events: NonNullable<Json>
          finished_at: string | null
          id: string
          locked_until: string | null
          percent: number
          project_id: string
          result: Json | null
          stage: string
          started_at: string | null
          state: NonNullable<Json>
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          client_id: string
          created_at?: string
          created_by?: string | null
          error?: string | null
          events?: NonNullable<Json>
          finished_at?: string | null
          id?: string
          locked_until?: string | null
          percent?: number
          project_id: string
          result?: Json | null
          stage?: string
          started_at?: string | null
          state?: NonNullable<Json>
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          client_id?: string
          created_at?: string
          created_by?: string | null
          error?: string | null
          events?: NonNullable<Json>
          finished_at?: string | null
          id?: string
          locked_until?: string | null
          percent?: number
          project_id?: string
          result?: Json | null
          stage?: string
          started_at?: string | null
          state?: NonNullable<Json>
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_analysis_runs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_analysis_runs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "blog_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_articles: {
        Row: {
          attempts: number
          client_id: string
          content_html: string | null
          created_at: string
          error: string | null
          excerpt: string | null
          featured_image: Json | null
          finished_at: string | null
          focus_keyword: string | null
          id: string
          job: NonNullable<Json>
          locked_until: string | null
          meta_description: string | null
          project_id: string
          published_at: string | null
          scheduled_for: string | null
          schema_jsonld: Json | null
          seo_title: string | null
          slug: string | null
          stage: string | null
          started_at: string | null
          status: string
          title: string | null
          topic_id: string | null
          updated_at: string
          version: number
          word_count: number | null
          wp_category_ids: number[] | null
          wp_edit_url: string | null
          wp_permalink: string | null
          wp_post_id: number | null
          wp_tag_names: string[] | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          client_id: string
          content_html?: string | null
          created_at?: string
          error?: string | null
          excerpt?: string | null
          featured_image?: Json | null
          finished_at?: string | null
          focus_keyword?: string | null
          id?: string
          job?: NonNullable<Json>
          locked_until?: string | null
          meta_description?: string | null
          project_id: string
          published_at?: string | null
          scheduled_for?: string | null
          schema_jsonld?: Json | null
          seo_title?: string | null
          slug?: string | null
          stage?: string | null
          started_at?: string | null
          status?: string
          title?: string | null
          topic_id?: string | null
          updated_at?: string
          version?: number
          word_count?: number | null
          wp_category_ids?: number[] | null
          wp_edit_url?: string | null
          wp_permalink?: string | null
          wp_post_id?: number | null
          wp_tag_names?: string[] | null
        }
        Update: {
          attempts?: number
          client_id?: string
          content_html?: string | null
          created_at?: string
          error?: string | null
          excerpt?: string | null
          featured_image?: Json | null
          finished_at?: string | null
          focus_keyword?: string | null
          id?: string
          job?: NonNullable<Json>
          locked_until?: string | null
          meta_description?: string | null
          project_id?: string
          published_at?: string | null
          scheduled_for?: string | null
          schema_jsonld?: Json | null
          seo_title?: string | null
          slug?: string | null
          stage?: string | null
          started_at?: string | null
          status?: string
          title?: string | null
          topic_id?: string | null
          updated_at?: string
          version?: number
          word_count?: number | null
          wp_category_ids?: number[] | null
          wp_edit_url?: string | null
          wp_permalink?: string | null
          wp_post_id?: number | null
          wp_tag_names?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "blog_articles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_articles_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "blog_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_articles_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "blog_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_competitors: {
        Row: {
          client_id: string
          created_at: string
          domain: string
          id: string
          project_id: string
          source: string
          updated_at: string
          validated: boolean
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          domain: string
          id?: string
          project_id: string
          source: string
          updated_at?: string
          validated?: boolean
        }
        Update: {
          client_id?: string
          created_at?: string
          domain?: string
          id?: string
          project_id?: string
          source?: string
          updated_at?: string
          validated?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "blog_competitors_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_competitors_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "blog_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_events: {
        Row: {
          actor: string | null
          article_id: string | null
          client_id: string
          created_at: string
          id: string
          payload: Json | null
          project_id: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          article_id?: string | null
          client_id: string
          created_at?: string
          id?: string
          payload?: Json | null
          project_id: string
          type: string
          updated_at?: string
        }
        Update: {
          actor?: string | null
          article_id?: string | null
          client_id?: string
          created_at?: string
          id?: string
          payload?: Json | null
          project_id?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_events_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "blog_articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "blog_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_projects: {
        Row: {
          ahrefs_units_limit: number
          articles_per_month: number | null
          audiences: string[]
          auto_remove_unsourced: boolean
          client_id: string
          created_at: string
          created_by: string | null
          cta_blocks: NonNullable<Json>
          description: string | null
          domain: string
          excluded_domains: string[]
          ga4_stream_id: string | null
          id: string
          image_style: string | null
          internal_links: number
          language: string
          local_business: boolean
          market: string
          min_impressions: number
          min_volume: number
          name: string | null
          onboarding_step: number
          publish_mode: string
          publish_time: string
          status: string
          timezone: string
          tone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ahrefs_units_limit?: number
          articles_per_month?: number | null
          audiences?: string[]
          auto_remove_unsourced?: boolean
          client_id: string
          created_at?: string
          created_by?: string | null
          cta_blocks?: NonNullable<Json>
          description?: string | null
          domain: string
          excluded_domains?: string[]
          ga4_stream_id?: string | null
          id?: string
          image_style?: string | null
          internal_links?: number
          language?: string
          local_business?: boolean
          market?: string
          min_impressions?: number
          min_volume?: number
          name?: string | null
          onboarding_step?: number
          publish_mode?: string
          publish_time?: string
          status?: string
          timezone?: string
          tone?: string
          updated_at?: string
        }
        Update: {
          ahrefs_units_limit?: number
          articles_per_month?: number | null
          audiences?: string[]
          auto_remove_unsourced?: boolean
          client_id?: string
          created_at?: string
          created_by?: string | null
          cta_blocks?: NonNullable<Json>
          description?: string | null
          domain?: string
          excluded_domains?: string[]
          ga4_stream_id?: string | null
          id?: string
          image_style?: string | null
          internal_links?: number
          language?: string
          local_business?: boolean
          market?: string
          min_impressions?: number
          min_volume?: number
          name?: string | null
          onboarding_step?: number
          publish_mode?: string
          publish_time?: string
          status?: string
          timezone?: string
          tone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_topics: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          article_type: string | null
          audience: string | null
          citable_element: string | null
          client_id: string
          cluster: string | null
          created_at: string
          difficulty: number | null
          id: string
          keyword: string
          kind: string
          opportunity_id: string | null
          project_id: string
          refresh_wp_post_id: number | null
          scheduled_for: string | null
          target_question: string | null
          title: string | null
          updated_at: string
          volume: number | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          article_type?: string | null
          audience?: string | null
          citable_element?: string | null
          client_id: string
          cluster?: string | null
          created_at?: string
          difficulty?: number | null
          id?: string
          keyword: string
          kind?: string
          opportunity_id?: string | null
          project_id: string
          refresh_wp_post_id?: number | null
          scheduled_for?: string | null
          target_question?: string | null
          title?: string | null
          updated_at?: string
          volume?: number | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          article_type?: string | null
          audience?: string | null
          citable_element?: string | null
          client_id?: string
          cluster?: string | null
          created_at?: string
          difficulty?: number | null
          id?: string
          keyword?: string
          kind?: string
          opportunity_id?: string | null
          project_id?: string
          refresh_wp_post_id?: number | null
          scheduled_for?: string | null
          target_question?: string | null
          title?: string | null
          updated_at?: string
          volume?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "blog_topics_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_topics_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "keyword_opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_topics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "blog_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      chatgpt_ads_accounts: {
        Row: {
          api_key_enc: string
          client_id: string
          created_at: string | null
          currency_code: string
          id: string
          is_mock: boolean
          last_sync_error: string | null
          last_synced_at: string | null
          meta: Json | null
          mock_state: Json | null
          name: string
          openai_ad_account_id: string
          organization_id: string | null
          status: string
          timezone: string | null
        }
        ComputedFields: never
        Insert: {
          api_key_enc: string
          client_id: string
          created_at?: string | null
          currency_code?: string
          id?: string
          is_mock?: boolean
          last_sync_error?: string | null
          last_synced_at?: string | null
          meta?: Json | null
          mock_state?: Json | null
          name: string
          openai_ad_account_id: string
          organization_id?: string | null
          status?: string
          timezone?: string | null
        }
        Update: {
          api_key_enc?: string
          client_id?: string
          created_at?: string | null
          currency_code?: string
          id?: string
          is_mock?: boolean
          last_sync_error?: string | null
          last_synced_at?: string | null
          meta?: Json | null
          mock_state?: Json | null
          name?: string
          openai_ad_account_id?: string
          organization_id?: string | null
          status?: string
          timezone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chatgpt_ads_accounts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      chatgpt_ads_ad_groups: {
        Row: {
          account_id: string
          campaign_id: string | null
          id: string
          name: string
          openai_ad_group_id: string
          raw: NonNullable<Json>
          status: string
          synced_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          campaign_id?: string | null
          id?: string
          name: string
          openai_ad_group_id: string
          raw: NonNullable<Json>
          status: string
          synced_at?: string | null
        }
        Update: {
          account_id?: string
          campaign_id?: string | null
          id?: string
          name?: string
          openai_ad_group_id?: string
          raw?: NonNullable<Json>
          status?: string
          synced_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chatgpt_ads_ad_groups_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "chatgpt_ads_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chatgpt_ads_ad_groups_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "chatgpt_ads_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      chatgpt_ads_ads: {
        Row: {
          account_id: string
          ad_group_id: string | null
          id: string
          name: string | null
          openai_ad_id: string
          preview_at: string | null
          preview_src: string | null
          raw: NonNullable<Json>
          review_status: string | null
          status: string
          synced_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          ad_group_id?: string | null
          id?: string
          name?: string | null
          openai_ad_id: string
          preview_at?: string | null
          preview_src?: string | null
          raw: NonNullable<Json>
          review_status?: string | null
          status: string
          synced_at?: string | null
        }
        Update: {
          account_id?: string
          ad_group_id?: string | null
          id?: string
          name?: string | null
          openai_ad_id?: string
          preview_at?: string | null
          preview_src?: string | null
          raw?: NonNullable<Json>
          review_status?: string | null
          status?: string
          synced_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chatgpt_ads_ads_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "chatgpt_ads_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chatgpt_ads_ads_ad_group_id_fkey"
            columns: ["ad_group_id"]
            isOneToOne: false
            referencedRelation: "chatgpt_ads_ad_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      chatgpt_ads_audiences: {
        Row: {
          account_id: string
          created_at: string | null
          description: string | null
          id: string
          identifier_count: number | null
          identifier_type: string | null
          matched_user_count_range: string | null
          membership_revision: number | null
          name: string
          openai_audience_id: string
          raw: Json | null
          status: string
          synced_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string | null
          description?: string | null
          id?: string
          identifier_count?: number | null
          identifier_type?: string | null
          matched_user_count_range?: string | null
          membership_revision?: number | null
          name: string
          openai_audience_id: string
          raw?: Json | null
          status?: string
          synced_at?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string | null
          description?: string | null
          id?: string
          identifier_count?: number | null
          identifier_type?: string | null
          matched_user_count_range?: string | null
          membership_revision?: number | null
          name?: string
          openai_audience_id?: string
          raw?: Json | null
          status?: string
          synced_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chatgpt_ads_audiences_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "chatgpt_ads_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      chatgpt_ads_campaigns: {
        Row: {
          account_id: string
          bidding_type: string | null
          budget_daily_micros: number | null
          budget_lifetime_micros: number | null
          end_time: string | null
          id: string
          name: string
          objective: string | null
          openai_campaign_id: string
          raw: NonNullable<Json>
          start_time: string | null
          status: string
          synced_at: string | null
          targeting_locations: Json | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          bidding_type?: string | null
          budget_daily_micros?: number | null
          budget_lifetime_micros?: number | null
          end_time?: string | null
          id?: string
          name: string
          objective?: string | null
          openai_campaign_id: string
          raw: NonNullable<Json>
          start_time?: string | null
          status: string
          synced_at?: string | null
          targeting_locations?: Json | null
        }
        Update: {
          account_id?: string
          bidding_type?: string | null
          budget_daily_micros?: number | null
          budget_lifetime_micros?: number | null
          end_time?: string | null
          id?: string
          name?: string
          objective?: string | null
          openai_campaign_id?: string
          raw?: NonNullable<Json>
          start_time?: string | null
          status?: string
          synced_at?: string | null
          targeting_locations?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "chatgpt_ads_campaigns_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "chatgpt_ads_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      chatgpt_ads_commands: {
        Row: {
          account_id: string
          action: string
          actor_user_id: string | null
          created_at: string | null
          error: string | null
          executed_at: string | null
          id: string
          payload: Json | null
          status: string
          target_openai_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          action: string
          actor_user_id?: string | null
          created_at?: string | null
          error?: string | null
          executed_at?: string | null
          id?: string
          payload?: Json | null
          status?: string
          target_openai_id: string
          target_type: string
        }
        Update: {
          account_id?: string
          action?: string
          actor_user_id?: string | null
          created_at?: string | null
          error?: string | null
          executed_at?: string | null
          id?: string
          payload?: Json | null
          status?: string
          target_openai_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "chatgpt_ads_commands_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "chatgpt_ads_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      chatgpt_ads_insights_daily: {
        Row: {
          account_id: string
          attributed_sales: number | null
          breakdown: Json | null
          clicks: number | null
          conversions: number | null
          cpa: number | null
          ctc: number | null
          date: string
          id: string
          impressions: number | null
          post_click_cvr: number | null
          roas: number | null
          scope: string
          scope_openai_id: string
          spend: number | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          attributed_sales?: number | null
          breakdown?: Json | null
          clicks?: number | null
          conversions?: number | null
          cpa?: number | null
          ctc?: number | null
          date: string
          id?: string
          impressions?: number | null
          post_click_cvr?: number | null
          roas?: number | null
          scope: string
          scope_openai_id: string
          spend?: number | null
        }
        Update: {
          account_id?: string
          attributed_sales?: number | null
          breakdown?: Json | null
          clicks?: number | null
          conversions?: number | null
          cpa?: number | null
          ctc?: number | null
          date?: string
          id?: string
          impressions?: number | null
          post_click_cvr?: number | null
          roas?: number | null
          scope?: string
          scope_openai_id?: string
          spend?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "chatgpt_ads_insights_daily_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "chatgpt_ads_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      claude_sessions: {
        Row: {
          label: string | null
          last_seen_at: string
          session_id: string
          source: string | null
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          label?: string | null
          last_seen_at?: string
          session_id: string
          source?: string | null
          started_at?: string
          status?: string
        }
        Update: {
          label?: string | null
          last_seen_at?: string
          session_id?: string
          source?: string | null
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      client_access: {
        Row: {
          client_id: string
          created_at: string
          created_by: string | null
          id: string
          organization_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id: string
          user_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_access_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_access_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_app_access: {
        Row: {
          app: string
          client_id: string
          enabled: boolean
          features: NonNullable<Json>
          id: string
          organization_id: string
          portal_visible: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          app: string
          client_id: string
          enabled?: boolean
          features?: NonNullable<Json>
          id?: string
          organization_id: string
          portal_visible?: boolean
          updated_at?: string
        }
        Update: {
          app?: string
          client_id?: string
          enabled?: boolean
          features?: NonNullable<Json>
          id?: string
          organization_id?: string
          portal_visible?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_app_access_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_app_access_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_conversion_events: {
        Row: {
          client_id: string
          created_at: string
          event_name: string
          id: string
          modus: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          event_name: string
          id?: string
          modus?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          event_name?: string
          id?: string
          modus?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_conversion_events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_conversion_values: {
        Row: {
          client_id: string
          currency: string
          event_name: string
          id: string
          updated_at: string
          value: number
        }
        ComputedFields: never
        Insert: {
          client_id: string
          currency?: string
          event_name: string
          id?: string
          updated_at?: string
          value?: number
        }
        Update: {
          client_id?: string
          currency?: string
          event_name?: string
          id?: string
          updated_at?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "client_conversion_values_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_event_labels: {
        Row: {
          client_id: string
          event_name: string
          id: string
          label: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          event_name: string
          id?: string
          label: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          event_name?: string
          id?: string
          label?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_event_labels_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_facts: {
        Row: {
          client_id: string
          created_at: string
          id: string
          label: string
          project_id: string
          source_url: string | null
          updated_at: string
          value: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          label: string
          project_id: string
          source_url?: string | null
          updated_at?: string
          value: string
          verified_at?: string | null
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          label?: string
          project_id?: string
          source_url?: string | null
          updated_at?: string
          value?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_facts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_facts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "blog_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      client_integrations: {
        Row: {
          client_id: string
          config: NonNullable<Json>
          created_at: string
          enabled: boolean
          id: string
          organization_id: string
          provider: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          config?: NonNullable<Json>
          created_at?: string
          enabled?: boolean
          id?: string
          organization_id: string
          provider: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          config?: NonNullable<Json>
          created_at?: string
          enabled?: boolean
          id?: string
          organization_id?: string
          provider?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_integrations_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_integrations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          brand_terms: string[]
          canonry_project: string | null
          client_type: string
          country: string | null
          created_at: string
          created_by: string
          domain: string | null
          ga4_property: string | null
          google_ads_customer: string | null
          gsc_property: string | null
          id: string
          industry: string | null
          language: string
          metadata: NonNullable<Json>
          name: string
          notes: string | null
          organization_id: string
          revenue_mode: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand_terms?: string[]
          canonry_project?: string | null
          client_type?: string
          country?: string | null
          created_at?: string
          created_by: string
          domain?: string | null
          ga4_property?: string | null
          google_ads_customer?: string | null
          gsc_property?: string | null
          id?: string
          industry?: string | null
          language?: string
          metadata?: NonNullable<Json>
          name: string
          notes?: string | null
          organization_id: string
          revenue_mode?: string
          updated_at?: string
        }
        Update: {
          brand_terms?: string[]
          canonry_project?: string | null
          client_type?: string
          country?: string | null
          created_at?: string
          created_by?: string
          domain?: string | null
          ga4_property?: string | null
          google_ads_customer?: string | null
          gsc_property?: string | null
          id?: string
          industry?: string | null
          language?: string
          metadata?: NonNullable<Json>
          name?: string
          notes?: string | null
          organization_id?: string
          revenue_mode?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clients_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      content_action_recommendations: {
        Row: {
          client_id: string
          generated_at: string
          id: string
          keyword: string | null
          payload: NonNullable<Json>
          type: string
          url: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          generated_at?: string
          id?: string
          keyword?: string | null
          payload: NonNullable<Json>
          type: string
          url: string
        }
        Update: {
          client_id?: string
          generated_at?: string
          id?: string
          keyword?: string | null
          payload?: NonNullable<Json>
          type?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_action_recommendations_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      content_briefs: {
        Row: {
          brief_md: string
          client_id: string
          created_at: string
          id: string
          organization_id: string
          source: Json | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brief_md: string
          client_id: string
          created_at?: string
          id?: string
          organization_id: string
          source?: Json | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          brief_md?: string
          client_id?: string
          created_at?: string
          id?: string
          organization_id?: string
          source?: Json | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      content_items: {
        Row: {
          author: string | null
          body: string | null
          client_id: string
          content_type: Database["public"]["Enums"]["content_type"]
          created_at: string
          created_by: string | null
          customer_id: string | null
          hub: string | null
          id: string
          index_checked_at: string | null
          index_coverage: string | null
          index_last_crawl: string | null
          index_verdict: string | null
          intent: string | null
          keyword_volume: number | null
          keywords: string[] | null
          language: string
          last_refresh_at: string | null
          primary_keyword: string | null
          published_at: string | null
          source: string | null
          status: Database["public"]["Enums"]["content_status"]
          target_url: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          body?: string | null
          client_id: string
          content_type?: Database["public"]["Enums"]["content_type"]
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          hub?: string | null
          id?: string
          index_checked_at?: string | null
          index_coverage?: string | null
          index_last_crawl?: string | null
          index_verdict?: string | null
          intent?: string | null
          keyword_volume?: number | null
          keywords?: string[] | null
          language?: string
          last_refresh_at?: string | null
          primary_keyword?: string | null
          published_at?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          target_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author?: string | null
          body?: string | null
          client_id?: string
          content_type?: Database["public"]["Enums"]["content_type"]
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          hub?: string | null
          id?: string
          index_checked_at?: string | null
          index_coverage?: string | null
          index_last_crawl?: string | null
          index_verdict?: string | null
          intent?: string | null
          keyword_volume?: number | null
          keywords?: string[] | null
          language?: string
          last_refresh_at?: string | null
          primary_keyword?: string | null
          published_at?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          target_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_items_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_items_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      content_metrics: {
        Row: {
          ai_citations: number | null
          backlinks: number | null
          captured_on: string
          clicks: number
          content_item_id: string
          conversions: number
          ctr: number | null
          impressions: number
          position: number | null
          sessions: number
        }
        ComputedFields: never
        Insert: {
          ai_citations?: number | null
          backlinks?: number | null
          captured_on?: string
          clicks?: number
          content_item_id: string
          conversions?: number
          ctr?: number | null
          impressions?: number
          position?: number | null
          sessions?: number
        }
        Update: {
          ai_citations?: number | null
          backlinks?: number | null
          captured_on?: string
          clicks?: number
          content_item_id?: string
          conversions?: number
          ctr?: number | null
          impressions?: number
          position?: number | null
          sessions?: number
        }
        Relationships: [
          {
            foreignKeyName: "content_metrics_content_item_id_fkey"
            columns: ["content_item_id"]
            isOneToOne: false
            referencedRelation: "content_decision"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_metrics_content_item_id_fkey"
            columns: ["content_item_id"]
            isOneToOne: false
            referencedRelation: "content_items"
            referencedColumns: ["id"]
          },
        ]
      }
      conversion_candidates: {
        Row: {
          candidate_type: string
          client_id: string
          conversion_currency: string
          conversion_value: number | null
          decided_at: string | null
          decided_by: string | null
          display_name: string | null
          first_seen_at: string
          ga4_destination_event: string | null
          ga4_event_create_rule: string | null
          ga4_key_event: string | null
          id: string
          label: string | null
          last_seen_at: string
          organization_id: string
          raw_value: string
          source_url: string
          status: string
        }
        ComputedFields: never
        Insert: {
          candidate_type: string
          client_id: string
          conversion_currency?: string
          conversion_value?: number | null
          decided_at?: string | null
          decided_by?: string | null
          display_name?: string | null
          first_seen_at?: string
          ga4_destination_event?: string | null
          ga4_event_create_rule?: string | null
          ga4_key_event?: string | null
          id?: string
          label?: string | null
          last_seen_at?: string
          organization_id: string
          raw_value: string
          source_url: string
          status?: string
        }
        Update: {
          candidate_type?: string
          client_id?: string
          conversion_currency?: string
          conversion_value?: number | null
          decided_at?: string | null
          decided_by?: string | null
          display_name?: string | null
          first_seen_at?: string
          ga4_destination_event?: string | null
          ga4_event_create_rule?: string | null
          ga4_key_event?: string | null
          id?: string
          label?: string | null
          last_seen_at?: string
          organization_id?: string
          raw_value?: string
          source_url?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversion_candidates_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      conversion_log: {
        Row: {
          client_id: string
          created_at: string
          created_by: string | null
          created_by_email: string | null
          datum: string
          firma: string
          grund: string
          id: string
          organization_id: string
          person: string
          telefon: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string | null
          created_by_email?: string | null
          datum?: string
          firma?: string
          grund?: string
          id?: string
          organization_id: string
          person?: string
          telefon?: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string | null
          created_by_email?: string | null
          datum?: string
          firma?: string
          grund?: string
          id?: string
          organization_id?: string
          person?: string
          telefon?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversion_log_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      conversion_scan_runs: {
        Row: {
          client_id: string
          error_message: string | null
          finished_at: string | null
          id: string
          new_candidates_count: number | null
          organization_id: string
          pages_crawled: number | null
          resolved_target_url: string | null
          seen_candidates_count: number | null
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          error_message?: string | null
          finished_at?: string | null
          id?: string
          new_candidates_count?: number | null
          organization_id: string
          pages_crawled?: number | null
          resolved_target_url?: string | null
          seen_candidates_count?: number | null
          started_at?: string
          status?: string
        }
        Update: {
          client_id?: string
          error_message?: string | null
          finished_at?: string | null
          id?: string
          new_candidates_count?: number | null
          organization_id?: string
          pages_crawled?: number | null
          resolved_target_url?: string | null
          seen_candidates_count?: number | null
          started_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversion_scan_runs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_defaults: {
        Row: {
          client_id: string | null
          defaults: NonNullable<Json>
          id: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          defaults?: NonNullable<Json>
          id?: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          defaults?: NonNullable<Json>
          id?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_defaults_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_defaults_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_tool_settings: {
        Row: {
          config: Json | null
          customer_id: string
          enabled: boolean
          id: string
          tool_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          config?: Json | null
          customer_id: string
          enabled?: boolean
          id?: string
          tool_key: string
          updated_at?: string
        }
        Update: {
          config?: Json | null
          customer_id?: string
          enabled?: boolean
          id?: string
          tool_key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_tool_settings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          company: string | null
          created_at: string
          created_by: string
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          created_at?: string
          created_by: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          company?: string | null
          created_at?: string
          created_by?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      first_party_sync_status: {
        Row: {
          auth_art: string | null
          backfill_bis: string | null
          backfill_ziel: string | null
          client_id: string
          letzter_erfolg_at: string | null
          letzter_fehler: string | null
          letzter_lauf_at: string | null
          quelle: string
          updated_at: string
          zeilen_gesamt: number
          zustand: string
        }
        ComputedFields: never
        Insert: {
          auth_art?: string | null
          backfill_bis?: string | null
          backfill_ziel?: string | null
          client_id: string
          letzter_erfolg_at?: string | null
          letzter_fehler?: string | null
          letzter_lauf_at?: string | null
          quelle: string
          updated_at?: string
          zeilen_gesamt?: number
          zustand?: string
        }
        Update: {
          auth_art?: string | null
          backfill_bis?: string | null
          backfill_ziel?: string | null
          client_id?: string
          letzter_erfolg_at?: string | null
          letzter_fehler?: string | null
          letzter_lauf_at?: string | null
          quelle?: string
          updated_at?: string
          zeilen_gesamt?: number
          zustand?: string
        }
        Relationships: [
          {
            foreignKeyName: "first_party_sync_status_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ga4_landing_daily: {
        Row: {
          channel_group: string
          client_id: string
          date: string
          engaged_sessions: number
          key_events: number
          landing_page: string
          session_medium: string
          session_source: string
          sessions: number
        }
        ComputedFields: never
        Insert: {
          channel_group: string
          client_id: string
          date: string
          engaged_sessions?: number
          key_events?: number
          landing_page: string
          session_medium?: string
          session_source?: string
          sessions?: number
        }
        Update: {
          channel_group?: string
          client_id?: string
          date?: string
          engaged_sessions?: number
          key_events?: number
          landing_page?: string
          session_medium?: string
          session_source?: string
          sessions?: number
        }
        Relationships: [
          {
            foreignKeyName: "ga4_landing_daily_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      gsc_daily: {
        Row: {
          clicks: number
          client_id: string
          ctr: number
          date: string
          impressions: number
          page: string
          position: number
          query: string
        }
        ComputedFields: never
        Insert: {
          clicks?: number
          client_id: string
          ctr?: number
          date: string
          impressions?: number
          page: string
          position?: number
          query: string
        }
        Update: {
          clicks?: number
          client_id?: string
          ctr?: number
          date?: string
          impressions?: number
          page?: string
          position?: number
          query?: string
        }
        Relationships: [
          {
            foreignKeyName: "gsc_daily_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      gsc_ki_imports: {
        Row: {
          client_id: string
          compare_end: string | null
          compare_start: string | null
          created_at: string
          dateiname: string | null
          end_date: string | null
          id: string
          organization_id: string
          start_date: string | null
          tabellen: NonNullable<Json>
          total_imp: number
          total_imp_prev: number | null
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          client_id: string
          compare_end?: string | null
          compare_start?: string | null
          created_at?: string
          dateiname?: string | null
          end_date?: string | null
          id?: string
          organization_id: string
          start_date?: string | null
          tabellen?: NonNullable<Json>
          total_imp?: number
          total_imp_prev?: number | null
          uploaded_by?: string | null
        }
        Update: {
          client_id?: string
          compare_end?: string | null
          compare_start?: string | null
          created_at?: string
          dateiname?: string | null
          end_date?: string | null
          id?: string
          organization_id?: string
          start_date?: string | null
          tabellen?: NonNullable<Json>
          total_imp?: number
          total_imp_prev?: number | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gsc_ki_imports_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      gsc_ki_tage: {
        Row: {
          client_id: string
          datum: string
          imp: number
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          datum: string
          imp?: number
          organization_id: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          datum?: string
          imp?: number
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gsc_ki_tage_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      ingest_credentials: {
        Row: {
          client_id: string | null
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          label: string | null
          last_used_at: string | null
          organization_id: string
          purpose: string
          revoked_at: string | null
          revoked_reason: string | null
          rotated_from: string | null
          token_hash: string
          token_prefix: string
          use_count: number
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          label?: string | null
          last_used_at?: string | null
          organization_id: string
          purpose: string
          revoked_at?: string | null
          revoked_reason?: string | null
          rotated_from?: string | null
          token_hash: string
          token_prefix: string
          use_count?: number
        }
        Update: {
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          label?: string | null
          last_used_at?: string | null
          organization_id?: string
          purpose?: string
          revoked_at?: string | null
          revoked_reason?: string | null
          rotated_from?: string | null
          token_hash?: string
          token_prefix?: string
          use_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "ingest_credentials_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ingest_credentials_rotated_from_fkey"
            columns: ["rotated_from"]
            isOneToOne: false
            referencedRelation: "ingest_credentials"
            referencedColumns: ["id"]
          },
        ]
      }
      keyword_audits: {
        Row: {
          attempts: number
          client_id: string
          created_at: string
          created_by: string | null
          error: string | null
          events: NonNullable<Json>
          finished_at: string | null
          id: string
          locked_until: string | null
          percent: number
          project_id: string
          sources: Json | null
          stage: string
          started_at: string | null
          state: NonNullable<Json>
          status: string
          trigger: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          client_id: string
          created_at?: string
          created_by?: string | null
          error?: string | null
          events?: NonNullable<Json>
          finished_at?: string | null
          id?: string
          locked_until?: string | null
          percent?: number
          project_id: string
          sources?: Json | null
          stage?: string
          started_at?: string | null
          state?: NonNullable<Json>
          status?: string
          trigger?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          client_id?: string
          created_at?: string
          created_by?: string | null
          error?: string | null
          events?: NonNullable<Json>
          finished_at?: string | null
          id?: string
          locked_until?: string | null
          percent?: number
          project_id?: string
          sources?: Json | null
          stage?: string
          started_at?: string | null
          state?: NonNullable<Json>
          status?: string
          trigger?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "keyword_audits_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "keyword_audits_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "blog_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      keyword_opportunities: {
        Row: {
          audit_id: string
          avg_position: number | null
          category: string
          client_id: string
          cluster: string | null
          covered_by_url: string | null
          created_at: string
          decision: string
          difficulty: number | null
          id: string
          impressions: number | null
          keyword: string
          parent_topic: string | null
          position_delta: number | null
          project_id: string
          reason: string
          updated_at: string
          volume: number | null
        }
        ComputedFields: never
        Insert: {
          audit_id: string
          avg_position?: number | null
          category: string
          client_id: string
          cluster?: string | null
          covered_by_url?: string | null
          created_at?: string
          decision?: string
          difficulty?: number | null
          id?: string
          impressions?: number | null
          keyword: string
          parent_topic?: string | null
          position_delta?: number | null
          project_id: string
          reason: string
          updated_at?: string
          volume?: number | null
        }
        Update: {
          audit_id?: string
          avg_position?: number | null
          category?: string
          client_id?: string
          cluster?: string | null
          covered_by_url?: string | null
          created_at?: string
          decision?: string
          difficulty?: number | null
          id?: string
          impressions?: number | null
          keyword?: string
          parent_topic?: string | null
          position_delta?: number | null
          project_id?: string
          reason?: string
          updated_at?: string
          volume?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "keyword_opportunities_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: false
            referencedRelation: "keyword_audits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "keyword_opportunities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "keyword_opportunities_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "blog_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      login_ansicht: {
        Row: {
          ansicht: string
          created_at: string
          created_by: string | null
          organization_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ansicht: string
          created_at?: string
          created_by?: string | null
          organization_id: string
          user_id: string
        }
        Update: {
          ansicht?: string
          created_at?: string
          created_by?: string | null
          organization_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "login_ansicht_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      notes: {
        Row: {
          content: string
          created_at: string
          created_by: string
          customer_id: string | null
          id: string
          task_id: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          created_by: string
          customer_id?: string | null
          id?: string
          task_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string
          customer_id?: string | null
          id?: string
          task_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notes_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      oauth_connections: {
        Row: {
          access_token: string | null
          account_email: string | null
          client_id: string | null
          created_at: string
          expires_at: string | null
          id: string
          metadata: NonNullable<Json>
          organization_id: string
          provider: string
          refresh_token: string | null
          scopes: string[] | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          account_email?: string | null
          client_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          metadata?: NonNullable<Json>
          organization_id: string
          provider: string
          refresh_token?: string | null
          scopes?: string[] | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          access_token?: string | null
          account_email?: string | null
          client_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          metadata?: NonNullable<Json>
          organization_id?: string
          provider?: string
          refresh_token?: string | null
          scopes?: string[] | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "oauth_connections_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oauth_connections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      openai_ads_config: {
        Row: {
          api_key_enc: string
          client_id: string
          created_at: string
          enabled: boolean
          organization_id: string
          pixel_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          api_key_enc: string
          client_id: string
          created_at?: string
          enabled?: boolean
          organization_id: string
          pixel_id: string
          updated_at?: string
        }
        Update: {
          api_key_enc?: string
          client_id?: string
          created_at?: string
          enabled?: boolean
          organization_id?: string
          pixel_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "openai_ads_config_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      openai_ads_events: {
        Row: {
          action_source: string
          amount_cents: number | null
          client_id: string
          created_at: string
          currency: string | null
          event_id: string
          event_type: string
          id: string
          obref: string | null
          openai_response: Json | null
          openai_status: string
          oppref: string | null
          organization_id: string
          payload: Json | null
          retry_count: number
          sent_at: string | null
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          action_source?: string
          amount_cents?: number | null
          client_id: string
          created_at?: string
          currency?: string | null
          event_id: string
          event_type: string
          id?: string
          obref?: string | null
          openai_response?: Json | null
          openai_status?: string
          oppref?: string | null
          organization_id: string
          payload?: Json | null
          retry_count?: number
          sent_at?: string | null
          source_url?: string | null
        }
        Update: {
          action_source?: string
          amount_cents?: number | null
          client_id?: string
          created_at?: string
          currency?: string | null
          event_id?: string
          event_type?: string
          id?: string
          obref?: string | null
          openai_response?: Json | null
          openai_status?: string
          oppref?: string | null
          organization_id?: string
          payload?: Json | null
          retry_count?: number
          sent_at?: string | null
          source_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "openai_ads_events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          created_by: string
          dashboard_config: NonNullable<Json>
          id: string
          monthly_ai_budget_usd: number
          name: string
          plan: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          dashboard_config?: NonNullable<Json>
          id?: string
          monthly_ai_budget_usd?: number
          name: string
          plan?: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          dashboard_config?: NonNullable<Json>
          id?: string
          monthly_ai_budget_usd?: number
          name?: string
          plan?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      prospect_audits: {
        Row: {
          attempts: number
          branche: string | null
          created_at: string
          created_by: string | null
          data: NonNullable<Json>
          dims: Json | null
          domain: string
          error: string | null
          failed_at: string | null
          firmenname: string
          id: string
          last_error: string | null
          last_started_at: string | null
          locked_until: string | null
          max_attempts: number
          next_retry_at: string | null
          organization_id: string
          ort: string | null
          progress: number
          score: number | null
          stage: string
          status: string
          updated_at: string
          wettbewerber: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          branche?: string | null
          created_at?: string
          created_by?: string | null
          data?: NonNullable<Json>
          dims?: Json | null
          domain: string
          error?: string | null
          failed_at?: string | null
          firmenname?: string
          id?: string
          last_error?: string | null
          last_started_at?: string | null
          locked_until?: string | null
          max_attempts?: number
          next_retry_at?: string | null
          organization_id: string
          ort?: string | null
          progress?: number
          score?: number | null
          stage?: string
          status?: string
          updated_at?: string
          wettbewerber?: NonNullable<Json>
        }
        Update: {
          attempts?: number
          branche?: string | null
          created_at?: string
          created_by?: string | null
          data?: NonNullable<Json>
          dims?: Json | null
          domain?: string
          error?: string | null
          failed_at?: string | null
          firmenname?: string
          id?: string
          last_error?: string | null
          last_started_at?: string | null
          locked_until?: string | null
          max_attempts?: number
          next_retry_at?: string | null
          organization_id?: string
          ort?: string | null
          progress?: number
          score?: number | null
          stage?: string
          status?: string
          updated_at?: string
          wettbewerber?: NonNullable<Json>
        }
        Relationships: []
      }
      public_report_links: {
        Row: {
          client_id: string
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          organization_id: string
          revoked_at: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string | null
          expires_at: string
          id?: string
          organization_id: string
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          organization_id?: string
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: []
      }
      rank_daily: {
        Row: {
          client_id: string
          country: string
          date: string
          device: string
          is_money: boolean
          keyword: string
          language: string | null
          local_pos: number | null
          measured_at: string | null
          method: string | null
          organization_id: string
          pos_src: string | null
          position: number | null
          search_volume: number | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          client_id: string
          country?: string
          date: string
          device?: string
          is_money?: boolean
          keyword: string
          language?: string | null
          local_pos?: number | null
          measured_at?: string | null
          method?: string | null
          organization_id: string
          pos_src?: string | null
          position?: number | null
          search_volume?: number | null
          url?: string | null
        }
        Update: {
          client_id?: string
          country?: string
          date?: string
          device?: string
          is_money?: boolean
          keyword?: string
          language?: string | null
          local_pos?: number | null
          measured_at?: string | null
          method?: string | null
          organization_id?: string
          pos_src?: string | null
          position?: number | null
          search_volume?: number | null
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rank_daily_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      read_api_log: {
        Row: {
          created_at: string
          credential_id: string | null
          dauer_ms: number | null
          id: number
          ip_hash: string | null
          method: string | null
          organization_id: string
          path: string | null
          query: Json | null
          status: number | null
          zeilen: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credential_id?: string | null
          dauer_ms?: number | null
          id?: number
          ip_hash?: string | null
          method?: string | null
          organization_id: string
          path?: string | null
          query?: Json | null
          status?: number | null
          zeilen?: number | null
        }
        Update: {
          created_at?: string
          credential_id?: string | null
          dauer_ms?: number | null
          id?: number
          ip_hash?: string | null
          method?: string | null
          organization_id?: string
          path?: string | null
          query?: Json | null
          status?: number | null
          zeilen?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "read_api_log_credential_id_fkey"
            columns: ["credential_id"]
            isOneToOne: false
            referencedRelation: "ingest_credentials"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_report_config: {
        Row: {
          awork_project_id: string | null
          brand_regex: string | null
          client_id: string
          content_actions_active: boolean
          created_at: string
          dfs_language_code: string
          dfs_location_code: number
          report_active: boolean
          strategic_keywords: string[]
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          awork_project_id?: string | null
          brand_regex?: string | null
          client_id: string
          content_actions_active?: boolean
          created_at?: string
          dfs_language_code?: string
          dfs_location_code?: number
          report_active?: boolean
          strategic_keywords?: string[]
          updated_at?: string
          website?: string | null
        }
        Update: {
          awork_project_id?: string | null
          brand_regex?: string | null
          client_id?: string
          content_actions_active?: boolean
          created_at?: string
          dfs_language_code?: string
          dfs_location_code?: number
          report_active?: boolean
          strategic_keywords?: string[]
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "seo_report_config_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_report_snapshots: {
        Row: {
          client_id: string
          created_at: string
          dataforseo_cost: number
          id: string
          month: string
          payload: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          dataforseo_cost?: number
          id?: string
          month: string
          payload: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          dataforseo_cost?: number
          id?: string
          month?: string
          payload?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "seo_report_snapshots_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      site_health_audits: {
        Row: {
          at: string
          checks: NonNullable<Json>
          client_id: string
          id: string
          issues: NonNullable<Json>
          mode: string
          pages: NonNullable<Json>
          scores: NonNullable<Json>
          url: string | null
        }
        ComputedFields: never
        Insert: {
          at?: string
          checks?: NonNullable<Json>
          client_id: string
          id?: string
          issues?: NonNullable<Json>
          mode?: string
          pages?: NonNullable<Json>
          scores?: NonNullable<Json>
          url?: string | null
        }
        Update: {
          at?: string
          checks?: NonNullable<Json>
          client_id?: string
          id?: string
          issues?: NonNullable<Json>
          mode?: string
          pages?: NonNullable<Json>
          scores?: NonNullable<Json>
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "site_health_audits_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assigned_to: string | null
          created_at: string
          created_by: string
          customer_id: string | null
          description: string | null
          due_date: string | null
          id: string
          priority: Database["public"]["Enums"]["task_priority"]
          status: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          created_by: string
          customer_id?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: Database["public"]["Enums"]["task_priority"]
          status?: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          created_by?: string
          customer_id?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: Database["public"]["Enums"]["task_priority"]
          status?: Database["public"]["Enums"]["task_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      uebersicht_cache: {
        Row: {
          art: string
          client_id: string
          erstellt: string
          payload: NonNullable<Json>
          schluessel: string
        }
        ComputedFields: never
        Insert: {
          art: string
          client_id: string
          erstellt?: string
          payload: NonNullable<Json>
          schluessel: string
        }
        Update: {
          art?: string
          client_id?: string
          erstellt?: string
          payload?: NonNullable<Json>
          schluessel?: string
        }
        Relationships: [
          {
            foreignKeyName: "uebersicht_cache_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wp_connections: {
        Row: {
          capabilities: Json | null
          client_id: string
          created_at: string
          id: string
          key_enc: string | null
          last_checked_at: string | null
          last_error_code: string | null
          plugin_version: string | null
          project_id: string
          scopes: string[]
          site_url: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          capabilities?: Json | null
          client_id: string
          created_at?: string
          id?: string
          key_enc?: string | null
          last_checked_at?: string | null
          last_error_code?: string | null
          plugin_version?: string | null
          project_id: string
          scopes?: string[]
          site_url: string
          status?: string
          updated_at?: string
        }
        Update: {
          capabilities?: Json | null
          client_id?: string
          created_at?: string
          id?: string
          key_enc?: string | null
          last_checked_at?: string | null
          last_error_code?: string | null
          plugin_version?: string | null
          project_id?: string
          scopes?: string[]
          site_url?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wp_connections_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wp_connections_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "blog_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      writing_rules: {
        Row: {
          active: boolean
          anchor_excerpt: string | null
          client_id: string
          created_at: string
          id: string
          project_id: string
          rule: string
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          anchor_excerpt?: string | null
          client_id: string
          created_at?: string
          id?: string
          project_id: string
          rule: string
          source: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          anchor_excerpt?: string | null
          client_id?: string
          created_at?: string
          id?: string
          project_id?: string
          rule?: string
          source?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "writing_rules_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "writing_rules_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "blog_projects"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      ads_agent_scorecard: {
        Row: {
          action_type: string | null
          avoided_waste_chf_sum: number | null
          client_id: string | null
          hit_rate: number | null
          n_inconclusive: number | null
          n_negative: number | null
          n_neutral: number | null
          n_positive: number | null
          n_total: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "ads_outcome_reviews_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      content_decision: {
        Row: {
          age_days: number | null
          author: string | null
          clicks_28: number | null
          client_id: string | null
          gate: string | null
          hub: string | null
          id: string | null
          impr_28: number | null
          index_checked_at: string | null
          index_coverage: string | null
          index_verdict: string | null
          language: string | null
          last_refresh_at: string | null
          measured_days_28: number | null
          peak_clicks_28: number | null
          peak_position: number | null
          position_28: number | null
          primary_keyword: string | null
          published_at: string | null
          recommendation: string | null
          status: string | null
          title: string | null
          trend: string | null
          url: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "content_items_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      add_api_cost: {
        Args: {
          p_calls: number
          p_cost: number
          p_day: string
          p_in: number
          p_out: number
          p_provider: string
        }
        Returns: undefined
      }
      analyse_worker_watchdog: { Args: { _jetzt?: string }; Returns: Json }
      blog_autopilot_enabled: { Args: { _client_id: string }; Returns: boolean }
      can_access_client: { Args: { _client_id: string }; Returns: boolean }
      can_edit_client: { Args: { _client_id: string }; Returns: boolean }
      can_run_audits: { Args: { _org: string }; Returns: boolean }
      ezyai_notify_resurface: {
        Args: {
          _client_id: string
          _due: string
          _fingerprint: string
          _title: string
        }
        Returns: boolean
      }
      ezyai_team_members: {
        Args: { _client_id: string }
        Returns: {
          email: string
          name: string
          org_role: string
          user_id: string
        }[]
      }
      first_party_zugriff: { Args: { _client_id: string }; Returns: boolean }
      get_content_dashboard: {
        Args: { p_client_id: string }
        Returns: {
          age_days: number | null
          author: string | null
          clicks_28: number | null
          client_id: string | null
          gate: string | null
          hub: string | null
          id: string | null
          impr_28: number | null
          index_checked_at: string | null
          index_coverage: string | null
          index_verdict: string | null
          language: string | null
          last_refresh_at: string | null
          measured_days_28: number | null
          peak_clicks_28: number | null
          peak_position: number | null
          position_28: number | null
          primary_keyword: string | null
          published_at: string | null
          recommendation: string | null
          status: string | null
          title: string | null
          trend: string | null
          url: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "content_decision"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      has_client_access: { Args: { _client_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      ingest_credential_create: {
        Args: {
          _client_id: string
          _created_by?: string
          _expires_at?: string
          _label?: string
          _organization_id: string
          _purpose: string
          _token_hash: string
          _token_prefix: string
        }
        Returns: {
          client_id: string | null
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          label: string | null
          last_used_at: string | null
          organization_id: string
          purpose: string
          revoked_at: string | null
          revoked_reason: string | null
          rotated_from: string | null
          token_hash: string
          token_prefix: string
          use_count: number
        }
        SetofOptions: {
          from: "*"
          to: "ingest_credentials"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ingest_credential_revoke: {
        Args: {
          _client_id: string
          _credential_id: string
          _organization_id?: string
          _reason?: string
        }
        Returns: {
          client_id: string | null
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          label: string | null
          last_used_at: string | null
          organization_id: string
          purpose: string
          revoked_at: string | null
          revoked_reason: string | null
          rotated_from: string | null
          token_hash: string
          token_prefix: string
          use_count: number
        }
        SetofOptions: {
          from: "*"
          to: "ingest_credentials"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ingest_credential_rotate: {
        Args: {
          _client_id: string
          _created_by?: string
          _credential_id: string
          _expires_at?: string
          _grace_until?: string
          _label?: string
          _organization_id?: string
          _token_hash: string
          _token_prefix: string
        }
        Returns: {
          client_id: string | null
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          label: string | null
          last_used_at: string | null
          organization_id: string
          purpose: string
          revoked_at: string | null
          revoked_reason: string | null
          rotated_from: string | null
          token_hash: string
          token_prefix: string
          use_count: number
        }
        SetofOptions: {
          from: "*"
          to: "ingest_credentials"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ingest_credential_touch: {
        Args: { _credential_id: string }
        Returns: undefined
      }
      is_org_admin: { Args: { _org: string }; Returns: boolean }
      is_org_member: { Args: { _org: string }; Returns: boolean }
      kpi_brand_wochen: {
        Args: {
          _begriffe?: string[]
          _bis: string
          _client_id: string
          _von: string
        }
        Returns: {
          brand_clicks: number
          brand_impressions: number
          nonbrand_clicks: number
          nonbrand_impressions: number
          woche_ab: string
        }[]
      }
      kpi_chancen_keywords: {
        Args: {
          _bis: string
          _client_id: string
          _limit?: number
          _min_impressions?: number
          _pos_bis?: number
          _pos_von?: number
          _von: string
          _zielposition?: number
        }
        Returns: {
          clicks: number
          ctr: number
          ctr_luecke: number
          erwartete_ctr: number
          impressions: number
          pos: number
          potenzial_klicks: number
          query: string
          score: number
          seiten: number
          top_page: string
        }[]
      }
      kpi_ctr_kurve: {
        Args: { _bis: string; _client_id: string; _von: string }
        Returns: {
          clicks: number
          ctr: number
          impressions: number
          pos: number
          quelle: string
          queries: number
        }[]
      }
      kpi_datenstand: {
        Args: { _client_id: string }
        Returns: {
          bis: string
          quelle: string
          von: string
          zeilen: number
        }[]
      }
      kpi_gewinner_verlierer: {
        Args: {
          _bis: string
          _client_id: string
          _limit?: number
          _von: string
        }
        Returns: {
          clicks: number
          clicks_vorher: number
          delta_clicks: number
          delta_impressions: number
          impressions: number
          impressions_vorher: number
          page: string
          pos: number
          pos_vorher: number
          richtung: string
        }[]
      }
      kpi_ki_referrals: {
        Args: { _bis: string; _client_id: string; _von: string }
        Returns: {
          date: string
          engaged_sessions: number
          key_events: number
          landing_page: string
          session_medium: string
          session_source: string
          sessions: number
        }[]
      }
      kpi_organic_conversions: {
        Args: {
          _bis: string
          _client_id: string
          _limit?: number
          _von: string
        }
        Returns: {
          conversion_rate: number
          engaged_sessions: number
          key_events: number
          landing_page: string
          sessions: number
        }[]
      }
      kpi_seiten_tage: {
        Args: { _bis: string; _client_id: string; _von: string }
        Returns: {
          clicks: number
          date: string
          impressions: number
          page: string
        }[]
      }
      kpi_seiten_zeitraum: {
        Args: { _bis: string; _client_id: string; _von: string }
        Returns: {
          clicks: number
          impressions: number
          page: string
          pos: number
        }[]
      }
      neueste_laeufe: {
        Args: { _audit_type: string; _client_ids: string[]; _felder: string[] }
        Returns: {
          client_id: string
          created_at: string
          felder: Json
        }[]
      }
      org_ai_spend_this_month: { Args: { _org: string }; Returns: number }
      org_role_of: {
        Args: { _org: string }
        Returns: Database["public"]["Enums"]["org_role"]
      }
      rank_changes: {
        Args: {
          _client?: string
          _country?: string
          _device?: string
          _from?: string
          _limit?: number
          _min_loss?: number
          _offset?: number
          _org: string
          _richtung?: string
          _to?: string
        }
        Returns: {
          client_id: string
          country: string
          date_after: string
          date_before: string
          device: string
          dropped_out: boolean
          keyword: string
          pos_src: string
          position_after: number
          position_before: number
          position_change: number
          search_volume: number
          total_count: number
          url: string
        }[]
      }
      scheduler_status: { Args: Record<PropertyKey, never>; Returns: Json }
      visibility_daily: {
        Args: { _client: string; _from: string; _org: string; _to: string }
        Returns: {
          avg_position: number
          date: string
          keywords_ranking: number
          pos_src: string
          top10: number
          top3: number
          top30: number
          tracked: number
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "member"
      audit_status: "pending" | "running" | "succeeded" | "failed"
      content_status: "draft" | "review" | "published" | "archived"
      content_type:
        | "blog"
        | "landing"
        | "geo"
        | "social"
        | "other"
        | "audit"
        | "note"
        | "report"
        | "win"
      org_role: "owner" | "admin" | "member" | "viewer"
      task_priority: "low" | "medium" | "high"
      task_status: "open" | "in_progress" | "done"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "member"],
      audit_status: ["pending", "running", "succeeded", "failed"],
      content_status: ["draft", "review", "published", "archived"],
      content_type: [
        "blog",
        "landing",
        "geo",
        "social",
        "other",
        "audit",
        "note",
        "report",
        "win",
      ],
      org_role: ["owner", "admin", "member", "viewer"],
      task_priority: ["low", "medium", "high"],
      task_status: ["open", "in_progress", "done"],
    },
  },
} as const
