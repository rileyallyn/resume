export interface EducationEntry {
  id: string;
  school: string;
  degree: string;
  field_of_study: string;
  gpa: string;
  start_month: string;
  start_year: string;
  end_month: string;
  end_year: string;
  is_current: boolean;
  location: string;
  coursework: string;
}

export interface ExperienceEntry {
  id: string;
  company: string;
  title: string;
  location: string;
  start_month: string;
  start_year: string;
  end_month: string;
  end_year: string;
  is_current: boolean;
  summary: string;
}

export type CustomFieldType = "text" | "textarea" | "select" | "boolean";

export interface CustomFieldEntry {
  id: string;
  label: string;
  aliases: string[];
  answer: string;
  field_type: CustomFieldType;
}

export interface AutofillProfile {
  id?: string;
  user_id: string;
  default_resume_id: string | null;

  first_name: string;
  last_name: string;
  preferred_name: string;
  pronouns: string;
  email: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;

  linkedin_url: string;
  github_url: string;
  website_url: string;
  portfolio_url: string;
  other_url: string;

  work_authorized: boolean | null;
  requires_sponsorship: boolean | null;
  visa_status: string;
  willing_to_relocate: boolean | null;
  work_preference: string;
  earliest_start_date: string;
  salary_expectation: string;
  how_did_you_hear: string;

  eeo_gender: string;
  eeo_race_ethnicity: string;
  eeo_veteran_status: string;
  eeo_disability_status: string;

  education_entries: EducationEntry[];
  experience_entries: ExperienceEntry[];
  custom_fields: CustomFieldEntry[];

  created_at?: string;
  updated_at?: string;
}

export interface ResumeBranchSummary {
  id: string;
  name: string;
  slug: string;
  is_base: boolean;
}

export interface ResumeItemData {
  id: string;
  section_id: string;
  title: string | null;
  subtitle: string | null;
  date_range: string | null;
  content: string[] | null;
  display_order: number;
  is_hidden: boolean;
}

export interface ResumeSectionData {
  id: string;
  resume_id: string;
  title: string;
  display_order: number;
  is_hidden: boolean;
  items: ResumeItemData[];
}

export interface ResumeFullData {
  id: string;
  name: string;
  slug: string;
  is_base: boolean;
  full_name: string | null;
  location: string | null;
  website_url: string | null;
  email: string | null;
  summary: string | null;
  theme: string;
  sections: ResumeSectionData[];
}

