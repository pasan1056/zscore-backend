import { getSupabase } from '../../utils/supabase';
import { NotFoundError } from '../../utils/errors';
import { storage } from '../../config/storage';
import { getXpReward } from '../../services/gamification';
import type { CreateQuestionInput, UpdateQuestionInput } from './schema';

export const adminService = {
  createQuestion: async (
    input: CreateQuestionInput,
    imageFile: Express.Multer.File,
    adminId: string
  ) => {
    const supabase = getSupabase();

    // Verify subject exists and matches grade
    const { data: subject, error: subjectError } = await supabase
      .from('subjects')
      .select('id')
      .eq('id', input.subject_id)
      .eq('grade', input.grade)
      .single();

    if (subjectError || !subject) {
      throw new NotFoundError('Subject for specified grade');
    }

    // Calculate XP reward based on difficulty
    const xpReward = getXpReward(input.difficulty);

    // First create question record to get ID
    const { data: question, error: createError } = await supabase
      .from('questions')
      .insert({
        subject_id: input.subject_id,
        grade: input.grade,
        difficulty: input.difficulty,
        image_url: '',
        option_a: input.option_a,
        option_b: input.option_b,
        option_c: input.option_c,
        option_d: input.option_d,
        option_e: input.option_e,
        correct_option: input.correct_option,
        xp_reward: xpReward,
        created_by: adminId,
        is_active: true,
      })
      .select('id')
      .single();

    if (createError || !question) {
      throw new Error('Failed to create question');
    }

    // Upload image
    const { url } = await storage.uploadQuestionImage(imageFile, question.id);

    // Update question with image URL
    const { data: updated, error: updateError } = await supabase
      .from('questions')
      .update({ image_url: url })
      .eq('id', question.id)
      .select()
      .single();

    if (updateError || !updated) {
      throw new Error('Failed to update question with image');
    }

    return {
      id: updated.id,
      subject_id: updated.subject_id,
      grade: updated.grade,
      difficulty: updated.difficulty,
      image_url: updated.image_url,
      option_a: updated.option_a,
      option_b: updated.option_b,
      option_c: updated.option_c,
      option_d: updated.option_d,
      option_e: updated.option_e,
      correct_option: updated.correct_option,
      xp_reward: updated.xp_reward,
      is_active: updated.is_active,
      created_at: updated.created_at,
    };
  },

  updateQuestion: async (
    questionId: string,
    input: UpdateQuestionInput,
    imageFile?: Express.Multer.File
  ) => {
    const supabase = getSupabase();

    // Get existing question
    const { data: existing, error: findError } = await supabase
      .from('questions')
      .select('*')
      .eq('id', questionId)
      .single();

    if (findError || !existing) {
      throw new NotFoundError('Question');
    }

    // Build update data
    const updateData: any = {};
    
    if (input.subject_id) updateData.subject_id = input.subject_id;
    if (input.grade) updateData.grade = input.grade;
    if (input.difficulty) {
      updateData.difficulty = input.difficulty;
      updateData.xp_reward = getXpReward(input.difficulty);
    }
    if (input.option_a) updateData.option_a = input.option_a;
    if (input.option_b) updateData.option_b = input.option_b;
    if (input.option_c) updateData.option_c = input.option_c;
    if (input.option_d) updateData.option_d = input.option_d;
    if (input.option_e) updateData.option_e = input.option_e;
    if (input.correct_option) updateData.correct_option = input.correct_option;
    if (input.is_active !== undefined) updateData.is_active = input.is_active;

    // Handle image update
    if (imageFile) {
      const pathMatch = existing.image_url.match(/questions\/[^/]+\/[^/]+$/);
      const oldPath = pathMatch ? pathMatch[0] : null;
      
      const { url } = await storage.updateQuestionImage(oldPath, imageFile, questionId);
      updateData.image_url = url;
    }

    const { data: updated, error } = await supabase
      .from('questions')
      .update(updateData)
      .eq('id', questionId)
      .select()
      .single();

    if (error || !updated) {
      throw new Error('Failed to update question');
    }

    return {
      id: updated.id,
      subject_id: updated.subject_id,
      grade: updated.grade,
      difficulty: updated.difficulty,
      image_url: updated.image_url,
      option_a: updated.option_a,
      option_b: updated.option_b,
      option_c: updated.option_c,
      option_d: updated.option_d,
      option_e: updated.option_e,
      correct_option: updated.correct_option,
      xp_reward: updated.xp_reward,
      is_active: updated.is_active,
      updated_at: updated.updated_at,
    };
  },

  deleteQuestion: async (questionId: string) => {
    const supabase = getSupabase();

    const { data: updated, error } = await supabase
      .from('questions')
      .update({ is_active: false })
      .eq('id', questionId)
      .select('id, is_active')
      .single();

    if (error || !updated) {
      throw new NotFoundError('Question');
    }

    return {
      id: updated.id,
      is_active: updated.is_active,
      message: 'Question deactivated successfully',
    };
  },

  getQuestionAnalytics: async (questionId: string) => {
    const supabase = getSupabase();

    const { data: question, error: qError } = await supabase
      .from('questions')
      .select('id, correct_option')
      .eq('id', questionId)
      .single();

    if (qError || !question) {
      throw new NotFoundError('Question');
    }

    const { data: attempts, error: aError } = await supabase
      .from('attempts')
      .select('is_correct, selected_option')
      .eq('question_id', questionId);

    if (aError) {
      throw new Error('Failed to fetch analytics');
    }

    const totalAttempts = attempts?.length || 0;
    const correctAttempts = attempts?.filter(a => a.is_correct).length || 0;
    const accuracy = totalAttempts > 0 
      ? (correctAttempts / totalAttempts) * 100 
      : 0;

    const optionDistribution = {
      A: attempts?.filter(a => a.selected_option === 'A').length || 0,
      B: attempts?.filter(a => a.selected_option === 'B').length || 0,
      C: attempts?.filter(a => a.selected_option === 'C').length || 0,
      D: attempts?.filter(a => a.selected_option === 'D').length || 0,
      E: attempts?.filter(a => a.selected_option === 'E').length || 0,
    };

    return {
      question_id: questionId,
      total_attempts: totalAttempts,
      correct_attempts: correctAttempts,
      accuracy_percentage: Math.round(accuracy * 100) / 100,
      correct_option: question.correct_option,
      option_distribution: optionDistribution,
    };
  },

  getAllQuestions: async (page: number = 1, limit: number = 20, includeInactive: boolean = false) => {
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
        correct_option,
        xp_reward,
        is_active,
        created_at,
        subjects(name)
      `, { count: 'exact' });

    if (!includeInactive) {
      query = query.eq('is_active', true);
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data: questions, error, count } = await query
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw new Error(`Failed to fetch questions: ${error.message}`);
    }

    const transformed = questions?.map(q => ({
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
      option_e: q.option_e,
      correct_option: q.correct_option,
      xp_reward: q.xp_reward,
      is_active: q.is_active,
      created_at: q.created_at,
    })) || [];

    return {
      questions: transformed,
      pagination: {
        page,
        limit,
        total: count || 0,
      },
    };
  },
};