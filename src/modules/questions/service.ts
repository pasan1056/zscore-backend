import { getSupabase } from '../../utils/supabase';
import { NotFoundError } from '../../utils/errors';
import type { QuestionFilter } from './schema';

export const questionService = {
  getQuestions: async (filters: QuestionFilter, userGrade: '12' | '13') => {
    const supabase = getSupabase();
    
    let query = supabase
      .from('questions')
      .select(`
        id,
        subject_id,
        grade,
        difficulty,
        image_url,
        option_a,
        option_b,
        option_c,
        option_d,
        option_e,
        xp_reward,
        subjects(name)
      `)
      .eq('is_active', true);

    // Apply filters
    if (filters.grade) {
      query = query.eq('grade', filters.grade);
    } else {
      query = query.eq('grade', userGrade);
    }

    if (filters.subject_id) {
      query = query.eq('subject_id', filters.subject_id);
    }

    if (filters.difficulty) {
      query = query.eq('difficulty', filters.difficulty);
    }

    // Pagination
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data: questions, error, count } = await query
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw new Error(`Failed to fetch questions: ${error.message}`);
    }

    // Transform to hide correct answer
    const safeQuestions = questions?.map(q => ({
      id: q.id,
      subject_id: q.subject_id,
      subject_name: (q.subjects as any)?.name,
      grade: q.grade,
      difficulty: q.difficulty,
      image_url: q.image_url,
      option_a: q.option_a,
      option_b: q.option_b,
      option_c: q.option_c,
      option_d: q.option_d,
      option_e: q.option_e,  // NEW
      xp_reward: q.xp_reward,
    })) || [];

    return {
      questions: safeQuestions,
      pagination: {
        page,
        limit,
        total: count || 0,
      },
    };
  },

  getQuestionById: async (id: string) => {
    const supabase = getSupabase();

    const { data: question, error } = await supabase
      .from('questions')
      .select(`
        id,
        subject_id,
        grade,
        difficulty,
        image_url,
        option_a,
        option_b,
        option_c,
        option_d,
        option_e,
        xp_reward,
        subjects(name)
      `)
      .eq('id', id)
      .eq('is_active', true)
      .single();

    if (error || !question) {
      throw new NotFoundError('Question');
    }

    return {
      id: question.id,
      subject_id: question.subject_id,
      subject_name: (question.subjects as any)?.name,
      grade: question.grade,
      difficulty: question.difficulty,
      image_url: question.image_url,
      option_a: question.option_a,
      option_b: question.option_b,
      option_c: question.option_c,
      option_d: question.option_d,
      option_e: question.option_e,  // NEW
      xp_reward: question.xp_reward,
    };
  },

  getSubjects: async (grade?: '12' | '13') => {
    const supabase = getSupabase();

    let query = supabase.from('subjects').select('*');
    
    if (grade) {
      query = query.eq('grade', grade);
    }

    const { data: subjects, error } = await query.order('name');

    if (error) {
      throw new Error(`Failed to fetch subjects: ${error.message}`);
    }

    return { subjects: subjects || [] };
  },
};