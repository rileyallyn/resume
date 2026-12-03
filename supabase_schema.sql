-- SQL for Supabase Dashboard (SQL Editor)

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Table: resumes
CREATE TABLE resumes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL, -- Branch name: "Main", "Google"
    slug TEXT UNIQUE NOT NULL, -- URL slug: "main", "google"
    is_base BOOLEAN DEFAULT FALSE,
    
    -- Heading Data
    full_name TEXT DEFAULT 'Riley Smith',
    location TEXT DEFAULT 'Yucaipa, CA | College Place, WA',
    website_url TEXT DEFAULT 'https://allyn.dev',
    email TEXT DEFAULT 'riley@rileysmith.me',
    summary TEXT, -- Motivation summary
    theme TEXT NOT NULL DEFAULT 'classic', -- Rendering theme key (see src/lib/themes)

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: resume_sections
CREATE TABLE resume_sections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id UUID REFERENCES resumes(id) ON DELETE CASCADE,
    title TEXT NOT NULL, -- "Skills", "Education", "Experience"
    display_order INTEGER NOT NULL,
    is_hidden BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: resume_items
CREATE TABLE resume_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id UUID REFERENCES resume_sections(id) ON DELETE CASCADE,
    title TEXT, -- Job Title, Degree, or Skill Category
    subtitle TEXT, -- Company or University
    date_range TEXT, -- "June 2025 - Sept 2025"
    content JSONB, -- Array of strings for bullet points or relevant courses
    display_order INTEGER NOT NULL,
    is_hidden BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE resume_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE resume_items ENABLE ROW LEVEL SECURITY;

-- Public read access
CREATE POLICY "Public read resumes" ON resumes FOR SELECT USING (true);
CREATE POLICY "Public read sections" ON resume_sections FOR SELECT USING (true);
CREATE POLICY "Public read items" ON resume_items FOR SELECT USING (true);

-- Authenticated (Admin) write access
CREATE POLICY "Admin write resumes" ON resumes FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin write sections" ON resume_sections FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin write items" ON resume_items FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Migration for existing databases: add the theme column if it doesn't exist.
ALTER TABLE resumes ADD COLUMN IF NOT EXISTS theme TEXT NOT NULL DEFAULT 'classic';

-- ============================================================================
-- Autofill Profile & Extension API Tokens (Strictly private, NO public read)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_autofill_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.autofill_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    default_resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,

    first_name TEXT NOT NULL DEFAULT '',
    last_name TEXT NOT NULL DEFAULT '',
    preferred_name TEXT NOT NULL DEFAULT '',
    pronouns TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    address_line1 TEXT NOT NULL DEFAULT '',
    address_line2 TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT '',
    postal_code TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL DEFAULT 'United States',

    linkedin_url TEXT NOT NULL DEFAULT '',
    github_url TEXT NOT NULL DEFAULT '',
    website_url TEXT NOT NULL DEFAULT '',
    portfolio_url TEXT NOT NULL DEFAULT '',
    other_url TEXT NOT NULL DEFAULT '',

    work_authorized BOOLEAN,
    requires_sponsorship BOOLEAN,
    visa_status TEXT NOT NULL DEFAULT '',
    willing_to_relocate BOOLEAN,
    work_preference TEXT NOT NULL DEFAULT '',
    earliest_start_date TEXT NOT NULL DEFAULT '',
    salary_expectation TEXT NOT NULL DEFAULT '',
    how_did_you_hear TEXT NOT NULL DEFAULT '',

    eeo_gender TEXT NOT NULL DEFAULT '',
    eeo_race_ethnicity TEXT NOT NULL DEFAULT '',
    eeo_veteran_status TEXT NOT NULL DEFAULT '',
    eeo_disability_status TEXT NOT NULL DEFAULT '',

    education_entries JSONB NOT NULL DEFAULT '[]'::jsonb,
    experience_entries JSONB NOT NULL DEFAULT '[]'::jsonb,
    custom_fields JSONB NOT NULL DEFAULT '[]'::jsonb,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_autofill_profiles_updated_at ON public.autofill_profiles;
CREATE TRIGGER trg_autofill_profiles_updated_at
    BEFORE UPDATE ON public.autofill_profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.set_autofill_updated_at();

CREATE TABLE IF NOT EXISTS public.autofill_api_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    token_prefix TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    last_used_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_autofill_api_tokens_user_id ON public.autofill_api_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_autofill_api_tokens_hash_active ON public.autofill_api_tokens(token_hash) WHERE revoked_at IS NULL;

ALTER TABLE public.autofill_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.autofill_api_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own autofill profile" ON public.autofill_profiles;
CREATE POLICY "Users manage own autofill profile"
    ON public.autofill_profiles
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own autofill tokens" ON public.autofill_api_tokens;
CREATE POLICY "Users manage own autofill tokens"
    ON public.autofill_api_tokens
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);
