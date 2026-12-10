<script lang="ts">
  import type { EducationEntry, ExperienceEntry } from "./types";

  let { educationEntries = $bindable<EducationEntry[]>([]), experienceEntries = $bindable<ExperienceEntry[]>([]) } =
    $props<{
      educationEntries: EducationEntry[];
      experienceEntries: ExperienceEntry[];
    }>();

  const months = [
    { value: "", label: "Month" },
    { value: "01", label: "01 - Jan" },
    { value: "02", label: "02 - Feb" },
    { value: "03", label: "03 - Mar" },
    { value: "04", label: "04 - Apr" },
    { value: "05", label: "05 - May" },
    { value: "06", label: "06 - Jun" },
    { value: "07", label: "07 - Jul" },
    { value: "08", label: "08 - Aug" },
    { value: "09", label: "09 - Sep" },
    { value: "10", label: "10 - Oct" },
    { value: "11", label: "11 - Nov" },
    { value: "12", label: "12 - Dec" }
  ];

  function addExperience() {
    experienceEntries = [
      ...experienceEntries,
      {
        id: crypto.randomUUID(),
        company: "",
        title: "",
        location: "",
        start_month: "",
        start_year: "",
        end_month: "",
        end_year: "",
        is_current: false,
        summary: ""
      }
    ];
  }

  function removeExperience(id: string) {
    experienceEntries = experienceEntries.filter((e: ExperienceEntry) => e.id !== id);
  }

  function addEducation() {
    educationEntries = [
      ...educationEntries,
      {
        id: crypto.randomUUID(),
        school: "",
        degree: "",
        field_of_study: "",
        gpa: "",
        start_month: "",
        start_year: "",
        end_month: "",
        end_year: "",
        is_current: false,
        location: "",
        coursework: ""
      }
    ];
  }

  function removeEducation(id: string) {
    educationEntries = educationEntries.filter((e: EducationEntry) => e.id !== id);
  }
</script>

