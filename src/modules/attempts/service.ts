import { getSupabase } from '../../utils/supabase';
import { NotFoundError, ConflictError } from '../../utils/errors';
import { processAttempt } from '../../services/gamification';
import type { SubmitAttemptInput } from './schema';

export const attemptService = {
  submitAttempt: async (userId: string, input: SubmitAttemptInput) => {
    const supabase = getSupabase();

    // Get question with correct answer (A-E)
    const { data: question, error: questionError } = await supabase
      .from('questions')
      .select('correct_option, difficulty, is_active')
      .eq('id', input.question_id)
      .single();

    if (questionError || !question) {
      throw new NotFoundError('Question');
    }

    if (!question.is_active) {
      throw new NotFoundError('Question');
    }

    // Check if user already attempted this question today
    const today = new Date().toISOString().split('T')[0];
    const { data: existingAttempt } = await supabase
      .from('attempts')
      .select('id')
      .eq('user_id', userId)
      .eq('question_id', input.question_id)
      .gte('attempted_at', today)
      .maybeSingle();

    if (existingAttempt) {
      throw new ConflictError('You have already attempted this question today');
    }

    // Process attempt with gamification logic
    const result = await processAttempt(
      userId,
      input.question_id,
      input.selected_option,
      {
        correct_option: question.correct_option,
        difficulty: question.difficulty,
      }
    );

    return result;
  },

  getAttemptHistory: async (userId: string, page: number = 1, limit: number = 20) => {
    const supabase = getSupabase();

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data: attempts, error, count } = await supabase
      .from('attempts')
      .select(`
        id,
        question_id,
        selected_option,
        is_correct,
        xp_awarded,
        attempted_at,
        questions(
          image_url,
          option_a,
          option_b,
          option_c,
          option_d,
          option_e,
          correct_option,
          difficulty,
          subjects(name)
        )
      `, { count: 'exact' })
      .eq('user_id', userId)
      .order('attempted_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw new Error(`Failed to fetch attempts: ${error.message}`);
    }

    // Transform to include correct answer for user's own attempts
    const transformedAttempts = attempts?.map(a => ({
      id: a.id,
      question_id: a.question_id,
      selected_option: a.selected_option,
      correct_option: (a.questions as any).correct_option,
      is_correct: a.is_correct,
      xp_awarded: a.xp_awarded,
      attempted_at: a.attempted_at,
      question: {
        image_url: (a.questions as any).image_url,
        option_a: (a.questions as any).option_a,
        option_b: (a.questions as any).option_b,
        option_c: (a.questions as any).option_c,
        option_d: (a.questions as any).option_d,
        option_e: (a.questions as any).option_e,
        difficulty: (a.questions as any).difficulty,
        subject_name: (a.questions as any).subjects?.name,
      },
    })) || [];

    return {
      attempts: transformedAttempts,
      pagination: {
        page,
        limit,
        total: count || 0,
      },
    };
  },

  getUserStats: async (userId: string) => {
    const supabase = getSupabase();

    const { data: stats, error } = await supabase
      .from('attempts')
      .select('is_correct, xp_awarded')
      .eq('user_id', userId);

    if (error) {
      throw new Error('Failed to fetch stats');
    }

    const totalAttempts = stats?.length || 0;
    const correctAttempts = stats?.filter(s => s.is_correct).length || 0;
    const totalXpEarned = stats?.reduce((sum, s) => sum + s.xp_awarded, 0) || 0;
    const accuracy = totalAttempts > 0 
      ? (correctAttempts / totalAttempts) * 100 
      : 0;

    return {
      total_attempts: totalAttempts,
      correct_attempts: correctAttempts,
      accuracy_percentage: Math.round(accuracy * 100) / 100,
      total_xp_earned: totalXpEarned,
    };
  },
};