import { Request, Response, NextFunction } from 'express';
import { verifyToken, extractTokenFromHeader, JWTPayload } from '../utils/jwt';
import { AuthenticationError, AuthorizationError } from '../utils/errors';
import { getSupabase } from '../utils/supabase';

// Extend Express Request
declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload & { id: string };
    }
  }
}

export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractTokenFromHeader(req.headers.authorization);
    const payload = verifyToken(token);
    
    // ALWAYS verify role from database (security critical)
    const supabase = getSupabase();
    const { data: user, error } = await supabase
      .from('users')
      .select('id, role, grade')
      .eq('id', payload.userId)
      .single();

    if (error || !user) {
      throw new AuthenticationError('User not found');
    }

    // Verify token data matches database
    if (user.role !== payload.role) {
      throw new AuthenticationError('Role mismatch. Please login again.');
    }

    req.user = {
      ...payload,
      id: user.id,
    };

    next();
  } catch (error) {
    next(error);
  }
};

export const requireAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AuthenticationError();
    }

    // Double-check admin status from database
    const supabase = getSupabase();
    const { data: user, error } = await supabase
      .from('users')
      .select('role')
      .eq('id', req.user.userId)
      .single();

    if (error || !user || user.role !== 'admin') {
      throw new AuthorizationError('Admin access required');
    }

    next();
  } catch (error) {
    next(error);
  }
};