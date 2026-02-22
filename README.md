# 🎯 ZScore Backend

Production-ready gamified learning platform backend for Sri Lankan Advanced Level (AL) students.

## 🏗️ Architecture

- **Clean Architecture**: Separated concerns with modules, services, and controllers
- **Custom JWT Auth**: Stateless authentication with database role verification
- **Supabase**: PostgreSQL + Storage for scalability
- **TypeScript**: Strict type safety throughout

## 📋 Prerequisites

- Node.js 18+
- Supabase account (free tier works)
- curl (for testing)

## 🚀 Setup Instructions

### 1. Supabase Setup

1. Create new project at [supabase.com](https://supabase.com)
2. Go to SQL Editor → New query
3. Copy contents of `supabase/schema.sql` and run
4. Run `supabase/seed.sql` for initial data
5. Create storage bucket:
   - Go to Storage → New bucket
   - Name: `question-images`
   - Public: ✅ Enabled
   - File size limit: 5MB
   - Allowed MIME types: `image/png`, `image/jpeg`

### 2. Environment Variables

```bash
cp .env.example .env