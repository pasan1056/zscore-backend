import bcrypt from 'bcrypt';
import { getSupabase } from '../../utils/supabase';
import { generateToken, JWTPayload } from '../../utils/jwt';
import { ConflictError, AuthenticationError, NotFoundError } from '../../utils/errors';
import type { SignupInput, LoginInput } from './schema';

const SALT_ROUNDS = 12;

export const authService = {
  signup: async (input: SignupInput) => {
    const supabase = getSupabase();
    
    // Check if email exists
    const { data: existing, error: checkError } = await supabase
      .from('users')
      .select('id')
      .eq('email', input.email)
      .maybeSingle();

    if (checkError) {
      console.error('Error checking existing user:', checkError);
      throw new Error(`Database error checking user: ${checkError.message}`);
    }

    if (existing) {
      throw new ConflictError('Email already registered');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

    // Create user - NOTE: We're using the service role key so RLS should be bypassed
    // But if RLS is enabled on users table, we need to handle that
    const { data: user, error: createError } = await supabase
      .from('users')
      .insert({
        email: input.email,
        password_hash: passwordHash,
        grade: input.grade,
        role: 'student',
        xp: 0,
        level: 1,
        streak: 0,
      })
      .select('id, email, grade, role, xp, level, streak')
      .single();

    if (createError) {
      console.error('Supabase insert error:', createError);
      throw new Error(`Failed to create user: ${createError.message} (Code: ${createError.code})`);
    }

    if (!user) {
      throw new Error('User creation returned no data - possible RLS policy blocking insert');
    }

    // Generate token
    const payload: JWTPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      grade: user.grade,
    };

    const token = generateToken(payload);

    return {
      user: {
        id: user.id,
        email: user.email,
        grade: user.grade,
        role: user.role,
        xp: user.xp,
        level: user.level,
        streak: user.streak,
      },
      token,
    };
  },

  login: async (input: LoginInput) => {
    const supabase = getSupabase();

    // Find user
    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, password_hash, grade, role, xp, level, streak')
      .eq('email', input.email)
      .single();

    if (error || !user) {
      throw new AuthenticationError('Invalid credentials');
    }

    // Verify password
    const isValid = await bcrypt.compare(input.password, user.password_hash);
    if (!isValid) {
      throw new AuthenticationError('Invalid credentials');
    }

    // Generate token
    const payload: JWTPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      grade: user.grade,
    };

    const token = generateToken(payload);

    return {
      user: {
        id: user.id,
        email: user.email,
        grade: user.grade,
        role: user.role,
        xp: user.xp,
        level: user.level,
        streak: user.streak,
      },
      token,
    };
  },

  getMe: async (userId: string) => {
    const supabase = getSupabase();

    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, grade, role, xp, level, streak, last_practice_date, created_at')
      .eq('id', userId)
      .single();

    if (error || !user) {
      throw new NotFoundError('User');
    }

    return { user };
  },
};