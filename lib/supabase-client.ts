import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn('Supabase credentials not configured. Database features will be limited.');
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder-key'
);

export const isSupabaseConfigured = !!(
  supabaseUrl &&
  supabaseKey &&
  supabaseUrl !== 'https://placeholder.supabase.co'
);

// Synchronize session token to cookies for middleware router verification
if (typeof window !== 'undefined') {
  supabase.auth.onAuthStateChange((event, session) => {
    if (session) {
      document.cookie = `sb-access-token=${session.access_token}; path=/; max-age=${session.expires_in}; SameSite=Lax; Secure`;
      document.cookie = `sb-refresh-token=${session.refresh_token}; path=/; max-age=${session.expires_in}; SameSite=Lax; Secure`;
    } else {
      document.cookie = 'sb-access-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC; SameSite=Lax; Secure';
      document.cookie = 'sb-refresh-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC; SameSite=Lax; Secure';
    }
  });
}

export function getSupabaseUserClient(token: string) {
  if (!supabaseUrl || !supabaseKey || !token) {
    return supabase;
  }
  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });
}


// Type definitions for database
export interface Database {
  public: {
    Tables: {
      daily_check_ins: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          mood: number;
          energy: number;
          stress: number;
          sleep: number;
          exercise: number;
          nutrition: number;
          social_connection: number;
          journal_entry: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['daily_check_ins']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['daily_check_ins']['Insert']>;
      };
      journal_entries: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          content: string;
          mood: number;
          tags: string[];
          ai_insights: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['journal_entries']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['journal_entries']['Insert']>;
      };
      wellness_metrics: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          mood_average: number;
          energy_average: number;
          stress_average: number;
          sleep_average: number;
          exercise_total: number;
          nutrition_score: number;
          social_score: number;
          burnout_risk: number;
          emotional_state: 'thriving' | 'balanced' | 'struggling' | 'critical';
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['wellness_metrics']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['wellness_metrics']['Insert']>;
      };
    };
  };
}
