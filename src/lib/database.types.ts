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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          body: string
          cohort_id: string | null
          created_at: string
          created_by: string | null
          id: string
          published_at: string
          title: string
          updated_at: string
        }
        Insert: {
          body: string
          cohort_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          published_at?: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          cohort_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          published_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_attempts: {
        Row: {
          answers: Json
          assessment_id: string
          attempt_no: number
          id: string
          max_score: number
          passed: boolean
          percent: number
          score: number
          student_id: string
          submitted_at: string
        }
        Insert: {
          answers?: Json
          assessment_id: string
          attempt_no: number
          id?: string
          max_score?: number
          passed?: boolean
          percent?: number
          score?: number
          student_id: string
          submitted_at?: string
        }
        Update: {
          answers?: Json
          assessment_id?: string
          attempt_no?: number
          id?: string
          max_score?: number
          passed?: boolean
          percent?: number
          score?: number
          student_id?: string
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_attempts_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_attempts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      assessments: {
        Row: {
          course_id: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_final: boolean
          max_attempts: number
          module_id: string | null
          pass_percent: number
          status: Database["public"]["Enums"]["lesson_status"]
          time_limit_minutes: number | null
          title: string
          updated_at: string
        }
        Insert: {
          course_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_final?: boolean
          max_attempts?: number
          module_id?: string | null
          pass_percent?: number
          status?: Database["public"]["Enums"]["lesson_status"]
          time_limit_minutes?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_final?: boolean
          max_attempts?: number
          module_id?: string | null
          pass_percent?: number
          status?: Database["public"]["Enums"]["lesson_status"]
          time_limit_minutes?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          marked_at: string
          marked_by: string | null
          session_id: string
          status: Database["public"]["Enums"]["attendance_status"]
          student_id: string
        }
        Insert: {
          marked_at?: string
          marked_by?: string | null
          session_id: string
          status: Database["public"]["Enums"]["attendance_status"]
          student_id: string
        }
        Update: {
          marked_at?: string
          marked_by?: string | null
          session_id?: string
          status?: Database["public"]["Enums"]["attendance_status"]
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_marked_by_fkey"
            columns: ["marked_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "cohort_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "live_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity: string
          entity_id: string | null
          id: number
          meta: Json
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity: string
          entity_id?: string | null
          id?: never
          meta?: Json
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity?: string
          entity_id?: string | null
          id?: never
          meta?: Json
        }
        Relationships: []
      }
      bb_briefs: {
        Row: {
          bias: string | null
          data: Json | null
          day: string | null
          id: number
          kind: string | null
          name: string | null
          text: string | null
          ts: string | null
        }
        Insert: {
          bias?: string | null
          data?: Json | null
          day?: string | null
          id?: number
          kind?: string | null
          name?: string | null
          text?: string | null
          ts?: string | null
        }
        Update: {
          bias?: string | null
          data?: Json | null
          day?: string | null
          id?: number
          kind?: string | null
          name?: string | null
          text?: string | null
          ts?: string | null
        }
        Relationships: []
      }
      bb_config: {
        Row: {
          k: string
          updated_at: string | null
          v: string | null
        }
        Insert: {
          k: string
          updated_at?: string | null
          v?: string | null
        }
        Update: {
          k?: string
          updated_at?: string | null
          v?: string | null
        }
        Relationships: []
      }
      bb_instruments: {
        Row: {
          expiry: string | null
          kind: string | null
          lot: number | null
          name: string | null
          strike: number | null
          symbol: string | null
          token: string
        }
        Insert: {
          expiry?: string | null
          kind?: string | null
          lot?: number | null
          name?: string | null
          strike?: number | null
          symbol?: string | null
          token: string
        }
        Update: {
          expiry?: string | null
          kind?: string | null
          lot?: number | null
          name?: string | null
          strike?: number | null
          symbol?: string | null
          token?: string
        }
        Relationships: []
      }
      bb_meta: {
        Row: {
          k: string
          v: string | null
        }
        Insert: {
          k: string
          v?: string | null
        }
        Update: {
          k?: string
          v?: string | null
        }
        Relationships: []
      }
      bb_oi_base: {
        Row: {
          day: string
          oi: number | null
          token: string
        }
        Insert: {
          day: string
          oi?: number | null
          token: string
        }
        Update: {
          day?: string
          oi?: number | null
          token?: string
        }
        Relationships: []
      }
      bb_oi_log: {
        Row: {
          ce_chg: number | null
          diff: number | null
          fut: number | null
          id: number
          name: string | null
          pe_chg: number | null
          strength: number | null
          ts: string | null
        }
        Insert: {
          ce_chg?: number | null
          diff?: number | null
          fut?: number | null
          id?: number
          name?: string | null
          pe_chg?: number | null
          strength?: number | null
          ts?: string | null
        }
        Update: {
          ce_chg?: number | null
          diff?: number | null
          fut?: number | null
          id?: number
          name?: string | null
          pe_chg?: number | null
          strength?: number | null
          ts?: string | null
        }
        Relationships: []
      }
      bb_session: {
        Row: {
          day: string | null
          id: number
          jwt: string | null
        }
        Insert: {
          day?: string | null
          id: number
          jwt?: string | null
        }
        Update: {
          day?: string | null
          id?: number
          jwt?: string | null
        }
        Relationships: []
      }
      bb_signals: {
        Row: {
          id: number
          kind: string | null
          name: string | null
          price: number | null
          side: string | null
          text: string | null
          tf: number | null
          ts: string | null
          wa_ok: boolean | null
          wa_resp: string | null
          why: string | null
        }
        Insert: {
          id?: number
          kind?: string | null
          name?: string | null
          price?: number | null
          side?: string | null
          text?: string | null
          tf?: number | null
          ts?: string | null
          wa_ok?: boolean | null
          wa_resp?: string | null
          why?: string | null
        }
        Update: {
          id?: number
          kind?: string | null
          name?: string | null
          price?: number | null
          side?: string | null
          text?: string | null
          tf?: number | null
          ts?: string | null
          wa_ok?: boolean | null
          wa_resp?: string | null
          why?: string | null
        }
        Relationships: []
      }
      bb_state: {
        Row: {
          day: string | null
          entry: number | null
          entry_bar_t: number | null
          in_trade: boolean | null
          last_bar_t: number | null
          opt_entry: number | null
          opt_symbol: string | null
          side: string | null
          sl: number | null
          t1: number | null
          t1_hit: boolean | null
          t2: number | null
          t2_hit: boolean | null
          t3: number | null
          tf: number
          tightened: boolean | null
          trades_today: number | null
        }
        Insert: {
          day?: string | null
          entry?: number | null
          entry_bar_t?: number | null
          in_trade?: boolean | null
          last_bar_t?: number | null
          opt_entry?: number | null
          opt_symbol?: string | null
          side?: string | null
          sl?: number | null
          t1?: number | null
          t1_hit?: boolean | null
          t2?: number | null
          t2_hit?: boolean | null
          t3?: number | null
          tf: number
          tightened?: boolean | null
          trades_today?: number | null
        }
        Update: {
          day?: string | null
          entry?: number | null
          entry_bar_t?: number | null
          in_trade?: boolean | null
          last_bar_t?: number | null
          opt_entry?: number | null
          opt_symbol?: string | null
          side?: string | null
          sl?: number | null
          t1?: number | null
          t1_hit?: boolean | null
          t2?: number | null
          t2_hit?: boolean | null
          t3?: number | null
          tf?: number
          tightened?: boolean | null
          trades_today?: number | null
        }
        Relationships: []
      }
      bb_state2: {
        Row: {
          data: Json | null
          k: string
        }
        Insert: {
          data?: Json | null
          k: string
        }
        Update: {
          data?: Json | null
          k?: string
        }
        Relationships: []
      }
      certificates: {
        Row: {
          certificate_no: string
          course_id: string
          criteria_snapshot: Json
          id: string
          issued_at: string
          issued_by: string | null
          revoke_reason: string | null
          revoked_at: string | null
          status: Database["public"]["Enums"]["certificate_status"]
          student_id: string
        }
        Insert: {
          certificate_no?: string
          course_id: string
          criteria_snapshot?: Json
          id?: string
          issued_at?: string
          issued_by?: string | null
          revoke_reason?: string | null
          revoked_at?: string | null
          status?: Database["public"]["Enums"]["certificate_status"]
          student_id: string
        }
        Update: {
          certificate_no?: string
          course_id?: string
          criteria_snapshot?: Json
          id?: string
          issued_at?: string
          issued_by?: string | null
          revoke_reason?: string | null
          revoked_at?: string | null
          status?: Database["public"]["Enums"]["certificate_status"]
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificates_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificates_issued_by_fkey"
            columns: ["issued_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificates_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      cohort_sessions: {
        Row: {
          cohort_id: string
          created_at: string
          duration_minutes: number
          id: string
          join_url: string | null
          location: string | null
          module_id: string | null
          notes: string | null
          starts_at: string
          title: string
          updated_at: string
        }
        Insert: {
          cohort_id: string
          created_at?: string
          duration_minutes?: number
          id?: string
          join_url?: string | null
          location?: string | null
          module_id?: string | null
          notes?: string | null
          starts_at: string
          title: string
          updated_at?: string
        }
        Update: {
          cohort_id?: string
          created_at?: string
          duration_minutes?: number
          id?: string
          join_url?: string | null
          location?: string | null
          module_id?: string | null
          notes?: string | null
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cohort_sessions_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cohort_sessions_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cohort_sessions_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      cohorts: {
        Row: {
          accepting_requests: boolean
          capacity: number | null
          course_id: string
          created_at: string
          delivery_mode: Database["public"]["Enums"]["delivery_mode"]
          ends_on: string | null
          id: string
          location: string | null
          name: string
          schedule_note: string | null
          starts_on: string | null
          status: Database["public"]["Enums"]["cohort_status"]
          updated_at: string
        }
        Insert: {
          accepting_requests?: boolean
          capacity?: number | null
          course_id: string
          created_at?: string
          delivery_mode?: Database["public"]["Enums"]["delivery_mode"]
          ends_on?: string | null
          id?: string
          location?: string | null
          name: string
          schedule_note?: string | null
          starts_on?: string | null
          status?: Database["public"]["Enums"]["cohort_status"]
          updated_at?: string
        }
        Update: {
          accepting_requests?: boolean
          capacity?: number | null
          course_id?: string
          created_at?: string
          delivery_mode?: Database["public"]["Enums"]["delivery_mode"]
          ends_on?: string | null
          id?: string
          location?: string | null
          name?: string
          schedule_note?: string | null
          starts_on?: string | null
          status?: Database["public"]["Enums"]["cohort_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cohorts_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_access: {
        Row: {
          course_id: string
          created_at: string
          ends_at: string | null
          granted_by: string | null
          id: string
          note: string | null
          revoked_at: string | null
          source: string
          starts_at: string
          student_id: string
          updated_at: string
        }
        Insert: {
          course_id: string
          created_at?: string
          ends_at?: string | null
          granted_by?: string | null
          id?: string
          note?: string | null
          revoked_at?: string | null
          source?: string
          starts_at?: string
          student_id: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          ends_at?: string | null
          granted_by?: string | null
          id?: string
          note?: string | null
          revoked_at?: string | null
          source?: string
          starts_at?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_access_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_access_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_access_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      course_eligibility_rules: {
        Row: {
          course_id: string
          created_at: string
          description: string
          id: string
          is_active: boolean
          params: Json
          rule_type: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          course_id: string
          created_at?: string
          description: string
          id?: string
          is_active?: boolean
          params?: Json
          rule_type: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          params?: Json
          rule_type?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_eligibility_rules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_modules: {
        Row: {
          course_id: string
          created_at: string
          id: string
          position: number
          summary: string | null
          title: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          position: number
          summary?: string | null
          title: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          position?: number
          summary?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_pricing: {
        Row: {
          amount_paise: number | null
          billing_interval: string | null
          compare_at_paise: number | null
          course_id: string
          created_at: string
          currency: string
          id: string
          is_active: boolean
          label: string
          model: Database["public"]["Enums"]["pricing_model"]
          promo_label: string | null
          updated_at: string
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          amount_paise?: number | null
          billing_interval?: string | null
          compare_at_paise?: number | null
          course_id: string
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          label?: string
          model: Database["public"]["Enums"]["pricing_model"]
          promo_label?: string | null
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          amount_paise?: number | null
          billing_interval?: string | null
          compare_at_paise?: number | null
          course_id?: string
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          label?: string
          model?: Database["public"]["Enums"]["pricing_model"]
          promo_label?: string | null
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_pricing_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_entries: {
        Row: {
          challenge_id: string
          created_at: string
          day_no: number
          entry_price: number | null
          exit_price: number | null
          followed_plan: boolean | null
          id: string
          instrument: string | null
          kind: Database["public"]["Enums"]["challenge_entry_kind"]
          outcome: Database["public"]["Enums"]["challenge_outcome"] | null
          plan_note: string | null
          quantity: number | null
          review_note: string | null
          reviewed_at: string | null
          side: Database["public"]["Enums"]["trade_side"] | null
          stop_loss: number | null
          student_id: string
          target_price: number | null
          trade_date: string
          updated_at: string
        }
        Insert: {
          challenge_id: string
          created_at?: string
          day_no: number
          entry_price?: number | null
          exit_price?: number | null
          followed_plan?: boolean | null
          id?: string
          instrument?: string | null
          kind: Database["public"]["Enums"]["challenge_entry_kind"]
          outcome?: Database["public"]["Enums"]["challenge_outcome"] | null
          plan_note?: string | null
          quantity?: number | null
          review_note?: string | null
          reviewed_at?: string | null
          side?: Database["public"]["Enums"]["trade_side"] | null
          stop_loss?: number | null
          student_id: string
          target_price?: number | null
          trade_date: string
          updated_at?: string
        }
        Update: {
          challenge_id?: string
          created_at?: string
          day_no?: number
          entry_price?: number | null
          exit_price?: number | null
          followed_plan?: boolean | null
          id?: string
          instrument?: string | null
          kind?: Database["public"]["Enums"]["challenge_entry_kind"]
          outcome?: Database["public"]["Enums"]["challenge_outcome"] | null
          plan_note?: string | null
          quantity?: number | null
          review_note?: string | null
          reviewed_at?: string | null
          side?: Database["public"]["Enums"]["trade_side"] | null
          stop_loss?: number | null
          student_id?: string
          target_price?: number | null
          trade_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_entries_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "trading_challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenge_entries_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      trading_challenges: {
        Row: {
          capital_inr: number | null
          completed_at: string | null
          course_id: string
          created_at: string
          id: string
          started_on: string
          student_id: string
          updated_at: string
        }
        Insert: {
          capital_inr?: number | null
          completed_at?: string | null
          course_id: string
          created_at?: string
          id?: string
          started_on?: string
          student_id: string
          updated_at?: string
        }
        Update: {
          capital_inr?: number | null
          completed_at?: string | null
          course_id?: string
          created_at?: string
          id?: string
          started_on?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trading_challenges_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trading_challenges_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          access_days: number | null
          category: string | null
          certificate_min_progress: number
          certificate_requires_assessment: boolean
          certificate_requires_challenge: boolean
          challenge_days: number | null
          challenge_max_risk_pct: number | null
          challenge_min_rr: number | null
          created_at: string
          delivery: Database["public"]["Enums"]["course_delivery"] | null
          description: string | null
          duration_label: string | null
          eligibility_summary: string | null
          id: string
          instructor_bio: string | null
          instructor_name: string | null
          is_flagship: boolean
          level: Database["public"]["Enums"]["course_level"] | null
          published_at: string | null
          slug: string
          sort_order: number
          status: Database["public"]["Enums"]["course_status"]
          summary: string | null
          title: string
          updated_at: string
        }
        Insert: {
          access_days?: number | null
          category?: string | null
          certificate_min_progress?: number
          certificate_requires_assessment?: boolean
          certificate_requires_challenge?: boolean
          challenge_days?: number | null
          challenge_max_risk_pct?: number | null
          challenge_min_rr?: number | null
          created_at?: string
          delivery?: Database["public"]["Enums"]["course_delivery"] | null
          description?: string | null
          duration_label?: string | null
          eligibility_summary?: string | null
          id?: string
          instructor_bio?: string | null
          instructor_name?: string | null
          is_flagship?: boolean
          level?: Database["public"]["Enums"]["course_level"] | null
          published_at?: string | null
          slug: string
          sort_order?: number
          status?: Database["public"]["Enums"]["course_status"]
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          access_days?: number | null
          category?: string | null
          certificate_min_progress?: number
          certificate_requires_assessment?: boolean
          certificate_requires_challenge?: boolean
          challenge_days?: number | null
          challenge_max_risk_pct?: number | null
          challenge_min_rr?: number | null
          created_at?: string
          delivery?: Database["public"]["Enums"]["course_delivery"] | null
          description?: string | null
          duration_label?: string | null
          eligibility_summary?: string | null
          id?: string
          instructor_bio?: string | null
          instructor_name?: string | null
          is_flagship?: boolean
          level?: Database["public"]["Enums"]["course_level"] | null
          published_at?: string | null
          slug?: string
          sort_order?: number
          status?: Database["public"]["Enums"]["course_status"]
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      eligibility_requests: {
        Row: {
          course_id: string
          created_at: string
          id: string
          note: string | null
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["eligibility_status"]
          student_id: string
          updated_at: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          note?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["eligibility_status"]
          student_id: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          note?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["eligibility_status"]
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "eligibility_requests_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eligibility_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eligibility_requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      enrolments: {
        Row: {
          cohort_id: string
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          created_by: string | null
          id: string
          lead_id: string | null
          source: string
          status: Database["public"]["Enums"]["enrolment_status"]
          student_id: string
          updated_at: string
        }
        Insert: {
          cohort_id: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          lead_id?: string | null
          source?: string
          status?: Database["public"]["Enums"]["enrolment_status"]
          student_id: string
          updated_at?: string
        }
        Update: {
          cohort_id?: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          lead_id?: string | null
          source?: string
          status?: Database["public"]["Enums"]["enrolment_status"]
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrolments_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_confirmed_by_fkey"
            columns: ["confirmed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "enquiries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_flags: {
        Row: {
          audience: string
          description: string
          enabled: boolean
          key: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          audience?: string
          description: string
          enabled?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          audience?: string
          description?: string
          enabled?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feature_flags_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_activities: {
        Row: {
          actor_id: string | null
          body: string | null
          created_at: string
          id: number
          lead_id: string
          meta: Json
          type: Database["public"]["Enums"]["lead_activity_type"]
        }
        Insert: {
          actor_id?: string | null
          body?: string | null
          created_at?: string
          id?: never
          lead_id: string
          meta?: Json
          type: Database["public"]["Enums"]["lead_activity_type"]
        }
        Update: {
          actor_id?: string | null
          body?: string | null
          created_at?: string
          id?: never
          lead_id?: string
          meta?: Json
          type?: Database["public"]["Enums"]["lead_activity_type"]
        }
        Relationships: [
          {
            foreignKeyName: "lead_activities_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "enquiries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          assigned_to: string | null
          attribution: Json
          channel: Database["public"]["Enums"]["lead_channel"]
          consent: boolean
          consent_at: string | null
          created_at: string
          created_by: string | null
          email: string | null
          experience: string | null
          full_name: string
          id: string
          interest: string
          last_contacted_at: string | null
          message: string
          mobile: string | null
          next_follow_up_at: string | null
          reference: string
          source: string | null
          status: Database["public"]["Enums"]["lead_status"]
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          attribution?: Json
          channel?: Database["public"]["Enums"]["lead_channel"]
          consent?: boolean
          consent_at?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          experience?: string | null
          full_name: string
          id?: string
          interest?: string
          last_contacted_at?: string | null
          message?: string
          mobile?: string | null
          next_follow_up_at?: string | null
          reference?: string
          source?: string | null
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          attribution?: Json
          channel?: Database["public"]["Enums"]["lead_channel"]
          consent?: boolean
          consent_at?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          experience?: string | null
          full_name?: string
          id?: string
          interest?: string
          last_contacted_at?: string | null
          message?: string
          mobile?: string | null
          next_follow_up_at?: string | null
          reference?: string
          source?: string | null
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          completed_at: string | null
          first_opened_at: string
          last_activity_at: string
          last_position_seconds: number
          lesson_id: string
          student_id: string
          watched_seconds: number
        }
        Insert: {
          completed_at?: string | null
          first_opened_at?: string
          last_activity_at?: string
          last_position_seconds?: number
          lesson_id: string
          student_id: string
          watched_seconds?: number
        }
        Update: {
          completed_at?: string | null
          first_opened_at?: string
          last_activity_at?: string
          last_position_seconds?: number
          lesson_id?: string
          student_id?: string
          watched_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          body: string | null
          course_id: string
          created_at: string
          created_by: string | null
          duration_seconds: number | null
          id: string
          is_preview: boolean
          module_id: string
          position: number
          status: Database["public"]["Enums"]["lesson_status"]
          summary: string | null
          title: string
          updated_at: string
          video_provider: string | null
          video_ref: string | null
        }
        Insert: {
          body?: string | null
          course_id: string
          created_at?: string
          created_by?: string | null
          duration_seconds?: number | null
          id?: string
          is_preview?: boolean
          module_id: string
          position: number
          status?: Database["public"]["Enums"]["lesson_status"]
          summary?: string | null
          title: string
          updated_at?: string
          video_provider?: string | null
          video_ref?: string | null
        }
        Update: {
          body?: string | null
          course_id?: string
          created_at?: string
          created_by?: string | null
          duration_seconds?: number | null
          id?: string
          is_preview?: boolean
          module_id?: string
          position?: number
          status?: Database["public"]["Enums"]["lesson_status"]
          summary?: string | null
          title?: string
          updated_at?: string
          video_provider?: string | null
          video_ref?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lessons_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      materials: {
        Row: {
          cohort_id: string | null
          course_id: string
          created_at: string
          created_by: string | null
          description: string | null
          file_name: string | null
          file_size: number | null
          id: string
          is_published: boolean
          kind: Database["public"]["Enums"]["material_kind"]
          lesson_id: string | null
          mime_type: string | null
          module_id: string | null
          storage_path: string | null
          title: string
          updated_at: string
          url: string | null
        }
        Insert: {
          cohort_id?: string | null
          course_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          file_name?: string | null
          file_size?: number | null
          id?: string
          is_published?: boolean
          kind: Database["public"]["Enums"]["material_kind"]
          lesson_id?: string | null
          mime_type?: string | null
          module_id?: string | null
          storage_path?: string | null
          title: string
          updated_at?: string
          url?: string | null
        }
        Update: {
          cohort_id?: string | null
          course_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          file_name?: string | null
          file_size?: number | null
          id?: string
          is_published?: boolean
          kind?: Database["public"]["Enums"]["material_kind"]
          lesson_id?: string | null
          mime_type?: string | null
          module_id?: string | null
          storage_path?: string | null
          title?: string
          updated_at?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "materials_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materials_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materials_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materials_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materials_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materials_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      module_progress: {
        Row: {
          completed_at: string
          module_id: string
          student_id: string
        }
        Insert: {
          completed_at?: string
          module_id: string
          student_id: string
        }
        Update: {
          completed_at?: string
          module_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "module_progress_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "module_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at: string
          id: string
          link: string | null
          read_at: string | null
          sent_at: string | null
          status: string
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          channel?: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          sent_at?: string | null
          status?: string
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          channel?: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          sent_at?: string | null
          status?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          amount_paise: number
          course_id: string
          created_at: string
          currency: string
          discount_paise: number
          id: string
          idempotency_key: string
          list_amount_paise: number | null
          order_no: string
          paid_at: string | null
          pricing_id: string | null
          promo_code_id: string | null
          provider: string
          provider_order_id: string | null
          status: Database["public"]["Enums"]["order_status"]
          student_id: string
          updated_at: string
        }
        Insert: {
          amount_paise: number
          course_id: string
          created_at?: string
          currency?: string
          discount_paise?: number
          id?: string
          idempotency_key: string
          list_amount_paise?: number | null
          order_no?: string
          paid_at?: string | null
          pricing_id?: string | null
          promo_code_id?: string | null
          provider?: string
          provider_order_id?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          student_id: string
          updated_at?: string
        }
        Update: {
          amount_paise?: number
          course_id?: string
          created_at?: string
          currency?: string
          discount_paise?: number
          id?: string
          idempotency_key?: string
          list_amount_paise?: number | null
          order_no?: string
          paid_at?: string | null
          pricing_id?: string | null
          promo_code_id?: string | null
          provider?: string
          provider_order_id?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_pricing_id_fkey"
            columns: ["pricing_id"]
            isOneToOne: false
            referencedRelation: "course_pricing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_promo_code_id_fkey"
            columns: ["promo_code_id"]
            isOneToOne: false
            referencedRelation: "promo_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_events: {
        Row: {
          event_id: string
          event_type: string
          id: number
          payload: Json
          processed_at: string | null
          provider: string
          received_at: string
        }
        Insert: {
          event_id: string
          event_type: string
          id?: never
          payload?: Json
          processed_at?: string | null
          provider: string
          received_at?: string
        }
        Update: {
          event_id?: string
          event_type?: string
          id?: never
          payload?: Json
          processed_at?: string | null
          provider?: string
          received_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_paise: number
          captured_at: string | null
          created_at: string
          currency: string
          id: string
          method: string | null
          order_id: string
          provider: string
          provider_payment_id: string
          raw: Json
          signature_verified: boolean
          status: Database["public"]["Enums"]["payment_status"]
        }
        Insert: {
          amount_paise: number
          captured_at?: string | null
          created_at?: string
          currency?: string
          id?: string
          method?: string | null
          order_id: string
          provider?: string
          provider_payment_id: string
          raw?: Json
          signature_verified?: boolean
          status: Database["public"]["Enums"]["payment_status"]
        }
        Update: {
          amount_paise?: number
          captured_at?: string | null
          created_at?: string
          currency?: string
          id?: string
          method?: string | null
          order_id?: string
          provider?: string
          provider_payment_id?: string
          raw?: Json
          signature_verified?: boolean
          status?: Database["public"]["Enums"]["payment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      permissions: {
        Row: {
          description: string
          key: string
          module: string
        }
        Insert: {
          description: string
          key: string
          module: string
        }
        Update: {
          description?: string
          key?: string
          module?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          is_active: boolean
          phone: string | null
          reports_to: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          is_active?: boolean
          phone?: string | null
          reports_to?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          is_active?: boolean
          phone?: string | null
          reports_to?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_reports_to_fkey"
            columns: ["reports_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_codes: {
        Row: {
          amount_off_paise: number | null
          code: string
          course_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          discount_type: string
          id: string
          is_active: boolean
          max_redemptions: number | null
          min_amount_paise: number | null
          per_student_limit: number
          percent_off: number | null
          updated_at: string
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          amount_off_paise?: number | null
          code: string
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          discount_type: string
          id?: string
          is_active?: boolean
          max_redemptions?: number | null
          min_amount_paise?: number | null
          per_student_limit?: number
          percent_off?: number | null
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          amount_off_paise?: number | null
          code?: string
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          discount_type?: string
          id?: string
          is_active?: boolean
          max_redemptions?: number | null
          min_amount_paise?: number | null
          per_student_limit?: number
          percent_off?: number | null
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "promo_codes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_redemptions: {
        Row: {
          discount_paise: number
          id: string
          order_id: string
          promo_code_id: string
          redeemed_at: string
          student_id: string
        }
        Insert: {
          discount_paise: number
          id?: string
          order_id: string
          promo_code_id: string
          redeemed_at?: string
          student_id: string
        }
        Update: {
          discount_paise?: number
          id?: string
          order_id?: string
          promo_code_id?: string
          redeemed_at?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "promo_redemptions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promo_redemptions_promo_code_id_fkey"
            columns: ["promo_code_id"]
            isOneToOne: false
            referencedRelation: "promo_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promo_redemptions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          assessment_id: string
          correct_index: number
          created_at: string
          explanation: string | null
          id: string
          options: Json
          points: number
          position: number
          prompt: string
        }
        Insert: {
          assessment_id: string
          correct_index: number
          created_at?: string
          explanation?: string | null
          id?: string
          options: Json
          points?: number
          position: number
          prompt: string
        }
        Update: {
          assessment_id?: string
          correct_index?: number
          created_at?: string
          explanation?: string | null
          id?: string
          options?: Json
          points?: number
          position?: number
          prompt?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
        ]
      }
      refunds: {
        Row: {
          amount_paise: number
          created_at: string
          id: string
          payment_id: string
          processed_at: string | null
          provider_refund_id: string | null
          reason: string | null
          requested_by: string | null
          status: Database["public"]["Enums"]["refund_status"]
        }
        Insert: {
          amount_paise: number
          created_at?: string
          id?: string
          payment_id: string
          processed_at?: string | null
          provider_refund_id?: string | null
          reason?: string | null
          requested_by?: string | null
          status?: Database["public"]["Enums"]["refund_status"]
        }
        Update: {
          amount_paise?: number
          created_at?: string
          id?: string
          payment_id?: string
          processed_at?: string | null
          provider_refund_id?: string | null
          reason?: string | null
          requested_by?: string | null
          status?: Database["public"]["Enums"]["refund_status"]
        }
        Relationships: [
          {
            foreignKeyName: "refunds_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          created_at: string
          granted_by: string | null
          permission_key: string
          role_key: string
        }
        Insert: {
          created_at?: string
          granted_by?: string | null
          permission_key: string
          role_key: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          permission_key?: string
          role_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_permission_key_fkey"
            columns: ["permission_key"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "role_permissions_role_key_fkey"
            columns: ["role_key"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["key"]
          },
        ]
      }
      roles: {
        Row: {
          created_at: string
          description: string | null
          is_staff: boolean
          key: string
          name: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          is_staff?: boolean
          key: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          is_staff?: boolean
          key?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      students: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          id: string
          lead_id: string | null
          mobile: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          lead_id?: string | null
          mobile?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          lead_id?: string | null
          mobile?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "enquiries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          granted_by: string | null
          role_key: string
          user_id: string
        }
        Insert: {
          created_at?: string
          granted_by?: string | null
          role_key: string
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          role_key?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_role_key_fkey"
            columns: ["role_key"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["key"]
          },
        ]
      }
    }
    Views: {
      batch_members: {
        Row: {
          cohort_id: string | null
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string | null
          created_by: string | null
          id: string | null
          lead_id: string | null
          source: string | null
          status: Database["public"]["Enums"]["enrolment_status"] | null
          student_id: string | null
          updated_at: string | null
        }
        Insert: {
          cohort_id?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          lead_id?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["enrolment_status"] | null
          student_id?: string | null
          updated_at?: string | null
        }
        Update: {
          cohort_id?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          lead_id?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["enrolment_status"] | null
          student_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enrolments_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_confirmed_by_fkey"
            columns: ["confirmed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "enquiries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      batches: {
        Row: {
          accepting_requests: boolean | null
          capacity: number | null
          course_id: string | null
          created_at: string | null
          delivery_mode: Database["public"]["Enums"]["delivery_mode"] | null
          ends_on: string | null
          id: string | null
          location: string | null
          name: string | null
          schedule_note: string | null
          starts_on: string | null
          status: Database["public"]["Enums"]["cohort_status"] | null
          updated_at: string | null
        }
        Insert: {
          accepting_requests?: boolean | null
          capacity?: number | null
          course_id?: string | null
          created_at?: string | null
          delivery_mode?: Database["public"]["Enums"]["delivery_mode"] | null
          ends_on?: string | null
          id?: string | null
          location?: string | null
          name?: string | null
          schedule_note?: string | null
          starts_on?: string | null
          status?: Database["public"]["Enums"]["cohort_status"] | null
          updated_at?: string | null
        }
        Update: {
          accepting_requests?: boolean | null
          capacity?: number | null
          course_id?: string | null
          created_at?: string | null
          delivery_mode?: Database["public"]["Enums"]["delivery_mode"] | null
          ends_on?: string | null
          id?: string | null
          location?: string | null
          name?: string | null
          schedule_note?: string | null
          starts_on?: string | null
          status?: Database["public"]["Enums"]["cohort_status"] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cohorts_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      enquiries: {
        Row: {
          assigned_to: string | null
          attribution: Json | null
          channel: Database["public"]["Enums"]["lead_channel"] | null
          consent: boolean | null
          consent_at: string | null
          created_at: string | null
          created_by: string | null
          email: string | null
          experience: string | null
          full_name: string | null
          id: string | null
          interest: string | null
          last_contacted_at: string | null
          message: string | null
          mobile: string | null
          next_follow_up_at: string | null
          reference: string | null
          source: string | null
          status: Database["public"]["Enums"]["lead_status"] | null
          updated_at: string | null
        }
        Insert: {
          assigned_to?: string | null
          attribution?: Json | null
          channel?: Database["public"]["Enums"]["lead_channel"] | null
          consent?: boolean | null
          consent_at?: string | null
          created_at?: string | null
          created_by?: string | null
          email?: string | null
          experience?: string | null
          full_name?: string | null
          id?: string | null
          interest?: string | null
          last_contacted_at?: string | null
          message?: string | null
          mobile?: string | null
          next_follow_up_at?: string | null
          reference?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["lead_status"] | null
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          attribution?: Json | null
          channel?: Database["public"]["Enums"]["lead_channel"] | null
          consent?: boolean | null
          consent_at?: string | null
          created_at?: string | null
          created_by?: string | null
          email?: string | null
          experience?: string | null
          full_name?: string | null
          id?: string | null
          interest?: string | null
          last_contacted_at?: string | null
          message?: string | null
          mobile?: string | null
          next_follow_up_at?: string | null
          reference?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["lead_status"] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          cohort_id: string | null
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string | null
          created_by: string | null
          id: string | null
          lead_id: string | null
          source: string | null
          status: Database["public"]["Enums"]["enrolment_status"] | null
          student_id: string | null
          updated_at: string | null
        }
        Insert: {
          cohort_id?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          lead_id?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["enrolment_status"] | null
          student_id?: string | null
          updated_at?: string | null
        }
        Update: {
          cohort_id?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          lead_id?: string | null
          source?: string | null
          status?: Database["public"]["Enums"]["enrolment_status"] | null
          student_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enrolments_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_confirmed_by_fkey"
            columns: ["confirmed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "enquiries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrolments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      entitlements: {
        Row: {
          course_id: string | null
          created_at: string | null
          ends_at: string | null
          granted_by: string | null
          id: string | null
          note: string | null
          revoked_at: string | null
          source: string | null
          starts_at: string | null
          student_id: string | null
          updated_at: string | null
        }
        Insert: {
          course_id?: string | null
          created_at?: string | null
          ends_at?: string | null
          granted_by?: string | null
          id?: string | null
          note?: string | null
          revoked_at?: string | null
          source?: string | null
          starts_at?: string | null
          student_id?: string | null
          updated_at?: string | null
        }
        Update: {
          course_id?: string | null
          created_at?: string | null
          ends_at?: string | null
          granted_by?: string | null
          id?: string | null
          note?: string | null
          revoked_at?: string | null
          source?: string | null
          starts_at?: string | null
          student_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_access_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_access_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_access_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      live_sessions: {
        Row: {
          cohort_id: string | null
          created_at: string | null
          duration_minutes: number | null
          id: string | null
          join_url: string | null
          location: string | null
          module_id: string | null
          notes: string | null
          starts_at: string | null
          title: string | null
          updated_at: string | null
        }
        Insert: {
          cohort_id?: string | null
          created_at?: string | null
          duration_minutes?: number | null
          id?: string | null
          join_url?: string | null
          location?: string | null
          module_id?: string | null
          notes?: string | null
          starts_at?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          cohort_id?: string | null
          created_at?: string | null
          duration_minutes?: number | null
          id?: string | null
          join_url?: string | null
          location?: string | null
          module_id?: string | null
          notes?: string | null
          starts_at?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cohort_sessions_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cohort_sessions_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cohort_sessions_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      delete_challenge_entry: { Args: { p_entry: string }; Returns: undefined }
      log_challenge_day: {
        Args: {
          p_course: string
          p_entry: number | null
          p_instrument: string | null
          p_kind: string
          p_note: string | null
          p_quantity: number | null
          p_side: string | null
          p_stop: number | null
          p_target: number | null
        }
        Returns: Json
      }
      record_challenge_review: {
        Args: {
          p_entry: string
          p_exit: number | null
          p_followed: boolean
          p_outcome: string | null
          p_review: string | null
        }
        Returns: undefined
      }
      start_challenge: {
        Args: { p_capital: number | null; p_course: string }
        Returns: string
      }
      admin_overview: { Args: never; Returns: Json }
      assessment_for_attempt: { Args: { p_assessment: string }; Returns: Json }
      cancel_enrolment_request: {
        Args: { p_enrolment_id: string }
        Returns: undefined
      }
      claim_certificate: { Args: { p_course: string }; Returns: Json }
      course_outline: {
        Args: { p_course: string }
        Returns: {
          duration_seconds: number
          is_preview: boolean
          lesson_position: number
          lesson_title: string
          module_id: string
          module_position: number
          module_summary: string
          module_title: string
        }[]
      }
      course_progress: { Args: { p_course: string }; Returns: Json }
      enrol_free_course: { Args: { p_course: string }; Returns: string }
      fulfil_order: {
        Args: {
          p_amount_paise: number
          p_method: string
          p_order: string
          p_provider_payment_id: string
          p_raw: Json
          p_signature_verified: boolean
        }
        Returns: Json
      }
      lead_stats: { Args: never; Returns: Json }
      move_lesson: {
        Args: { p_direction: number; p_lesson_id: string }
        Returns: undefined
      }
      move_module: {
        Args: { p_direction: number; p_module_id: string }
        Returns: undefined
      }
      my_access: { Args: never; Returns: Json }
      quote_promo_code: {
        Args: { p_code: string; p_pricing_id: string }
        Returns: Json
      }
      rate_limit_hit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number }
        Returns: {
          allowed: boolean
          remaining: number
          retry_after: number
        }[]
      }
      request_eligibility: {
        Args: { p_course: string; p_note: string }
        Returns: string
      }
      request_enrolment: { Args: { p_cohort_id: string }; Returns: string }
      save_lesson_position: {
        Args: { p_lesson: string; p_position: number; p_watched: number }
        Returns: undefined
      }
      set_lesson_complete: {
        Args: { p_complete: boolean; p_lesson_id: string }
        Returns: undefined
      }
      staff_directory: {
        Args: never
        Returns: {
          full_name: string
          id: string
          is_active: boolean
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
      submit_assessment: {
        Args: { p_answers: Json; p_assessment: string }
        Returns: Json
      }
      submit_enquiry: {
        Args: {
          p_attribution: Json
          p_consent: boolean
          p_email: string
          p_experience: string
          p_full_name: string
          p_interest: string
          p_message: string
          p_mobile: string
          p_source: string
        }
        Returns: string
      }
      touch_lesson: { Args: { p_lesson_id: string }; Returns: undefined }
      verify_certificate: { Args: { p_no: string }; Returns: Json }
    }
    Enums: {
      app_role:
        | "super_admin"
        | "admin"
        | "office_manager"
        | "senior_manager"
        | "manager"
        | "team_lead"
        | "member"
        | "instructor"
        | "support"
      attendance_status: "present" | "late" | "absent" | "excused"
      certificate_status: "issued" | "revoked"
      challenge_entry_kind: "trade" | "no_trade"
      challenge_outcome:
        | "target_hit"
        | "stop_hit"
        | "manual_exit"
        | "not_triggered"
      trade_side: "long" | "short"
      cohort_status:
        | "planned"
        | "open"
        | "in_progress"
        | "completed"
        | "cancelled"
      course_delivery: "live" | "recorded" | "hybrid"
      course_level: "beginner" | "intermediate" | "advanced" | "all_levels"
      course_status: "draft" | "published" | "archived"
      delivery_mode: "online" | "in_person" | "hybrid"
      eligibility_status: "pending" | "approved" | "rejected"
      enrolment_status:
        | "requested"
        | "awaiting_payment"
        | "active"
        | "completed"
        | "cancelled"
        | "rejected"
      lead_activity_type:
        | "created"
        | "note"
        | "call"
        | "whatsapp"
        | "email"
        | "meeting"
        | "status_change"
        | "assignment"
        | "follow_up"
      lead_channel:
        | "website"
        | "phone"
        | "walk_in"
        | "whatsapp"
        | "referral"
        | "social"
        | "other"
      lead_status:
        | "new"
        | "contacted"
        | "follow_up"
        | "qualified"
        | "enrolled"
        | "not_interested"
        | "invalid"
      lesson_status: "draft" | "published"
      material_kind: "file" | "link" | "video"
      notification_channel: "in_app" | "email" | "sms"
      order_status:
        | "created"
        | "pending"
        | "paid"
        | "failed"
        | "cancelled"
        | "refunded"
      payment_status:
        | "created"
        | "authorized"
        | "captured"
        | "failed"
        | "refunded"
      pricing_model: "free" | "one_time" | "subscription" | "eligibility"
      refund_status: "requested" | "processed" | "failed"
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
      app_role: [
        "super_admin",
        "admin",
        "office_manager",
        "senior_manager",
        "manager",
        "team_lead",
        "member",
        "instructor",
        "support",
      ],
      attendance_status: ["present", "late", "absent", "excused"],
      certificate_status: ["issued", "revoked"],
      challenge_entry_kind: ["trade", "no_trade"],
      challenge_outcome: ["target_hit", "stop_hit", "manual_exit", "not_triggered"],
      trade_side: ["long", "short"],
      cohort_status: [
        "planned",
        "open",
        "in_progress",
        "completed",
        "cancelled",
      ],
      course_delivery: ["live", "recorded", "hybrid"],
      course_level: ["beginner", "intermediate", "advanced", "all_levels"],
      course_status: ["draft", "published", "archived"],
      delivery_mode: ["online", "in_person", "hybrid"],
      eligibility_status: ["pending", "approved", "rejected"],
      enrolment_status: [
        "requested",
        "awaiting_payment",
        "active",
        "completed",
        "cancelled",
        "rejected",
      ],
      lead_activity_type: [
        "created",
        "note",
        "call",
        "whatsapp",
        "email",
        "meeting",
        "status_change",
        "assignment",
        "follow_up",
      ],
      lead_channel: [
        "website",
        "phone",
        "walk_in",
        "whatsapp",
        "referral",
        "social",
        "other",
      ],
      lead_status: [
        "new",
        "contacted",
        "follow_up",
        "qualified",
        "enrolled",
        "not_interested",
        "invalid",
      ],
      lesson_status: ["draft", "published"],
      material_kind: ["file", "link", "video"],
      notification_channel: ["in_app", "email", "sms"],
      order_status: [
        "created",
        "pending",
        "paid",
        "failed",
        "cancelled",
        "refunded",
      ],
      payment_status: [
        "created",
        "authorized",
        "captured",
        "failed",
        "refunded",
      ],
      pricing_model: ["free", "one_time", "subscription", "eligibility"],
      refund_status: ["requested", "processed", "failed"],
    },
  },
} as const
