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
      ads_leads: {
        Row: {
          attribution: Json
          campaign: string | null
          click_id: string | null
          consent: boolean
          consent_at: string | null
          created_at: string
          email: string | null
          experience: string | null
          full_name: string
          id: string
          keyword: string | null
          landing_page: string | null
          mobile: string | null
          platform: string
          profession: string | null
          reference: string
        }
        Insert: {
          attribution?: Json
          campaign?: string | null
          click_id?: string | null
          consent?: boolean
          consent_at?: string | null
          created_at?: string
          email?: string | null
          experience?: string | null
          full_name: string
          id?: string
          keyword?: string | null
          landing_page?: string | null
          mobile?: string | null
          platform?: string
          profession?: string | null
          reference?: string
        }
        Update: {
          attribution?: Json
          campaign?: string | null
          click_id?: string | null
          consent?: boolean
          consent_at?: string | null
          created_at?: string
          email?: string | null
          experience?: string | null
          full_name?: string
          id?: string
          keyword?: string | null
          landing_page?: string | null
          mobile?: string | null
          platform?: string
          profession?: string | null
          reference?: string
        }
        Relationships: []
      }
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
      bb_candle_cache: {
        Row: {
          at: number | null
          bars: Json
          k: string
          updated_at: string
        }
        Insert: {
          at?: number | null
          bars: Json
          k: string
          updated_at?: string
        }
        Update: {
          at?: number | null
          bars?: Json
          k?: string
          updated_at?: string
        }
        Relationships: []
      }
      bb_client_log: {
        Row: {
          body: Json | null
          done: boolean | null
          hdr: Json | null
          id: number
          method: string | null
          req_id: number | null
          sent: boolean | null
          text: string | null
          tries: number | null
          ts: string | null
          url: string | null
        }
        Insert: {
          body?: Json | null
          done?: boolean | null
          hdr?: Json | null
          id?: number
          method?: string | null
          req_id?: number | null
          sent?: boolean | null
          text?: string | null
          tries?: number | null
          ts?: string | null
          url?: string | null
        }
        Update: {
          body?: Json | null
          done?: boolean | null
          hdr?: Json | null
          id?: number
          method?: string | null
          req_id?: number | null
          sent?: boolean | null
          text?: string | null
          tries?: number | null
          ts?: string | null
          url?: string | null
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
      bb_day_ohlc: {
        Row: {
          c: number | null
          day: string
          h: number | null
          l: number | null
          name: string
          o: number | null
        }
        Insert: {
          c?: number | null
          day: string
          h?: number | null
          l?: number | null
          name: string
          o?: number | null
        }
        Update: {
          c?: number | null
          day?: string
          h?: number | null
          l?: number | null
          name?: string
          o?: number | null
        }
        Relationships: []
      }
      bb_fast_alerts: {
        Row: {
          kind: string
          ltp: number | null
          trade_id: string
          ts: string
        }
        Insert: {
          kind: string
          ltp?: number | null
          trade_id: string
          ts?: string
        }
        Update: {
          kind?: string
          ltp?: number | null
          trade_id?: string
          ts?: string
        }
        Relationships: []
      }
      bb_funnel_events: {
        Row: {
          id: number
          kind: string | null
          meta: Json | null
          source: string | null
          tg_id: string | null
          ts: string | null
        }
        Insert: {
          id?: number
          kind?: string | null
          meta?: Json | null
          source?: string | null
          tg_id?: string | null
          ts?: string | null
        }
        Update: {
          id?: number
          kind?: string | null
          meta?: Json | null
          source?: string | null
          tg_id?: string | null
          ts?: string | null
        }
        Relationships: []
      }
      bb_gate_log: {
        Row: {
          blocked: boolean
          id: number
          name: string
          side: string
          spot: number | null
          ts: string
          why: string | null
        }
        Insert: {
          blocked: boolean
          id?: number
          name: string
          side: string
          spot?: number | null
          ts?: string
          why?: string | null
        }
        Update: {
          blocked?: boolean
          id?: number
          name?: string
          side?: string
          spot?: number | null
          ts?: string
          why?: string | null
        }
        Relationships: []
      }
      bb_hni_ctx: {
        Row: {
          avg5_close: number | null
          ce_chg: number | null
          factors: Json | null
          log_id: number
          mins_from_open: number | null
          name: string | null
          oi_dots: number | null
          oi_strength: number | null
          oi_strength_30m_ago: number | null
          pcr: number | null
          pe_chg: number | null
          prev_close: number | null
          prev_high: number | null
          prev_low: number | null
          risk_pct: number | null
          score: number | null
          side: string | null
          t0: number | null
          ts: string
        }
        Insert: {
          avg5_close?: number | null
          ce_chg?: number | null
          factors?: Json | null
          log_id: number
          mins_from_open?: number | null
          name?: string | null
          oi_dots?: number | null
          oi_strength?: number | null
          oi_strength_30m_ago?: number | null
          pcr?: number | null
          pe_chg?: number | null
          prev_close?: number | null
          prev_high?: number | null
          prev_low?: number | null
          risk_pct?: number | null
          score?: number | null
          side?: string | null
          t0?: number | null
          ts?: string
        }
        Update: {
          avg5_close?: number | null
          ce_chg?: number | null
          factors?: Json | null
          log_id?: number
          mins_from_open?: number | null
          name?: string | null
          oi_dots?: number | null
          oi_strength?: number | null
          oi_strength_30m_ago?: number | null
          pcr?: number | null
          pe_chg?: number | null
          prev_close?: number | null
          prev_high?: number | null
          prev_low?: number | null
          risk_pct?: number | null
          score?: number | null
          side?: string | null
          t0?: number | null
          ts?: string
        }
        Relationships: []
      }
      bb_hni_log: {
        Row: {
          d: number | null
          hits: number | null
          id: number
          idx: number | null
          kind: string | null
          label: string | null
          live: boolean | null
          lot: number | null
          n: number | null
          name: string | null
          oi_ok: boolean | null
          opt: number | null
          opt_in: number | null
          r: number | null
          res_r: number | null
          sl: number | null
          t0: number | null
          tgt: Json | null
          ts: string
          why: string | null
        }
        Insert: {
          d?: number | null
          hits?: number | null
          id?: number
          idx?: number | null
          kind?: string | null
          label?: string | null
          live?: boolean | null
          lot?: number | null
          n?: number | null
          name?: string | null
          oi_ok?: boolean | null
          opt?: number | null
          opt_in?: number | null
          r?: number | null
          res_r?: number | null
          sl?: number | null
          t0?: number | null
          tgt?: Json | null
          ts?: string
          why?: string | null
        }
        Update: {
          d?: number | null
          hits?: number | null
          id?: number
          idx?: number | null
          kind?: string | null
          label?: string | null
          live?: boolean | null
          lot?: number | null
          n?: number | null
          name?: string | null
          oi_ok?: boolean | null
          opt?: number | null
          opt_in?: number | null
          r?: number | null
          res_r?: number | null
          sl?: number | null
          t0?: number | null
          tgt?: Json | null
          ts?: string
          why?: string | null
        }
        Relationships: []
      }
      bb_holidays: {
        Row: {
          day: string
          name: string | null
        }
        Insert: {
          day: string
          name?: string | null
        }
        Update: {
          day?: string
          name?: string | null
        }
        Relationships: []
      }
      bb_index_daily: {
        Row: {
          c: number | null
          day: string
          h: number | null
          l: number | null
          name: string
          o: number | null
        }
        Insert: {
          c?: number | null
          day: string
          h?: number | null
          l?: number | null
          name: string
          o?: number | null
        }
        Update: {
          c?: number | null
          day?: string
          h?: number | null
          l?: number | null
          name?: string
          o?: number | null
        }
        Relationships: []
      }
      bb_instruments: {
        Row: {
          exch: string | null
          expiry: string | null
          kind: string | null
          lot: number | null
          name: string | null
          strike: number | null
          symbol: string | null
          token: string
        }
        Insert: {
          exch?: string | null
          expiry?: string | null
          kind?: string | null
          lot?: number | null
          name?: string | null
          strike?: number | null
          symbol?: string | null
          token: string
        }
        Update: {
          exch?: string | null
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
      bb_invite_links: {
        Row: {
          created_at: string | null
          link: string | null
          name: string
          source: string | null
        }
        Insert: {
          created_at?: string | null
          link?: string | null
          name: string
          source?: string | null
        }
        Update: {
          created_at?: string | null
          link?: string | null
          name?: string
          source?: string | null
        }
        Relationships: []
      }
      bb_kb: {
        Row: {
          answer: string | null
          id: number
          keywords: string[] | null
          topic: string | null
        }
        Insert: {
          answer?: string | null
          id?: number
          keywords?: string[] | null
          topic?: string | null
        }
        Update: {
          answer?: string | null
          id?: number
          keywords?: string[] | null
          topic?: string | null
        }
        Relationships: []
      }
      bb_lab_bars: {
        Row: {
          at: string | null
          bars: Json | null
          expiry: string | null
          iv: string | null
          k: string
          kind: string | null
          name: string | null
          strike: number | null
        }
        Insert: {
          at?: string | null
          bars?: Json | null
          expiry?: string | null
          iv?: string | null
          k: string
          kind?: string | null
          name?: string | null
          strike?: number | null
        }
        Update: {
          at?: string | null
          bars?: Json | null
          expiry?: string | null
          iv?: string | null
          k?: string
          kind?: string | null
          name?: string | null
          strike?: number | null
        }
        Relationships: []
      }
      bb_leads: {
        Row: {
          calc_cap: number | null
          calc_wait: boolean | null
          call_alert_at: string | null
          checkout_plan: string | null
          created_at: string | null
          first_msg: string | null
          followup_note: string | null
          gate_reminded: boolean | null
          in_public: boolean | null
          join_pending: boolean | null
          join_req_at: string | null
          kit_sent: boolean | null
          last_seen: string | null
          lead_no: number | null
          ltv: number | null
          name: string | null
          next_follow_up: string | null
          nurture_next: string | null
          nurture_step: number | null
          owner: string | null
          paid_until: string | null
          pass_until: string | null
          pay_wait: string | null
          phone: string | null
          phone_ask_at: string | null
          phone_asks: number
          phone_at: string | null
          plan: string | null
          ref_by: string | null
          ref_link: string | null
          ref_rewarded: number | null
          renew_stage: string | null
          source: string | null
          status: string | null
          status_at: string | null
          tg_id: string
          username: string | null
        }
        Insert: {
          calc_cap?: number | null
          calc_wait?: boolean | null
          call_alert_at?: string | null
          checkout_plan?: string | null
          created_at?: string | null
          first_msg?: string | null
          followup_note?: string | null
          gate_reminded?: boolean | null
          in_public?: boolean | null
          join_pending?: boolean | null
          join_req_at?: string | null
          kit_sent?: boolean | null
          last_seen?: string | null
          lead_no?: number | null
          ltv?: number | null
          name?: string | null
          next_follow_up?: string | null
          nurture_next?: string | null
          nurture_step?: number | null
          owner?: string | null
          paid_until?: string | null
          pass_until?: string | null
          pay_wait?: string | null
          phone?: string | null
          phone_ask_at?: string | null
          phone_asks?: number
          phone_at?: string | null
          plan?: string | null
          ref_by?: string | null
          ref_link?: string | null
          ref_rewarded?: number | null
          renew_stage?: string | null
          source?: string | null
          status?: string | null
          status_at?: string | null
          tg_id: string
          username?: string | null
        }
        Update: {
          calc_cap?: number | null
          calc_wait?: boolean | null
          call_alert_at?: string | null
          checkout_plan?: string | null
          created_at?: string | null
          first_msg?: string | null
          followup_note?: string | null
          gate_reminded?: boolean | null
          in_public?: boolean | null
          join_pending?: boolean | null
          join_req_at?: string | null
          kit_sent?: boolean | null
          last_seen?: string | null
          lead_no?: number | null
          ltv?: number | null
          name?: string | null
          next_follow_up?: string | null
          nurture_next?: string | null
          nurture_step?: number | null
          owner?: string | null
          paid_until?: string | null
          pass_until?: string | null
          pay_wait?: string | null
          phone?: string | null
          phone_ask_at?: string | null
          phone_asks?: number
          phone_at?: string | null
          plan?: string | null
          ref_by?: string | null
          ref_link?: string | null
          ref_rewarded?: number | null
          renew_stage?: string | null
          source?: string | null
          status?: string | null
          status_at?: string | null
          tg_id?: string
          username?: string | null
        }
        Relationships: []
      }
      bb_level_map: {
        Row: {
          day: string
          hi: number
          labels: string | null
          lo: number
          name: string
          ref: number | null
          strength: number | null
        }
        Insert: {
          day: string
          hi: number
          labels?: string | null
          lo: number
          name: string
          ref?: number | null
          strength?: number | null
        }
        Update: {
          day?: string
          hi?: number
          labels?: string | null
          lo?: number
          name?: string
          ref?: number | null
          strength?: number | null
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
          ltp: number | null
          oi: number | null
          token: string
        }
        Insert: {
          day: string
          ltp?: number | null
          oi?: number | null
          token: string
        }
        Update: {
          day?: string
          ltp?: number | null
          oi?: number | null
          token?: string
        }
        Relationships: []
      }
      bb_oi_log: {
        Row: {
          cd_score: number | null
          ce_chg: number | null
          diff: number | null
          fut: number | null
          id: number
          name: string | null
          pcr: number | null
          pe_chg: number | null
          strength: number | null
          ts: string | null
        }
        Insert: {
          cd_score?: number | null
          ce_chg?: number | null
          diff?: number | null
          fut?: number | null
          id?: number
          name?: string | null
          pcr?: number | null
          pe_chg?: number | null
          strength?: number | null
          ts?: string | null
        }
        Update: {
          cd_score?: number | null
          ce_chg?: number | null
          diff?: number | null
          fut?: number | null
          id?: number
          name?: string | null
          pcr?: number | null
          pe_chg?: number | null
          strength?: number | null
          ts?: string | null
        }
        Relationships: []
      }
      bb_oi_strikes: {
        Row: {
          expiry: string
          id: number
          kind: string
          ltp: number | null
          name: string
          oi: number
          strike: number
          ts: string
          vol: number | null
        }
        Insert: {
          expiry: string
          id?: number
          kind: string
          ltp?: number | null
          name: string
          oi?: number
          strike: number
          ts?: string
          vol?: number | null
        }
        Update: {
          expiry?: string
          id?: number
          kind?: string
          ltp?: number | null
          name?: string
          oi?: number
          strike?: number
          ts?: string
          vol?: number | null
        }
        Relationships: []
      }
      bb_oi_walls: {
        Row: {
          atm: number | null
          call_wall: number | null
          call_wall_oi: number | null
          call_wall2: number | null
          call_wall2_oi: number | null
          expiry: string
          max_pain: number | null
          name: string
          pcr: number | null
          put_wall: number | null
          put_wall_oi: number | null
          put_wall2: number | null
          put_wall2_oi: number | null
          spot: number | null
          ts: string
        }
        Insert: {
          atm?: number | null
          call_wall?: number | null
          call_wall_oi?: number | null
          call_wall2?: number | null
          call_wall2_oi?: number | null
          expiry: string
          max_pain?: number | null
          name: string
          pcr?: number | null
          put_wall?: number | null
          put_wall_oi?: number | null
          put_wall2?: number | null
          put_wall2_oi?: number | null
          spot?: number | null
          ts?: string
        }
        Update: {
          atm?: number | null
          call_wall?: number | null
          call_wall_oi?: number | null
          call_wall2?: number | null
          call_wall2_oi?: number | null
          expiry?: string
          max_pain?: number | null
          name?: string
          pcr?: number | null
          put_wall?: number | null
          put_wall_oi?: number | null
          put_wall2?: number | null
          put_wall2_oi?: number | null
          spot?: number | null
          ts?: string
        }
        Relationships: []
      }
      bb_payments: {
        Row: {
          amount: number | null
          days: number | null
          end_at: string | null
          id: number
          kind: string | null
          matched: boolean | null
          name: string | null
          phone: string | null
          plan: string | null
          raw: Json | null
          ref: string | null
          source: string | null
          start_at: string | null
          tg_id: string | null
          ts: string | null
          username: string | null
        }
        Insert: {
          amount?: number | null
          days?: number | null
          end_at?: string | null
          id?: number
          kind?: string | null
          matched?: boolean | null
          name?: string | null
          phone?: string | null
          plan?: string | null
          raw?: Json | null
          ref?: string | null
          source?: string | null
          start_at?: string | null
          tg_id?: string | null
          ts?: string | null
          username?: string | null
        }
        Update: {
          amount?: number | null
          days?: number | null
          end_at?: string | null
          id?: number
          kind?: string | null
          matched?: boolean | null
          name?: string | null
          phone?: string | null
          plan?: string | null
          raw?: Json | null
          ref?: string | null
          source?: string | null
          start_at?: string | null
          tg_id?: string | null
          ts?: string | null
          username?: string | null
        }
        Relationships: []
      }
      bb_plans: {
        Row: {
          badge: string | null
          code: string
          days: number | null
          name: string | null
          pay_link: string | null
          perks: Json | null
          price: number | null
          public: boolean | null
          sort: number | null
          tagline: string | null
        }
        Insert: {
          badge?: string | null
          code: string
          days?: number | null
          name?: string | null
          pay_link?: string | null
          perks?: Json | null
          price?: number | null
          public?: boolean | null
          sort?: number | null
          tagline?: string | null
        }
        Update: {
          badge?: string | null
          code?: string
          days?: number | null
          name?: string | null
          pay_link?: string | null
          perks?: Json | null
          price?: number | null
          public?: boolean | null
          sort?: number | null
          tagline?: string | null
        }
        Relationships: []
      }
      bb_pub_posts: {
        Row: {
          id: number
          kind: string | null
          trade_id: string | null
          ts: string | null
        }
        Insert: {
          id?: number
          kind?: string | null
          trade_id?: string | null
          ts?: string | null
        }
        Update: {
          id?: number
          kind?: string | null
          trade_id?: string | null
          ts?: string | null
        }
        Relationships: []
      }
      bb_pub_queue: {
        Row: {
          created: string | null
          done: boolean | null
          id: number
          trade_id: string | null
        }
        Insert: {
          created?: string | null
          done?: boolean | null
          id?: number
          trade_id?: string | null
        }
        Update: {
          created?: string | null
          done?: boolean | null
          id?: number
          trade_id?: string | null
        }
        Relationships: []
      }
      bb_pub_teasers: {
        Row: {
          followed: boolean | null
          id: number
          log_id: number | null
          trade_id: string | null
          ts: string | null
        }
        Insert: {
          followed?: boolean | null
          id?: number
          log_id?: number | null
          trade_id?: string | null
          ts?: string | null
        }
        Update: {
          followed?: boolean | null
          id?: number
          log_id?: number | null
          trade_id?: string | null
          ts?: string | null
        }
        Relationships: []
      }
      bb_quiz: {
        Row: {
          correct: number
          explain: string | null
          id: number
          opts: Json
          q: string
        }
        Insert: {
          correct: number
          explain?: string | null
          id?: number
          opts: Json
          q: string
        }
        Update: {
          correct?: number
          explain?: string | null
          id?: number
          opts?: Json
          q?: string
        }
        Relationships: []
      }
      bb_research: {
        Row: {
          day: string
          evidence: Json | null
          finding: string | null
          id: number
          method: string | null
          question: string | null
          sample_size: number | null
          status: string
          suggestion: string | null
          topic: string
          ts: string
          verdict: string | null
        }
        Insert: {
          day?: string
          evidence?: Json | null
          finding?: string | null
          id?: number
          method?: string | null
          question?: string | null
          sample_size?: number | null
          status?: string
          suggestion?: string | null
          topic: string
          ts?: string
          verdict?: string | null
        }
        Update: {
          day?: string
          evidence?: Json | null
          finding?: string | null
          id?: number
          method?: string | null
          question?: string | null
          sample_size?: number | null
          status?: string
          suggestion?: string | null
          topic?: string
          ts?: string
          verdict?: string | null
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
      bb_slab_calls: {
        Row: {
          day: string | null
          entry_at: string | null
          entry_hi: number | null
          entry_lo: number | null
          entry_px: number | null
          entry_type: string | null
          exch: string | null
          exit_at: string | null
          exit_px: number | null
          expiry: string | null
          hi: number | null
          id: number
          kind: string | null
          last: number | null
          last_at: string | null
          lo: number | null
          lot: number | null
          min_bkt: number | null
          min_close: number | null
          name: string | null
          outcome: string | null
          posted_at: string | null
          pub: boolean
          raw: string | null
          result_pts: number | null
          sl: number | null
          sl_min: number
          sl_mode: string
          source: string | null
          status: string
          strike: number | null
          t_hit: number
          targets: number[] | null
          token: string | null
          ts: string
        }
        Insert: {
          day?: string | null
          entry_at?: string | null
          entry_hi?: number | null
          entry_lo?: number | null
          entry_px?: number | null
          entry_type?: string | null
          exch?: string | null
          exit_at?: string | null
          exit_px?: number | null
          expiry?: string | null
          hi?: number | null
          id?: number
          kind?: string | null
          last?: number | null
          last_at?: string | null
          lo?: number | null
          lot?: number | null
          min_bkt?: number | null
          min_close?: number | null
          name?: string | null
          outcome?: string | null
          posted_at?: string | null
          pub?: boolean
          raw?: string | null
          result_pts?: number | null
          sl?: number | null
          sl_min?: number
          sl_mode?: string
          source?: string | null
          status?: string
          strike?: number | null
          t_hit?: number
          targets?: number[] | null
          token?: string | null
          ts?: string
        }
        Update: {
          day?: string | null
          entry_at?: string | null
          entry_hi?: number | null
          entry_lo?: number | null
          entry_px?: number | null
          entry_type?: string | null
          exch?: string | null
          exit_at?: string | null
          exit_px?: number | null
          expiry?: string | null
          hi?: number | null
          id?: number
          kind?: string | null
          last?: number | null
          last_at?: string | null
          lo?: number | null
          lot?: number | null
          min_bkt?: number | null
          min_close?: number | null
          name?: string | null
          outcome?: string | null
          posted_at?: string | null
          pub?: boolean
          raw?: string | null
          result_pts?: number | null
          sl?: number | null
          sl_min?: number
          sl_mode?: string
          source?: string | null
          status?: string
          strike?: number | null
          t_hit?: number
          targets?: number[] | null
          token?: string | null
          ts?: string
        }
        Relationships: []
      }
      bb_slab_events: {
        Row: {
          call_id: number
          id: number
          kind: string
          n: number | null
          note: string | null
          px: number | null
          ts: string
        }
        Insert: {
          call_id: number
          id?: number
          kind: string
          n?: number | null
          note?: string | null
          px?: number | null
          ts?: string
        }
        Update: {
          call_id?: number
          id?: number
          kind?: string
          n?: number | null
          note?: string | null
          px?: number | null
          ts?: string
        }
        Relationships: []
      }
      bb_slab_invites: {
        Row: {
          active: boolean
          code: string
          created_at: string
          days: number
          label: string | null
          max_uses: number
          uses: number
        }
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          days: number
          label?: string | null
          max_uses?: number
          uses?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          days?: number
          label?: string | null
          max_uses?: number
          uses?: number
        }
        Relationships: []
      }
      bb_slab_members: {
        Row: {
          days: number
          emp: string | null
          expires_at: string
          id: number
          invite_code: string | null
          last_seen: string | null
          name: string
          opens: number
          phone: string
          plan: string
          started_at: string
          status: string
          token: string
        }
        Insert: {
          days: number
          emp?: string | null
          expires_at: string
          id?: number
          invite_code?: string | null
          last_seen?: string | null
          name: string
          opens?: number
          phone: string
          plan?: string
          started_at?: string
          status?: string
          token: string
        }
        Update: {
          days?: number
          emp?: string | null
          expires_at?: string
          id?: number
          invite_code?: string | null
          last_seen?: string | null
          name?: string
          opens?: number
          phone?: string
          plan?: string
          started_at?: string
          status?: string
          token?: string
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
      bb_swing: {
        Row: {
          created_day: string | null
          days_held: number | null
          entry: number | null
          entry_day: string | null
          exit_day: string | null
          exit_price: number | null
          id: number
          note: string | null
          pnl_pct: number | null
          score: number | null
          setup: string | null
          sl: number | null
          status: string | null
          symbol: string | null
          t1: number | null
          t1_hit: boolean | null
          t2: number | null
          token: string | null
          updated_at: string | null
        }
        Insert: {
          created_day?: string | null
          days_held?: number | null
          entry?: number | null
          entry_day?: string | null
          exit_day?: string | null
          exit_price?: number | null
          id?: number
          note?: string | null
          pnl_pct?: number | null
          score?: number | null
          setup?: string | null
          sl?: number | null
          status?: string | null
          symbol?: string | null
          t1?: number | null
          t1_hit?: boolean | null
          t2?: number | null
          token?: string | null
          updated_at?: string | null
        }
        Update: {
          created_day?: string | null
          days_held?: number | null
          entry?: number | null
          entry_day?: string | null
          exit_day?: string | null
          exit_price?: number | null
          id?: number
          note?: string | null
          pnl_pct?: number | null
          score?: number | null
          setup?: string | null
          sl?: number | null
          status?: string | null
          symbol?: string | null
          t1?: number | null
          t1_hit?: boolean | null
          t2?: number | null
          token?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      bb_swing_universe: {
        Row: {
          name: string | null
          symbol: string
          token: string | null
        }
        Insert: {
          name?: string | null
          symbol: string
          token?: string | null
        }
        Update: {
          name?: string | null
          symbol?: string
          token?: string | null
        }
        Relationships: []
      }
      bb_test_calls: {
        Row: {
          closed_at: string | null
          day: string
          entry: number | null
          entry_bar: number | null
          hit1: boolean
          id: number
          kind: string
          label: string
          last_bar: number
          lo: number | null
          lvl: number
          made_bar: number
          name: string
          outcome: string | null
          result_pts: number | null
          sl: number
          src_id: string | null
          status: string
          t1: number
          t2: number
          token: string
          ts: string
        }
        Insert: {
          closed_at?: string | null
          day: string
          entry?: number | null
          entry_bar?: number | null
          hit1?: boolean
          id?: number
          kind: string
          label: string
          last_bar: number
          lo?: number | null
          lvl: number
          made_bar: number
          name: string
          outcome?: string | null
          result_pts?: number | null
          sl: number
          src_id?: string | null
          status?: string
          t1: number
          t2: number
          token: string
          ts?: string
        }
        Update: {
          closed_at?: string | null
          day?: string
          entry?: number | null
          entry_bar?: number | null
          hit1?: boolean
          id?: number
          kind?: string
          label?: string
          last_bar?: number
          lo?: number | null
          lvl?: number
          made_bar?: number
          name?: string
          outcome?: string | null
          result_pts?: number | null
          sl?: number
          src_id?: string | null
          status?: string
          t1?: number
          t2?: number
          token?: string
          ts?: string
        }
        Relationships: []
      }
      bb_tips: {
        Row: {
          body: string
          id: number
          title: string
        }
        Insert: {
          body: string
          id?: number
          title: string
        }
        Update: {
          body?: string
          id?: number
          title?: string
        }
        Relationships: []
      }
      bb_trades: {
        Row: {
          big: boolean | null
          big_sl: number | null
          big_t: Json | null
          day: string | null
          grade: string | null
          id: string
          is_public: boolean | null
          label: string | null
          long_pts: number | null
          long_targets_hit: number | null
          lot: number | null
          name: string | null
          peak: number | null
          peak_lvl: number | null
          peak_ts: string | null
          quality: number | null
          scalp_pts: number | null
          side: string | null
          sig_ts: string | null
          sl15: number | null
          status: string | null
          t15: number | null
          tf: number | null
          token: string | null
          trig: number | null
          unsent: boolean
          updated_at: string | null
        }
        Insert: {
          big?: boolean | null
          big_sl?: number | null
          big_t?: Json | null
          day?: string | null
          grade?: string | null
          id: string
          is_public?: boolean | null
          label?: string | null
          long_pts?: number | null
          long_targets_hit?: number | null
          lot?: number | null
          name?: string | null
          peak?: number | null
          peak_lvl?: number | null
          peak_ts?: string | null
          quality?: number | null
          scalp_pts?: number | null
          side?: string | null
          sig_ts?: string | null
          sl15?: number | null
          status?: string | null
          t15?: number | null
          tf?: number | null
          token?: string | null
          trig?: number | null
          unsent?: boolean
          updated_at?: string | null
        }
        Update: {
          big?: boolean | null
          big_sl?: number | null
          big_t?: Json | null
          day?: string | null
          grade?: string | null
          id?: string
          is_public?: boolean | null
          label?: string | null
          long_pts?: number | null
          long_targets_hit?: number | null
          lot?: number | null
          name?: string | null
          peak?: number | null
          peak_lvl?: number | null
          peak_ts?: string | null
          quality?: number | null
          scalp_pts?: number | null
          side?: string | null
          sig_ts?: string | null
          sl15?: number | null
          status?: string | null
          t15?: number | null
          tf?: number | null
          token?: string | null
          trig?: number | null
          unsent?: boolean
          updated_at?: string | null
        }
        Relationships: []
      }
      bb_wall_ideas: {
        Row: {
          bar_t: number
          closed_at: string | null
          day: string
          day_dir: number | null
          dirn: number
          entry: number
          hit1: boolean
          id: number
          last_bar: number
          name: string
          oi_bias: number | null
          oi_wall: boolean | null
          opt_expiry: string | null
          opt_hi: number | null
          opt_kind: string | null
          opt_label: string | null
          opt_last: number | null
          opt_lo: number | null
          opt_ltp: number | null
          opt_out: number | null
          opt_sl: number | null
          opt_strike: number | null
          opt_t1: number | null
          opt_tg1: number | null
          opt_tg2: number | null
          opt_tick_at: string | null
          opt_token: string | null
          outcome: string | null
          result_pts: number | null
          risk: number
          sl: number
          status: string
          strength: number | null
          t1: number
          t2: number
          ts: string
          wall_chg: number | null
          wall_strike: number | null
          zone_hi: number
          zone_lo: number
        }
        Insert: {
          bar_t: number
          closed_at?: string | null
          day: string
          day_dir?: number | null
          dirn: number
          entry: number
          hit1?: boolean
          id?: number
          last_bar: number
          name: string
          oi_bias?: number | null
          oi_wall?: boolean | null
          opt_expiry?: string | null
          opt_hi?: number | null
          opt_kind?: string | null
          opt_label?: string | null
          opt_last?: number | null
          opt_lo?: number | null
          opt_ltp?: number | null
          opt_out?: number | null
          opt_sl?: number | null
          opt_strike?: number | null
          opt_t1?: number | null
          opt_tg1?: number | null
          opt_tg2?: number | null
          opt_tick_at?: string | null
          opt_token?: string | null
          outcome?: string | null
          result_pts?: number | null
          risk: number
          sl: number
          status?: string
          strength?: number | null
          t1: number
          t2: number
          ts?: string
          wall_chg?: number | null
          wall_strike?: number | null
          zone_hi: number
          zone_lo: number
        }
        Update: {
          bar_t?: number
          closed_at?: string | null
          day?: string
          day_dir?: number | null
          dirn?: number
          entry?: number
          hit1?: boolean
          id?: number
          last_bar?: number
          name?: string
          oi_bias?: number | null
          oi_wall?: boolean | null
          opt_expiry?: string | null
          opt_hi?: number | null
          opt_kind?: string | null
          opt_label?: string | null
          opt_last?: number | null
          opt_lo?: number | null
          opt_ltp?: number | null
          opt_out?: number | null
          opt_sl?: number | null
          opt_strike?: number | null
          opt_t1?: number | null
          opt_tg1?: number | null
          opt_tg2?: number | null
          opt_tick_at?: string | null
          opt_token?: string | null
          outcome?: string | null
          result_pts?: number | null
          risk?: number
          sl?: number
          status?: string
          strength?: number | null
          t1?: number
          t2?: number
          ts?: string
          wall_chg?: number | null
          wall_strike?: number | null
          zone_hi?: number
          zone_lo?: number
        }
        Relationships: []
      }
      bb_web_pages: {
        Row: {
          html: string
          name: string
          updated_at: string
        }
        Insert: {
          html: string
          name: string
          updated_at?: string
        }
        Update: {
          html?: string
          name?: string
          updated_at?: string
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
      ipo_alert_deliveries: {
        Row: {
          alert_date: string
          claimed_at: string
          created_at: string
          error: string | null
          id: string
          ipo_id: string
          kind: string
          provider_message_id: string | null
          run_id: string | null
          status: string
          user_id: string
        }
        Insert: {
          alert_date: string
          claimed_at?: string
          created_at?: string
          error?: string | null
          id?: string
          ipo_id: string
          kind: string
          provider_message_id?: string | null
          run_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          alert_date?: string
          claimed_at?: string
          created_at?: string
          error?: string | null
          id?: string
          ipo_id?: string
          kind?: string
          provider_message_id?: string | null
          run_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ipo_alert_deliveries_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "ipo_alert_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      ipo_alert_runs: {
        Row: {
          alert_date: string
          emails_failed: number
          emails_sent: number
          finished_at: string | null
          id: string
          ipos_today: number
          message: string | null
          recipients: number
          started_at: string
          started_by: string | null
          trigger: string
        }
        Insert: {
          alert_date: string
          emails_failed?: number
          emails_sent?: number
          finished_at?: string | null
          id?: string
          ipos_today?: number
          message?: string | null
          recipients?: number
          started_at?: string
          started_by?: string | null
          trigger: string
        }
        Update: {
          alert_date?: string
          emails_failed?: number
          emails_sent?: number
          finished_at?: string | null
          id?: string
          ipos_today?: number
          message?: string | null
          recipients?: number
          started_at?: string
          started_by?: string | null
          trigger?: string
        }
        Relationships: []
      }
      ipo_alert_subscriptions: {
        Row: {
          created_at: string
          enabled: boolean
          include_sme: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          include_sme?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          include_sme?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ipo_overrides: {
        Row: {
          hidden: boolean
          id: string
          ipo_name: string | null
          reason: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          hidden?: boolean
          id: string
          ipo_name?: string | null
          reason?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          hidden?: boolean
          id?: string
          ipo_name?: string | null
          reason?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      ipo_watchlist: {
        Row: {
          created_at: string
          ipo_id: string
          ipo_name: string
          user_id: string
        }
        Insert: {
          created_at?: string
          ipo_id: string
          ipo_name: string
          user_id: string
        }
        Update: {
          created_at?: string
          ipo_id?: string
          ipo_name?: string
          user_id?: string
        }
        Relationships: []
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
      tq_portfolios: {
        Row: {
          cap: number
          color: string | null
          created_at: string
          id: string
          last_at: string
          name: string
          nw: number | null
          user_id: string
        }
        Insert: {
          cap?: number
          color?: string | null
          created_at?: string
          id: string
          last_at?: string
          name: string
          nw?: number | null
          user_id?: string
        }
        Update: {
          cap?: number
          color?: string | null
          created_at?: string
          id?: string
          last_at?: string
          name?: string
          nw?: number | null
          user_id?: string
        }
        Relationships: []
      }
      tq_profiles: {
        Row: {
          created_at: string
          current_portfolio: string | null
          prefs: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          current_portfolio?: string | null
          prefs?: Json
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          current_portfolio?: string | null
          prefs?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tq_state: {
        Row: {
          mode: string
          portfolio_id: string
          rev: number
          state: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          mode: string
          portfolio_id: string
          rev?: number
          state: Json
          updated_at?: string
          user_id?: string
        }
        Update: {
          mode?: string
          portfolio_id?: string
          rev?: number
          state?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tq_state_user_id_portfolio_id_fkey"
            columns: ["user_id", "portfolio_id"]
            isOneToOne: false
            referencedRelation: "tq_portfolios"
            referencedColumns: ["user_id", "id"]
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
      bb_hni_trades: {
        Row: {
          day: string | null
          entry_index: number | null
          entry_opt: number | null
          entry_ts: string | null
          exit_index: number | null
          exit_opt: number | null
          exit_ts: string | null
          exit_why: string | null
          label: string | null
          live: boolean | null
          lot: number | null
          name: string | null
          oi_ok: boolean | null
          res_r: number | null
          risk_pts: number | null
          side: string | null
          sl_index: number | null
          status: string | null
          t0: number | null
          targets_hit: number | null
          targets_index: Json | null
        }
        Relationships: []
      }
      bb_slab_scores: {
        Row: {
          calls: number | null
          entered: number | null
          first_day: string | null
          last_day: string | null
          net_pts: number | null
          net_rs: number | null
          not_triggered: number | null
          sl_hit: number | null
          source: string | null
          target_hit: number | null
        }
        Relationships: []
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
      admin_overview: { Args: never; Returns: Json }
      ads_leads_export: {
        Args: { p_token: string }
        Returns: {
          campaign: string
          date_ist: string
          email: string
          experience: string
          full_name: string
          keyword: string
          landing_page: string
          mobile: string
          platform: string
          profession: string
          reference: string
          time_ist: string
        }[]
      }
      assessment_for_attempt: { Args: { p_assessment: string }; Returns: Json }
      bb_batch_open: { Args: never; Returns: undefined }
      bb_batch_start: { Args: never; Returns: string }
      bb_card: {
        Args: { caption: string; data: Json; kind: string; target: string }
        Returns: undefined
      }
      bb_channel_send: {
        Args: { msg: string; target: string }
        Returns: undefined
      }
      bb_chat: { Args: { target: string }; Returns: string }
      bb_client_send: { Args: { msg: string }; Returns: undefined }
      bb_content_kit: { Args: never; Returns: undefined }
      bb_csv: { Args: { x: string }; Returns: string }
      bb_daily_health: {
        Args: { p_force?: boolean; p_send?: boolean }
        Returns: string
      }
      bb_day_ohlc_sync: { Args: never; Returns: number }
      bb_day_result_post: { Args: never; Returns: string }
      bb_day_result_text: { Args: { p_day: string }; Returns: string }
      bb_dt: { Args: never; Returns: string }
      bb_engine_watch: { Args: never; Returns: string }
      bb_engine_watch_at: { Args: { p_now: string }; Returns: string }
      bb_esc: { Args: { x: string }; Returns: string }
      bb_first_win_post: { Args: { p_id: string }; Returns: string }
      bb_fn_test: { Args: { fn: string; q: string }; Returns: number }
      bb_foot: { Args: never; Returns: string }
      bb_gate_calc: {
        Args: {
          p_name: string
          p_now?: string
          p_side: string
          p_skip_id?: string
          p_spot: number
        }
        Returns: string
      }
      bb_gate_refresh: { Args: never; Returns: Json }
      bb_help_tg: { Args: { body: Json; method: string }; Returns: number }
      bb_hni_watch: { Args: never; Returns: string }
      bb_inr: { Args: { x: number }; Returns: string }
      bb_join: { Args: never; Returns: string }
      bb_lab_cross: {
        Args: { p_max_prem?: number; p_min_prem?: number; p_name: string }
        Returns: {
          o_day: string
          o_entry: number
          o_entry_t: string
          o_kind: string
          o_mins_t1: number
          o_out: string
          o_pct: number
          o_res: number
          o_strike: number
          o_t1: boolean
        }[]
      }
      bb_lab_daily: {
        Args: { p_day?: string; p_send?: boolean }
        Returns: string
      }
      bb_lab_dipbuy: {
        Args: { p_min?: number; p_use_fn?: boolean }
        Returns: {
          a1: number
          a2: number
          b: number
          best: number
          c: number
          d: string
          dirn: string
          entry: number
          sig_time: string
          spot: number
          strength: number
          strike: number
          worst: number
          zone_hi: number
          zone_lo: number
        }[]
      }
      bb_lab_oi: { Args: { days?: number }; Returns: string }
      bb_lab_owncalls: {
        Args: { p_iv?: string }
        Returns: {
          close_t: string
          closerule: number
          day: string
          entry_t: string
          id: string
          label: string
          live: number
          pb_entry: number
          pb_res: number
          pb_t: string
          pts: number
          touch: number
        }[]
      }
      bb_lab_report: { Args: { days?: number }; Returns: string }
      bb_lab_rows: {
        Args: { days?: number }
        Returns: {
          flag: string
          k: string
          l: number
          n: number
          o: number
          rs: number
          seg: string
          w: number
          winp: number
        }[]
      }
      bb_lab_rules:
        | {
            Args: {
              p_cut?: string
              p_from?: string
              p_gap: number
              p_one: boolean
              p_stop: number
            }
            Returns: {
              o_blocked_sl: number
              o_blocked_t: number
              o_days: string
              o_entered: number
              o_max_sl_day: number
              o_rs: number
              o_scalp_pts: number
              o_sent: number
              o_sl: number
              o_targets: number
            }[]
          }
        | {
            Args: {
              p_cut?: string
              p_from?: string
              p_gap: number
              p_min_q?: number
              p_one: boolean
              p_stop: number
              p_twin?: number
            }
            Returns: {
              o_blocked_sl: number
              o_blocked_t: number
              o_days: string
              o_entered: number
              o_max_sl_day: number
              o_rs: number
              o_scalp_pts: number
              o_sent: number
              o_sl: number
              o_targets: number
            }[]
          }
      bb_lab_send: { Args: never; Returns: undefined }
      bb_lead_watch: { Args: never; Returns: string }
      bb_leads_csv: { Args: never; Returns: string }
      bb_level_map_post: { Args: never; Returns: string }
      bb_level_map_text: { Args: { p_day?: string }; Returns: string }
      bb_level_watch: { Args: never; Returns: number }
      bb_level_zones: {
        Args: { p_day: string; p_name: string }
        Returns: {
          hi: number
          labels: string
          lo: number
          ref: number
          strength: number
        }[]
      }
      bb_live_post: { Args: { stage: string }; Returns: undefined }
      bb_lots: { Args: never; Returns: number }
      bb_lvl_block: {
        Args: {
          c: number
          h: number
          l: number
          lbl?: string
          nm: string
          pc: number
          trend: number
        }
        Returns: string
      }
      bb_market_day: { Args: { d?: string }; Returns: boolean }
      bb_next_test: { Args: { q: string }; Returns: number }
      bb_num: { Args: { x: number }; Returns: string }
      bb_page: { Args: { p_name: string }; Returns: string }
      bb_peak_update: {
        Args: { p_id: string; p_peak: number; p_ts: string }
        Returns: undefined
      }
      bb_prem_rs: {
        Args: {
          hero_pts?: number
          t: Database["public"]["Tables"]["bb_trades"]["Row"]
        }
        Returns: number
      }
      bb_pub_count: { Args: { tag: string }; Returns: number }
      bb_pub_engage: { Args: { slot: string }; Returns: undefined }
      bb_pub_more: { Args: { slot: string }; Returns: undefined }
      bb_pub_quiet: { Args: { mins: number }; Returns: boolean }
      bb_pub_tick:
        | { Args: never; Returns: undefined }
        | { Args: { force: boolean }; Returns: undefined }
      bb_public_content: { Args: { slot: string }; Returns: undefined }
      bb_public_page: { Args: never; Returns: Json }
      bb_public_perf: { Args: never; Returns: Json }
      bb_public_promo: { Args: never; Returns: undefined }
      bb_resend: { Args: never; Returns: number }
      bb_seat_check: { Args: never; Returns: undefined }
      bb_seats_left: { Args: never; Returns: number }
      bb_seats_left_pub: { Args: never; Returns: number }
      bb_setup_insight_text: {
        Args: { t: Database["public"]["Tables"]["bb_trades"]["Row"] }
        Returns: string
      }
      bb_short: { Args: { label: string }; Returns: string }
      bb_slab_admin: {
        Args: { p_action: string; p_args?: Json; p_key: string }
        Returns: Json
      }
      bb_slab_callcard: {
        Args: { p_caption: string; p_id: number }
        Returns: undefined
      }
      bb_slab_card: {
        Args: { c: Database["public"]["Tables"]["bb_slab_calls"]["Row"] }
        Returns: string
      }
      bb_slab_card2: {
        Args: { p_caption: string; p_data: Json; p_kind: string }
        Returns: undefined
      }
      bb_slab_client: { Args: { p_token: string }; Returns: Json }
      bb_slab_close: {
        Args: { p_id: number; p_px: number; p_why: string }
        Returns: number
      }
      bb_slab_entry_txt: {
        Args: { c: Database["public"]["Tables"]["bb_slab_calls"]["Row"] }
        Returns: string
      }
      bb_slab_eod: { Args: never; Returns: number }
      bb_slab_expiry: {
        Args: { p_days: number; p_from: string }
        Returns: string
      }
      bb_slab_feed: { Args: { p_client: boolean }; Returns: Json }
      bb_slab_img: {
        Args: { p_caption: string; p_id: number; p_k: number }
        Returns: undefined
      }
      bb_slab_intake: {
        Args: { p_fwd?: string; p_text: string }
        Returns: Json
      }
      bb_slab_invite_info: { Args: { p_code: string }; Returns: Json }
      bb_slab_join: {
        Args: { p_code: string; p_name: string; p_phone: string }
        Returns: Json
      }
      bb_slab_join2: {
        Args: { p_code: string; p_emp: string; p_name: string; p_phone: string }
        Returns: Json
      }
      bb_slab_label: {
        Args: { c: Database["public"]["Tables"]["bb_slab_calls"]["Row"] }
        Returns: string
      }
      bb_slab_lbl2: {
        Args: { c: Database["public"]["Tables"]["bb_slab_calls"]["Row"] }
        Returns: string
      }
      bb_slab_login: { Args: { p_pass: string }; Returns: Json }
      bb_slab_n: { Args: { x: number }; Returns: string }
      bb_slab_nums: { Args: { p: string }; Returns: number[] }
      bb_slab_outside: { Args: { p_source: string }; Returns: boolean }
      bb_slab_parse: { Args: { p_text: string }; Returns: Json }
      bb_slab_pts: { Args: { x: number }; Returns: string }
      bb_slab_report: { Args: never; Returns: undefined }
      bb_slab_report_card: { Args: { p_day?: string }; Returns: undefined }
      bb_slab_report_pub: { Args: { p_day?: string }; Returns: string }
      bb_slab_report_text: { Args: { p_day?: string }; Returns: string }
      bb_slab_send: { Args: { p_msg: string }; Returns: undefined }
      bb_slab_sheet_csv: { Args: { p_key: string }; Returns: string }
      bb_slab_status_text: { Args: never; Returns: string }
      bb_slab_tg_txt: {
        Args: { c: Database["public"]["Tables"]["bb_slab_calls"]["Row"] }
        Returns: string
      }
      bb_slab_tick: { Args: { p: Json }; Returns: number }
      bb_slab_tokens: { Args: never; Returns: Json }
      bb_slab_web: { Args: { p_key: string }; Returns: Json }
      bb_tag: { Args: { target: string }; Returns: string }
      bb_test_a_tick: { Args: { p: Json }; Returns: number }
      bb_test_bc: { Args: never; Returns: Json }
      bb_test_bc_at: {
        Args: { p_now: string; p_replay?: boolean }
        Returns: Json
      }
      bb_test_bc_text: { Args: never; Returns: string }
      bb_test_board: { Args: { p_send?: boolean }; Returns: string }
      bb_test_summary: { Args: never; Returns: string }
      bb_tg: { Args: { body: Json; method: string }; Returns: number }
      bb_wall_trial: { Args: never; Returns: Json }
      bb_wall_trial_at: {
        Args: { p_now: string; p_replay?: boolean }
        Returns: Json
      }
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
      delete_challenge_entry: { Args: { p_entry: string }; Returns: undefined }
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
      ipo_alert_recipients: {
        Args: never
        Returns: {
          digest: boolean
          email: string
          include_sme: boolean
          user_id: string
          watched: string[]
        }[]
      }
      ipo_claim_deliveries: {
        Args: { p_items: Json; p_run_id: string }
        Returns: {
          ipo_id: string
          kind: string
          user_id: string
        }[]
      }
      lead_stats: { Args: never; Returns: Json }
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
      start_challenge: {
        Args: { p_capital: number | null; p_course: string }
        Returns: string
      }
      submit_ads_lead: {
        Args: {
          p_attribution: Json
          p_consent: boolean
          p_email: string
          p_experience: string
          p_full_name: string
          p_landing_page: string
          p_mobile: string
          p_profession: string
        }
        Returns: string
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
      trade_side: "long" | "short"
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
      challenge_outcome: [
        "target_hit",
        "stop_hit",
        "manual_exit",
        "not_triggered",
      ],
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
      trade_side: ["long", "short"],
    },
  },
} as const
