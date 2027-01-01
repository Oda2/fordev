<script lang="ts">
  import { tick } from 'svelte'
  import { tools } from './data/tools'
  import { categoryMap } from './categories'
  import { normalize, scoreTool, tokenize } from './search'
  import { internalSubTools, type InternalToolId } from './tools'
  import type { IconName } from './icons'
  import Highlight from './Highlight.svelte'
  import Icon from './Icon.svelte'
  import {
    categoryLabel,
    internalSubToolDescription,
    internalSubToolName,
    internalToolName,
    t,
  } from './i18n.svelte'

  interface Item {
    key: string
    kind: 'internal' | 'tool'
    name: string
    description: string
    icon: IconName
    color: string
    badge: string
    url?: string
    internalId?: InternalToolId
  }

  let {
    open = $bindable(false),
    query = $bindable(''),
    onOpenInternal,
    isMac = false,
  }: {
    open?: boolean
    query?: string
    onOpenInternal: (id: InternalToolId) => void
    isMac?: boolean
  } = $props()

  const suggestions = $derived([
    { label: t('palette.suggestionCpf'), query: 'CPF' },
    { label: t('palette.suggestionApi'), query: 'API' },
    { label: t('palette.suggestionFont'), query: 'Fonte' },
    { label: t('palette.suggestionAi'), query: 'IA' },
    { label: t('palette.suggestionJson'), query: 'JSON' },
    { label: t('palette.suggestionHosting'), query: 'Hospedagem' },
  ])

  let activeIndex = $state(0)
  let inputEl: HTMLInputElement | undefined = $state()

  const tokens = $derived(tokenize(query))

  const internalMatches = $derived.by(() => {
    return internalSubTools
      .map((entry) => {
        const label = `${internalToolName(entry.parent.id)} · ${internalSubToolName(entry.id)}`
        if (tokens.length === 0) return { entry, label, score: 0, match: true }

        const name = normalize(label)
        const description = internalSubToolDescription(entry.id)
        const haystack = normalize(
          `${label} ${description} ${entry.parent.keywords.join(' ')} ${entry.keywords.join(' ')}`,
        )
        const match = tokens.every((token) => haystack.includes(token))
        let score = 0

        if (match) {
          for (const token of tokens) {
            if (name.startsWith(token)) score += 9
            else if (name.includes(token)) score += 6
            score += 2
          }
        }

        return { entry, label, score, match }
      })
      .filter((match) => match.match)
      .sort((a, b) => b.score - a.score)
  })

  const toolMatches = $derived.by(() => {
    if (tokens.length === 0) return []

    return tools
      .map((tool, index) => ({ tool, index, score: scoreTool(tool, tokens) }))
      .filter((entry) => entry.score >= 0)
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .slice(0, 30)
      .map((entry) => entry.tool)
  })

  const items: Item[] = $derived([
    ...internalMatches.map(({ entry, label }) => ({
      key: `internal-${entry.id}`,
      kind: 'internal' as const,
      name: label,
      description: internalSubToolDescription(entry.id),
      icon: entry.parent.icon,
      color: entry.parent.color,
      badge: internalToolName(entry.parent.id),
      internalId: entry.id,
    })),
    ...toolMatches.map((tool) => {
      const meta = categoryMap[tool.category]
      return {
        key: `tool-${tool.id}`,
        kind: 'tool' as const,
        name: tool.name,
        description: tool.description,
        icon: meta?.icon ?? 'layers',
        color: meta?.color ?? '#818cf8',
        badge: categoryLabel(tool.category),
        url: tool.url,
      }
    }),
  ])

  $effect(() => {
    // Reset selection whenever the modal opens or the query changes.
    void open
    void query
    activeIndex = 0
  })

  $effect(() => {
    if (!open || typeof document === 'undefined') return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    void tick().then(() => {
      inputEl?.focus()
      inputEl?.select()
    })

    return () => {
      document.body.style.overflow = previousOverflow
    }
  })

  $effect(() => {
    if (!open || typeof document === 'undefined') return
    const index = activeIndex
    void items.length
    document
      .querySelector(`[data-palette-index="${index}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  })

  function close() {
    open = false
  }

  function activate(item: Item | undefined) {
    if (!item) return
    if (item.kind === 'internal' && item.internalId) {
      open = false
      onOpenInternal(item.internalId)
      return
    }
    if (item.url) {
      open = false
      window.open(item.url, '_blank', 'noopener,noreferrer')
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
      return
    }

    if (event.key === 'ArrowDown') {
      if (items.length === 0) return
      event.preventDefault()
      activeIndex = (activeIndex + 1) % items.length
      return
    }

    if (event.key === 'ArrowUp') {
      if (items.length === 0) return
      event.preventDefault()
      activeIndex = (activeIndex - 1 + items.length) % items.length
      return
    }

    if (event.key === 'Enter') {
      event.preventDefault()
      activate(items[activeIndex])
    }
  }
</script>

{#if open}
  <div
    class="palette-backdrop fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 px-4 pt-[10vh] backdrop-blur-sm dark:bg-black/60 sm:pt-[14vh]"
    role="presentation"
    onclick={(event) => {
      if (event.target === event.currentTarget) close()
    }}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('palette.dialogAria')}
      tabindex="-1"
      class="palette-panel relative w-full max-w-2xl overflow-hidden rounded-2xl border border-line bg-surface/95 shadow-2xl shadow-black/20 backdrop-blur-2xl dark:shadow-black/60"
    >
      <div class="flex items-center gap-3 border-b border-line px-4 py-3.5 sm:px-5">
        <Icon name="search" size={19} className="shrink-0 text-muted" />
        <input
          bind:this={inputEl}
          bind:value={query}
          onkeydown={handleKeydown}
          type="text"
          placeholder={t('palette.placeholder')}
          class="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted/70"
          aria-label={t('palette.dialogAria')}
          autocomplete="off"
          spellcheck="false"
        />
        <button
          type="button"
          onclick={close}
          class="hidden shrink-0 items-center rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[0.65rem] font-medium text-muted transition hover:text-ink sm:inline-flex"
          aria-label={t('palette.closeAria')}
        >
          ESC
        </button>
      </div>

      {#if tokens.length === 0}
        <div class="flex flex-wrap items-center gap-1.5 border-b border-line px-4 py-2.5 sm:px-5">
          <span class="mr-1 text-[0.7rem] font-medium text-muted">{t('palette.suggestions')}</span>
          {#each suggestions as suggestion (suggestion.query)}
            <button
              type="button"
              onclick={() => (query = suggestion.query)}
              class="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[0.7rem] font-medium text-muted transition hover:border-indigo-400/40 hover:text-ink"
            >
              {suggestion.label}
            </button>
          {/each}
        </div>
      {/if}

      <div class="max-h-[min(60vh,26rem)] overflow-y-auto p-2" role="listbox">
        {#if items.length > 0}
          {#if internalMatches.length > 0}
            <p
              class="px-3 pb-1 pt-2 text-[0.65rem] font-semibold uppercase tracking-wider text-muted"
            >
              {t('palette.internalHeading')}
            </p>
          {/if}

          {#each items as item, index (item.key)}
            {#if tokens.length > 0 && item.kind === 'tool' && (index === 0 || items[index - 1]?.kind !== 'tool')}
              <p
                class="px-3 pb-1 pt-2 text-[0.65rem] font-semibold uppercase tracking-wider text-muted"
              >
                {t('palette.catalogHeading')}
              </p>
            {/if}
            <button
              type="button"
              data-palette-index={index}
              role="option"
              aria-selected={index === activeIndex}
              onmouseenter={() => (activeIndex = index)}
              onclick={() => activate(item)}
              style={`--cat: ${item.color}`}
              class={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                index === activeIndex
                  ? 'bg-[color-mix(in_srgb,var(--cat)_12%,transparent)]'
                  : 'hover:bg-surface-2'
              }`}
            >
              <span
                class="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[color-mix(in_srgb,var(--cat)_25%,transparent)] bg-[color-mix(in_srgb,var(--cat)_12%,transparent)] text-[var(--cat)]"
              >
                <Icon name={item.icon} size={18} />
              </span>
              <span class="min-w-0 flex-1">
                <span class="flex items-center gap-2">
                  <span class="truncate text-sm font-semibold text-ink">
                    <Highlight text={item.name} {tokens} />
                  </span>
                  {#if item.kind === 'internal'}
                    <span
                      class="hidden shrink-0 rounded-full bg-indigo-500/10 px-2 py-0.5 text-[0.62rem] font-semibold text-indigo-600 dark:text-indigo-300 sm:inline"
                    >
                      {t('palette.internalBadge')}
                    </span>
                  {/if}
                </span>
                <span class="mt-0.5 block truncate text-xs text-muted">
                  <Highlight text={item.description} {tokens} />
                </span>
              </span>
              <span
                class="hidden shrink-0 items-center gap-1 text-[0.7rem] font-medium text-muted sm:inline-flex"
              >
                {item.badge}
                <Icon
                  name={item.kind === 'internal' ? 'arrow-right' : 'arrow-up-right'}
                  size={12}
                />
              </span>
            </button>
          {/each}
        {:else}
          <div class="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div
              class="flex size-12 items-center justify-center rounded-2xl bg-surface-2 text-muted"
            >
              <Icon name="search" size={22} />
            </div>
            <p class="mt-3 text-sm font-semibold text-ink">{t('palette.noResultsTitle')}</p>
            <p class="mt-1 max-w-sm text-xs leading-relaxed text-muted">
              {t('palette.noResultsBefore')} <span class="font-medium text-ink">“{query.trim()}”</span
              >{t('palette.noResultsAfter')}
            </p>
          </div>
        {/if}
      </div>

      <div
        class="flex items-center justify-between gap-3 border-t border-line bg-surface-2/50 px-4 py-2.5 text-[0.68rem] text-muted sm:px-5"
      >
        <div class="flex items-center gap-3">
          <span class="hidden items-center gap-1 sm:inline-flex">
            <kbd class="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[0.62rem]"
              >↑</kbd
            >
            <kbd class="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[0.62rem]"
              >↓</kbd
            >
            {t('palette.navigate')}
          </span>
          <span class="hidden items-center gap-1 sm:inline-flex">
            <kbd class="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[0.62rem]"
              >↵</kbd
            >
            {t('palette.open')}
          </span>
        </div>
        <span class="inline-flex items-center gap-1">
          <kbd class="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[0.62rem]"
            >{isMac ? '⌘' : 'Ctrl'} K</kbd
          >
          {t('palette.openClose')}
        </span>
      </div>
    </div>
  </div>
{/if}
