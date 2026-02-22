import { getSupabase } from '../utils/supabase';

export const leaderboardService = {
  // Refresh materialized view
  refresh: async (): Promise<void> => {
    const supabase = getSupabase();
    await supabase.rpc('refresh_leaderboard');
  },

  // Get global leaderboard
  getGlobal: async (page: number = 1, limit: number = 50) => {
    const supabase = getSupabase();

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data: entries, error, count } = await supabase
      .from('leaderboard')
      .select(`
        user_id,
        xp,
        streak,
        grade,
        total_attempts,
        correct_attempts,
        accuracy_percentage,
        rank_score,
        global_rank,
        users(email)
      `, { count: 'exact' })
      .order('global_rank', { ascending: true })
      .range(from, to);

    if (error) {
      throw new Error(`Failed to fetch leaderboard: ${error.message}`);
    }

    const transformed = entries?.map(e => ({
      user_id: e.user_id,
      email: (e.users as any)?.email,
      grade: e.grade,
      xp: e.xp,
      streak: e.streak,
      total_attempts: e.total_attempts,
      correct_attempts: e.correct_attempts,
      accuracy_percentage: e.accuracy_percentage,
      rank_score: e.rank_score,
      global_rank: e.global_rank,
    })) || [];

    return {
      leaderboard: transformed,
      pagination: {
        page,
        limit,
        total: count || 0,
      },
    };
  },

  // Get grade-specific leaderboard
  getByGrade: async (grade: '12' | '13', page: number = 1, limit: number = 50) => {
    const supabase = getSupabase();

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data: entries, error, count } = await supabase
      .from('leaderboard')
      .select(`
        user_id,
        xp,
        streak,
        total_attempts,
        correct_attempts,
        accuracy_percentage,
        rank_score,
        grade_rank,
        users(email)
      `, { count: 'exact' })
      .eq('grade', grade)
      .order('grade_rank', { ascending: true })
      .range(from, to);

    if (error) {
      throw new Error(`Failed to fetch leaderboard: ${error.message}`);
    }

    const transformed = entries?.map(e => ({
      user_id: e.user_id,
      email: (e.users as any)?.email,
      xp: e.xp,
      streak: e.streak,
      total_attempts: e.total_attempts,
      correct_attempts: e.correct_attempts,
      accuracy_percentage: e.accuracy_percentage,
      rank_score: e.rank_score,
      grade_rank: e.grade_rank,
    })) || [];

    return {
      leaderboard: transformed,
      pagination: {
        page,
        limit,
        total: count || 0,
      },
    };
  },

  // Get user's rank
  getUserRank: async (userId: string) => {
    const supabase = getSupabase();

    const { data: entry, error } = await supabase
      .from('leaderboard')
      .select(`
        global_rank,
        grade_rank,
        rank_score,
        total_attempts,
        correct_attempts,
        accuracy_percentage
      `)
      .eq('user_id', userId)
      .single();

    if (error || !entry) {
      return null;
    }

    return entry;
  },
};