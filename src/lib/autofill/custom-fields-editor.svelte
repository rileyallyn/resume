<script lang="ts">
  import type { CustomFieldEntry, CustomFieldType } from "./types";

  let { customFields = $bindable<CustomFieldEntry[]>([]) } = $props<{
    customFields: CustomFieldEntry[];
  }>();

  function addCustomField() {
    customFields = [
      ...customFields,
      {
        id: crypto.randomUUID(),
        label: "",
        aliases: [],
        answer: "",
        field_type: "text"
      }
    ];
  }

  function removeCustomField(id: string) {
    customFields = customFields.filter((f: CustomFieldEntry) => f.id !== id);
  }

  function updateAliases(entry: CustomFieldEntry, raw: string) {
    entry.aliases = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
</script>

<section
  class="rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-sm ring-1 ring-zinc-950/5 dark:border-zinc-800 dark:bg-zinc-900/75 dark:ring-white/10"
>
  <div class="flex items-center justify-between gap-3">
    <div>
      <h3 class="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
        Custom Questions & Keyword Aliases
      </h3>
      <p class="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
        Reusable answers for application questions (or saved automatically when you confirm new questions in the
        extension).
      </p>
    </div>
    <button
      type="button"
      onclick={addCustomField}
      class="rounded-xl border border-violet-300 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-100 dark:border-violet-700/60 dark:bg-violet-950/40 dark:text-violet-300 dark:hover:bg-violet-950/70"
    >
      + Add Question
    </button>
  </div>

  <div class="mt-4 space-y-3">
    {#each customFields as field (field.id)}
      <article class="rounded-xl border border-zinc-200/90 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50">
        <div class="grid gap-3 sm:grid-cols-3">
          <div class="sm:col-span-2">
            <label for="cf-label-{field.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
              Question / Label
            </label>
            <input
              id="cf-label-{field.id}"
              bind:value={field.label}
              placeholder="e.g. Are you at least 18 years of age?"
              class="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div>
            <label for="cf-type-{field.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
              Field Type
            </label>
            <select
              id="cf-type-{field.id}"
              value={field.field_type}
              onchange={(e) => (field.field_type = (e.currentTarget as HTMLSelectElement).value as CustomFieldType)}
              class="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <option value="text">Text</option>
              <option value="textarea">Long Answer</option>
              <option value="select">Dropdown / Select</option>
              <option value="boolean">Yes / No</option>
            </select>
          </div>
        </div>

        <div class="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label for="cf-aliases-{field.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
              Keyword Aliases (comma-separated)
            </label>
            <input
              id="cf-aliases-{field.id}"
              value={(field.aliases ?? []).join(", ")}
              oninput={(e) => updateAliases(field, (e.currentTarget as HTMLInputElement).value)}
              placeholder="over 18, legal age, age 18"
              class="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 font-mono text-xs text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            />
          </div>
          <div>
            <label for="cf-answer-{field.id}" class="mb-1 block text-[11px] font-semibold text-zinc-500 uppercase">
              Answer
            </label>
            <textarea
              id="cf-answer-{field.id}"
              bind:value={field.answer}
              rows="2"
              placeholder="Yes"
              class="w-full resize-y rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            ></textarea>
          </div>
        </div>

        <div class="mt-2 flex justify-end">
          <button
            type="button"
            onclick={() => removeCustomField(field.id)}
            class="text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
          >
            Delete question
          </button>
        </div>
      </article>
    {/each}

    {#if customFields.length === 0}
      <p class="text-xs text-zinc-500 dark:text-zinc-400">
        No custom Q&A rules yet. Add common questions (e.g. security clearance, previously employed, notice period) or
        save them directly from the extension when encountered.
      </p>
    {/if}
  </div>
</section>
