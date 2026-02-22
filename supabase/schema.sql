-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing tables if they exist (for clean setup)
DROP TABLE IF EXISTS attempts CASCADE;
DROP TABLE IF EXISTS questions CASCADE;
DROP TABLE IF EXISTS subjects CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS leaderboard CASCADE;

-- Drop existing types
DROP TYPE IF EXISTS user_role CASCADE;
DROP TYPE IF EXISTS difficulty_level CASCADE;
DROP TYPE IF EXISTS grade_level CASCADE;

-- Create ENUMs
CREATE TYPE user_role AS ENUM ('student', 'admin');
CREATE TYPE difficulty_level AS ENUM ('easy', 'medium', 'hard');
CREATE TYPE grade_level AS ENUM ('12', '13');

-- Users Table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    grade grade_level NOT NULL,
    xp INTEGER DEFAULT 0 CHECK (xp >= 0),
    level INTEGER DEFAULT 1 CHECK (level >= 1),
    streak INTEGER DEFAULT 0 CHECK (streak >= 0),
    last_practice_date DATE,
    role user_role DEFAULT 'student',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Subjects Table
CREATE TABLE subjects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    grade grade_level NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(name, grade)
);

-- Questions Table (Image-based MCQ)
CREATE TABLE questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    grade grade_level NOT NULL,
    difficulty difficulty_level NOT NULL,
    image_url TEXT NOT NULL,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    correct_option CHAR(1) NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
    xp_reward INTEGER NOT NULL CHECK (xp_reward > 0),
    created_by UUID REFERENCES users(id),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for Questions
CREATE INDEX idx_questions_subject ON questions(subject_id);
CREATE INDEX idx_questions_grade ON questions(grade);
CREATE INDEX idx_questions_difficulty ON questions(difficulty);
CREATE INDEX idx_questions_active ON questions(is_active);
CREATE INDEX idx_questions_composite ON questions(grade, subject_id, difficulty, is_active);

-- Attempts Table
CREATE TABLE attempts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    selected_option CHAR(1) NOT NULL CHECK (selected_option IN ('A', 'B', 'C', 'D')),
    is_correct BOOLEAN NOT NULL,
    xp_awarded INTEGER DEFAULT 0 CHECK (xp_awarded >= 0),
    attempted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for Attempts
CREATE INDEX idx_attempts_user ON attempts(user_id);
CREATE INDEX idx_attempts_question ON attempts(question_id);
CREATE INDEX idx_attempts_user_time ON attempts(user_id, attempted_at);
CREATE INDEX idx_attempts_correct ON attempts(user_id, is_correct);

-- Leaderboard Materialized View
CREATE MATERIALIZED VIEW leaderboard AS
WITH user_stats AS (
    SELECT 
        u.id as user_id,
        u.xp,
        u.streak,
        u.grade,
        COUNT(a.id) as total_attempts,
        COUNT(CASE WHEN a.is_correct THEN 1 END) as correct_attempts,
        CASE 
            WHEN COUNT(a.id) > 0 
            THEN (COUNT(CASE WHEN a.is_correct THEN 1 END)::FLOAT / COUNT(a.id)::FLOAT) * 100
            ELSE 0
        END as accuracy_percentage
    FROM users u
    LEFT JOIN attempts a ON u.id = a.user_id
    WHERE u.role = 'student'
    GROUP BY u.id, u.xp, u.streak, u.grade
),
ranked_users AS (
    SELECT 
        user_id,
        xp,
        streak,
        grade,
        total_attempts,
        correct_attempts,
        accuracy_percentage,
        -- Rank Score Formula: xp + (streak * 5) + (accuracy_percentage * 50)
        (xp + (streak * 5) + (accuracy_percentage * 50)) as rank_score,
        RANK() OVER (ORDER BY (xp + (streak * 5) + (accuracy_percentage * 50)) DESC) as global_rank,
        RANK() OVER (PARTITION BY grade ORDER BY (xp + (streak * 5) + (accuracy_percentage * 50)) DESC) as grade_rank
    FROM user_stats
)
SELECT 
    user_id,
    xp,
    streak,
    grade,
    total_attempts,
    correct_attempts,
    accuracy_percentage,
    rank_score,
    global_rank,
    grade_rank
FROM ranked_users;

-- Unique index for concurrent refresh
CREATE UNIQUE INDEX idx_leaderboard_user ON leaderboard(user_id);
CREATE INDEX idx_leaderboard_global ON leaderboard(global_rank);
CREATE INDEX idx_leaderboard_grade ON leaderboard(grade, grade_rank);

-- Function to refresh leaderboard
CREATE OR REPLACE FUNCTION refresh_leaderboard()
RETURNS void AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard;
END;
$$ LANGUAGE plpgsql;

-- Trigger function to update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_questions_updated_at
    BEFORE UPDATE ON questions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) Policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attempts ENABLE ROW LEVEL SECURITY;

-- Users can read their own data
CREATE POLICY users_select_own ON users
    FOR SELECT
    USING (auth.uid()::text = id::text OR 
           EXISTS (SELECT 1 FROM users WHERE id = auth.uid()::uuid AND role = 'admin'));

-- Users can update their own data (limited fields)
CREATE POLICY users_update_own ON users
    FOR UPDATE
    USING (auth.uid()::text = id::text);

-- Questions are readable by all authenticated users if active
CREATE POLICY questions_select_active ON questions
    FOR SELECT
    USING (is_active = true OR 
           EXISTS (SELECT 1 FROM users WHERE id = auth.uid()::uuid AND role = 'admin'));

-- Only admins can modify questions
CREATE POLICY questions_admin_all ON questions
    FOR ALL
    USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid()::uuid AND role = 'admin'));

-- Users can read their own attempts
CREATE POLICY attempts_select_own ON attempts
    FOR SELECT
    USING (user_id = auth.uid()::uuid);

-- Users can insert their own attempts
CREATE POLICY attempts_insert_own ON attempts
    FOR INSERT
    WITH CHECK (user_id = auth.uid()::uuid);

-- Comments for documentation
COMMENT ON TABLE users IS 'Student and admin user accounts with gamification stats';
COMMENT ON TABLE subjects IS 'AL subjects organized by grade level';
COMMENT ON TABLE questions IS 'Image-based MCQ questions with text options';
COMMENT ON TABLE attempts IS 'Student answer attempts with XP tracking';
COMMENT ON MATERIALIZED VIEW leaderboard IS 'Computed rankings with global and grade-specific ranks';