export interface AutofillTokenRecord {
  id: string;
  name: string;
  token_prefix: string;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

const MONTH_MAP: Record<string, string> = {
  jan: "01",
  january: "01",
  feb: "02",
  february: "02",
  mar: "03",
  march: "03",
  apr: "04",
  april: "04",
  may: "05",
  jun: "06",
  june: "06",
  jul: "07",
  july: "07",
  aug: "08",
  august: "08",
  sep: "09",
  sept: "09",
  september: "09",
  oct: "10",
  october: "10",
  nov: "11",
  november: "11",
  dec: "12",
  december: "12"
};

function parseSingleDateToken(raw: string): { month: string; year: string; isCurrent: boolean } {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return { month: "", year: "", isCurrent: false };
  if (/^(current|present|now|ongoing)$/.test(cleaned)) {
    return { month: "", year: "", isCurrent: true };
  }

  const yearMatch = cleaned.match(/\b(19\d{2}|20\d{2})\b/);
  const year = yearMatch ? yearMatch[1] : "";

  let month = "";
  const numericMatch = cleaned.match(/\b(0?[1-9]|1[0-2])\s*[/\-]\s*(19\d{2}|20\d{2})\b/);
  if (numericMatch) {
    month = numericMatch[1].padStart(2, "0");
  } else {
    const words = cleaned.replace(/[^a-z\s]/g, " ").split(/\s+/);
    for (const word of words) {
      if (MONTH_MAP[word]) {
        month = MONTH_MAP[word];
        break;
      }
    }
  }

  return { month, year, isCurrent: false };
}

export function parseDateRange(dateRange: string | null | undefined): {
  start_month: string;
  start_year: string;
  end_month: string;
  end_year: string;
  is_current: boolean;
} {
  const raw = (dateRange ?? "").trim();
  if (!raw) {
    return { start_month: "", start_year: "", end_month: "", end_year: "", is_current: false };
  }

  // Handle single-date strings like "Expected Graduation: June 2026"
  if (!/[-–—]/.test(raw)) {
    const parsed = parseSingleDateToken(raw);
    return {
      start_month: "",
      start_year: "",
      end_month: parsed.month,
      end_year: parsed.year,
      is_current: false
    };
  }

  const [startPart, ...rest] = raw.split(/\s*[-–—]\s*/);
  const endPart = rest.join("-");
  const start = parseSingleDateToken(startPart);
  const end = parseSingleDateToken(endPart);

  return {
    start_month: start.month,
    start_year: start.year,
    end_month: end.month,
    end_year: end.year,
    is_current: end.isCurrent
  };
}

export function splitFullName(fullName: string | null | undefined): { first_name: string; last_name: string } {
  const trimmed = (fullName ?? "").trim();
  if (!trimmed) return { first_name: "", last_name: "" };
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return { first_name: parts[0], last_name: "" };
  return {
    first_name: parts[0],
    last_name: parts.slice(1).join(" ")
  };
}

export function parseCityState(location: string | null | undefined): { city: string; state: string } {
  const raw = (location ?? "").split("|")[0]?.trim() ?? "";
  if (!raw) return { city: "", state: "" };
  const parts = raw.split(",").map((p) => p.trim());
  if (parts.length >= 2) {
    return { city: parts[0], state: parts[1] };
  }
  return { city: raw, state: "" };
}

function splitDegreeAndMajor(title: string | null | undefined): { degree: string; field_of_study: string } {
  const raw = (title ?? "").trim();
  if (!raw) return { degree: "", field_of_study: "" };

  const commaIdx = raw.indexOf(",");
  if (commaIdx !== -1) {
    return {
      degree: raw.slice(0, commaIdx).trim(),
      field_of_study: raw.slice(commaIdx + 1).trim()
    };
  }

  const inMatch = raw.match(/^(.*?)\s+\bin\b\s+(.*)$/i);
  if (inMatch) {
    return {
      degree: inMatch[1].trim(),
      field_of_study: inMatch[2].trim()
    };
  }

  return { degree: raw, field_of_study: "" };
}

export function extractAutofillEntriesFromResume(resume: ResumeFullData): {
  header: {
    first_name: string;
    last_name: string;
    email: string;
    website_url: string;
    city: string;
    state: string;
  };
  education_entries: EducationEntry[];
  experience_entries: ExperienceEntry[];
} {
  const name = splitFullName(resume.full_name);
  const loc = parseCityState(resume.location);

  const education_entries: EducationEntry[] = [];
  const experience_entries: ExperienceEntry[] = [];

  for (const section of resume.sections ?? []) {
    if (section.is_hidden) continue;
    const sectionKey = section.title.trim().toLowerCase();

    if (sectionKey === "education") {
      for (const item of section.items ?? []) {
        if (item.is_hidden) continue;
        const dates = parseDateRange(item.date_range);
        const { degree, field_of_study } = splitDegreeAndMajor(item.title);
        education_entries.push({
          id: item.id,
          school: item.subtitle?.trim() ?? "",
          degree,
          field_of_study,
          gpa: "",
          ...dates,
          location: "",
          coursework: Array.isArray(item.content) ? item.content.join(", ") : ""
        });
      }
    } else if (sectionKey === "experience") {
      for (const item of section.items ?? []) {
        if (item.is_hidden) continue;
        const dates = parseDateRange(item.date_range);
        experience_entries.push({
          id: item.id,
          company: item.subtitle?.trim() ?? "",
          title: item.title?.trim() ?? "",
          location: "",
          ...dates,
          summary: Array.isArray(item.content) ? item.content.map((b) => `• ${b}`).join("\n") : ""
        });
      }
    }
  }

  return {
    header: {
      first_name: name.first_name,
      last_name: name.last_name,
      email: resume.email?.trim() ?? "",
      website_url: resume.website_url?.trim() ?? "",
      city: loc.city,
      state: loc.state
    },
    education_entries,
    experience_entries
  };
}

export function createDefaultProfile(userId: string, baseResume?: ResumeFullData | null): AutofillProfile {
  const extracted = baseResume ? extractAutofillEntriesFromResume(baseResume) : null;

  return {
    user_id: userId,
    default_resume_id: baseResume?.id ?? null,
    first_name: extracted?.header.first_name ?? "",
    last_name: extracted?.header.last_name ?? "",
    preferred_name: "",
    pronouns: "",
    email: extracted?.header.email ?? "",
    phone: "",
    address_line1: "",
    address_line2: "",
    city: extracted?.header.city ?? "",
    state: extracted?.header.state ?? "",
    postal_code: "",
    country: "United States",
    linkedin_url: "",
    github_url: "",
    website_url: extracted?.header.website_url ?? "",
    portfolio_url: "",
    other_url: "",
    work_authorized: true,
    requires_sponsorship: false,
    visa_status: "",
    willing_to_relocate: true,
    work_preference: "",
    earliest_start_date: "",
    salary_expectation: "",
    how_did_you_hear: "Company Website",
    eeo_gender: "",
    eeo_race_ethnicity: "",
    eeo_veteran_status: "",
    eeo_disability_status: "",
    education_entries: extracted?.education_entries ?? [],
    experience_entries: extracted?.experience_entries ?? [],
    custom_fields: []
  };
}
