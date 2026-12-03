import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createDefaultProfile,
  type AutofillProfile,
  type CustomFieldEntry,
  type CustomFieldType,
  type EducationEntry,
  type ExperienceEntry,
  type ResumeBranchSummary,
  type ResumeFullData
} from "./types";

function sortResumeTree(resume: ResumeFullData): ResumeFullData {
  const sections = [...(resume.sections ?? [])].sort((a, b) => a.display_order - b.display_order);
  for (const section of sections) {
    section.items = [...(section.items ?? [])].sort((a, b) => a.display_order - b.display_order);
  }
  return { ...resume, sections };
}

export async function fetchResumesList(supabase: SupabaseClient): Promise<ResumeBranchSummary[]> {
  const { data } = await supabase
    .from("resumes")
    .select("id, name, slug, is_base")
    .order("is_base", { ascending: false })
    .order("name", { ascending: true });

  return (data ?? []) as ResumeBranchSummary[];
}

export async function fetchResumeFull(
  supabase: SupabaseClient,
  selector: { id?: string | null; slug?: string | null }
): Promise<ResumeFullData | null> {
  const baseSelect = `
    id, name, slug, is_base, full_name, location, website_url, email, summary, theme,
    sections:resume_sections(
      id, resume_id, title, display_order, is_hidden,
      items:resume_items(
        id, section_id, title, subtitle, date_range, content, display_order, is_hidden
      )
    )
  `;

  if (selector.id) {
    const { data } = await supabase.from("resumes").select(baseSelect).eq("id", selector.id).maybeSingle();
    if (data) return sortResumeTree(data as unknown as ResumeFullData);
  }

  if (selector.slug) {
    const { data } = await supabase.from("resumes").select(baseSelect).eq("slug", selector.slug).maybeSingle();
    if (data) return sortResumeTree(data as unknown as ResumeFullData);
  }

  const { data: baseData } = await supabase.from("resumes").select(baseSelect).eq("is_base", true).maybeSingle();
  if (baseData) return sortResumeTree(baseData as unknown as ResumeFullData);

  const { data: firstData } = await supabase.from("resumes").select(baseSelect).limit(1).maybeSingle();
  return firstData ? sortResumeTree(firstData as unknown as ResumeFullData) : null;
}

export async function fetchUserProfile(
  supabase: SupabaseClient,
  userId: string
): Promise<{ profile: AutofillProfile; persisted: boolean }> {
  const { data } = await supabase.from("autofill_profiles").select("*").eq("user_id", userId).maybeSingle();

  if (data) {
    return {
      profile: {
        ...(data as AutofillProfile),
        education_entries: Array.isArray(data.education_entries) ? data.education_entries : [],
        experience_entries: Array.isArray(data.experience_entries) ? data.experience_entries : [],
        custom_fields: Array.isArray(data.custom_fields) ? data.custom_fields : []
      },
      persisted: true
    };
  }

  const baseResume = await fetchResumeFull(supabase, {});
  return {
    profile: createDefaultProfile(userId, baseResume),
    persisted: false
  };
}

function asText(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function asNullableBool(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (value === null || value === undefined || value === "") return null;
  if (value === "true") return true;
  if (value === "false") return false;
  return null;
}

function sanitizeEducationEntries(raw: unknown): EducationEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === "object")
    .map((entry) => ({
      id: asText(entry.id) || crypto.randomUUID(),
      school: asText(entry.school),
      degree: asText(entry.degree),
      field_of_study: asText(entry.field_of_study),
      gpa: asText(entry.gpa),
      start_month: asText(entry.start_month),
      start_year: asText(entry.start_year),
      end_month: asText(entry.end_month),
      end_year: asText(entry.end_year),
      is_current: Boolean(entry.is_current),
      location: asText(entry.location),
      coursework: asText(entry.coursework)
    }));
}

