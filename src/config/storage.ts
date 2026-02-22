import { getSupabase } from '../utils/supabase';
import { env } from './env';
import { ValidationError } from '../utils/errors';

const MAX_FILE_SIZE = env.MAX_FILE_SIZE; // 5MB
const ALLOWED_MIME_TYPES = env.ALLOWED_MIME_TYPES.split(',');

export interface UploadResult {
  path: string;
  url: string;
}

export const storage = {
  uploadQuestionImage: async (
    file: Express.Multer.File,
    questionId: string
  ): Promise<UploadResult> => {
    // Validate file
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new ValidationError(
        `Invalid file type. Allowed: ${ALLOWED_MIME_TYPES.join(', ')}`
      );
    }
    
    if (file.size > MAX_FILE_SIZE) {
      throw new ValidationError(
        `File too large. Max size: ${MAX_FILE_SIZE / 1024 / 1024}MB`
      );
    }

    const supabase = getSupabase();
    const timestamp = Date.now();
    const extension = file.mimetype === 'image/png' ? 'png' : 'jpg';
    const path = `questions/${questionId}/${timestamp}.${extension}`;

    const { error } = await supabase.storage
      .from(env.STORAGE_BUCKET)
      .upload(path, file.buffer, {
        contentType: file.mimetype,
        upsert: true,
      });

    if (error) {
      throw new Error(`Upload failed: ${error.message}`);
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from(env.STORAGE_BUCKET)
      .getPublicUrl(path);

    return { path, url: publicUrl };
  },

  deleteQuestionImage: async (path: string): Promise<void> => {
    const supabase = getSupabase();
    const { error } = await supabase.storage
      .from(env.STORAGE_BUCKET)
      .remove([path]);
    
    if (error) {
      console.error('Failed to delete image:', error);
      // Don't throw - allow question deletion to proceed
    }
  },

  updateQuestionImage: async (
    oldPath: string | null,
    file: Express.Multer.File,
    questionId: string
  ): Promise<UploadResult> => {
    // Delete old image if exists
    if (oldPath) {
      await storage.deleteQuestionImage(oldPath);
    }
    return storage.uploadQuestionImage(file, questionId);
  },
};