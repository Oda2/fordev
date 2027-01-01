<script lang="ts">
  import type { Tool } from './data/tools'
  import { categoryMap } from './categories'
  import Icon from './Icon.svelte'
  import Highlight from './Highlight.svelte'
  import { categoryLabel, t } from './i18n.svelte'

  let { tool, tokens = [] }: { tool: Tool; tokens?: string[] } = $props()

  const meta = $derived(categoryMap[tool.category])
  const color = $derived(meta?.color ?? '#818cf8')
</script>

<a
  href={tool.url}
  target="_blank"
  rel="noopener noreferrer"
  class="group relative flex h-full flex-col rounded-2xl border border-line bg-surface p-4 transition sm:p-5 duration-200 hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--cat)_55%,transparent)] hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cat)] focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
  style={`--cat: ${color}`}
  aria-label={t('toolCard.openAria', { name: tool.name })}
>
  <div class="flex items-start justify-between gap-3">
    <div class="flex min-w-0 items-center gap-3">
      <span
        class="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[color-mix(in_srgb,var(--cat)_25%,transparent)] bg-[color-mix(in_srgb,var(--cat)_12%,transparent)] text-[var(--cat)]"
      >
        <Icon name={meta?.icon ?? 'layers'} size={20} />
      </span>
      <h3
        class="text-[0.975rem] font-semibold leading-snug text-ink transition-colors group-hover:text-[var(--cat)]"
      >
        <Highlight text={tool.name} {tokens} />
      </h3>
    </div>
    <span
      class="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg text-muted opacity-60 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:bg-[color-mix(in_srgb,var(--cat)_14%,transparent)] group-hover:text-[var(--cat)] group-hover:opacity-100"
    >
      <Icon name="arrow-up-right" size={16} />
    </span>
  </div>

  <p class="mt-3 text-sm leading-relaxed text-muted">
    <Highlight text={tool.description} {tokens} />
  </p>

  <div class="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
    <span
      class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[0.7rem] font-medium text-muted"
    >
      <span class="size-1.5 shrink-0 rounded-full" style={`background: ${color}`}></span>
      {categoryLabel(tool.category)}
    </span>
    <span
      class="inline-flex items-center gap-1 text-xs font-medium text-muted/80 transition-colors group-hover:text-[var(--cat)]"
    >
      {t('common.access')}
      <Icon name="arrow-up-right" size={13} />
    </span>
  </div>
</a>
