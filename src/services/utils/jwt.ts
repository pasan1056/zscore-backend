import jwt, { SignOptions, JwtPayload } from 'jsonwebtoken';
import { env } from '../../config/env';
import { AuthenticationError } from './errors';

export interface JWTPayload {
  userId: string;
  email: string;
  role: 'student' | 'admin';
  grade: '12' | '13';
}

export const generateToken = (payload: JWTPayload): string => {
  const signOptions: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    issuer: 'zscore-backend',
    audience: 'zscore-client',
  };
  
  return jwt.sign(payload, env.JWT_SECRET, signOptions);
};

export const verifyToken = (token: string): JWTPayload => {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      issuer: 'zscore-backend',
      audience: 'zscore-client',
    }) as unknown as JWTPayload;
    
    return decoded;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new AuthenticationError('Token expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new AuthenticationError('Invalid token');
    }
    throw new AuthenticationError('Token verification failed');
  }
};

export const extractTokenFromHeader = (authHeader: string | undefined): string => {
  if (!authHeader) {
    throw new AuthenticationError('Authorization header missing');
  }
  
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    throw new AuthenticationError('Invalid authorization format. Use: Bearer <token>');
  }
  
  return parts[1];
};