<script lang="ts">
  const { name, slug, theme, themeOptions, onThemeChange, onNameChange, onSlugChange } = $props<{
    name: string;
    slug: string;
    theme: string;
    themeOptions: { value: string; label: string }[];
    onThemeChange: (theme: string) => void;
    onNameChange: (name: string) => void;
    onSlugChange: (slug: string) => void;
  }>();

  let editingName = $derived(name);
  let editingSlug = $derived(slug);
  let isEditingName = $state(false);
  let isEditingSlug = $state(false);
  let editingEl = $state<HTMLInputElement | null>(null);

  function saveName() {
    onNameChange(editingName);
  }

  function saveSlug() {
    onSlugChange(editingSlug);
  }
</script>

<div
  class="sticky top-0 z-10 flex flex-col gap-4 border-b border-zinc-200/90 bg-white/90 px-3 py-1.5 backdrop-blur-md backdrop-saturate-150 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10 dark:border-zinc-800 dark:bg-zinc-900/90"
>
  <div class="flex min-w-0 flex-row items-center gap-2">
    {#if isEditingName}
      <input
        bind:this={editingEl}
        type="text"
        value={editingName}
        oninput={(e) => (editingName = (e.currentTarget as HTMLInputElement).value)}
        onblur={() => {
          saveName();
          isEditingName = false;
        }}
        onkeydown={(e) => {
          if (e.key === "Enter") {
            saveName();
            isEditingName = false;
          }
        }}
        class="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 shadow-sm transition hover:border-zinc-300 focus-visible:ring-2 focus-visible:ring-violet-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-600 dark:focus-visible:ring-offset-zinc-900"
      />
    {:else}
      <button
        class="group inline-flex items-center gap-x-2 rounded-md p-1 text-xl font-semibold tracking-tight text-balance text-zinc-900 hover:bg-zinc-100 sm:text-2xl dark:text-zinc-50 dark:hover:bg-zinc-800"
        onclick={() => {
          isEditingName = true;
          setTimeout(() => editingEl?.focus(), 0);
        }}
      >
        {name}
        <!-- pencil icon -->
        <svg
          class="hidden h-3.5 w-3.5 text-zinc-400 group-hover:block group-hover:text-zinc-600 dark:group-hover:text-zinc-400"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M16.862 4.487l1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.5M18 4.5l2.75 2.75M4.5 18l-2.75 2.75M4 10.5l8.932-8.932"
          />
        </svg>
      </button>
    {/if}
    <p
      class="group mt-1 rounded-full bg-zinc-100 px-2 py-1 font-mono text-xs text-zinc-500 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
    >
      {#if isEditingSlug}
        <input
          bind:this={editingEl}
          type="text"
          value={editingSlug}
          oninput={(e) => (editingSlug = (e.currentTarget as HTMLInputElement).value)}
          onkeydown={(e) => {
            if (e.key === "Enter") {
              saveSlug();
              isEditingSlug = false;
            }
          }}
          onblur={() => {
            saveSlug();
            isEditingSlug = false;
          }}
          class="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 shadow-sm transition hover:border-zinc-300 focus-visible:ring-2 focus-visible:ring-violet-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-600 dark:focus-visible:ring-offset-zinc-900"
        />
      {:else}
        <button
          class="group inline-flex items-center gap-x-2 rounded-md p-1 font-mono text-xs text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
          onclick={() => {
            isEditingSlug = true;
            setTimeout(() => editingEl?.focus(), 0);
          }}
        >
          /{slug}
          <!-- pencil icon -->
          <svg
            class="hidden h-3.5 w-3.5 text-zinc-400 group-hover:block group-hover:text-zinc-600 dark:group-hover:text-zinc-400"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M16.862 4.487l1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.5M18 4.5l2.75 2.75M4.5 18l-2.75 2.75M4 10.5l8.932-8.932"
            />
          </svg>
        </button>
      {/if}
    </p>
  </div>
  <div class="flex flex-wrap items-center gap-2 self-start">
    <label class="flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
      <span class="sr-only sm:not-sr-only">Theme</span>
      <select
        value={theme}
        onchange={(e) => onThemeChange((e.currentTarget as HTMLSelectElement).value)}
        class="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 shadow-sm transition hover:border-zinc-300 focus-visible:ring-2 focus-visible:ring-violet-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-600 dark:focus-visible:ring-offset-zinc-900"
      >
        {#each themeOptions as option (option.value)}
          <option value={option.value}>{option.label}</option>
        {/each}
      </select>
    </label>
    <a
      href={`/?branch=${slug}&theme=${theme}`}
      target="_blank"
      rel="noopener noreferrer"
      class="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 shadow-sm transition hover:border-zinc-300 hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-violet-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-600 dark:hover:bg-zinc-800 dark:focus-visible:ring-offset-zinc-900"
    >
      <span>Preview</span>
      <svg class="h-3.5 w-3.5 text-zinc-400" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path
          d="M2 10L10 2M10 2H4M10 2V8"
          stroke="currentColor"
          stroke-width="1.25"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </a>
    <a
      href={`/?branch=${slug}&theme=${theme}&export=pdf`}
      target="_blank"
      rel="noopener noreferrer"
      class="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 shadow-sm transition hover:border-zinc-300 hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-violet-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-600 dark:hover:bg-zinc-800 dark:focus-visible:ring-offset-zinc-900"
      title="Opens the printable resume and your browser’s print dialog"
    >
      <span>PDF</span>
      <svg
        class="h-3.5 w-3.5 text-zinc-400"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        aria-hidden="true"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0 1 10.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m-1.29-2.91c-.66-.03-1.33-.06-2-.06-2.07 0-4.09.26-6 .76m6-12.48c-1.9.5-3.93.76-6 .76-2.07 0-4.09-.26-6-.76m12 12.48V6.75c0-1.036-.84-1.875-1.875-1.875h-8.25c-1.036 0-1.875.84-1.875 1.875v8.25c0 1.035.84 1.875 1.875 1.875Z"
        />
      </svg>
    </a>
  </div>
</div>
