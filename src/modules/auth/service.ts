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

    // Create user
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

    // Find user - explicitly select role to ensure we get fresh data
    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, password_hash, grade, role, xp, level, streak')
      .eq('email', input.email)
      .single();

    if (error || !user) {
      console.error('Login error - user not found or DB error:', error);
      throw new AuthenticationError('Invalid credentials');
    }

    // Debug log to see what role is fetched
    console.log('User fetched from DB:', {
      id: user.id,
      email: user.email,
      role: user.role,
      grade: user.grade,
    });

    // Verify password
    const isValid = await bcrypt.compare(input.password, user.password_hash);
    if (!isValid) {
      throw new AuthenticationError('Invalid credentials');
    }

    // Generate token with role from database
    const payload: JWTPayload = {
      userId: user.id,
      email: user.email,
      role: user.role, // This should be 'admin' if DB was updated correctly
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