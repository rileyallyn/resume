<script lang="ts">
  import type { AutofillTokenRecord } from "./types";

  const { initialTokens, origin } = $props<{
    initialTokens: AutofillTokenRecord[];
    origin: string;
  }>();

  let tokens = $state<AutofillTokenRecord[]>([...(initialTokens ?? [])]);
  let tokenName = $state("Browser Extension");
  let newlyCreatedToken = $state<string | null>(null);
  let copiedToken = $state(false);
  let copiedOrigin = $state(false);
  let isWorking = $state(false);
  let errorMsg = $state<string | null>(null);

  async function createToken() {
    errorMsg = null;
    newlyCreatedToken = null;
    isWorking = true;
    try {
      const res = await fetch("/api/autofill/tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: tokenName.trim() || "Browser Extension" })
      });
      const data = await res.json();
      if (!res.ok) {
        errorMsg = data.error ?? "Failed to create token";
        return;
      }
      tokens = [data.token, ...tokens];
      newlyCreatedToken = data.rawToken;
      tokenName = "Browser Extension";
    } catch (err: any) {
      errorMsg = err?.message ?? "Network error";
    } finally {
      isWorking = false;
    }
  }

  async function revokeToken(id: string) {
    errorMsg = null;
    isWorking = true;
    try {
      const res = await fetch(`/api/autofill/tokens/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        errorMsg = data.error ?? "Failed to revoke token";
        return;
      }
      tokens = tokens.map((t) => (t.id === id ? { ...t, revoked_at: data.token.revoked_at } : t));
    } catch (err: any) {
      errorMsg = err?.message ?? "Network error";
    } finally {
      isWorking = false;
    }
  }

  async function copyText(text: string, which: "token" | "origin") {
    await navigator.clipboard.writeText(text);
    if (which === "token") {
      copiedToken = true;
      setTimeout(() => (copiedToken = false), 2000);
    } else {
      copiedOrigin = true;
      setTimeout(() => (copiedOrigin = false), 2000);
    }
  }

  function formatTimestamp(iso: string | null) {
    if (!iso) return "Never";
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  }
</script>

<section
  class="rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-sm ring-1 ring-zinc-950/5 backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-900/75 dark:ring-white/10"
>
  <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
    <div>
      <h2 class="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Extension Authentication</h2>
      <p class="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
        Generate a private Bearer token to connect the Chrome extension. Only a SHA-256 hash is stored.
      </p>
    </div>

    <div
      class="flex items-center gap-2 rounded-xl border border-zinc-200/90 bg-zinc-50 px-3 py-1.5 dark:border-zinc-700 dark:bg-zinc-950/60"
    >
      <span class="text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">Server URL</span>
      <code class="font-mono text-xs text-zinc-800 dark:text-zinc-200">{origin}</code>
      <button
        type="button"
        onclick={() => copyText(origin, "origin")}
        class="rounded-md px-2 py-1 text-[11px] font-semibold text-violet-700 transition hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-violet-950/50"
      >
        {copiedOrigin ? "Copied" : "Copy"}
      </button>
    </div>
  </div>

  {#if errorMsg}
    <div
      role="alert"
      class="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200"
    >
      {errorMsg}
    </div>
  {/if}

  {#if newlyCreatedToken}
    <div
      class="mt-4 rounded-xl border border-emerald-300/80 bg-emerald-50/90 p-3.5 dark:border-emerald-700/60 dark:bg-emerald-950/40"
    >
      <p class="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
        Copy this token now — it will not be shown again:
      </p>
      <div class="mt-2 flex items-center gap-2">
        <code
          class="flex-1 overflow-x-auto rounded-lg border border-emerald-200 bg-white px-3 py-2 font-mono text-xs text-zinc-900 dark:border-emerald-800 dark:bg-zinc-950 dark:text-emerald-100"
        >
          {newlyCreatedToken}
        </code>
        <button
          type="button"
          onclick={() => copyText(newlyCreatedToken!, "token")}
          class="shrink-0 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-600"
        >
          {copiedToken ? "Copied ✓" : "Copy Token"}
        </button>
      </div>
    </div>
  {/if}

  <form
    class="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end"
    onsubmit={(e) => {
      e.preventDefault();
      createToken();
    }}
  >
    <div class="flex-1">
      <label
        for="new-token-name"
        class="mb-1 block text-[11px] font-semibold tracking-wide text-zinc-400 uppercase dark:text-zinc-500"
      >
        Token label
      </label>
      <input
        id="new-token-name"
        bind:value={tokenName}
        placeholder="e.g. Work Laptop Chrome"
        class="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-violet-400 focus:ring-2 focus:ring-violet-500/25 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
      />
    </div>
    <button
      type="submit"
      disabled={isWorking}
      class="rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-violet-500 focus-visible:ring-2 focus-visible:ring-violet-500/60 focus-visible:outline-none disabled:opacity-50"
    >
      {isWorking ? "Generating…" : "Generate Token"}
    </button>
  </form>

  {#if tokens.length > 0}
    <div
      class="mt-5 divide-y divide-zinc-200/70 rounded-xl border border-zinc-200/80 dark:divide-zinc-800 dark:border-zinc-800"
    >
      {#each tokens as token (token.id)}
        <div class="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="font-semibold text-zinc-900 dark:text-zinc-100">{token.name}</span>
              <code
                class="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
              >
                {token.token_prefix}…
              </code>
              {#if token.revoked_at}
                <span
                  class="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700 uppercase dark:bg-red-950/60 dark:text-red-300"
                >
                  Revoked
                </span>
              {:else}
                <span
                  class="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 uppercase dark:bg-emerald-950/60 dark:text-emerald-300"
                >
                  Active
                </span>
              {/if}
            </div>
            <p class="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              Created {formatTimestamp(token.created_at)} · Last used {formatTimestamp(token.last_used_at)}
            </p>
          </div>

          {#if !token.revoked_at}
            <button
              type="button"
              disabled={isWorking}
              onclick={() => revokeToken(token.id)}
              class="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/60"
            >
              Revoke
            </button>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</section>
