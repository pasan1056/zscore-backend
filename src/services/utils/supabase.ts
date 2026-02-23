import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from '../../config/env';

let supabaseClient: SupabaseClient | null = null;

export const getSupabase = (): SupabaseClient => {
  if (!supabaseClient) {
    supabaseClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return supabaseClient;
};

// Type-safe database types
export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          password_hash: string;
          grade: '12' | '13';
          xp: number;
          level: number;
          streak: number;
          last_practice_date: string | null;
          role: 'student' | 'admin';
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['users']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['users']['Insert']>;
      };
      subjects: {
        Row: {
          id: string;
          name: string;
          grade: '12' | '13';
          created_at: string;
        };
      };
      questions: {
        Row: {
          id: string;
          subject_id: string;
          grade: '12' | '13';
          difficulty: 'easy' | 'medium' | 'hard';
          image_url: string;
          option_a: string;
          option_b: string;
          option_c: string;
          option_d: string;
          option_e: string;  // NEW
          correct_option: 'A' | 'B' | 'C' | 'D' | 'E';  // Now includes E
          xp_reward: number;
          created_by: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['questions']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['questions']['Row']>;
      };
      attempts: {
        Row: {
          id: string;
          user_id: string;
          question_id: string;
          selected_option: 'A' | 'B' | 'C' | 'D' | 'E';  // Now includes E
          is_correct: boolean;
          xp_awarded: number;
          attempted_at: string;
        };
        Insert: Omit<Database['public']['Tables']['attempts']['Row'], 'id' | 'attempted_at'>;
      };
      leaderboard: {
        Row: {
          user_id: string;
          xp: number;
          streak: number;
          grade: '12' | '13';
          total_attempts: number;
          correct_attempts: number;
          accuracy_percentage: number;
          rank_score: number;
          global_rank: number;
          grade_rank: number;
        };
      };
    };
  };
};