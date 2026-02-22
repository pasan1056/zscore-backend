import { getSupabase } from '../utils/supabase';

export const db = {
  query: async <T>(sql: string, params?: unknown[]): Promise<T[]> => {
    const supabase = getSupabase();
    const { data, error } = await supabase.rpc('execute_sql', {
      query: sql,
      params: params || [],
    });
    
    if (error) throw error;
    return data as T[];
  },
  
  // Helper for single row operations
  single: async <T>(promise: Promise<{ data: T | null; error: Error | null }>): Promise<T> => {
    const { data, error } = await promise;
    if (error) throw error;
    if (!data) throw new Error('No data returned');
    return data;
  },
};