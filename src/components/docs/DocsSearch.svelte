<script lang="ts">
  import type { SortedResult } from 'fumadocs-core/search';
  import type { oramaStaticClient } from 'fumadocs-core/search/client/orama-static';

  /**
   * fumadocs returns result `content` as Markdown, with matched terms wrapped
   * in `<mark>`. Render the common inline syntax (bold/italic/code) to HTML,
   * preserving the highlight marks. Stray HTML is escaped first so the
   * subsequent `{@html}` stays safe.
   */
  function renderContent(md: string): string {
    if (!md) return '';
    const OPEN = 'MARK';
    const CLOSE = '/MARK';
    let s = md.replaceAll('<mark>', OPEN).replaceAll('</mark>', CLOSE);
    s = s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    // restore CLOSE before OPEN: 'MARK' is a substring of '/MARK'
    s = s.replaceAll(CLOSE, '</mark>').replaceAll(OPEN, '<mark>');
    // inline code first so markers inside it aren't reinterpreted
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, '$1<em>$2</em>');
    s = s.replace(/(^|[^_\w])_([^_\s][^_]*?)_/g, '$1<em>$2</em>');
    return s;
  }

  let { tags = [] }: { tags?: string[] } = $props();

  // Tags are lowercase slugs in frontmatter; show them as labels.
  const ACRONYMS: Record<string, string> = { ai: 'AI', api: 'API', mcp: 'MCP' };
  function tagLabel(tag: string): string {
    return ACRONYMS[tag] ?? tag.charAt(0).toUpperCase() + tag.slice(1);
  }

  let open = $state(false);
  let query = $state('');
  let results = $state<SortedResult[]>([]);
  let loading = $state(false);
  let inputEl = $state<HTMLInputElement>();
  let triggerEl = $state<HTMLButtonElement>();
  let activeTag = $state<string | null>(null);
  let activeIndex = $state(0);
  let itemEls = $state<HTMLAnchorElement[]>([]);

  // The search engine (Orama) is most of this island's weight, so it loads on
  // first open instead of with every docs page.
  let loadClient: Promise<typeof oramaStaticClient> | undefined;
  function clientFactory() {
    loadClient ??= import('fumadocs-core/search/client/orama-static').then(
      (m) => m.oramaStaticClient
    );
    return loadClient;
  }

  // One client per tag filter — each binds the tag at construction time.
  const clients = new Map<string, ReturnType<typeof oramaStaticClient>>();
  async function getClient(tag: string | null) {
    const key = tag ?? '';
    let c = clients.get(key);
    if (!c) {
      const create = await clientFactory();
      c = create({
        from: '/docs/search.json',
        ...(tag ? { tag } : {}),
      });
      clients.set(key, c);
    }
    return c;
  }

  // Each search gets a number; only the latest one may write results, so a
  // slow first search (engine still downloading) can't overwrite a newer one.
  let searchId = 0;
  async function runSearch() {
    const id = ++searchId;
    const q = query;
    if (!q.trim()) {
      results = [];
      loading = false;
      return;
    }
    loading = true;
    let next: SortedResult[] = [];
    try {
      const r = await (await getClient(activeTag)).search(q);
      next = Array.isArray(r) ? r : [];
    } catch (e) {
      console.error('docs search failed', e);
    }
    if (id !== searchId) return;
    results = next;
    loading = false;
    activeIndex = 0;
  }

  let timer: ReturnType<typeof setTimeout>;
  function onInput() {
    clearTimeout(timer);
    timer = setTimeout(runSearch, 120);
  }

  function setTag(tag: string | null) {
    activeTag = tag;
    runSearch();
    inputEl?.focus();
  }

  // Move the dialog to <body> so it escapes the sticky sidebar's stacking
  // context (otherwise the navbar and page content paint over it).
  function portal(node: HTMLElement) {
    document.body.appendChild(node);
    return {
      destroy() {
        node.remove();
      },
    };
  }

  // Both the desktop and mobile search islands listen for ⌘K. Only let the
  // one whose trigger is actually on-screen open, so a single dialog appears.
  function openDialog() {
    if (triggerEl && triggerEl.offsetParent === null) return;
    clientFactory(); // start fetching the engine while the user types
    open = true;
    queueMicrotask(() => inputEl?.focus());
  }
  function close() {
    open = false;
    query = '';
    results = [];
    activeTag = null;
    activeIndex = 0;
  }

  function onKey(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      open ? close() : openDialog();
    } else if (e.key === 'Escape' && open) {
      close();
    }
  }

  // ↑/↓ move through results, ↵ opens the highlighted one. No animation:
  // this is a keyboard path used many times a day.
  function moveTo(i: number) {
    activeIndex = i;
    itemEls[i]?.scrollIntoView({ block: 'nearest' });
  }
  function onInputKey(e: KeyboardEvent) {
    if (results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveTo((activeIndex + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveTo((activeIndex - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const url = results[activeIndex]?.url;
      if (url) {
        close();
        window.location.assign(url);
      }
    }
  }
</script>

<svelte:window on:keydown={onKey} />

<button
  type="button"
  bind:this={triggerEl}
  onclick={openDialog}
  class="search-trigger flex w-full items-center gap-2 rounded-lg border border-line bg-surface-sunken px-3 py-2 text-sm text-ink-400 transition-colors hover:border-line-strong hover:text-ink-500"
>
  <svg
    class="size-4"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
  <span class="flex-1 text-left">Search docs…</span>
  <kbd
    class="hidden rounded-sm border border-line bg-surface px-1.5 font-sans text-[11px] leading-5 text-ink-300 sm:inline"
    >⌘K</kbd
  >
</button>

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    use:portal
    class="fixed inset-0 z-200 flex items-start justify-center bg-ink-900/30 px-4 pt-[12vh] backdrop-blur-xs dark:bg-black/60"
    onclick={close}
  >
    <div
      class="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-card dark:bg-surface-raised"
      role="dialog"
      aria-modal="true"
      aria-label="Search documentation"
      onclick={(e) => e.stopPropagation()}
    >
      <div
        class="flex items-center gap-3 border-line px-4"
        class:border-b={tags.length > 0 || query.trim()}
      >
        <svg
          class="size-4 shrink-0 text-ink-300"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          bind:this={inputEl}
          bind:value={query}
          oninput={onInput}
          onkeydown={onInputKey}
          type="text"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls="docs-search-results"
          aria-activedescendant={results.length > 0
            ? `docs-search-result-${activeIndex}`
            : undefined}
          aria-autocomplete="list"
          autocomplete="off"
          spellcheck="false"
          placeholder="Search the docs…"
          class="search-input w-full bg-transparent py-3.5 text-[15px] text-ink placeholder:text-ink-300"
        />
        <button
          type="button"
          onclick={close}
          aria-label="Close search"
          class="esc-key rounded-sm border border-line bg-surface-sunken px-1.5 font-sans text-[11px] leading-5 text-ink-300 hover:text-ink-500"
          >Esc</button
        >
      </div>

      {#if tags.length > 0}
        <div
          class="flex flex-wrap items-center gap-1.5 px-4 py-3"
          role="group"
          aria-label="Filter by topic"
        >
          <button
            type="button"
            onclick={() => setTag(null)}
            class="tag-chip"
            class:active={activeTag === null}
            aria-pressed={activeTag === null}>All</button
          >
          {#each tags as tag (tag)}
            <button
              type="button"
              onclick={() => setTag(tag)}
              class="tag-chip"
              class:active={activeTag === tag}
              aria-pressed={activeTag === tag}>{tagLabel(tag)}</button
            >
          {/each}
        </div>
      {/if}

      {#if query.trim()}
        <div class="max-h-[55vh] overflow-y-auto border-t border-line p-2">
          {#if loading && results.length === 0}
            <p class="px-3 py-6 text-center text-sm text-ink-300">Searching…</p>
          {:else if results.length === 0}
            <p class="px-3 py-6 text-center text-sm text-ink-300">
              No results for “{query}”{activeTag ? ` in ${tagLabel(activeTag)}` : ''}.
            </p>
          {:else}
            <ul id="docs-search-results" role="listbox" class="flex flex-col">
              {#each results as r, i (r.id)}
                <li role="presentation">
                  <a
                    bind:this={itemEls[i]}
                    id={`docs-search-result-${i}`}
                    role="option"
                    aria-selected={i === activeIndex}
                    href={r.url}
                    onclick={close}
                    onpointermove={() => (activeIndex = i)}
                    data-active={i === activeIndex}
                    class="result-link block rounded-lg px-3 py-2 no-underline"
                    class:pl-6={r.type !== 'page'}
                  >
                    <!-- content is Markdown w/ <mark> highlights -> render inline -->
                    <span
                      class="result-content block text-sm"
                      class:font-medium={r.type === 'page'}
                      class:text-ink={r.type === 'page'}
                      class:text-ink-500={r.type !== 'page'}
                      >{@html renderContent(r.content)}</span
                    >
                  </a>
                </li>
              {/each}
            </ul>
          {/if}
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  /* Every colour here comes from the theme variables in global.css, so the
     palette follows html.dark without per-rule overrides. */

  /* Soft lime focus ring instead of the site-wide outline. */
  .search-trigger:focus-visible,
  .tag-chip:focus-visible,
  .esc-key:focus-visible {
    outline: none;
    border-color: var(--lime-ring);
    box-shadow: 0 0 0 3px color-mix(in oklab, var(--lime-ring) 30%, transparent);
  }
  /* The dialog row already has a border; the bare input needs no ring. */
  .search-input:focus-visible {
    outline: none;
  }

  /* Tag filter chips. Same weight in every state, so switching the filter
     doesn't reflow the row. */
  .tag-chip {
    border-radius: 999px;
    border: 1px solid var(--line);
    background: var(--surface-sunken);
    padding: 0.1rem 0.6rem;
    font-size: 12px;
    font-weight: 500;
    color: var(--ink-500);
    transition:
      color 150ms ease,
      background-color 150ms ease,
      border-color 150ms ease,
      transform 160ms var(--ease-out-strong);
  }
  @media (hover: hover) and (pointer: fine) {
    .tag-chip:hover {
      border-color: var(--line-strong);
      color: var(--ink);
    }
  }
  .tag-chip:active {
    transform: scale(0.97);
  }
  .tag-chip.active {
    background: var(--lime-soft);
    border-color: var(--lime-ring);
    color: var(--lime-deep);
  }

  /* Highlighted result: shared by pointer and ↑/↓. A wash of the text colour
     reads as "lifted" on both the white and the dark surface. */
  .result-link[data-active='true'] {
    background: color-mix(in oklab, var(--ink) 6%, transparent);
  }

  /* Rendered Markdown inside result content. */
  .result-content :global(mark),
  .result-content :global(code) {
    background: var(--lime-soft);
    color: var(--lime-deep);
  }
  .result-content :global(mark) {
    border-radius: 3px;
    padding: 0 0.15em;
    font-weight: 600;
  }
  .result-content :global(strong) {
    font-weight: 600;
    color: var(--ink);
  }
  .result-content :global(em) {
    font-style: italic;
  }
  .result-content :global(code) {
    font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
    font-size: 0.85em;
    padding: 0.05em 0.3em;
    border-radius: 4px;
  }

  /* --lime-deep is too dark to read on the dark lime wash; use the bright
     lime text colour there instead. */
  :global(html.dark) .tag-chip.active,
  :global(html.dark) .result-content :global(mark),
  :global(html.dark) .result-content :global(code) {
    color: var(--lime-text);
  }
</style>
