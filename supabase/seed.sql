-- Seed data for ZScore platform

-- Insert Subjects for Grade 12
INSERT INTO subjects (name, grade) VALUES
('Physics', '12'),
('Chemistry', '12'),
('Biology', '12'),
('Combined Mathematics', '12'),
('ICT', '12'),
('Economics', '12'),
('Business Studies', '12'),
('Accounting', '12');

-- Insert Subjects for Grade 13
INSERT INTO subjects (name, grade) VALUES
('Physics', '13'),
('Chemistry', '13'),
('Biology', '13'),
('Combined Mathematics', '13'),
('ICT', '13'),
('Economics', '13'),
('Business Studies', '13'),
('Accounting', '13');

-- Insert Admin User (password: admin123)
-- Note: In production, use proper bcrypt hash
INSERT INTO users (email, password_hash, grade, role) VALUES
('admin@zscore.lk', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4.VTtYA.qGZvKG6G', '13', 'admin');

-- Insert Sample Student (password: student123)
INSERT INTO users (email, password_hash, grade, role) VALUES
('student@zscore.lk', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4.VTtYA.qGZvKG6G', '12', 'student');

-- Note: Questions require image uploads via admin API
-- Sample questions will be created through the application