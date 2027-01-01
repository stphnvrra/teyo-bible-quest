/**
 * Bible Quest - Database Type Definitions
 * 
 * Generated types for Supabase database schema.
 * Run `npx supabase gen types typescript --project-id <id> > src/types/database.ts`
 * to regenerate after schema changes.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      quest_progress: {
        Row: { user_id: string; mode: string; level: number; passed: boolean; best_score: number; attempts: number; completed_at: string | null };
        Insert: { user_id: string; mode: string; level: number; passed?: boolean; best_score?: number; attempts?: number; completed_at?: string | null };
        Update: { passed?: boolean; best_score?: number; attempts?: number; completed_at?: string | null };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          username: string;
          display_name: string | null;
          email: string | null;
          avatar_url: string | null;
          is_admin: boolean;
          leaderboard_opted_in: boolean;
          leaderboard_consent_at: string | null;
          leaderboard_notice_seen: boolean;
          preferred_difficulty: string;
          favorite_topic: string | null;
          onboarding_completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username: string;
          display_name?: string | null;
          email?: string | null;
          avatar_url?: string | null;
          is_admin?: boolean;
          leaderboard_opted_in?: boolean;
          leaderboard_consent_at?: string | null;
          leaderboard_notice_seen?: boolean;
          preferred_difficulty?: string;
          favorite_topic?: string | null;
          onboarding_completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          display_name?: string | null;
          email?: string | null;
          avatar_url?: string | null;
          is_admin?: boolean;
          leaderboard_opted_in?: boolean;
          leaderboard_consent_at?: string | null;
          leaderboard_notice_seen?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      questions: {
        Row: {
          id: string;
          type: string;
          testament: string;
          book: string;
          topic: string;
          difficulty: string;
          question_text: string;
          options: Json | null;
          correct_option_id: string | null;
          match_pairs: Json | null;
          fill_blank_options: Json | null;
          correct_fill_blank_index: number | null;
          explanation: string;
          scripture_reference: string;
          translation: string | null;
          review_status: string;
          tags: string[] | null;
          version: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          type: string;
          testament: string;
          book: string;
          topic: string;
          difficulty: string;
          question_text: string;
          options?: Json | null;
          correct_option_id?: string | null;
          match_pairs?: Json | null;
          fill_blank_options?: Json | null;
          correct_fill_blank_index?: number | null;
          explanation: string;
          scripture_reference: string;
          translation?: string | null;
          review_status?: string;
          tags?: string[] | null;
          version?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          type?: string;
          testament?: string;
          book?: string;
          topic?: string;
          difficulty?: string;
          question_text?: string;
          options?: Json | null;
          correct_option_id?: string | null;
          match_pairs?: Json | null;
          fill_blank_options?: Json | null;
          correct_fill_blank_index?: number | null;
          explanation?: string;
          scripture_reference?: string;
          translation?: string | null;
          review_status?: string;
          tags?: string[] | null;
          version?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      quiz_sessions: {
        Row: {
          id: string;
          user_id: string;
          mode: string;
          topic: string | null;
          difficulty: string | null;
          started_at: string;
          completed_at: string | null;
          score: number;
          total_questions: number;
          correct_answers: number;
          xp_earned: number;
        };
        Insert: {
          id?: string;
          user_id: string;
          mode: string;
          topic?: string | null;
          difficulty?: string | null;
          started_at?: string;
          completed_at?: string | null;
          score?: number;
          total_questions?: number;
          correct_answers?: number;
          xp_earned?: number;
        };
        Update: {
          id?: string;
          user_id?: string;
          mode?: string;
          topic?: string | null;
          difficulty?: string | null;
          started_at?: string;
          completed_at?: string | null;
          score?: number;
          total_questions?: number;
          correct_answers?: number;
          xp_earned?: number;
        };
        Relationships: [
          {
            foreignKeyName: "quiz_sessions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_answers: {
        Row: {
          id: string;
          user_id: string;
          session_id: string;
          question_id: string;
          selected_option_id: string | null;
          is_correct: boolean;
          answered_at: string;
          time_spent_ms: number | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          session_id: string;
          question_id: string;
          selected_option_id?: string | null;
          is_correct: boolean;
          answered_at?: string;
          time_spent_ms?: number | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          session_id?: string;
          question_id?: string;
          selected_option_id?: string | null;
          is_correct?: boolean;
          answered_at?: string;
          time_spent_ms?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "user_answers_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "quiz_sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_answers_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_answers_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
        ];
      };
      user_stats: {
        Row: {
          user_id: string;
          total_xp: number;
          level: number;
          current_streak: number;
          longest_streak: number;
          last_activity_date: string | null;
          total_quizzes: number;
          total_correct: number;
          total_questions: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          total_xp?: number;
          level?: number;
          current_streak?: number;
          longest_streak?: number;
          last_activity_date?: string | null;
          total_quizzes?: number;
          total_correct?: number;
          total_questions?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          total_xp?: number;
          level?: number;
          current_streak?: number;
          longest_streak?: number;
          last_activity_date?: string | null;
          total_quizzes?: number;
          total_correct?: number;
          total_questions?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_stats_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      achievements: {
        Row: {
          id: string;
          name: string;
          description: string;
          icon: string;
          xp_reward: number;
          criteria_type: string;
          criteria_value: number;
          criteria_topic: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          description: string;
          icon: string;
          xp_reward: number;
          criteria_type: string;
          criteria_value: number;
          criteria_topic?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string;
          icon?: string;
          xp_reward?: number;
          criteria_type?: string;
          criteria_value?: number;
          criteria_topic?: string | null;
        };
        Relationships: [];
      };
      user_achievements: {
        Row: {
          user_id: string;
          achievement_id: string;
          earned_at: string;
        };
        Insert: {
          user_id: string;
          achievement_id: string;
          earned_at?: string;
        };
        Update: {
          user_id?: string;
          achievement_id?: string;
          earned_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_achievements_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_achievements_achievement_id_fkey";
            columns: ["achievement_id"];
            isOneToOne: false;
            referencedRelation: "achievements";
            referencedColumns: ["id"];
          },
        ];
      };
      daily_challenges: {
        Row: {
          id: string;
          date: string;
          question_ids: string[];
          config: Json;
        };
        Insert: {
          id?: string;
          date: string;
          question_ids: string[];
          config: Json;
        };
        Update: {
          id?: string;
          date?: string;
          question_ids?: string[];
          config?: Json;
        };
        Relationships: [];
      };
      daily_challenge_completions: {
        Row: {
          user_id: string;
          challenge_id: string;
          completed_at: string;
          score: number;
          xp_earned: number;
        };
        Insert: {
          user_id: string;
          challenge_id: string;
          completed_at?: string;
          score?: number;
          xp_earned?: number;
        };
        Update: {
          user_id?: string;
          challenge_id?: string;
          completed_at?: string;
          score?: number;
          xp_earned?: number;
        };
        Relationships: [
          {
            foreignKeyName: "daily_challenge_completions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "daily_challenge_completions_challenge_id_fkey";
            columns: ["challenge_id"];
            isOneToOne: false;
            referencedRelation: "daily_challenges";
            referencedColumns: ["id"];
          },
        ];
      };
      matching_sessions: {
        Row: {
          id: string;
          user_id: string;
          started_at: string;
          completed_at: string | null;
          score: number;
          pairs_matched: number;
          total_pairs: number;
          time_seconds: number;
          xp_earned: number;
        };
        Insert: {
          id?: string;
          user_id: string;
          started_at?: string;
          completed_at?: string | null;
          score?: number;
          pairs_matched?: number;
          total_pairs?: number;
          time_seconds?: number;
          xp_earned?: number;
        };
        Update: {
          id?: string;
          user_id?: string;
          started_at?: string;
          completed_at?: string | null;
          score?: number;
          pairs_matched?: number;
          total_pairs?: number;
          time_seconds?: number;
          xp_earned?: number;
        };
        Relationships: [
          {
            foreignKeyName: "matching_sessions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      daily_login_reward_status: { Args: { p_user_id: string }; Returns: Json };
      claim_daily_login_reward: { Args: { p_user_id: string }; Returns: Json };
      select_quest_questions: {
        Args: { p_user_id: string; p_mode: string; p_topic: string; p_difficulty: string; p_count: number; p_day: string };
        Returns: Database['public']['Tables']['questions']['Row'][];
      };
      get_quest_leaderboard: { Args: { p_limit: number; p_offset: number; p_period: string }; Returns: Json };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
