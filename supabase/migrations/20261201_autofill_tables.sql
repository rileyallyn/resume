-- Autofill profile & extension API token tables (strictly private, RLS-protected)

-- Reusable updated_at trigger function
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

-- Table: autofill_profiles
CREATE TABLE IF NOT EXISTS public.autofill_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    default_resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,

    -- Identity & Contact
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

    -- Links
    linkedin_url TEXT NOT NULL DEFAULT '',
    github_url TEXT NOT NULL DEFAULT '',
    website_url TEXT NOT NULL DEFAULT '',
    portfolio_url TEXT NOT NULL DEFAULT '',
    other_url TEXT NOT NULL DEFAULT '',

    -- Work Authorization & Preferences
    work_authorized BOOLEAN,
    requires_sponsorship BOOLEAN,
    visa_status TEXT NOT NULL DEFAULT '',
    willing_to_relocate BOOLEAN,
    work_preference TEXT NOT NULL DEFAULT '',
    earliest_start_date TEXT NOT NULL DEFAULT '',
    salary_expectation TEXT NOT NULL DEFAULT '',
    how_did_you_hear TEXT NOT NULL DEFAULT '',

    -- Voluntary Self-ID / EEO (optional)
    eeo_gender TEXT NOT NULL DEFAULT '',
    eeo_race_ethnicity TEXT NOT NULL DEFAULT '',
    eeo_veteran_status TEXT NOT NULL DEFAULT '',
    eeo_disability_status TEXT NOT NULL DEFAULT '',

    -- Structured ATS arrays & custom Q&A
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

-- Table: autofill_api_tokens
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

-- Enable RLS (NO public/anon read policies)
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