function sanitizeExperienceEntries(raw: unknown): ExperienceEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === "object")
    .map((entry) => ({
      id: asText(entry.id) || crypto.randomUUID(),
      company: asText(entry.company),
      title: asText(entry.title),
      location: asText(entry.location),
      start_month: asText(entry.start_month),
      start_year: asText(entry.start_year),
      end_month: asText(entry.end_month),
      end_year: asText(entry.end_year),
      is_current: Boolean(entry.is_current),
      summary: typeof entry.summary === "string" ? entry.summary.trim() : ""
    }));
}

const VALID_FIELD_TYPES = new Set<CustomFieldType>(["text", "textarea", "select", "boolean"]);

export function sanitizeCustomFields(raw: unknown): CustomFieldEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === "object")
    .map((entry) => {
      const aliases = Array.isArray(entry.aliases)
        ? entry.aliases.map((a) => (typeof a === "string" ? a.trim() : "")).filter(Boolean)
        : [];
      const fieldType = asText(entry.field_type) as CustomFieldType;
      return {
        id: asText(entry.id) || crypto.randomUUID(),
        label: asText(entry.label),
        aliases,
        answer: typeof entry.answer === "string" ? entry.answer.trim() : "",
        field_type: VALID_FIELD_TYPES.has(fieldType) ? fieldType : "text"
      };
    })
    .filter((entry) => entry.label.length > 0);
}

export function sanitizeProfileUpsert(body: Record<string, unknown>, userId: string): Omit<AutofillProfile, "id" | "created_at" | "updated_at"> {
  return {
    user_id: userId,
    default_resume_id: typeof body.default_resume_id === "string" && body.default_resume_id ? body.default_resume_id : null,

    first_name: asText(body.first_name),
    last_name: asText(body.last_name),
    preferred_name: asText(body.preferred_name),
    pronouns: asText(body.pronouns),
    email: asText(body.email),
    phone: asText(body.phone),
    address_line1: asText(body.address_line1),
    address_line2: asText(body.address_line2),
    city: asText(body.city),
    state: asText(body.state),
    postal_code: asText(body.postal_code),
    country: asText(body.country, "United States"),

    linkedin_url: asText(body.linkedin_url),
    github_url: asText(body.github_url),
    website_url: asText(body.website_url),
    portfolio_url: asText(body.portfolio_url),
    other_url: asText(body.other_url),

    work_authorized: asNullableBool(body.work_authorized),
    requires_sponsorship: asNullableBool(body.requires_sponsorship),
    visa_status: asText(body.visa_status),
    willing_to_relocate: asNullableBool(body.willing_to_relocate),
    work_preference: asText(body.work_preference),
    earliest_start_date: asText(body.earliest_start_date),
    salary_expectation: asText(body.salary_expectation),
    how_did_you_hear: asText(body.how_did_you_hear),

    eeo_gender: asText(body.eeo_gender),
    eeo_race_ethnicity: asText(body.eeo_race_ethnicity),
    eeo_veteran_status: asText(body.eeo_veteran_status),
    eeo_disability_status: asText(body.eeo_disability_status),

    education_entries: sanitizeEducationEntries(body.education_entries),
    experience_entries: sanitizeExperienceEntries(body.experience_entries),
    custom_fields: sanitizeCustomFields(body.custom_fields)
  };
}

export function mergeCustomFields(existing: CustomFieldEntry[], incoming: CustomFieldEntry[]): CustomFieldEntry[] {
  const merged = [...existing];

  for (const next of incoming) {
    const normalizedLabel = next.label.trim().toLowerCase();
    const idx = merged.findIndex(
      (item) => item.id === next.id || item.label.trim().toLowerCase() === normalizedLabel
    );

    if (idx !== -1) {
      const current = merged[idx];
      const combinedAliases = Array.from(new Set([...current.aliases, ...next.aliases]));
      merged[idx] = {
        ...current,
        label: next.label,
        aliases: combinedAliases,
        answer: next.answer,
        field_type: next.field_type
      };
    } else {
      merged.push(next);
    }
  }

  return merged;
}
