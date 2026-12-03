<script lang="ts">
  import { untrack } from "svelte";
  import CustomFieldsEditor from "./custom-fields-editor.svelte";
  import StructuredEntriesEditor from "./structured-entries-editor.svelte";
  import TokenManager from "./token-manager.svelte";
  import type { AutofillProfile, AutofillTokenRecord, ResumeBranchSummary } from "./types";

  const {
    initialProfile,
    initialPersisted,
    resumes,
    initialTokens,
    origin
  }: {
    initialProfile: AutofillProfile;
    initialPersisted: boolean;
    resumes: ResumeBranchSummary[];
    initialTokens: AutofillTokenRecord[];
    origin: string;
  } = $props();

  let profile = $state<AutofillProfile>($state.snapshot(initialProfile));
  let isPersisted = $state(untrack(() => initialPersisted));
  let isSaving = $state(false);
  let isSyncing = $state(false);
  let statusBanner = $state<{ type: "success" | "error"; text: string } | null>(null);

  function boolToSelect(val: boolean | null): string {
    if (val === true) return "true";
    if (val === false) return "false";
    return "";
  }

  function selectToBool(val: string): boolean | null {
    if (val === "true") return true;
    if (val === "false") return false;
    return null;
  }

  async function saveProfile() {
    statusBanner = null;
    isSaving = true;
    try {
      const res = await fetch("/api/autofill/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile)
      });
      const data = await res.json();
      if (!res.ok) {
        statusBanner = { type: "error", text: data.error ?? "Failed to save profile" };
        return;
      }
      profile = {
        ...profile,
        ...data.profile
      };
      isPersisted = true;
      statusBanner = { type: "success", text: "Autofill profile saved to Supabase." };
    } catch (err: any) {
      statusBanner = { type: "error", text: err?.message ?? "Network error while saving" };
    } finally {
      isSaving = false;
    }
  }

  async function syncFromResume() {
    statusBanner = null;
    isSyncing = true;
    try {
      const res = await fetch("/api/autofill/sync-from-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeId: profile.default_resume_id })
      });
      const data = await res.json();
      if (!res.ok) {
        statusBanner = { type: "error", text: data.error ?? "Failed to import from resume" };
        return;
      }
      const { extracted, resumeName } = data;
      if (!profile.first_name) profile.first_name = extracted.header.first_name;
      if (!profile.last_name) profile.last_name = extracted.header.last_name;
      if (!profile.email) profile.email = extracted.header.email;
      if (!profile.website_url) profile.website_url = extracted.header.website_url;
      if (!profile.city) profile.city = extracted.header.city;
      if (!profile.state) profile.state = extracted.header.state;
      profile.education_entries = extracted.education_entries;
      profile.experience_entries = extracted.experience_entries;
      statusBanner = {
        type: "success",
        text: `Imported Experience & Education from "${resumeName}". Review and click Save Profile to persist.`
      };
    } catch (err: any) {
      statusBanner = { type: "error", text: err?.message ?? "Network error while syncing" };
    } finally {
      isSyncing = false;
    }
  }
</script>