<div class="space-y-6">
  <!-- Experience -->
  <section
    class="rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-sm ring-1 ring-zinc-950/5 dark:border-zinc-800 dark:bg-zinc-900/75 dark:ring-white/10"
  >
    <div class="flex items-center justify-between gap-3">
      <div>
        <h3 class="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Structured Work Experience</h3>
        <p class="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
          Used for Workday, Greenhouse, and Oracle experience repeaters with separate month/year fields.
        </p>
      </div>
      <button
        type="button"
        onclick={addExperience}
        class="rounded-xl border border-violet-300 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-100 dark:border-violet-700/60 dark:bg-violet-950/40 dark:text-violet-300 dark:hover:bg-violet-950/70"
      >
        + Add Experience
      </button>
    </div>

    <div class="mt-4 space-y-4">
      {#each experienceEntries as exp, idx (exp.id)}
        <article
          class="rounded-xl border border-zinc-200/90 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50"
        >
          <div class="mb-3 flex items-center justify-between">
            <span class="text-xs font-bold tracking-wide text-zinc-500 uppercase">Experience #{idx + 1}</span>
            <button
              type="button"
              onclick={() => removeExperience(exp.id)}
              class="text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
            >
              Remove
            </button>
          </div>

          <div class="grid gap-3 sm:grid-cols-3">
            <div>
              <label for="exp-title-{exp.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
                Job Title
              </label>
              <input
                id="exp-title-{exp.id}"
                bind:value={exp.title}
                class="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label for="exp-company-{exp.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
                Company
              </label>
              <input
                id="exp-company-{exp.id}"
                bind:value={exp.company}
                class="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label for="exp-loc-{exp.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
                Location
              </label>
              <input
                id="exp-loc-{exp.id}"
                bind:value={exp.location}
                placeholder="City, State"
                class="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>

          <div class="mt-3 grid gap-3 sm:grid-cols-5">
            <div>
              <label for="exp-sm-{exp.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
                Start Month
              </label>
              <select
                id="exp-sm-{exp.id}"
                bind:value={exp.start_month}
                class="w-full rounded-lg border border-zinc-200 bg-white px-2 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                {#each months as m (m.value)}
                  <option value={m.value}>{m.label}</option>
                {/each}
              </select>
            </div>
            <div>
              <label for="exp-sy-{exp.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
                Start Year
              </label>
              <input
                id="exp-sy-{exp.id}"
                bind:value={exp.start_year}
                placeholder="2024"
                class="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label for="exp-em-{exp.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
                End Month
              </label>
              <select
                id="exp-em-{exp.id}"
                bind:value={exp.end_month}
                disabled={exp.is_current}
                class="w-full rounded-lg border border-zinc-200 bg-white px-2 py-2 text-xs text-zinc-900 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                {#each months as m (m.value)}
                  <option value={m.value}>{m.label}</option>
                {/each}
              </select>
            </div>
            <div>
              <label for="exp-ey-{exp.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
                End Year
              </label>
              <input
                id="exp-ey-{exp.id}"
                bind:value={exp.end_year}
                disabled={exp.is_current}
                placeholder="2025"
                class="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm text-zinc-900 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div class="flex items-end pb-2">
              <label
                class="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                <input type="checkbox" bind:checked={exp.is_current} class="h-4 w-4 rounded accent-violet-600" />
                Current role
              </label>
            </div>
          </div>

          <div class="mt-3">
            <label for="exp-summary-{exp.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
              Role Description / Bullets
            </label>
            <textarea
              id="exp-summary-{exp.id}"
              bind:value={exp.summary}
              rows="3"
              class="w-full resize-y rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs leading-relaxed text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            ></textarea>
          </div>
        </article>
      {/each}

      {#if experienceEntries.length === 0}
        <p class="text-xs text-zinc-500 dark:text-zinc-400">
          No experience entries yet. Click <strong>Import from Resume</strong> above or
          <strong>+ Add Experience</strong>.
        </p>
      {/if}
    </div>
  </section>

  <!-- Education -->
  <section
    class="rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-sm ring-1 ring-zinc-950/5 dark:border-zinc-800 dark:bg-zinc-900/75 dark:ring-white/10"
  >
    <div class="flex items-center justify-between gap-3">
      <div>
        <h3 class="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Structured Education</h3>
        <p class="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
          School, degree, major, GPA, and graduation dates for ATS dropdowns.
        </p>
      </div>
      <button
        type="button"
        onclick={addEducation}
        class="rounded-xl border border-violet-300 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-100 dark:border-violet-700/60 dark:bg-violet-950/40 dark:text-violet-300 dark:hover:bg-violet-950/70"
      >
        + Add Education
      </button>
    </div>

    <div class="mt-4 space-y-4">
      {#each educationEntries as edu, idx (edu.id)}
        <article
          class="rounded-xl border border-zinc-200/90 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50"
        >
          <div class="mb-3 flex items-center justify-between">
            <span class="text-xs font-bold tracking-wide text-zinc-500 uppercase">Education #{idx + 1}</span>
            <button
              type="button"
              onclick={() => removeEducation(edu.id)}
              class="text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
            >
              Remove
            </button>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="edu-school-{edu.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
                School / University
              </label>
              <input
                id="edu-school-{edu.id}"
                bind:value={edu.school}
                class="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label for="edu-degree-{edu.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
                Degree
              </label>
              <input
                id="edu-degree-{edu.id}"
                bind:value={edu.degree}
                placeholder="Bachelor of Science"
                class="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label for="edu-major-{edu.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
                Field of Study / Major
              </label>
              <input
                id="edu-major-{edu.id}"
                bind:value={edu.field_of_study}
                placeholder="Computer Science"
                class="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label for="edu-gpa-{edu.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
                  GPA
                </label>
                <input
                  id="edu-gpa-{edu.id}"
                  bind:value={edu.gpa}
                  placeholder="3.85"
                  class="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label for="edu-loc-{edu.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
                  Location
                </label>
                <input
                  id="edu-loc-{edu.id}"
                  bind:value={edu.location}
                  placeholder="College Place, WA"
                  class="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>
          </div>

          <div class="mt-3 grid gap-3 sm:grid-cols-4">
            <div>
              <label for="edu-sm-{edu.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
                Start Month
              </label>
              <select
                id="edu-sm-{edu.id}"
                bind:value={edu.start_month}
                class="w-full rounded-lg border border-zinc-200 bg-white px-2 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                {#each months as m (m.value)}
                  <option value={m.value}>{m.label}</option>
                {/each}
              </select>
            </div>
            <div>
              <label for="edu-sy-{edu.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
                Start Year
              </label>
              <input
                id="edu-sy-{edu.id}"
                bind:value={edu.start_year}
                placeholder="2022"
                class="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label for="edu-em-{edu.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
                End / Grad Month
              </label>
              <select
                id="edu-em-{edu.id}"
                bind:value={edu.end_month}
                class="w-full rounded-lg border border-zinc-200 bg-white px-2 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                {#each months as m (m.value)}
                  <option value={m.value}>{m.label}</option>
                {/each}
              </select>
            </div>
            <div>
              <label for="edu-ey-{edu.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
                End / Grad Year
              </label>
              <input
                id="edu-ey-{edu.id}"
                bind:value={edu.end_year}
                placeholder="2026"
                class="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>
        </article>
      {/each}

      {#if educationEntries.length === 0}
        <p class="text-xs text-zinc-500 dark:text-zinc-400">
          No education entries yet. Click <strong>Import from Resume</strong> above or <strong>+ Add Education</strong>.
        </p>
      {/if}
    </div>
  </section>
</div>
