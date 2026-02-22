import { getSupabase } from '../utils/supabase';

// XP Rules
const XP_REWARDS = {
  easy: 10,
  medium: 20,
  hard: 40,
};

// Level Formula: level = floor(sqrt(xp / 100)) + 1
export const calculateLevel = (xp: number): number => {
  return Math.floor(Math.sqrt(xp / 100)) + 1;
};

// Get XP for difficulty
export const getXpReward = (difficulty: 'easy' | 'medium' | 'hard'): number => {
  return XP_REWARDS[difficulty];
};

// Streak Logic
export const calculateStreak = (
  lastPracticeDate: string | null,
  currentStreak: number
): { newStreak: number; streakIncreased: boolean } => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const todayStr = today.toISOString().split('T')[0];

  if (!lastPracticeDate) {
    // First time practicing
    return { newStreak: 1, streakIncreased: true };
  }

  const lastDate = new Date(lastPracticeDate);
  lastDate.setHours(0, 0, 0, 0);

  const diffTime = today.getTime() - lastDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    // Same day - don't increase streak
    return { newStreak: currentStreak, streakIncreased: false };
  } else if (diffDays === 1) {
    // Consecutive day - increase streak
    return { newStreak: currentStreak + 1, streakIncreased: true };
  } else {
    // Gap > 1 day - reset streak
    return { newStreak: 1, streakIncreased: true };
  }
};

// Rank Score Formula: xp + (streak * 5) + (accuracy * 50)
export const calculateRankScore = (
  xp: number,
  streak: number,
  accuracyPercentage: number
): number => {
  return xp + (streak * 5) + (accuracyPercentage * 50);
};

// Process attempt and update gamification stats
export const processAttempt = async (
  userId: string,
  questionId: string,
  selectedOption: 'A' | 'B' | 'C' | 'D',
  question: {
    correct_option: 'A' | 'B' | 'C' | 'D';
    difficulty: 'easy' | 'medium' | 'hard';
  }
) => {
  const supabase = getSupabase();

  // Check correctness
  const isCorrect = selectedOption === question.correct_option;
  
  // Calculate XP
  const xpAwarded = isCorrect ? getXpReward(question.difficulty) : 0;

  // Get current user stats
  const { data: user, error: userError } = await supabase
    .from('users')
    .select('xp, level, streak, last_practice_date')
    .eq('id', userId)
    .single();

  if (userError || !user) {
    throw new Error('User not found');
  }

  // Calculate streak
  const { newStreak, streakIncreased } = calculateStreak(
    user.last_practice_date,
    user.streak
  );

  // Calculate new XP and level
  const newXp = user.xp + xpAwarded;
  const newLevel = calculateLevel(newXp);

  // Get today's date
  const today = new Date().toISOString().split('T')[0];

  // Update user stats
  const { error: updateError } = await supabase
    .from('users')
    .update({
      xp: newXp,
      level: newLevel,
      streak: newStreak,
      last_practice_date: today,
    })
    .eq('id', userId);

  if (updateError) {
    throw new Error('Failed to update user stats');
  }

  // Record attempt
  const { error: attemptError } = await supabase
    .from('attempts')
    .insert({
      user_id: userId,
      question_id: questionId,
      selected_option: selectedOption,
      is_correct: isCorrect,
      xp_awarded: xpAwarded,
    });

  if (attemptError) {
    throw new Error('Failed to record attempt');
  }

  return {
    is_correct: isCorrect,
    xp_awarded: xpAwarded,
    new_xp: newXp,
    new_level: newLevel,
    new_streak: newStreak,
    streak_increased: streakIncreased,
    leveled_up: newLevel > user.level,
  };
};