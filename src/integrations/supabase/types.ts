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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      admin_events: {
        Row: {
          cache_value: number | null
          city: string | null
          commission_rate: number | null
          contract_type: string | null
          created_at: string | null
          created_by_role: string | null
          description: string | null
          dj_id: string | null
          event_date: string
          event_name: string
          event_time: string | null
          event_type: string | null
          id: string
          location: string | null
          paid_at: string | null
          payment_method: string | null
          payment_proof_url: string | null
          payment_status: string | null
          producer_id: string | null
          status: string | null
          title: string
          updated_at: string | null
          user_id: string
          venue: string | null
        }
        Insert: {
          cache_value?: number | null
          city?: string | null
          commission_rate?: number | null
          contract_type?: string | null
          created_at?: string | null
          created_by_role?: string | null
          description?: string | null
          dj_id?: string | null
          event_date: string
          event_name: string
          event_time?: string | null
          event_type?: string | null
          id?: string
          location?: string | null
          paid_at?: string | null
          payment_method?: string | null
          payment_proof_url?: string | null
          payment_status?: string | null
          producer_id?: string | null
          status?: string | null
          title: string
          updated_at?: string | null
          user_id: string
          venue?: string | null
        }
        Update: {
          cache_value?: number | null
          city?: string | null
          commission_rate?: number | null
          contract_type?: string | null
          created_at?: string | null
          created_by_role?: string | null
          description?: string | null
          dj_id?: string | null
          event_date?: string
          event_name?: string
          event_time?: string | null
          event_type?: string | null
          id?: string
          location?: string | null
          paid_at?: string | null
          payment_method?: string | null
          payment_proof_url?: string | null
          payment_status?: string | null
          producer_id?: string | null
          status?: string | null
          title?: string
          updated_at?: string | null
          user_id?: string
          venue?: string | null
        }
        Relationships: []
      }
      admin_media_dj: {
        Row: {
          caption: string | null
          category: string
          created_at: string | null
          dj_id: string
          file_name: string | null
          file_size: number | null
          file_type: string | null
          file_url: string
          folder_id: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          caption?: string | null
          category?: string
          created_at?: string | null
          dj_id: string
          file_name?: string | null
          file_size?: number | null
          file_type?: string | null
          file_url: string
          folder_id?: string | null
          id?: string
          updated_at?: string | null
        }
        Update: {
          caption?: string | null
          category?: string
          created_at?: string | null
          dj_id?: string
          file_name?: string | null
          file_size?: number | null
          file_type?: string | null
          file_url?: string
          folder_id?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_media_dj_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "shared_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      admins: {
        Row: {
          can_manage_finances: boolean | null
          can_manage_users: boolean | null
          created_at: string | null
          id: string
          permissions: Json | null
        }
        Insert: {
          can_manage_finances?: boolean | null
          can_manage_users?: boolean | null
          created_at?: string | null
          id: string
          permissions?: Json | null
        }
        Update: {
          can_manage_finances?: boolean | null
          can_manage_users?: boolean | null
          created_at?: string | null
          id?: string
          permissions?: Json | null
        }
        Relationships: []
      }
      agenda_items: {
        Row: {
          category: string | null
          created_at: string
          date: string
          description: string | null
          dj_id: string | null
          id: string
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          date?: string
          description?: string | null
          dj_id?: string | null
          id?: string
          status?: string
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          date?: string
          description?: string | null
          dj_id?: string | null
          id?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      artist_intake_admins: {
        Row: {
          user_id: string
        }
        Insert: {
          user_id: string
        }
        Update: {
          user_id?: string
        }
        Relationships: []
      }
      artist_intakes: {
        Row: {
          answers: Json
          artist_name: string
          artist_user_id: string | null
          consent_at: string | null
          created_at: string
          created_by: string
          expires_at: string
          genre: string
          id: string
          internal_notes: string | null
          logo_name: string | null
          logo_path: string | null
          questionnaire_version: number
          status: string
          submitted_at: string | null
          token_hash: string
          updated_at: string
          workspace_released_at: string | null
        }
        Insert: {
          answers?: Json
          artist_name: string
          artist_user_id?: string | null
          consent_at?: string | null
          created_at?: string
          created_by: string
          expires_at?: string
          genre: string
          id?: string
          internal_notes?: string | null
          logo_name?: string | null
          logo_path?: string | null
          questionnaire_version?: number
          status?: string
          submitted_at?: string | null
          token_hash: string
          updated_at?: string
          workspace_released_at?: string | null
        }
        Update: {
          answers?: Json
          artist_name?: string
          artist_user_id?: string | null
          consent_at?: string | null
          created_at?: string
          created_by?: string
          expires_at?: string
          genre?: string
          id?: string
          internal_notes?: string | null
          logo_name?: string | null
          logo_path?: string | null
          questionnaire_version?: number
          status?: string
          submitted_at?: string | null
          token_hash?: string
          updated_at?: string
          workspace_released_at?: string | null
        }
        Relationships: []
      }
      artist_messages: {
        Row: {
          artist_user_id: string
          body: string
          created_at: string
          id: string
          is_read: boolean
          sender: string
          subject: string | null
        }
        Insert: {
          artist_user_id: string
          body: string
          created_at?: string
          id?: string
          is_read?: boolean
          sender?: string
          subject?: string | null
        }
        Update: {
          artist_user_id?: string
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          sender?: string
          subject?: string | null
        }
        Relationships: []
      }
      artist_workspace_decisions: {
        Row: {
          created_at: string
          id: string
          intake_id: string
          note: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          intake_id: string
          note?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          intake_id?: string
          note?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "artist_workspace_decisions_intake_id_fkey"
            columns: ["intake_id"]
            isOneToOne: false
            referencedRelation: "artist_intakes"
            referencedColumns: ["id"]
          },
        ]
      }
      artist_workspace_file_comments: {
        Row: {
          author_id: string
          author_name: string
          body: string
          created_at: string
          file_id: string
          id: string
        }
        Insert: {
          author_id?: string
          author_name?: string
          body: string
          created_at?: string
          file_id: string
          id?: string
        }
        Update: {
          author_id?: string
          author_name?: string
          body?: string
          created_at?: string
          file_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "artist_workspace_file_comments_file_id_fkey"
            columns: ["file_id"]
            isOneToOne: false
            referencedRelation: "artist_workspace_files"
            referencedColumns: ["id"]
          },
        ]
      }
      artist_workspace_files: {
        Row: {
          approval: string
          created_at: string
          created_by: string | null
          folder: string
          id: string
          intake_id: string
          name: string
          size: number
          storage_path: string | null
          type: string
          updated_at: string
          version: number
        }
        Insert: {
          approval?: string
          created_at?: string
          created_by?: string | null
          folder?: string
          id?: string
          intake_id: string
          name: string
          size?: number
          storage_path?: string | null
          type?: string
          updated_at?: string
          version?: number
        }
        Update: {
          approval?: string
          created_at?: string
          created_by?: string | null
          folder?: string
          id?: string
          intake_id?: string
          name?: string
          size?: number
          storage_path?: string | null
          type?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "artist_workspace_files_intake_id_fkey"
            columns: ["intake_id"]
            isOneToOne: false
            referencedRelation: "artist_intakes"
            referencedColumns: ["id"]
          },
        ]
      }
      artist_workspace_milestones: {
        Row: {
          created_at: string
          done: boolean
          done_at: string | null
          id: string
          intake_id: string
          phase: number
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          done?: boolean
          done_at?: string | null
          id?: string
          intake_id: string
          phase?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          done?: boolean
          done_at?: string | null
          id?: string
          intake_id?: string
          phase?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "artist_workspace_milestones_intake_id_fkey"
            columns: ["intake_id"]
            isOneToOne: false
            referencedRelation: "artist_intakes"
            referencedColumns: ["id"]
          },
        ]
      }
      artist_workspace_posts: {
        Row: {
          access_login: string | null
          access_password: string | null
          approved_at: string | null
          artist_feedback: string | null
          caption: string | null
          channel: string | null
          created_at: string
          description: string | null
          hashtags: string | null
          id: string
          intake_id: string
          link: string | null
          media_url: string | null
          scheduled_for: string | null
          script: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          access_login?: string | null
          access_password?: string | null
          approved_at?: string | null
          artist_feedback?: string | null
          caption?: string | null
          channel?: string | null
          created_at?: string
          description?: string | null
          hashtags?: string | null
          id?: string
          intake_id: string
          link?: string | null
          media_url?: string | null
          scheduled_for?: string | null
          script?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          access_login?: string | null
          access_password?: string | null
          approved_at?: string | null
          artist_feedback?: string | null
          caption?: string | null
          channel?: string | null
          created_at?: string
          description?: string | null
          hashtags?: string | null
          id?: string
          intake_id?: string
          link?: string | null
          media_url?: string | null
          scheduled_for?: string | null
          script?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "artist_workspace_posts_intake_id_fkey"
            columns: ["intake_id"]
            isOneToOne: false
            referencedRelation: "artist_intakes"
            referencedColumns: ["id"]
          },
        ]
      }
      artist_workspace_task_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          task_id: string
        }
        Insert: {
          author_id?: string
          body: string
          created_at?: string
          id?: string
          task_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "artist_workspace_task_comments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "artist_workspace_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      artist_workspace_tasks: {
        Row: {
          assignee: string | null
          checklist: Json
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          intake_id: string
          position: number
          priority: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          assignee?: string | null
          checklist?: Json
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          intake_id: string
          position?: number
          priority?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assignee?: string | null
          checklist?: Json
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          intake_id?: string
          position?: number
          priority?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "artist_workspace_tasks_intake_id_fkey"
            columns: ["intake_id"]
            isOneToOne: false
            referencedRelation: "artist_intakes"
            referencedColumns: ["id"]
          },
        ]
      }
      artistic_service_calendar_items: {
        Row: {
          caption: string
          created_at: string
          event_time: string | null
          format: string
          guidance: string
          id: string
          key_points: Json
          kind: string
          next_steps: Json
          objective: string
          place: string
          project_id: string
          suggested_date: string | null
          summary: string
          theme: string
          title: string
          updated_at: string
        }
        Insert: {
          caption?: string
          created_at?: string
          event_time?: string | null
          format?: string
          guidance?: string
          id?: string
          key_points?: Json
          kind?: string
          next_steps?: Json
          objective?: string
          place?: string
          project_id: string
          suggested_date?: string | null
          summary?: string
          theme?: string
          title: string
          updated_at?: string
        }
        Update: {
          caption?: string
          created_at?: string
          event_time?: string | null
          format?: string
          guidance?: string
          id?: string
          key_points?: Json
          kind?: string
          next_steps?: Json
          objective?: string
          place?: string
          project_id?: string
          suggested_date?: string | null
          summary?: string
          theme?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "artistic_service_calendar_items_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "artistic_service_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      artistic_service_catalog: {
        Row: {
          active: boolean
          billing_unit: string
          created_at: string
          deliverables: Json
          description: string
          id: string
          name: string
          sort_order: number
          suggested_price: number | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          billing_unit?: string
          created_at?: string
          deliverables?: Json
          description?: string
          id?: string
          name: string
          sort_order?: number
          suggested_price?: number | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          billing_unit?: string
          created_at?: string
          deliverables?: Json
          description?: string
          id?: string
          name?: string
          sort_order?: number
          suggested_price?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      artistic_service_cycles: {
        Row: {
          created_at: string
          ends_on: string | null
          id: string
          project_id: string
          renewal_terms: string
          starts_on: string | null
          status: string
          title: string
          unused_content_rule: string
        }
        Insert: {
          created_at?: string
          ends_on?: string | null
          id?: string
          project_id: string
          renewal_terms?: string
          starts_on?: string | null
          status?: string
          title: string
          unused_content_rule?: string
        }
        Update: {
          created_at?: string
          ends_on?: string | null
          id?: string
          project_id?: string
          renewal_terms?: string
          starts_on?: string | null
          status?: string
          title?: string
          unused_content_rule?: string
        }
        Relationships: [
          {
            foreignKeyName: "artistic_service_cycles_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "artistic_service_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      artistic_service_deliverables: {
        Row: {
          artist_user_id: string | null
          created_at: string
          description: string
          due_date: string | null
          id: string
          project_id: string
          status: string
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          artist_user_id?: string | null
          created_at?: string
          description?: string
          due_date?: string | null
          id?: string
          project_id: string
          status?: string
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          artist_user_id?: string | null
          created_at?: string
          description?: string
          due_date?: string | null
          id?: string
          project_id?: string
          status?: string
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "artistic_service_deliverables_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "artistic_service_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      artistic_service_investment_ranges: {
        Row: {
          active: boolean
          created_at: string
          id: string
          label: string
          sort_order: number
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          label: string
          sort_order?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          label?: string
          sort_order?: number
        }
        Relationships: []
      }
      artistic_service_notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          notification_type: string
          project_id: string | null
          read_at: string | null
          recipient_user_id: string
          request_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          notification_type: string
          project_id?: string | null
          read_at?: string | null
          recipient_user_id: string
          request_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          notification_type?: string
          project_id?: string | null
          read_at?: string | null
          recipient_user_id?: string
          request_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "artistic_service_notifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "artistic_service_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "artistic_service_notifications_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "artistic_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      artistic_service_payments: {
        Row: {
          amount: number
          created_at: string
          created_by: string
          id: string
          method: string
          note: string
          paid_at: string | null
          project_id: string
          receipt_path: string | null
          status: string
        }
        Insert: {
          amount: number
          created_at?: string
          created_by?: string
          id?: string
          method?: string
          note?: string
          paid_at?: string | null
          project_id: string
          receipt_path?: string | null
          status?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string
          id?: string
          method?: string
          note?: string
          paid_at?: string | null
          project_id?: string
          receipt_path?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "artistic_service_payments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "artistic_service_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      artistic_service_projects: {
        Row: {
          agreed_total: number
          artist_user_id: string | null
          created_at: string
          id: string
          proposal_id: string
          request_id: string
          scope: Json
          start_date: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          agreed_total?: number
          artist_user_id?: string | null
          created_at?: string
          id?: string
          proposal_id: string
          request_id: string
          scope?: Json
          start_date?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          agreed_total?: number
          artist_user_id?: string | null
          created_at?: string
          id?: string
          proposal_id?: string
          request_id?: string
          scope?: Json
          start_date?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "artistic_service_projects_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: true
            referencedRelation: "artistic_service_proposals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "artistic_service_projects_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "artistic_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      artistic_service_proposals: {
        Row: {
          accepted_at: string | null
          accepted_name: string | null
          artist_comment: string | null
          artist_selection: Json
          artist_selection_saved_at: string | null
          created_at: string
          created_by: string
          id: string
          private_token: string
          request_id: string
          responded_at: string | null
          responded_by_user: string | null
          scope: Json
          sent_at: string | null
          status: string
          title: string
          total: number
          updated_at: string
          valid_until: string | null
          version: number
        }
        Insert: {
          accepted_at?: string | null
          accepted_name?: string | null
          artist_comment?: string | null
          artist_selection?: Json
          artist_selection_saved_at?: string | null
          created_at?: string
          created_by?: string
          id?: string
          private_token?: string
          request_id: string
          responded_at?: string | null
          responded_by_user?: string | null
          scope?: Json
          sent_at?: string | null
          status?: string
          title: string
          total?: number
          updated_at?: string
          valid_until?: string | null
          version?: number
        }
        Update: {
          accepted_at?: string | null
          accepted_name?: string | null
          artist_comment?: string | null
          artist_selection?: Json
          artist_selection_saved_at?: string | null
          created_at?: string
          created_by?: string
          id?: string
          private_token?: string
          request_id?: string
          responded_at?: string | null
          responded_by_user?: string | null
          scope?: Json
          sent_at?: string | null
          status?: string
          title?: string
          total?: number
          updated_at?: string
          valid_until?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "artistic_service_proposals_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "artistic_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      artistic_service_request_email_notifications: {
        Row: {
          attempts: number
          last_error: string | null
          provider_id: string | null
          request_id: string
          sent_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          attempts?: number
          last_error?: string | null
          provider_id?: string | null
          request_id: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          last_error?: string | null
          provider_id?: string | null
          request_id?: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "artistic_service_request_email_notifications_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "artistic_service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      artistic_service_requests: {
        Row: {
          artist_name: string
          artist_user_id: string | null
          attachments: Json
          city_state: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          identity_info: Json
          internal_notes: string | null
          links: Json
          needs: string[]
          next_step: string | null
          objectives: Json
          privacy_acknowledged: boolean
          project_info: Json
          source_intake_id: string | null
          status: string
          updated_at: string
          website: string
          whatsapp: string
        }
        Insert: {
          artist_name: string
          artist_user_id?: string | null
          attachments?: Json
          city_state?: string | null
          created_at?: string
          email: string
          full_name: string
          id?: string
          identity_info?: Json
          internal_notes?: string | null
          links?: Json
          needs?: string[]
          next_step?: string | null
          objectives?: Json
          privacy_acknowledged?: boolean
          project_info?: Json
          source_intake_id?: string | null
          status?: string
          updated_at?: string
          website?: string
          whatsapp: string
        }
        Update: {
          artist_name?: string
          artist_user_id?: string | null
          attachments?: Json
          city_state?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          identity_info?: Json
          internal_notes?: string | null
          links?: Json
          needs?: string[]
          next_step?: string | null
          objectives?: Json
          privacy_acknowledged?: boolean
          project_info?: Json
          source_intake_id?: string | null
          status?: string
          updated_at?: string
          website?: string
          whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "artistic_service_requests_source_intake_id_fkey"
            columns: ["source_intake_id"]
            isOneToOne: false
            referencedRelation: "artist_intakes"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          amount: number
          category: string
          created_at: string
          id: string
          name: string
          receive_date: string | null
          recurring: boolean
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          category: string
          created_at?: string
          id?: string
          name: string
          receive_date?: string | null
          recurring?: boolean
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          id?: string
          name?: string
          receive_date?: string | null
          recurring?: boolean
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bio_generation_requests: {
        Row: {
          id: number
          requested_at: string
          user_id: string
        }
        Insert: {
          id?: never
          requested_at?: string
          user_id: string
        }
        Update: {
          id?: never
          requested_at?: string
          user_id?: string
        }
        Relationships: []
      }
      branding_action_plans: {
        Row: {
          created_at: string
          description: string | null
          goals: string | null
          id: string
          metrics: string | null
          strategies: string | null
          timeline: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          goals?: string | null
          id?: string
          metrics?: string | null
          strategies?: string | null
          timeline?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          goals?: string | null
          id?: string
          metrics?: string | null
          strategies?: string | null
          timeline?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      branding_assets: {
        Row: {
          asset_name: string
          asset_type: string
          available_formats: string[] | null
          branding_config_id: string
          created_at: string | null
          created_by: string
          description: string | null
          file_path: string
          file_size: number | null
          id: string
          is_current: boolean | null
          is_public: boolean | null
          mime_type: string | null
          updated_at: string | null
          usage_guidelines: string | null
          version: number | null
        }
        Insert: {
          asset_name: string
          asset_type: string
          available_formats?: string[] | null
          branding_config_id: string
          created_at?: string | null
          created_by: string
          description?: string | null
          file_path: string
          file_size?: number | null
          id?: string
          is_current?: boolean | null
          is_public?: boolean | null
          mime_type?: string | null
          updated_at?: string | null
          usage_guidelines?: string | null
          version?: number | null
        }
        Update: {
          asset_name?: string
          asset_type?: string
          available_formats?: string[] | null
          branding_config_id?: string
          created_at?: string | null
          created_by?: string
          description?: string | null
          file_path?: string
          file_size?: number | null
          id?: string
          is_current?: boolean | null
          is_public?: boolean | null
          mime_type?: string | null
          updated_at?: string | null
          usage_guidelines?: string | null
          version?: number | null
        }
        Relationships: []
      }
      branding_compliance: {
        Row: {
          checked_at: string | null
          checked_by: string | null
          compliance_status: string
          created_at: string | null
          id: string
          issue_description: string | null
          policy_id: string
          resolution: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          checked_at?: string | null
          checked_by?: string | null
          compliance_status?: string
          created_at?: string | null
          id?: string
          issue_description?: string | null
          policy_id: string
          resolution?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          checked_at?: string | null
          checked_by?: string | null
          compliance_status?: string
          created_at?: string | null
          id?: string
          issue_description?: string | null
          policy_id?: string
          resolution?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "branding_compliance_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "branding_policies"
            referencedColumns: ["id"]
          },
        ]
      }
      branding_config: {
        Row: {
          brand_colors: Json | null
          communication_traits: Json | null
          core_values: string | null
          created_at: string | null
          id: string
          logo_url: string | null
          mission: string | null
          personality_traits: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          brand_colors?: Json | null
          communication_traits?: Json | null
          core_values?: string | null
          created_at?: string | null
          id?: string
          logo_url?: string | null
          mission?: string | null
          personality_traits?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          brand_colors?: Json | null
          communication_traits?: Json | null
          core_values?: string | null
          created_at?: string | null
          id?: string
          logo_url?: string | null
          mission?: string | null
          personality_traits?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      branding_guidelines: {
        Row: {
          applies_to: string[] | null
          approved_at: string | null
          approved_by: string | null
          category: string
          created_at: string | null
          created_by: string
          description: string | null
          guideline_title: string
          id: string
          is_mandatory: boolean | null
          policy_id: string | null
          priority: number | null
          specifications: Json | null
          updated_at: string | null
        }
        Insert: {
          applies_to?: string[] | null
          approved_at?: string | null
          approved_by?: string | null
          category: string
          created_at?: string | null
          created_by: string
          description?: string | null
          guideline_title: string
          id?: string
          is_mandatory?: boolean | null
          policy_id?: string | null
          priority?: number | null
          specifications?: Json | null
          updated_at?: string | null
        }
        Update: {
          applies_to?: string[] | null
          approved_at?: string | null
          approved_by?: string | null
          category?: string
          created_at?: string | null
          created_by?: string
          description?: string | null
          guideline_title?: string
          id?: string
          is_mandatory?: boolean | null
          policy_id?: string | null
          priority?: number | null
          specifications?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "branding_guidelines_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "branding_policies"
            referencedColumns: ["id"]
          },
        ]
      }
      branding_policies: {
        Row: {
          applies_to: string[] | null
          approved_at: string | null
          approved_by: string | null
          branding_config_id: string | null
          company_id: string | null
          created_at: string | null
          created_by: string
          description: string | null
          do_dont: Json | null
          effective_date: string | null
          examples: string | null
          id: string
          policy_name: string
          policy_type: string
          priority: number | null
          reviewed_at: string | null
          reviewed_by: string | null
          rules: string
          status: string | null
          tags: string[] | null
          updated_at: string | null
          version: number | null
        }
        Insert: {
          applies_to?: string[] | null
          approved_at?: string | null
          approved_by?: string | null
          branding_config_id?: string | null
          company_id?: string | null
          created_at?: string | null
          created_by: string
          description?: string | null
          do_dont?: Json | null
          effective_date?: string | null
          examples?: string | null
          id?: string
          policy_name: string
          policy_type: string
          priority?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          rules: string
          status?: string | null
          tags?: string[] | null
          updated_at?: string | null
          version?: number | null
        }
        Update: {
          applies_to?: string[] | null
          approved_at?: string | null
          approved_by?: string | null
          branding_config_id?: string | null
          company_id?: string | null
          created_at?: string | null
          created_by?: string
          description?: string | null
          do_dont?: Json | null
          effective_date?: string | null
          examples?: string | null
          id?: string
          policy_name?: string
          policy_type?: string
          priority?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          rules?: string
          status?: string | null
          tags?: string[] | null
          updated_at?: string | null
          version?: number | null
        }
        Relationships: []
      }
      branding_policy_versions: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          change_reason: string | null
          change_summary: string | null
          created_at: string | null
          created_by: string
          description: string | null
          do_dont: Json | null
          effective_date: string | null
          examples: string | null
          id: string
          policy_id: string
          previous_version_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          rules: string
          version_number: number
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          change_reason?: string | null
          change_summary?: string | null
          created_at?: string | null
          created_by: string
          description?: string | null
          do_dont?: Json | null
          effective_date?: string | null
          examples?: string | null
          id?: string
          policy_id: string
          previous_version_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          rules: string
          version_number: number
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          change_reason?: string | null
          change_summary?: string | null
          created_at?: string | null
          created_by?: string
          description?: string | null
          do_dont?: Json | null
          effective_date?: string | null
          examples?: string | null
          id?: string
          policy_id?: string
          previous_version_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          rules?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "branding_policy_versions_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "branding_policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branding_policy_versions_previous_version_id_fkey"
            columns: ["previous_version_id"]
            isOneToOne: false
            referencedRelation: "branding_policy_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      branding_settings: {
        Row: {
          content: Json | null
          created_at: string | null
          id: string
          section: string
          title: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          content?: Json | null
          created_at?: string | null
          id?: string
          section: string
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          content?: Json | null
          created_at?: string | null
          id?: string
          section?: string
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      breathing_sessions: {
        Row: {
          completed_at: string
          duration_seconds: number
          exercise_type: string
          id: string
          user_id: string
        }
        Insert: {
          completed_at?: string
          duration_seconds: number
          exercise_type?: string
          id?: string
          user_id: string
        }
        Update: {
          completed_at?: string
          duration_seconds?: number
          exercise_type?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      budget_categories: {
        Row: {
          budget_limit: number
          color: string
          created_at: string
          icon: string
          id: string
          name: string
          spent: number
          updated_at: string
          user_id: string
        }
        Insert: {
          budget_limit?: number
          color?: string
          created_at?: string
          icon?: string
          id?: string
          name: string
          spent?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          budget_limit?: number
          color?: string
          created_at?: string
          icon?: string
          id?: string
          name?: string
          spent?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      company_settings: {
        Row: {
          address: string | null
          bank_account: string | null
          bank_name: string | null
          city: string | null
          cnpj: string | null
          company_name: string | null
          created_at: string
          default_commission_rate: number | null
          email: string | null
          id: string
          instagram_url: string | null
          logo_url: string | null
          phone: string | null
          pix_key: string | null
          state: string | null
          updated_at: string
          website: string | null
          whatsapp_number: string | null
        }
        Insert: {
          address?: string | null
          bank_account?: string | null
          bank_name?: string | null
          city?: string | null
          cnpj?: string | null
          company_name?: string | null
          created_at?: string
          default_commission_rate?: number | null
          email?: string | null
          id?: string
          instagram_url?: string | null
          logo_url?: string | null
          phone?: string | null
          pix_key?: string | null
          state?: string | null
          updated_at?: string
          website?: string | null
          whatsapp_number?: string | null
        }
        Update: {
          address?: string | null
          bank_account?: string | null
          bank_name?: string | null
          city?: string | null
          cnpj?: string | null
          company_name?: string | null
          created_at?: string
          default_commission_rate?: number | null
          email?: string | null
          id?: string
          instagram_url?: string | null
          logo_url?: string | null
          phone?: string | null
          pix_key?: string | null
          state?: string | null
          updated_at?: string
          website?: string | null
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      contract_templates: {
        Row: {
          content: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
          variables: Json | null
        }
        Insert: {
          content: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
          variables?: Json | null
        }
        Update: {
          content?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
          variables?: Json | null
        }
        Relationships: []
      }
      contracts: {
        Row: {
          admin_event: string | null
          cache_value: number | null
          contract_content: string
          contract_pdf_url: string | null
          contract_template: string
          contract_url: string | null
          created_at: string
          dj_id: string | null
          id: string
          producer_id: string | null
          signature_image: string | null
          signed: boolean
          signed_at: string | null
          signed_by: string | null
          terms: Json | null
          updated_at: string
        }
        Insert: {
          admin_event?: string | null
          cache_value?: number | null
          contract_content: string
          contract_pdf_url?: string | null
          contract_template: string
          contract_url?: string | null
          created_at?: string
          dj_id?: string | null
          id?: string
          producer_id?: string | null
          signature_image?: string | null
          signed?: boolean
          signed_at?: string | null
          signed_by?: string | null
          terms?: Json | null
          updated_at?: string
        }
        Update: {
          admin_event?: string | null
          cache_value?: number | null
          contract_content?: string
          contract_pdf_url?: string | null
          contract_template?: string
          contract_url?: string | null
          created_at?: string
          dj_id?: string | null
          id?: string
          producer_id?: string | null
          signature_image?: string | null
          signed?: boolean
          signed_at?: string | null
          signed_by?: string | null
          terms?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contracts_admin_event_fkey"
            columns: ["admin_event"]
            isOneToOne: false
            referencedRelation: "admin_events"
            referencedColumns: ["id"]
          },
        ]
      }
      creative_decisions: {
        Row: {
          created_at: string
          dj_id: string
          id: string
          note: string
          title: string
        }
        Insert: {
          created_at?: string
          dj_id: string
          id?: string
          note?: string
          title: string
        }
        Update: {
          created_at?: string
          dj_id?: string
          id?: string
          note?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "creative_decisions_dj_id_fkey"
            columns: ["dj_id"]
            isOneToOne: false
            referencedRelation: "djs"
            referencedColumns: ["id"]
          },
        ]
      }
      debts: {
        Row: {
          amount: number
          category: string
          created_at: string
          due_date: string | null
          id: string
          name: string
          recurring: boolean
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          category: string
          created_at?: string
          due_date?: string | null
          id?: string
          name: string
          recurring?: boolean
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          due_date?: string | null
          id?: string
          name?: string
          recurring?: boolean
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      dj_admin_notes: {
        Row: {
          content: string | null
          created_at: string
          dj_id: string
          id: string
          title: string
          updated_at: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          dj_id: string
          id?: string
          title?: string
          updated_at?: string
        }
        Update: {
          content?: string | null
          created_at?: string
          dj_id?: string
          id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      dj_brand_projects: {
        Row: {
          acao: string | null
          analise: string | null
          created_at: string
          created_by: string | null
          dj_id: string
          id: string
          plano: string | null
          updated_at: string
          visual: string | null
        }
        Insert: {
          acao?: string | null
          analise?: string | null
          created_at?: string
          created_by?: string | null
          dj_id: string
          id?: string
          plano?: string | null
          updated_at?: string
          visual?: string | null
        }
        Update: {
          acao?: string | null
          analise?: string | null
          created_at?: string
          created_by?: string | null
          dj_id?: string
          id?: string
          plano?: string | null
          updated_at?: string
          visual?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dj_brand_projects_dj_id_fkey"
            columns: ["dj_id"]
            isOneToOne: true
            referencedRelation: "djs"
            referencedColumns: ["id"]
          },
        ]
      }
      dj_branding: {
        Row: {
          brand_colors: Json
          communication_traits: string | null
          core_values: string | null
          created_at: string
          dj_id: string
          id: string
          logo_url: string | null
          mission: string | null
          personality_traits: string | null
          updated_at: string
        }
        Insert: {
          brand_colors?: Json
          communication_traits?: string | null
          core_values?: string | null
          created_at?: string
          dj_id: string
          id?: string
          logo_url?: string | null
          mission?: string | null
          personality_traits?: string | null
          updated_at?: string
        }
        Update: {
          brand_colors?: Json
          communication_traits?: string | null
          core_values?: string | null
          created_at?: string
          dj_id?: string
          id?: string
          logo_url?: string | null
          mission?: string | null
          personality_traits?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      dj_identity_admins: {
        Row: {
          user_id: string
        }
        Insert: {
          user_id: string
        }
        Update: {
          user_id?: string
        }
        Relationships: []
      }
      dj_marketing_posts: {
        Row: {
          approved_at: string | null
          artist_feedback: string | null
          caption: string | null
          channel: string | null
          created_at: string
          description: string | null
          dj_id: string
          hashtags: string | null
          id: string
          link: string | null
          media_url: string | null
          scheduled_for: string | null
          script: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          artist_feedback?: string | null
          caption?: string | null
          channel?: string | null
          created_at?: string
          description?: string | null
          dj_id: string
          hashtags?: string | null
          id?: string
          link?: string | null
          media_url?: string | null
          scheduled_for?: string | null
          script?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          artist_feedback?: string | null
          caption?: string | null
          channel?: string | null
          created_at?: string
          description?: string | null
          dj_id?: string
          hashtags?: string | null
          id?: string
          link?: string | null
          media_url?: string | null
          scheduled_for?: string | null
          script?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      dj_marketing_schedules: {
        Row: {
          channel: string
          created_at: string
          created_by: string
          description: string | null
          dj_id: string
          id: string
          phase: string
          scheduled_for: string
          status: string
          strategy_id: string | null
          title: string
          updated_at: string
        }
        Insert: {
          channel?: string
          created_at?: string
          created_by: string
          description?: string | null
          dj_id: string
          id?: string
          phase?: string
          scheduled_for: string
          status?: string
          strategy_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          channel?: string
          created_at?: string
          created_by?: string
          description?: string | null
          dj_id?: string
          id?: string
          phase?: string
          scheduled_for?: string
          status?: string
          strategy_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      dj_media: {
        Row: {
          category: Database["public"]["Enums"]["media_category"]
          created_at: string
          description: string | null
          dj_id: string
          file_name: string
          file_size: number | null
          file_type: string
          file_url: string
          id: string
          updated_at: string
        }
        Insert: {
          category?: Database["public"]["Enums"]["media_category"]
          created_at?: string
          description?: string | null
          dj_id: string
          file_name: string
          file_size?: number | null
          file_type: string
          file_url: string
          id?: string
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["media_category"]
          created_at?: string
          description?: string | null
          dj_id?: string
          file_name?: string
          file_size?: number | null
          file_type?: string
          file_url?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      dj_milestones: {
        Row: {
          created_at: string
          dj_id: string
          done: boolean
          done_at: string | null
          id: string
          phase: number
          title: string
        }
        Insert: {
          created_at?: string
          dj_id: string
          done?: boolean
          done_at?: string | null
          id?: string
          phase?: number
          title: string
        }
        Update: {
          created_at?: string
          dj_id?: string
          done?: boolean
          done_at?: string | null
          id?: string
          phase?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "dj_milestones_dj_id_fkey"
            columns: ["dj_id"]
            isOneToOne: false
            referencedRelation: "djs"
            referencedColumns: ["id"]
          },
        ]
      }
      dj_planner_tasks: {
        Row: {
          assignee: string | null
          checklist: Json
          created_at: string
          description: string | null
          dj_id: string
          due_date: string | null
          id: string
          position: number
          priority: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          assignee?: string | null
          checklist?: Json
          created_at?: string
          description?: string | null
          dj_id: string
          due_date?: string | null
          id?: string
          position?: number
          priority?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assignee?: string | null
          checklist?: Json
          created_at?: string
          description?: string | null
          dj_id?: string
          due_date?: string | null
          id?: string
          position?: number
          priority?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      dj_task_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          task_id: string
        }
        Insert: {
          author_id?: string
          body: string
          created_at?: string
          id?: string
          task_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dj_task_comments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "dj_planner_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      dj_unkash: {
        Row: {
          amount: number
          created_at: string | null
          dj_id: string
          id: string
          notes: string | null
          updated_at: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          dj_id: string
          id?: string
          notes?: string | null
          updated_at?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          dj_id?: string
          id?: string
          notes?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dj_unkash_dj_id_fkey"
            columns: ["dj_id"]
            isOneToOne: false
            referencedRelation: "djs"
            referencedColumns: ["id"]
          },
        ]
      }
      dj_uplayce: {
        Row: {
          agencia_banco: string | null
          aniversario: string | null
          atualizado_em: string | null
          avatar_url: string | null
          banco: string | null
          bio: string | null
          cidade: string | null
          conta_banco: string | null
          cpf: string | null
          criado_em: string | null
          email: string
          endereco: string | null
          genero: string | null
          id: string
          instagram_url: string | null
          nome: string | null
          nome_completo: string
          pix: string | null
          role: string | null
          status: string | null
          whatsapp: string | null
        }
        Insert: {
          agencia_banco?: string | null
          aniversario?: string | null
          atualizado_em?: string | null
          avatar_url?: string | null
          banco?: string | null
          bio?: string | null
          cidade?: string | null
          conta_banco?: string | null
          cpf?: string | null
          criado_em?: string | null
          email: string
          endereco?: string | null
          genero?: string | null
          id: string
          instagram_url?: string | null
          nome?: string | null
          nome_completo: string
          pix?: string | null
          role?: string | null
          status?: string | null
          whatsapp?: string | null
        }
        Update: {
          agencia_banco?: string | null
          aniversario?: string | null
          atualizado_em?: string | null
          avatar_url?: string | null
          banco?: string | null
          bio?: string | null
          cidade?: string | null
          conta_banco?: string | null
          cpf?: string | null
          criado_em?: string | null
          email?: string
          endereco?: string | null
          genero?: string | null
          id?: string
          instagram_url?: string | null
          nome?: string | null
          nome_completo?: string
          pix?: string | null
          role?: string | null
          status?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      djs: {
        Row: {
          artist_name: string | null
          auth_user_id: string | null
          avatar_url: string | null
          background_image_url: string | null
          base_price: number | null
          birth_date: string | null
          branding_url: string | null
          cpf: string | null
          created_at: string | null
          email: string
          full_name: string
          genre: string | null
          id: string
          instagram_url: string | null
          is_active: boolean | null
          location: string | null
          pix_key: string | null
          portfolio_url: string | null
          soundcloud_url: string | null
          tiktok_url: string | null
          unkash_enabled: boolean | null
          updated_at: string | null
          visual_identity: Json
          whatsapp: number | null
          youtube_url: string | null
        }
        Insert: {
          artist_name?: string | null
          auth_user_id?: string | null
          avatar_url?: string | null
          background_image_url?: string | null
          base_price?: number | null
          birth_date?: string | null
          branding_url?: string | null
          cpf?: string | null
          created_at?: string | null
          email: string
          full_name: string
          genre?: string | null
          id?: string
          instagram_url?: string | null
          is_active?: boolean | null
          location?: string | null
          pix_key?: string | null
          portfolio_url?: string | null
          soundcloud_url?: string | null
          tiktok_url?: string | null
          unkash_enabled?: boolean | null
          updated_at?: string | null
          visual_identity?: Json
          whatsapp?: number | null
          youtube_url?: string | null
        }
        Update: {
          artist_name?: string | null
          auth_user_id?: string | null
          avatar_url?: string | null
          background_image_url?: string | null
          base_price?: number | null
          birth_date?: string | null
          branding_url?: string | null
          cpf?: string | null
          created_at?: string | null
          email?: string
          full_name?: string
          genre?: string | null
          id?: string
          instagram_url?: string | null
          is_active?: boolean | null
          location?: string | null
          pix_key?: string | null
          portfolio_url?: string | null
          soundcloud_url?: string | null
          tiktok_url?: string | null
          unkash_enabled?: boolean | null
          updated_at?: string | null
          visual_identity?: Json
          whatsapp?: number | null
          youtube_url?: string | null
        }
        Relationships: []
      }
      documents: {
        Row: {
          created_at: string | null
          description: string | null
          file_size: number | null
          file_type: string | null
          file_url: string
          id: string
          mime_type: string | null
          name: string
          shared_with_admin: boolean | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          file_size?: number | null
          file_type?: string | null
          file_url: string
          id?: string
          mime_type?: string | null
          name: string
          shared_with_admin?: boolean | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          file_size?: number | null
          file_type?: string | null
          file_url?: string
          id?: string
          mime_type?: string | null
          name?: string
          shared_with_admin?: boolean | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      event_djs: {
        Row: {
          cache_value: number | null
          created_at: string | null
          dj_id: string
          event_id: string
          fee: number | null
          id: string
          payment_approved_at: string | null
          payment_method: string | null
          payment_receipt_url: string | null
          payment_status: string | null
          payment_submitted_at: string | null
          producer_profile_id: string | null
          updated_at: string | null
        }
        Insert: {
          cache_value?: number | null
          created_at?: string | null
          dj_id: string
          event_id: string
          fee?: number | null
          id?: string
          payment_approved_at?: string | null
          payment_method?: string | null
          payment_receipt_url?: string | null
          payment_status?: string | null
          payment_submitted_at?: string | null
          producer_profile_id?: string | null
          updated_at?: string | null
        }
        Update: {
          cache_value?: number | null
          created_at?: string | null
          dj_id?: string
          event_id?: string
          fee?: number | null
          id?: string
          payment_approved_at?: string | null
          payment_method?: string | null
          payment_receipt_url?: string | null
          payment_status?: string | null
          payment_submitted_at?: string | null
          producer_profile_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_djs_dj_id_fkey"
            columns: ["dj_id"]
            isOneToOne: false
            referencedRelation: "djs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_djs_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "admin_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_djs_producer_profile_id_fkey"
            columns: ["producer_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feed_images: {
        Row: {
          created_at: string
          id: string
          image_url: string
          position: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          image_url: string
          position?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string
          position?: number
          user_id?: string
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: []
      }
      guxxta_admins: {
        Row: {
          created_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      guxxta_media: {
        Row: {
          content_type: string | null
          created_at: string
          id: string
          kind: string
          storage_path: string
          title: string
        }
        Insert: {
          content_type?: string | null
          created_at?: string
          id?: string
          kind: string
          storage_path: string
          title?: string
        }
        Update: {
          content_type?: string | null
          created_at?: string
          id?: string
          kind?: string
          storage_path?: string
          title?: string
        }
        Relationships: []
      }
      guxxta_media_access: {
        Row: {
          id: number
          password_enabled: boolean
          password_hash: string | null
        }
        Insert: {
          id: number
          password_enabled?: boolean
          password_hash?: string | null
        }
        Update: {
          id?: number
          password_enabled?: boolean
          password_hash?: string | null
        }
        Relationships: []
      }
      guxxta_secrets: {
        Row: {
          id: number
          media_password_hash: string | null
        }
        Insert: {
          id?: number
          media_password_hash?: string | null
        }
        Update: {
          id?: number
          media_password_hash?: string | null
        }
        Relationships: []
      }
      guxxta_settings: {
        Row: {
          about_photo_path: string | null
          bio: string | null
          hero_photo_path: string | null
          hero_photo_scale: number
          hero_photo_x: number
          hero_photo_y: number
          id: number
          updated_at: string
        }
        Insert: {
          about_photo_path?: string | null
          bio?: string | null
          hero_photo_path?: string | null
          hero_photo_scale?: number
          hero_photo_x?: number
          hero_photo_y?: number
          id?: number
          updated_at?: string
        }
        Update: {
          about_photo_path?: string | null
          bio?: string | null
          hero_photo_path?: string | null
          hero_photo_scale?: number
          hero_photo_x?: number
          hero_photo_y?: number
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      likes: {
        Row: {
          created_at: string
          dj_id: string
          id: string
          track_id: string
        }
        Insert: {
          created_at?: string
          dj_id: string
          id?: string
          track_id: string
        }
        Update: {
          created_at?: string
          dj_id?: string
          id?: string
          track_id?: string
        }
        Relationships: []
      }
      login_audio_config: {
        Row: {
          audio_duration: number | null
          audio_url: string
          composer: string
          created_at: string
          id: string
          is_active: boolean
          profile_id: string | null
          song_name: string
          trim_end: number | null
          trim_start: number | null
          updated_at: string
          volume: number | null
        }
        Insert: {
          audio_duration?: number | null
          audio_url: string
          composer?: string
          created_at?: string
          id?: string
          is_active?: boolean
          profile_id?: string | null
          song_name?: string
          trim_end?: number | null
          trim_start?: number | null
          updated_at?: string
          volume?: number | null
        }
        Update: {
          audio_duration?: number | null
          audio_url?: string
          composer?: string
          created_at?: string
          id?: string
          is_active?: boolean
          profile_id?: string | null
          song_name?: string
          trim_end?: number | null
          trim_start?: number | null
          updated_at?: string
          volume?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "audio_config_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      manager_notes: {
        Row: {
          category: string | null
          content: string | null
          created_at: string
          dj_id: string | null
          id: string
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string | null
          content?: string | null
          created_at?: string
          dj_id?: string | null
          id?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string | null
          content?: string | null
          created_at?: string
          dj_id?: string | null
          id?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      media_files: {
        Row: {
          category: string
          created_at: string | null
          dj_id: string
          file_name: string
          file_size: number | null
          file_type: string
          file_url: string
          id: string
          updated_at: string | null
        }
        Insert: {
          category: string
          created_at?: string | null
          dj_id: string
          file_name: string
          file_size?: number | null
          file_type: string
          file_url: string
          id?: string
          updated_at?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          dj_id?: string
          file_name?: string
          file_size?: number | null
          file_type?: string
          file_url?: string
          id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_files_dj_id_fkey"
            columns: ["dj_id"]
            isOneToOne: false
            referencedRelation: "djs"
            referencedColumns: ["id"]
          },
        ]
      }
      mood_entries: {
        Row: {
          created_at: string
          entry_date: string
          id: string
          mood_value: number
          note: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          entry_date?: string
          id?: string
          mood_value: number
          note?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          entry_date?: string
          id?: string
          mood_value?: number
          note?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      music_projects: {
        Row: {
          created_at: string | null
          deadline: string | null
          description: string | null
          id: string
          is_admin_idea: boolean | null
          name: string
          participants: string | null
          progress: number | null
          project_type: string | null
          sent_by_admin_to_user: string | null
          shared_with_admin: boolean | null
          status: string | null
          tracks: Json | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          deadline?: string | null
          description?: string | null
          id?: string
          is_admin_idea?: boolean | null
          name: string
          participants?: string | null
          progress?: number | null
          project_type?: string | null
          sent_by_admin_to_user?: string | null
          shared_with_admin?: boolean | null
          status?: string | null
          tracks?: Json | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          deadline?: string | null
          description?: string | null
          id?: string
          is_admin_idea?: boolean | null
          name?: string
          participants?: string | null
          progress?: number | null
          project_type?: string | null
          sent_by_admin_to_user?: string | null
          shared_with_admin?: boolean | null
          status?: string | null
          tracks?: Json | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      notas_fiscais: {
        Row: {
          aliquota_iss: number | null
          categoria: string | null
          cliente_documento: string | null
          cliente_email: string | null
          cliente_nome: string
          cnae: string | null
          created_at: string
          data_emissao: string
          descricao: string | null
          id: string
          numero_nota: string
          status: string
          updated_at: string
          user_id: string
          valor_bruto: number
        }
        Insert: {
          aliquota_iss?: number | null
          categoria?: string | null
          cliente_documento?: string | null
          cliente_email?: string | null
          cliente_nome: string
          cnae?: string | null
          created_at?: string
          data_emissao?: string
          descricao?: string | null
          id?: string
          numero_nota: string
          status?: string
          updated_at?: string
          user_id: string
          valor_bruto?: number
        }
        Update: {
          aliquota_iss?: number | null
          categoria?: string | null
          cliente_documento?: string | null
          cliente_email?: string | null
          cliente_nome?: string
          cnae?: string | null
          created_at?: string
          data_emissao?: string
          descricao?: string | null
          id?: string
          numero_nota?: string
          status?: string
          updated_at?: string
          user_id?: string
          valor_bruto?: number
        }
        Relationships: []
      }
      notifications: {
        Row: {
          actor_avatar: string | null
          actor_id: string | null
          actor_name: string | null
          created_at: string
          id: string
          is_read: boolean
          message: string
          title: string
          track_cover: string | null
          track_id: string | null
          track_title: string | null
          type: string
          user_id: string
        }
        Insert: {
          actor_avatar?: string | null
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          title: string
          track_cover?: string | null
          track_id?: string | null
          track_title?: string | null
          type: string
          user_id: string
        }
        Update: {
          actor_avatar?: string | null
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          title?: string
          track_cover?: string | null
          track_id?: string | null
          track_title?: string | null
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      packs: {
        Row: {
          cover_url: string | null
          created_at: string | null
          description: string | null
          id: string
          is_free: boolean | null
          name: string
          price: number | null
          profile_id: string
          size_gb: number | null
          updated_at: string | null
        }
        Insert: {
          cover_url?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_free?: boolean | null
          name: string
          price?: number | null
          profile_id: string
          size_gb?: number | null
          updated_at?: string | null
        }
        Update: {
          cover_url?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_free?: boolean | null
          name?: string
          price?: number | null
          profile_id?: string
          size_gb?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      payment_card_access_log: {
        Row: {
          accessed_at: string | null
          id: string
          ip_address: unknown
          payment_card_id: string
          user_agent: string | null
        }
        Insert: {
          accessed_at?: string | null
          id?: string
          ip_address?: unknown
          payment_card_id: string
          user_agent?: string | null
        }
        Update: {
          accessed_at?: string | null
          id?: string
          ip_address?: unknown
          payment_card_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_card_access_log_payment_card_id_fkey"
            columns: ["payment_card_id"]
            isOneToOne: false
            referencedRelation: "payment_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_cards: {
        Row: {
          cache_value: number
          created_at: string | null
          created_by: string | null
          dj_id: string | null
          dj_name: string
          event_date: string
          event_id: string
          event_name: string
          expires_at: string | null
          id: string
          image_url: string | null
          pix_code: string
          pix_key: string
          producer_id: string | null
          producer_logo: string | null
          producer_name: string
          token: string
          updated_at: string | null
        }
        Insert: {
          cache_value: number
          created_at?: string | null
          created_by?: string | null
          dj_id?: string | null
          dj_name: string
          event_date: string
          event_id: string
          event_name: string
          expires_at?: string | null
          id?: string
          image_url?: string | null
          pix_code: string
          pix_key: string
          producer_id?: string | null
          producer_logo?: string | null
          producer_name: string
          token: string
          updated_at?: string | null
        }
        Update: {
          cache_value?: number
          created_at?: string | null
          created_by?: string | null
          dj_id?: string | null
          dj_name?: string
          event_date?: string
          event_id?: string
          event_name?: string
          expires_at?: string | null
          id?: string
          image_url?: string | null
          pix_code?: string
          pix_key?: string
          producer_id?: string | null
          producer_logo?: string | null
          producer_name?: string
          token?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          commission_amount: number | null
          created_at: string
          description: string | null
          dj_id: string | null
          event_id: string | null
          expense_category: string | null
          id: string
          notes: string | null
          paid_at: string | null
          payment_method: string | null
          payment_proof_url: string | null
          payment_type: string | null
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
        }
        Insert: {
          amount: number
          commission_amount?: number | null
          created_at?: string
          description?: string | null
          dj_id?: string | null
          event_id?: string | null
          expense_category?: string | null
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_method?: string | null
          payment_proof_url?: string | null
          payment_type?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
        }
        Update: {
          amount?: number
          commission_amount?: number | null
          created_at?: string
          description?: string | null
          dj_id?: string | null
          event_id?: string | null
          expense_category?: string | null
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_method?: string | null
          payment_proof_url?: string | null
          payment_type?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_dj_id_fkey"
            columns: ["dj_id"]
            isOneToOne: false
            referencedRelation: "djs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "admin_events"
            referencedColumns: ["id"]
          },
        ]
      }
      pending_payments: {
        Row: {
          amount: number
          created_at: string
          dj_id: string | null
          event_id: string | null
          id: string
          notes: string | null
          payment_method: string | null
          payment_proof_url: string | null
          producer_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        Insert: {
          amount?: number
          created_at?: string
          dj_id?: string | null
          event_id?: string | null
          id?: string
          notes?: string | null
          payment_method?: string | null
          payment_proof_url?: string | null
          producer_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          dj_id?: string | null
          event_id?: string | null
          id?: string
          notes?: string | null
          payment_method?: string | null
          payment_proof_url?: string | null
          producer_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      producers: {
        Row: {
          account_number: string | null
          address: string | null
          admin_notes: string | null
          agency: string | null
          avatar_url: string | null
          bank_account: string | null
          bank_name: string | null
          cep: string | null
          city: string
          cnpj: string | null
          commercial_phone: string | null
          company_name: string
          contact_person: string
          contact_phone: string | null
          created_at: string | null
          default_commission_rate: number | null
          email: string | null
          fantasy_name: string
          id: string
          logo_url: string | null
          owner_name: string | null
          profile_id: string
          rating: number | null
          state: string
          unk_pix: string | null
          updated_at: string | null
          website: string | null
        }
        Insert: {
          account_number?: string | null
          address?: string | null
          admin_notes?: string | null
          agency?: string | null
          avatar_url?: string | null
          bank_account?: string | null
          bank_name?: string | null
          cep?: string | null
          city: string
          cnpj?: string | null
          commercial_phone?: string | null
          company_name: string
          contact_person: string
          contact_phone?: string | null
          created_at?: string | null
          default_commission_rate?: number | null
          email?: string | null
          fantasy_name: string
          id?: string
          logo_url?: string | null
          owner_name?: string | null
          profile_id: string
          rating?: number | null
          state: string
          unk_pix?: string | null
          updated_at?: string | null
          website?: string | null
        }
        Update: {
          account_number?: string | null
          address?: string | null
          admin_notes?: string | null
          agency?: string | null
          avatar_url?: string | null
          bank_account?: string | null
          bank_name?: string | null
          cep?: string | null
          city?: string
          cnpj?: string | null
          commercial_phone?: string | null
          company_name?: string
          contact_person?: string
          contact_phone?: string | null
          created_at?: string | null
          default_commission_rate?: number | null
          email?: string | null
          fantasy_name?: string
          id?: string
          logo_url?: string | null
          owner_name?: string | null
          profile_id?: string
          rating?: number | null
          state?: string
          unk_pix?: string | null
          updated_at?: string | null
          website?: string | null
        }
        Relationships: []
      }
      profile_links: {
        Row: {
          created_at: string | null
          id: string
          label: string
          order_index: number
          platform: string
          updated_at: string | null
          url: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          label?: string
          order_index?: number
          platform?: string
          updated_at?: string | null
          url?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          label?: string
          order_index?: number
          platform?: string
          updated_at?: string | null
          url?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_links_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          appearance_theme: Json
          artist_intakes_id: string | null
          artist_name: string | null
          avatar_emoji: string | null
          avatar_url: string | null
          background_color: string | null
          background_url: string | null
          base_price: number | null
          bio: string | null
          birth_date: string | null
          cpf: string | null
          created_at: string | null
          email: string
          full_name: string
          genre: string | null
          goals: string | null
          id: string
          instagram_url: string | null
          instagram_url_unk: string | null
          is_admin: boolean | null
          location: string | null
          phone: string | null
          pix_key: string | null
          portfolio_url: string | null
          program_start: string | null
          rider_requirements: string | null
          role: string | null
          soundcloud_url: string | null
          status: string | null
          text_color: string | null
          tiktok_url: string | null
          updated_at: string | null
          video1_url: string | null
          whatsapp: string | null
          youtube_url: string | null
        }
        Insert: {
          appearance_theme?: Json
          artist_intakes_id?: string | null
          artist_name?: string | null
          avatar_emoji?: string | null
          avatar_url?: string | null
          background_color?: string | null
          background_url?: string | null
          base_price?: number | null
          bio?: string | null
          birth_date?: string | null
          cpf?: string | null
          created_at?: string | null
          email: string
          full_name: string
          genre?: string | null
          goals?: string | null
          id: string
          instagram_url?: string | null
          instagram_url_unk?: string | null
          is_admin?: boolean | null
          location?: string | null
          phone?: string | null
          pix_key?: string | null
          portfolio_url?: string | null
          program_start?: string | null
          rider_requirements?: string | null
          role?: string | null
          soundcloud_url?: string | null
          status?: string | null
          text_color?: string | null
          tiktok_url?: string | null
          updated_at?: string | null
          video1_url?: string | null
          whatsapp?: string | null
          youtube_url?: string | null
        }
        Update: {
          appearance_theme?: Json
          artist_intakes_id?: string | null
          artist_name?: string | null
          avatar_emoji?: string | null
          avatar_url?: string | null
          background_color?: string | null
          background_url?: string | null
          base_price?: number | null
          bio?: string | null
          birth_date?: string | null
          cpf?: string | null
          created_at?: string | null
          email?: string
          full_name?: string
          genre?: string | null
          goals?: string | null
          id?: string
          instagram_url?: string | null
          instagram_url_unk?: string | null
          is_admin?: boolean | null
          location?: string | null
          phone?: string | null
          pix_key?: string | null
          portfolio_url?: string | null
          program_start?: string | null
          rider_requirements?: string | null
          role?: string | null
          soundcloud_url?: string | null
          status?: string | null
          text_color?: string | null
          tiktok_url?: string | null
          updated_at?: string | null
          video1_url?: string | null
          whatsapp?: string | null
          youtube_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_artist_intakes_id_fkey"
            columns: ["artist_intakes_id"]
            isOneToOne: false
            referencedRelation: "artist_intakes"
            referencedColumns: ["id"]
          },
        ]
      }
      project_tasks: {
        Row: {
          completed: boolean | null
          created_at: string
          id: string
          project_id: string
          title: string
        }
        Insert: {
          completed?: boolean | null
          created_at?: string
          id?: string
          project_id: string
          title: string
        }
        Update: {
          completed?: boolean | null
          created_at?: string
          id?: string
          project_id?: string
          title?: string
        }
        Relationships: []
      }
      scheduled_posts: {
        Row: {
          cover_url: string | null
          created_at: string
          id: string
          scheduled_at: string
          status: string
          track_artist: string | null
          track_id: string
          track_title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          cover_url?: string | null
          created_at?: string
          id?: string
          scheduled_at: string
          status?: string
          track_artist?: string | null
          track_id: string
          track_title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          id?: string
          scheduled_at?: string
          status?: string
          track_artist?: string | null
          track_id?: string
          track_title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shared_folders: {
        Row: {
          color: string | null
          created_at: string | null
          created_by: string
          dj_id: string
          id: string
          name: string
          updated_at: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string | null
          created_by: string
          dj_id: string
          id?: string
          name: string
          updated_at?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          created_by?: string
          dj_id?: string
          id?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      shared_media_links: {
        Row: {
          accessed_count: number
          created_at: string | null
          days_duration: string | null
          dj_id: string
          duration_days: number
          expires_at: string
          id: string
          last_accessed_at: string | null
          password_hash: string
          pin_failures: number
          pin_window_started: string | null
          plaintext_password: string | null
          public_slug: string | null
          sent_to: string | null
          share_token: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          accessed_count?: number
          created_at?: string | null
          days_duration?: string | null
          dj_id: string
          duration_days?: number
          expires_at: string
          id?: string
          last_accessed_at?: string | null
          password_hash: string
          pin_failures?: number
          pin_window_started?: string | null
          plaintext_password?: string | null
          public_slug?: string | null
          sent_to?: string | null
          share_token?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          accessed_count?: number
          created_at?: string | null
          days_duration?: string | null
          dj_id?: string
          duration_days?: number
          expires_at?: string
          id?: string
          last_accessed_at?: string | null
          password_hash?: string
          pin_failures?: number
          pin_window_started?: string | null
          plaintext_password?: string | null
          public_slug?: string | null
          sent_to?: string | null
          share_token?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      studio_file_comments: {
        Row: {
          author_id: string
          author_name: string
          body: string
          created_at: string
          file_id: string
          id: string
        }
        Insert: {
          author_id?: string
          author_name?: string
          body: string
          created_at?: string
          file_id: string
          id?: string
        }
        Update: {
          author_id?: string
          author_name?: string
          body?: string
          created_at?: string
          file_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "studio_file_comments_file_id_fkey"
            columns: ["file_id"]
            isOneToOne: false
            referencedRelation: "studio_files"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_files: {
        Row: {
          approval: string
          created_at: string
          dj_id: string
          folder: string
          id: string
          name: string
          size: number
          storage_path: string | null
          type: string
          updated_at: string
          version: number
        }
        Insert: {
          approval?: string
          created_at?: string
          dj_id: string
          folder?: string
          id?: string
          name: string
          size?: number
          storage_path?: string | null
          type?: string
          updated_at?: string
          version?: number
        }
        Update: {
          approval?: string
          created_at?: string
          dj_id?: string
          folder?: string
          id?: string
          name?: string
          size?: number
          storage_path?: string | null
          type?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "studio_files_dj_id_fkey"
            columns: ["dj_id"]
            isOneToOne: false
            referencedRelation: "djs"
            referencedColumns: ["id"]
          },
        ]
      }
      tracks: {
        Row: {
          bpm: number | null
          created_at: string | null
          duration: number | null
          file_url: string | null
          id: string
          lyrics: string | null
          lyrics_translation: string | null
          name: string
          order_index: number | null
          pack_id: string | null
          preview_url: string | null
          profile_id: string
          updated_at: string | null
        }
        Insert: {
          bpm?: number | null
          created_at?: string | null
          duration?: number | null
          file_url?: string | null
          id?: string
          lyrics?: string | null
          lyrics_translation?: string | null
          name: string
          order_index?: number | null
          pack_id?: string | null
          preview_url?: string | null
          profile_id: string
          updated_at?: string | null
        }
        Update: {
          bpm?: number | null
          created_at?: string | null
          duration?: number | null
          file_url?: string | null
          id?: string
          lyrics?: string | null
          lyrics_translation?: string | null
          name?: string
          order_index?: number | null
          pack_id?: string | null
          preview_url?: string | null
          profile_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tracks_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          category: string
          created_at: string
          date: string
          description: string
          id: string
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          category?: string
          created_at?: string
          date?: string
          description?: string
          id?: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          date?: string
          description?: string
          id?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      unk_artist_audit: {
        Row: {
          action: string
          actor_id: string
          contract_id: string | null
          created_at: string
          details: Json
          id: number
          intake_id: string
        }
        Insert: {
          action: string
          actor_id: string
          contract_id?: string | null
          created_at?: string
          details?: Json
          id?: never
          intake_id: string
        }
        Update: {
          action?: string
          actor_id?: string
          contract_id?: string | null
          created_at?: string
          details?: Json
          id?: never
          intake_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "unk_artist_audit_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "unk_artist_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unk_artist_audit_intake_id_fkey"
            columns: ["intake_id"]
            isOneToOne: false
            referencedRelation: "artist_intakes"
            referencedColumns: ["id"]
          },
        ]
      }
      unk_artist_contracts: {
        Row: {
          artist_user_id: string
          created_at: string
          created_by: string
          ends_on: string | null
          id: string
          intake_id: string
          kind: string
          modules: string[]
          paid_amount: number
          paid_at: string
          payment_method: string
          payment_reference: string
          project_id: string
          proposal_id: string
          proposal_snapshot: Json
          starts_on: string
          status: string
          total: number
          updated_at: string
        }
        Insert: {
          artist_user_id: string
          created_at?: string
          created_by: string
          ends_on?: string | null
          id?: string
          intake_id: string
          kind?: string
          modules: string[]
          paid_amount: number
          paid_at: string
          payment_method: string
          payment_reference: string
          project_id: string
          proposal_id: string
          proposal_snapshot: Json
          starts_on: string
          status?: string
          total: number
          updated_at?: string
        }
        Update: {
          artist_user_id?: string
          created_at?: string
          created_by?: string
          ends_on?: string | null
          id?: string
          intake_id?: string
          kind?: string
          modules?: string[]
          paid_amount?: number
          paid_at?: string
          payment_method?: string
          payment_reference?: string
          project_id?: string
          proposal_id?: string
          proposal_snapshot?: Json
          starts_on?: string
          status?: string
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "unk_artist_contracts_intake_id_fkey"
            columns: ["intake_id"]
            isOneToOne: false
            referencedRelation: "artist_intakes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unk_artist_contracts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "artistic_service_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unk_artist_contracts_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: true
            referencedRelation: "artistic_service_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      unk_artist_dossiers: {
        Row: {
          document: Json
          intake_id: string
          published_at: string | null
          published_document: Json | null
          revision: number
          updated_at: string
          updated_by: string
        }
        Insert: {
          document?: Json
          intake_id: string
          published_at?: string | null
          published_document?: Json | null
          revision?: number
          updated_at?: string
          updated_by: string
        }
        Update: {
          document?: Json
          intake_id?: string
          published_at?: string | null
          published_document?: Json | null
          revision?: number
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "unk_artist_dossiers_intake_id_fkey"
            columns: ["intake_id"]
            isOneToOne: true
            referencedRelation: "artist_intakes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_projects: {
        Row: {
          created_at: string
          description: string | null
          id: string
          progress: number
          shared_with_admin: boolean
          status: string
          theme: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          progress?: number
          shared_with_admin?: boolean
          status?: string
          theme?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          progress?: number
          shared_with_admin?: boolean
          status?: string
          theme?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      user_uplayce: {
        Row: {
          aniversario: string | null
          atualizado_em: string | null
          avatar_url: string | null
          cidade: string | null
          criado_em: string | null
          email: string
          endereco: string | null
          genero: string | null
          id: string
          nome: string | null
          nome_completo: string
          role: string | null
          status: string | null
        }
        Insert: {
          aniversario?: string | null
          atualizado_em?: string | null
          avatar_url?: string | null
          cidade?: string | null
          criado_em?: string | null
          email: string
          endereco?: string | null
          genero?: string | null
          id: string
          nome?: string | null
          nome_completo: string
          role?: string | null
          status?: string | null
        }
        Update: {
          aniversario?: string | null
          atualizado_em?: string | null
          avatar_url?: string | null
          cidade?: string | null
          criado_em?: string | null
          email?: string
          endereco?: string | null
          genero?: string | null
          id?: string
          nome?: string | null
          nome_completo?: string
          role?: string | null
          status?: string | null
        }
        Relationships: []
      }
      wellness_goals: {
        Row: {
          category: string
          created_at: string
          current_value: number | null
          description: string | null
          end_date: string | null
          id: string
          start_date: string
          status: string | null
          target_value: number | null
          title: string
          unit: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          current_value?: number | null
          description?: string | null
          end_date?: string | null
          id?: string
          start_date?: string
          status?: string | null
          target_value?: number | null
          title: string
          unit?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          current_value?: number | null
          description?: string | null
          end_date?: string | null
          id?: string
          start_date?: string
          status?: string | null
          target_value?: number | null
          title?: string
          unit?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_artistic_service_project: {
        Args: {
          p_artist_user_id: string
          p_conditions_confirmed: boolean
          p_proposal_id: string
          p_start_date: string
        }
        Returns: string
      }
      activate_artistic_service_project_with_payment: {
        Args: {
          p_agreed_total: number
          p_artist_user_id: string
          p_paid_amount: number
          p_paid_at: string
          p_payment_method: string
          p_proposal_id: string
          p_start_date: string
        }
        Returns: string
      }
      check_branding_compliance: {
        Args: { policy_id_param?: string; user_id_param: string }
        Returns: {
          compliance_status: string
          policy_id: string
          policy_name: string
          status: string
        }[]
      }
      claim_guxxta_admin: { Args: never; Returns: boolean }
      cleanup_expired_payment_cards: { Args: never; Returns: undefined }
      consume_bio_generation_limit: {
        Args: { p_user_id: string }
        Returns: boolean
      }
      create_artist_intake: {
        Args: { p_artist_name: string; p_genre: string }
        Returns: Json
      }
      create_artistic_service_request_from_intake: {
        Args: { p_intake_id: string }
        Returns: string
      }
      create_policy_version: {
        Args: {
          change_reason_param: string
          description_param: string
          policy_id_param: string
          rules_param: string
        }
        Returns: string
      }
      create_presskit_link: {
        Args: {
          p_days: number
          p_dj_id: string
          p_password: string
          p_sent_to?: string
          p_slug?: string
        }
        Returns: Json
      }
      current_artist_intake_id: { Args: never; Returns: string }
      get_account_type: { Args: never; Returns: Json }
      get_active_branding_policies: {
        Args: { company_id_param: string }
        Returns: {
          effective_date: string
          id: string
          policy_name: string
          policy_type: string
          status: string
          version: number
        }[]
      }
      get_artist_intake: { Args: { p_token: string }; Returns: Json }
      get_artistic_proposal_by_token: {
        Args: { p_token: string }
        Returns: Json
      }
      get_current_dj: {
        Args: never
        Returns: {
          artist_name: string
          avatar_url: string
          email: string
          full_name: string
          id: string
          is_active: boolean
        }[]
      }
      get_current_user_role: { Args: never; Returns: string }
      get_guxxta_media_access: { Args: never; Returns: boolean }
      get_payment_card_by_token: {
        Args: { _token: string }
        Returns: {
          cache_value: number
          created_at: string | null
          created_by: string | null
          dj_id: string | null
          dj_name: string
          event_date: string
          event_id: string
          event_name: string
          expires_at: string | null
          id: string
          image_url: string | null
          pix_code: string
          pix_key: string
          producer_id: string | null
          producer_logo: string | null
          producer_name: string
          token: string
          updated_at: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "payment_cards"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_presskit_status: { Args: { p_identifier: string }; Returns: Json }
      get_public_profile: { Args: { p_name: string }; Returns: Json }
      get_shared_link_status: { Args: { _token: string }; Returns: Json }
      get_user_dj_id: { Args: { _user_id: string }; Returns: string }
      guxxta_media_password_is_set: { Args: never; Returns: boolean }
      has_role:
        | {
            Args: {
              _role: Database["public"]["Enums"]["app_role"]
              _user_id: string
            }
            Returns: boolean
          }
        | { Args: { role_name: string; user_id: string }; Returns: boolean }
      is_admin:
        | { Args: never; Returns: boolean }
        | { Args: { _user_id: string }; Returns: boolean }
      is_artist_account: { Args: { _user_id: string }; Returns: boolean }
      is_artist_intake_admin: { Args: never; Returns: boolean }
      is_guxxta_admin: { Args: never; Returns: boolean }
      is_producer: { Args: never; Returns: boolean }
      is_producer_owner: { Args: { _producer_id: string }; Returns: boolean }
      list_guxxta_media: { Args: never; Returns: Json }
      open_shared_media: {
        Args: { _hash: string; _token: string }
        Returns: Json
      }
      promote_artist_to_dj: {
        Args: { p_artist_user_id: string }
        Returns: string
      }
      respond_to_artistic_proposal: {
        Args: {
          p_comment?: string
          p_decision: string
          p_name?: string
          p_token: string
        }
        Returns: Json
      }
      revoke_artist_intake_link: { Args: { p_id: string }; Returns: undefined }
      rotate_artist_intake_link: { Args: { p_id: string }; Returns: Json }
      save_artist_intake: {
        Args: {
          p_answers: Json
          p_consent?: boolean
          p_finish?: boolean
          p_logo_name?: string
          p_logo_path?: string
          p_token: string
        }
        Returns: Json
      }
      save_artistic_proposal_preferences: {
        Args: { p_proposal_id: string; p_selected_keys: Json }
        Returns: string
      }
      send_artistic_service_proposal: {
        Args: { p_proposal_id: string }
        Returns: Json
      }
      set_guxxta_media_access: {
        Args: { p_enabled: boolean; p_password?: string }
        Returns: undefined
      }
      set_guxxta_media_password: {
        Args: { p_password: string }
        Returns: undefined
      }
      unk_activate_artist_contract: {
        Args: {
          p_artist_user_id: string
          p_paid_amount: number
          p_paid_at: string
          p_payment_method: string
          p_payment_reference: string
          p_proposal_id: string
          p_starts_on: string
        }
        Returns: string
      }
      unk_admin_artist_overview: {
        Args: { p_intake_id: string }
        Returns: Json
      }
      unk_adopt_paid_artist_project: {
        Args: {
          p_duration_days: number
          p_modules: string[]
          p_project_id: string
          p_reason: string
        }
        Returns: string
      }
      unk_artist_admin: { Args: never; Returns: boolean }
      unk_artist_can: {
        Args: { p_intake_id: string; p_module: string }
        Returns: boolean
      }
      unk_artist_storage_allowed: { Args: { p_name: string }; Returns: boolean }
      unk_artist_today: { Args: never; Returns: string }
      unk_legacy_project_file_allowed: {
        Args: { p_name: string }
        Returns: boolean
      }
      unk_manage_artist_contract: {
        Args: {
          p_action: string
          p_contract_id: string
          p_modules: string[]
          p_reason: string
        }
        Returns: undefined
      }
      unk_my_artist_access: { Args: never; Returns: Json }
      unk_my_artist_dossier: { Args: never; Returns: Json }
      unk_save_artist_dossier: {
        Args: {
          p_document: Json
          p_expected_revision: number
          p_intake_id: string
          p_publish: boolean
        }
        Returns: Json
      }
      unk_unpublish_artist_dossier: {
        Args: { p_expected_revision: number; p_intake_id: string }
        Returns: Json
      }
      unlock_guxxta_media: { Args: { p_password: string }; Returns: Json }
      unlock_presskit: {
        Args: { p_identifier: string; p_password: string }
        Returns: Json
      }
    }
    Enums: {
      agenda_item_category:
        | "instagram"
        | "music_project"
        | "set_release"
        | "event"
        | "personal"
      agenda_item_priority: "low" | "medium" | "high"
      agenda_item_status: "todo" | "in_progress" | "completed"
      app_role: "admin" | "producer" | "dj" | "user" | "artist"
      event_status: "pending" | "confirmed" | "completed" | "cancelled"
      media_category: "presskit" | "logo" | "backdrop" | "performance" | "other"
      payment_status:
        | "pending"
        | "partial"
        | "completed"
        | "overdue"
        | "pago"
        | "pendente"
        | "pagamento_enviado"
        | "paid"
      user_role: "admin" | "producer" | "dj"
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
      agenda_item_category: [
        "instagram",
        "music_project",
        "set_release",
        "event",
        "personal",
      ],
      agenda_item_priority: ["low", "medium", "high"],
      agenda_item_status: ["todo", "in_progress", "completed"],
      app_role: ["admin", "producer", "dj", "user", "artist"],
      event_status: ["pending", "confirmed", "completed", "cancelled"],
      media_category: ["presskit", "logo", "backdrop", "performance", "other"],
      payment_status: [
        "pending",
        "partial",
        "completed",
        "overdue",
        "pago",
        "pendente",
        "pagamento_enviado",
        "paid",
      ],
      user_role: ["admin", "producer", "dj"],
    },
  },
} as const