<div class="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
  <!-- Sticky Top Toolbar -->
  <div
    class="sticky top-14 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/90 bg-white/90 px-4 py-3 shadow-md shadow-zinc-950/5 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/90"
  >
    <div class="flex flex-wrap items-center gap-3">
      <div>
        <label
          for="default-resume-select"
          class="block text-[10px] font-semibold tracking-wider text-zinc-400 uppercase"
        >
          Default Resume Branch
        </label>
        <select
          id="default-resume-select"
          value={profile.default_resume_id ?? ""}
          onchange={(e) => {
            const val = (e.currentTarget as HTMLSelectElement).value;
            profile.default_resume_id = val || null;
          }}
          class="mt-0.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        >
          <option value="">Base Resume (auto)</option>
          {#each resumes as r (r.id)}
            <option value={r.id}>{r.name} (/{r.slug})</option>
          {/each}
        </select>
      </div>

      <button
        type="button"
        disabled={isSyncing}
        onclick={syncFromResume}
        class="mt-3.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 shadow-sm transition hover:border-violet-300 hover:bg-violet-50/60 hover:text-violet-800 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-violet-600 dark:hover:bg-violet-950/40"
      >
        {isSyncing ? "Importing…" : "Import from Resume"}
      </button>
    </div>

    <div class="flex items-center gap-3">
      {#if !isPersisted}
        <span
          class="rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
        >
          Unsaved defaults
        </span>
      {/if}
      <button
        type="button"
        disabled={isSaving}
        onclick={saveProfile}
        class="rounded-xl bg-linear-to-b from-zinc-900 to-zinc-950 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-zinc-900/20 transition hover:from-zinc-800 hover:to-zinc-900 focus-visible:ring-2 focus-visible:ring-violet-500/50 focus-visible:outline-none disabled:opacity-50 dark:from-zinc-100 dark:to-zinc-200 dark:text-zinc-900 dark:hover:from-white dark:hover:to-zinc-100"
      >
        {isSaving ? "Saving…" : "Save Profile"}
      </button>
    </div>
  </div>

  {#if statusBanner}
    <div
      role="status"
      class="rounded-xl border px-4 py-3 text-xs font-medium {statusBanner.type === 'success'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200'
        : 'border-red-200 bg-red-50 text-red-900 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-200'}"
    >
      {statusBanner.text}
    </div>
  {/if}

  <!-- Extension Auth Tokens -->
  <TokenManager {initialTokens} {origin} />

  <!-- Identity & Contact -->
  <section
    class="rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-sm ring-1 ring-zinc-950/5 dark:border-zinc-800 dark:bg-zinc-900/75 dark:ring-white/10"
  >
    <h2 class="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Personal & Contact Info</h2>
    <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div>
        <label for="af-first-name" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase"
          >First Name</label
        >
        <input
          id="af-first-name"
          bind:value={profile.first_name}
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-last-name" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">Last Name</label>
        <input
          id="af-last-name"
          bind:value={profile.last_name}
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-pref-name" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase"
          >Preferred Name</label
        >
        <input
          id="af-pref-name"
          bind:value={profile.preferred_name}
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-pronouns" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">Pronouns</label>
        <input
          id="af-pronouns"
          bind:value={profile.pronouns}
          placeholder="he/him, she/her, they/them"
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-email" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">Email</label>
        <input
          id="af-email"
          type="email"
          bind:value={profile.email}
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-phone" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">Phone</label>
        <input
          id="af-phone"
          type="tel"
          bind:value={profile.phone}
          placeholder="+1 (555) 123-4567"
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div class="sm:col-span-2">
        <label for="af-addr1" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">Address Line 1</label
        >
        <input
          id="af-addr1"
          bind:value={profile.address_line1}
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-addr2" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">Address Line 2</label
        >
        <input
          id="af-addr2"
          bind:value={profile.address_line2}
          placeholder="Apt, Suite, Unit"
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-city" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">City</label>
        <input
          id="af-city"
          bind:value={profile.city}
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-state" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase"
          >State / Province</label
        >
        <input
          id="af-state"
          bind:value={profile.state}
          placeholder="CA"
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-zip" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase"
          >Postal / ZIP Code</label
        >
        <input
          id="af-zip"
          bind:value={profile.postal_code}
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-country" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">Country</label>
        <input
          id="af-country"
          bind:value={profile.country}
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
    </div>
  </section>

  <!-- Links -->
  <section
    class="rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-sm ring-1 ring-zinc-950/5 dark:border-zinc-800 dark:bg-zinc-900/75 dark:ring-white/10"
  >
    <h2 class="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Links & Online Profiles</h2>
    <div class="mt-4 grid gap-4 sm:grid-cols-2">
      <div>
        <label for="af-linkedin" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase"
          >LinkedIn URL</label
        >
        <input
          id="af-linkedin"
          type="url"
          bind:value={profile.linkedin_url}
          placeholder="https://linkedin.com/in/..."
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-github" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">GitHub URL</label>
        <input
          id="af-github"
          type="url"
          bind:value={profile.github_url}
          placeholder="https://github.com/..."
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-website" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase"
          >Personal Website</label
        >
        <input
          id="af-website"
          type="url"
          bind:value={profile.website_url}
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-portfolio" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase"
          >Portfolio / Other URL</label
        >
        <input
          id="af-portfolio"
          type="url"
          bind:value={profile.portfolio_url}
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
    </div>
  </section>

  <!-- Work Authorization & Preferences -->
  <section
    class="rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-sm ring-1 ring-zinc-950/5 dark:border-zinc-800 dark:bg-zinc-900/75 dark:ring-white/10"
  >
    <h2 class="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Work Authorization & Preferences</h2>
    <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div>
        <label for="af-work-auth" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
          Authorized to work?
        </label>
        <select
          id="af-work-auth"
          value={boolToSelect(profile.work_authorized)}
          onchange={(e) => (profile.work_authorized = selectToBool((e.currentTarget as HTMLSelectElement).value))}
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        >
          <option value="">Not specified</option>
          <option value="true">Yes</option>
          <option value="false">No</option>
        </select>
      </div>
      <div>
        <label for="af-sponsorship" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
          Require visa sponsorship?
        </label>
        <select
          id="af-sponsorship"
          value={boolToSelect(profile.requires_sponsorship)}
          onchange={(e) => (profile.requires_sponsorship = selectToBool((e.currentTarget as HTMLSelectElement).value))}
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        >
          <option value="">Not specified</option>
          <option value="false">No</option>
          <option value="true">Yes</option>
        </select>
      </div>
      <div>
        <label for="af-relocate" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
          Willing to relocate?
        </label>
        <select
          id="af-relocate"
          value={boolToSelect(profile.willing_to_relocate)}
          onchange={(e) => (profile.willing_to_relocate = selectToBool((e.currentTarget as HTMLSelectElement).value))}
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        >
          <option value="">Not specified</option>
          <option value="true">Yes</option>
          <option value="false">No</option>
        </select>
      </div>
      <div>
        <label for="af-work-pref" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
          Work Arrangement
        </label>
        <select
          id="af-work-pref"
          bind:value={profile.work_preference}
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        >
          <option value="">Not specified</option>
          <option value="Remote">Remote</option>
          <option value="Hybrid">Hybrid</option>
          <option value="On-site">On-site</option>
          <option value="Flexible">Flexible</option>
        </select>
      </div>
      <div>
        <label for="af-start-date" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
          Earliest Start Date
        </label>
        <input
          id="af-start-date"
          bind:value={profile.earliest_start_date}
          placeholder="e.g. June 2026 or 2 weeks"
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-salary" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
          Salary Expectation
        </label>
        <input
          id="af-salary"
          bind:value={profile.salary_expectation}
          placeholder="e.g. Open / Negotiable or 120000"
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div class="sm:col-span-2 lg:col-span-3">
        <label for="af-hear" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
          How did you hear about us? (Default)
        </label>
        <input
          id="af-hear"
          bind:value={profile.how_did_you_hear}
          placeholder="Company Website / LinkedIn / Job Board"
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
    </div>
  </section>

  <!-- EEO / Voluntary Self-Identification -->
  <section
    class="rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-sm ring-1 ring-zinc-950/5 dark:border-zinc-800 dark:bg-zinc-900/75 dark:ring-white/10"
  >
    <h2 class="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
      Voluntary Self-Identification (EEO)
    </h2>
    <p class="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
      Optional. Leave blank to skip EEO fields, or choose your preferred defaults.
    </p>
    <div class="mt-4 grid gap-4 sm:grid-cols-2">
      <div>
        <label for="af-eeo-gender" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">Gender</label>
        <input
          id="af-eeo-gender"
          bind:value={profile.eeo_gender}
          placeholder="e.g. Decline to self-identify, Male, Female, Non-binary"
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-eeo-race" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase"
          >Race / Ethnicity</label
        >
        <input
          id="af-eeo-race"
          bind:value={profile.eeo_race_ethnicity}
          placeholder="e.g. Decline to self-identify, White, Asian, Hispanic or Latino..."
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-eeo-vet" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase"
          >Veteran Status</label
        >
        <input
          id="af-eeo-vet"
          bind:value={profile.eeo_veteran_status}
          placeholder="e.g. I am not a protected veteran"
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
      <div>
        <label for="af-eeo-dis" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase"
          >Disability Status</label
        >
        <input
          id="af-eeo-dis"
          bind:value={profile.eeo_disability_status}
          placeholder="e.g. No, I do not have a disability"
          class="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>
    </div>
  </section>

  <!-- Structured Experience & Education -->
  <StructuredEntriesEditor
    bind:educationEntries={profile.education_entries}
    bind:experienceEntries={profile.experience_entries}
  />

  <!-- Custom Q&A -->
  <CustomFieldsEditor bind:customFields={profile.custom_fields} />
</div>
