<script lang="ts">
  import { tick } from 'svelte'
  import { tools } from './lib/data/tools'
  import {
    categories,
    categoryCounts,
    categoryMap,
    groupToolsBySubcategory,
    TOTAL_CATEGORIES,
    TOTAL_TOOLS,
    type CategoryMeta,
  } from './lib/categories'
  import { getNeedCount, getNeedTools, needs, type Need } from './lib/needs'
  import Icon from './lib/Icon.svelte'
  import ToolCard from './lib/ToolCard.svelte'
  import CommandPalette from './lib/CommandPalette.svelte'
  import InternalToolView from './lib/InternalToolView.svelte'
  import { getInternalSubTool, internalTools, type InternalToolId } from './lib/tools'
  import {
    categoryDescription,
    categoryLabel,
    i18nState,
    internalSubToolName,
    internalToolName,
    setLocale,
    subcategoryLabel,
    t,
    type Locale,
  } from './lib/i18n.svelte'

  type View = 'explore' | 'needs' | 'tools'

  const baseUrl = import.meta.env.BASE_URL

  const PREVIEW_LIMIT = 6

  const isMac =
    typeof navigator !== 'undefined' &&
    /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent)
  const shortcutLabel = isMac ? '⌘ K' : 'Ctrl K'

  function getInitialTheme(): 'dark' | 'light' {
    if (typeof document === 'undefined') return 'dark'
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  }

  let view = $state<View>('explore')
  let category = $state('all')
  let theme = $state<'dark' | 'light'>(getInitialTheme())
  let selectedNeedId = $state<string | null>(needs[0]?.id ?? null)
  let expandedCategories = $state<string[]>([])
  let paletteOpen = $state(false)
  let paletteQuery = $state('')
  let activeTool = $state<InternalToolId>('base64.encode')
  let toolModalOpen = $state(false)

  const activeToolEntry = $derived(getInternalSubTool(activeTool))

  let catalogEl: HTMLDivElement | undefined = $state()
  let needsEl: HTMLDivElement | undefined = $state()
  let needResultsEl: HTMLDivElement | undefined = $state()
  let toolsEl: HTMLDivElement | undefined = $state()

  const languageOptions: Array<{ id: Locale; short: string; labelKey: string }> = [
    { id: 'pt-BR', short: 'PT', labelKey: 'header.languagePt' },
    { id: 'en', short: 'EN', labelKey: 'header.languageEn' },
    { id: 'es', short: 'ES', labelKey: 'header.languageEs' },
  ]

  const activeCategory = $derived(
    category === 'all' ? null : (categoryMap[category] ?? null),
  )

  const filteredTools = $derived(
    category === 'all' ? tools : tools.filter((tool) => tool.category === category),
  )

  const groupedTools = $derived.by(() => {
    if (category !== 'all') {
      const meta = categoryMap[category]
      return meta ? [{ meta, tools: filteredTools }] : []
    }

    return categories
      .map((meta) => ({
        meta,
        tools: filteredTools.filter((tool) => tool.category === meta.name),
      }))
      .filter((group) => group.tools.length > 0)
  })

  const selectedNeed = $derived<Need | null>(
    needs.find((need) => need.id === selectedNeedId) ?? needs[0] ?? null,
  )
  const selectedNeedTools = $derived(selectedNeed ? getNeedTools(selectedNeed) : [])
  const selectedNeedMeta = $derived(
    selectedNeed ? (categoryMap[selectedNeed.category] ?? null) : null,
  )

  const groupedSections = $derived(
    groupedTools.map((group) => {
      const isExpanded = expandedCategories.includes(group.meta.name)
      const showAll = category !== 'all' || isExpanded
      const visibleTools = showAll ? group.tools : group.tools.slice(0, PREVIEW_LIMIT)
      return {
        meta: group.meta,
        tools: group.tools,
        isExpanded,
        visibleTools,
        subcategories: groupToolsBySubcategory(group.meta.name, visibleTools),
      }
    }),
  )

  const needCards = $derived(
    needs.map((need) => ({
      need,
      title: t(`need.${need.id}.title`),
      description: t(`need.${need.id}.description`),
      meta: categoryMap[need.category],
      count: getNeedCount(need),
      active: selectedNeed?.id === need.id,
    })),
  )

  $effect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = i18nState.locale
    }
  })

  $effect(() => {
    if (typeof document === 'undefined') return
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      localStorage.setItem('fordev-theme', theme)
    } catch {
      // localStorage unavailable (e.g. restricted private mode)
    }
  })

  $effect(() => {
    function handleKeydown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      const isTyping =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (paletteOpen) paletteOpen = false
        else openPalette()
        return
      }

      if (event.key === '/' && !isTyping && !paletteOpen) {
        event.preventDefault()
        openPalette()
        return
      }

      if (event.key === 'Escape') {
        if (paletteOpen) paletteOpen = false
        else if (toolModalOpen) toolModalOpen = false
      }
    }

    window.addEventListener('keydown', handleKeydown)
    return () => window.removeEventListener('keydown', handleKeydown)
  })

  $effect(() => {
    if (!toolModalOpen || typeof document === 'undefined') return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  })

  function toggleTheme() {
    theme = theme === 'dark' ? 'light' : 'dark'
  }

  function openPalette() {
    paletteOpen = true
  }

  async function scrollToCatalog() {
    await tick()
    catalogEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function setView(nextView: View) {
    view = nextView
    await tick()
    if (nextView === 'needs') {
      needsEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else if (nextView === 'tools') {
      toolsEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      catalogEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  function handleLogoClick(event: MouseEvent) {
    event.preventDefault()
    view = 'explore'
    category = 'all'
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function setCategory(name: string, shouldScroll = true) {
    category = name
    view = 'explore'
    if (shouldScroll) void scrollToCatalog()
  }

  function clearFilters() {
    category = 'all'
  }

  function toggleCategoryExpand(name: string) {
    expandedCategories = expandedCategories.includes(name)
      ? expandedCategories.filter((item) => item !== name)
      : [...expandedCategories, name]
  }

  async function selectNeed(id: string) {
    selectedNeedId = id
    await tick()
    needResultsEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function openCategoryFromNeed() {
    if (!selectedNeed) return
    view = 'explore'
    category = selectedNeed.category
    void scrollToCatalog()
  }

  async function openInternalTool(id: InternalToolId) {
    paletteOpen = false
    view = 'tools'
    activeTool = id
    await tick()
    toolsEl?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
</script>

<div class="flex min-h-screen flex-col">
  <header class="sticky top-0 z-40 border-b border-line/70 bg-canvas/80 backdrop-blur-xl">
    <div
      class="mx-auto flex h-14 max-w-7xl items-center justify-between gap-1.5 px-3 sm:h-16 sm:gap-3 sm:px-6 lg:px-8"
    >
      <a
        href={baseUrl}
        onclick={handleLogoClick}
        class="group flex shrink-0 items-center gap-2 sm:gap-2.5"
        aria-label={t('header.logoAria')}
      >
        <span
          class="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 text-white shadow-lg shadow-indigo-500/25 transition-transform group-hover:scale-105 sm:size-9 sm:rounded-xl"
        >
          <Icon name="code" size={17} strokeWidth={2.5} />
        </span>
        <span class="text-base font-extrabold tracking-tight text-ink sm:text-lg">
          For<span
            class="bg-gradient-to-r from-indigo-500 to-violet-500 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400"
            >Dev</span
          >
        </span>
      </a>

      <div class="ml-auto flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onclick={() => openPalette()}
          class="flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-muted transition hover:border-indigo-400/50 hover:text-ink sm:size-9 sm:rounded-xl"
          aria-label={t('header.searchAria', { shortcut: shortcutLabel })}
          title={t('header.searchAria', { shortcut: shortcutLabel })}
        >
          <Icon name="search" size={17} />
        </button>

        <nav
          class="flex shrink-0 items-center gap-0.5 rounded-full border border-line bg-surface/80 p-0.5 shadow-sm backdrop-blur sm:gap-1 sm:p-1"
          aria-label={t('header.mainNavAria')}
        >
          <button
            type="button"
            onclick={() => setView('explore')}
            aria-pressed={view === 'explore'}
            aria-label={t('header.exploreTitle')}
            title={t('header.exploreTitle')}
            class={`inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-xs font-semibold transition sm:px-3 ${
              view === 'explore'
                ? 'bg-ink text-canvas shadow-sm'
                : 'text-muted hover:text-ink'
            }`}
          >
            <Icon name="grid" size={14} />
            <span class="hidden lg:inline">{t('header.explore')}</span>
          </button>
          <button
            type="button"
            onclick={() => setView('needs')}
            aria-pressed={view === 'needs'}
            aria-label={t('header.needsTitle')}
            title={t('header.needsTitle')}
            class={`inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-xs font-semibold transition sm:px-3 ${
              view === 'needs'
                ? 'bg-ink text-canvas shadow-sm'
                : 'text-muted hover:text-ink'
            }`}
          >
            <Icon name="compass" size={14} />
            <span class="hidden lg:inline">{t('header.needs')}</span>
          </button>
          <button
            type="button"
            onclick={() => setView('tools')}
            aria-pressed={view === 'tools'}
            aria-label={t('header.toolsTitle')}
            title={t('header.toolsTitle')}
            class={`inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-xs font-semibold transition sm:px-3 ${
              view === 'tools'
                ? 'bg-ink text-canvas shadow-sm'
                : 'text-muted hover:text-ink'
            }`}
          >
            <Icon name="wrench" size={14} />
            <span class="hidden lg:inline">{t('header.tools')}</span>
          </button>
        </nav>

        <label
          class="relative flex h-8 shrink-0 items-center rounded-lg border border-line bg-surface text-muted transition focus-within:border-indigo-400/50 hover:border-indigo-400/50 hover:text-ink sm:h-9 sm:rounded-xl"
          title={t('header.languageTitle')}
        >
          <span class="pointer-events-none absolute left-2 flex items-center">
            <Icon name="languages" size={15} />
          </span>
          <select
            value={i18nState.locale}
            onchange={(event) =>
              setLocale((event.currentTarget as HTMLSelectElement).value as Locale)}
            aria-label={t('header.languageAria')}
            title={t('header.languageTitle')}
            class="h-full cursor-pointer appearance-none bg-transparent pl-7 pr-5 text-xs font-semibold text-ink outline-none"
          >
            {#each languageOptions as option (option.id)}
              <option value={option.id} title={t(option.labelKey)}>{option.short}</option>
            {/each}
          </select>
          <span class="pointer-events-none absolute right-1.5 flex items-center">
            <Icon name="chevron-down" size={12} />
          </span>
        </label>

        <button
          type="button"
          onclick={toggleTheme}
          class="flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-muted transition hover:border-indigo-400/50 hover:text-ink sm:size-9 sm:rounded-xl"
          aria-label={theme === 'dark' ? t('header.themeToLight') : t('header.themeToDark')}
          title={theme === 'dark' ? t('header.themeToLight') : t('header.themeToDark')}
        >
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} />
        </button>
      </div>
    </div>
  </header>

  <div class="flex-1">
    <section class="relative overflow-hidden border-b border-line/60">
      <div class="hero-grid pointer-events-none absolute inset-0" aria-hidden="true"></div>
      <div class="hero-glow-1 pointer-events-none absolute" aria-hidden="true"></div>
      <div class="hero-glow-2 pointer-events-none absolute" aria-hidden="true"></div>

      <div
        class="relative mx-auto max-w-7xl px-3 pb-8 pt-8 sm:px-6 sm:pb-12 sm:pt-14 lg:px-8 lg:pb-14 lg:pt-16"
      >
        <div class="mx-auto max-w-5xl text-center">
          <div
            class="mb-5 inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl border border-line bg-surface/70 px-3 py-1.5 text-center text-[0.7rem] font-medium text-muted shadow-sm backdrop-blur sm:mb-6 sm:rounded-full sm:px-3.5 sm:text-xs"
          >
            <span class="relative flex size-2">
              <span
                class="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-70"
              ></span>
              <span class="relative inline-flex size-2 rounded-full bg-emerald-400"></span>
            </span>
            {t('hero.badge', { tools: TOTAL_TOOLS, categories: TOTAL_CATEGORIES })}
          </div>

          <h1
            class="mx-auto max-w-3xl text-balance text-3xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-6xl"
          >
            {t('hero.titleLead')}
            <span
              class="block bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 bg-clip-text text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-cyan-300 sm:inline"
              >{t('hero.titleHighlight')}</span
            >
          </h1>

          <p class="mx-auto mt-4 max-w-2xl text-pretty text-sm leading-relaxed text-muted sm:mt-5 sm:text-lg">
            {t('hero.subtitle')}
          </p>
        </div>
      </div>
    </section>

    <main
      class={`mx-auto ${view === 'tools' ? 'max-w-[1600px]' : 'max-w-7xl'} px-3 pb-20 pt-6 sm:px-6 sm:pt-10 lg:px-8`}
    >
      {#if view === 'explore'}
        <div bind:this={catalogEl} class="scroll-mt-24">
          <!-- Category filters on mobile -->
          <div class="-mx-3 mb-5 flex gap-2 overflow-x-auto px-3 pb-1 no-scrollbar sm:-mx-6 sm:px-6 lg:hidden">
            <button
              type="button"
              onclick={() => setCategory('all')}
              aria-pressed={category === 'all'}
              class={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                category === 'all'
                  ? 'border-transparent bg-ink font-semibold text-canvas'
                  : 'border-line bg-surface text-muted'
              }`}
            >
              {t('explore.allCount', { count: TOTAL_TOOLS })}
            </button>
            {#each categories as cat (cat.name)}
              <button
                type="button"
                onclick={() => setCategory(cat.name)}
                aria-pressed={category === cat.name}
                style={`--cat: ${cat.color}`}
                class={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  category === cat.name
                    ? 'border-[color-mix(in_srgb,var(--cat)_50%,transparent)] bg-[color-mix(in_srgb,var(--cat)_18%,transparent)] font-semibold text-ink'
                    : 'border-line bg-surface text-muted'
                }`}
              >
                <span class="size-1.5 rounded-full" style={`background: ${cat.color}`}></span>
                {categoryLabel(cat.name)} ({categoryCounts[cat.name]})
              </button>
            {/each}
          </div>

          <div class="grid gap-6 lg:grid-cols-[256px_minmax(0,1fr)] lg:gap-8">
            <!-- Sidebar desktop -->
            <aside class="hidden lg:block">
              <div class="sticky top-24 space-y-4">
                <nav
                  class="rounded-2xl border border-line bg-surface p-3"
                  aria-label={t('explore.sidebarAria')}
                >
                  <p
                    class="px-3 pb-2 pt-1 text-[0.68rem] font-semibold uppercase tracking-wider text-muted"
                  >
                    {t('explore.categories')}
                  </p>
                  <ul class="space-y-1">
                    <li>
                      <button
                        type="button"
                        onclick={() => setCategory('all')}
                        aria-pressed={category === 'all'}
                        class={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition ${
                          category === 'all'
                            ? 'bg-indigo-500/10 font-semibold text-indigo-600 dark:text-indigo-300'
                            : 'text-muted hover:bg-surface-2 hover:text-ink'
                        }`}
                      >
                        <Icon name="grid" size={16} className="shrink-0" />
                        <span class="flex-1 truncate">{t('explore.allTools')}</span>
                        <span
                          class="shrink-0 rounded-md bg-surface-2 px-1.5 py-0.5 text-[0.68rem] font-medium text-muted"
                          >{TOTAL_TOOLS}</span
                        >
                      </button>
                    </li>
                    {#each categories as cat (cat.name)}
                      <li>
                        <button
                          type="button"
                          onclick={() => setCategory(cat.name)}
                          aria-pressed={category === cat.name}
                          style={`--cat: ${cat.color}`}
                          class={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition ${
                            category === cat.name
                              ? 'bg-[color-mix(in_srgb,var(--cat)_14%,transparent)] font-semibold text-ink'
                              : 'text-muted hover:bg-surface-2 hover:text-ink'
                          }`}
                        >
                          <span style={`color: ${cat.color}`} class="shrink-0">
                            <Icon name={cat.icon} size={16} />
                          </span>
                          <span class="flex-1 truncate">{categoryLabel(cat.name)}</span>
                          <span
                            class="shrink-0 rounded-md bg-surface-2 px-1.5 py-0.5 text-[0.68rem] font-medium text-muted"
                            >{categoryCounts[cat.name]}</span
                          >
                        </button>
                      </li>
                    {/each}
                  </ul>
                </nav>

                <div
                  class="rounded-2xl border border-line bg-gradient-to-br from-indigo-500/10 via-violet-500/5 to-cyan-400/10 p-4"
                >
                  <div class="flex items-center gap-2">
                    <Icon name="lightbulb" size={16} className="text-indigo-500 dark:text-indigo-300" />
                    <p class="text-sm font-semibold text-ink">{t('explore.helpTitle')}</p>
                  </div>
                  <p class="mt-1.5 text-xs leading-relaxed text-muted">
                    {t('explore.helpText')}
                  </p>
                  <button
                    type="button"
                    onclick={() => setView('needs')}
                    class="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-3 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:opacity-90"
                  >
                    {t('explore.findByNeed')}
                    <Icon name="arrow-right" size={13} />
                  </button>
                </div>
              </div>
            </aside>

            <!-- Tool list -->
            <div class="min-w-0">
              <div
                class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div class="flex flex-wrap items-center gap-2" aria-live="polite">
                  {#if activeCategory}
                    <p class="text-sm text-muted">
                      {t('explore.resultCategory', {
                        count: filteredTools.length,
                        unit: t(filteredTools.length === 1 ? 'common.tool' : 'common.tools'),
                        category: categoryLabel(activeCategory.name),
                      })}
                    </p>
                  {:else}
                    <p class="text-sm text-muted">
                      {t('explore.resultAll', {
                        tools: TOTAL_TOOLS,
                        toolUnit: t('common.tools'),
                        categories: TOTAL_CATEGORIES,
                        categoryUnit: t('common.categories'),
                      })}
                    </p>
                  {/if}
                </div>

                {#if category !== 'all'}
                  <button
                    type="button"
                    onclick={clearFilters}
                    class="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted transition hover:border-line hover:text-ink sm:self-auto"
                  >
                    <Icon name="x" size={13} />
                    {t('explore.clearFilters')}
                  </button>
                {/if}
              </div>

              {#if activeCategory}
                <div class="mb-5 flex flex-wrap items-center gap-2">
                  <span
                    class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface py-1 pl-3 pr-1.5 text-xs text-muted"
                    style={`--cat: ${activeCategory.color}`}
                  >
                    {t('explore.categoryPrefix')}
                    <strong class="font-semibold text-ink">{categoryLabel(activeCategory.name)}</strong>
                    <button
                      type="button"
                      onclick={() => setCategory('all', false)}
                      class="flex size-5 items-center justify-center rounded-full transition hover:bg-surface-2 hover:text-ink"
                      aria-label={t('explore.removeCategoryFilter')}
                    >
                      <Icon name="x" size={12} />
                    </button>
                  </span>
                </div>
              {/if}

              <div class="space-y-12">
                {#each groupedSections as group (group.meta.name)}
                  <section style={`--cat: ${group.meta.color}`} class="scroll-mt-24">
                    <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
                      <div class="flex items-start gap-3.5">
                        <span
                          class="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-2xl border border-[color-mix(in_srgb,var(--cat)_25%,transparent)] bg-[color-mix(in_srgb,var(--cat)_12%,transparent)] text-[var(--cat)]"
                        >
                          <Icon name={group.meta.icon} size={22} />
                        </span>
                        <div>
                          <div class="flex flex-wrap items-center gap-2">
                            <h2 class="text-xl font-bold tracking-tight text-ink">
                              {categoryLabel(group.meta.name)}
                            </h2>
                            <span
                              class="inline-flex items-center rounded-full border border-line bg-surface px-2 py-0.5 text-[0.7rem] font-semibold text-muted"
                              >{group.tools.length}</span
                            >
                          </div>
                          <p class="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                            {categoryDescription(group.meta.name)}
                          </p>
                        </div>
                      </div>

                      {#if category === 'all' && group.tools.length > PREVIEW_LIMIT}
                        <button
                          type="button"
                          onclick={() => toggleCategoryExpand(group.meta.name)}
                          aria-expanded={group.isExpanded}
                          class="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted transition hover:border-[color-mix(in_srgb,var(--cat)_45%,transparent)] hover:text-ink"
                        >
                          {group.isExpanded
                            ? t('explore.showLess')
                            : t('explore.showAll', { count: group.tools.length })}
                          <Icon
                            name="chevron-down"
                            size={14}
                            className={`transition-transform ${group.isExpanded ? 'rotate-180' : ''}`}
                          />
                        </button>
                      {/if}
                    </div>

                    <div class="space-y-8">
                      {#each group.subcategories as subcategory (subcategory.name)}
                        <div>
                          <div class="mb-3 flex items-center gap-2">
                            <h3
                              class="text-sm font-semibold tracking-tight text-ink"
                            >
                              {subcategoryLabel(subcategory.name)}
                            </h3>
                            <span
                              class="inline-flex items-center rounded-full border border-line bg-surface px-2 py-0.5 text-[0.65rem] font-semibold text-muted"
                              >{subcategory.tools.length}</span
                            >
                          </div>
                          <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {#each subcategory.tools as tool (tool.id)}
                              <ToolCard {tool} />
                            {/each}
                          </div>
                        </div>
                      {/each}
                    </div>
                  </section>
                {/each}
              </div>
            </div>
          </div>
        </div>
      {:else if view === 'needs'}
        <div bind:this={needsEl} class="scroll-mt-24">
          <div class="mb-8 max-w-2xl">
            <span
              class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted"
            >
              <Icon name="compass" size={13} />
              {t('needs.badge')}
            </span>
            <h2 class="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {t('needs.heading')}
            </h2>
            <p class="mt-2 text-sm leading-relaxed text-muted sm:text-base">
              {t('needs.introBefore')}
              <kbd
                class="rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-[0.7rem] text-ink"
                >{shortcutLabel}</kbd
              >{t('needs.introAfter')}
            </p>
          </div>

          <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {#each needCards as card (card.need.id)}
              <button
                type="button"
                onclick={() => selectNeed(card.need.id)}
                aria-pressed={card.active}
                style={`--cat: ${card.meta?.color ?? '#818cf8'}`}
                class={`group relative flex h-full items-start gap-3.5 rounded-2xl border p-4 text-left transition duration-200 ${
                  card.active
                    ? 'border-[color-mix(in_srgb,var(--cat)_55%,transparent)] bg-[color-mix(in_srgb,var(--cat)_9%,var(--surface))] shadow-[0_12px_35px_-22px_var(--cat)]'
                    : 'border-line bg-surface hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--cat)_35%,transparent)]'
                }`}
              >
                <span
                  class="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[color-mix(in_srgb,var(--cat)_25%,transparent)] bg-[color-mix(in_srgb,var(--cat)_12%,transparent)] text-[var(--cat)]"
                >
                  <Icon name={card.need.icon} size={20} />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="flex items-start justify-between gap-2">
                    <span class="block text-sm font-semibold leading-snug text-ink">
                      {card.title}
                    </span>
                    {#if card.active}
                      <span
                        class="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--cat)] text-slate-950"
                      >
                        <Icon name="check" size={12} strokeWidth={3} />
                      </span>
                    {/if}
                  </span>
                  <span class="mt-1 block text-xs leading-relaxed text-muted">
                    {card.description}
                  </span>
                  <span
                    class="mt-2.5 inline-flex items-center gap-1 text-[0.7rem] font-semibold text-[var(--cat)]"
                  >
                    {card.count} {t(card.count === 1 ? 'common.tool' : 'common.tools')}
                    <Icon name="chevron-right" size={12} />
                  </span>
                </span>
              </button>
            {/each}
          </div>

          {#if selectedNeed && selectedNeedMeta}
            <div bind:this={needResultsEl} class="mt-10 scroll-mt-24">
              <div
                class="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6"
                style={`--cat: ${selectedNeedMeta.color}`}
              >
                <div class="flex items-start gap-3.5">
                  <span
                    class="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-[color-mix(in_srgb,var(--cat)_25%,transparent)] bg-[color-mix(in_srgb,var(--cat)_12%,transparent)] text-[var(--cat)]"
                  >
                    <Icon name={selectedNeed.icon} size={22} />
                  </span>
                  <div>
                    <p
                      class="text-[0.68rem] font-semibold uppercase tracking-wider text-[var(--cat)]"
                    >
                      {t('needs.recommended')}
                    </p>
                    <h3 class="mt-0.5 text-xl font-bold tracking-tight text-ink">
                      {t(`need.${selectedNeed.id}.title`)}
                    </h3>
                    <p class="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                      {t(`need.${selectedNeed.id}.description`)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onclick={openCategoryFromNeed}
                  class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-[color-mix(in_srgb,var(--cat)_45%,transparent)]"
                >
                  {t('needs.openCategory')}
                  <Icon name="arrow-right" size={14} />
                </button>
              </div>

              <div class="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {#each selectedNeedTools as tool (tool.id)}
                  <ToolCard {tool} />
                {/each}
              </div>
            </div>
          {/if}
        </div>
      {:else}
        <div bind:this={toolsEl} class="scroll-mt-24">
          <div class="mb-8 max-w-2xl">
            <span
              class="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted"
            >
              <Icon name="wrench" size={13} />
              {t('tools.badge')}
            </span>
            <h2 class="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {t('tools.heading')}
            </h2>
            <p class="mt-2 text-sm leading-relaxed text-muted sm:text-base">
              {t('tools.introBefore')}
              <kbd
                class="rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-[0.7rem] text-ink"
                >{shortcutLabel}</kbd
              >
              {t('tools.introAfter')}
            </p>
          </div>

          <div class="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6">
            <aside class="hidden lg:block">
              <nav
                class="sticky top-24 rounded-2xl border border-line bg-surface p-3"
                aria-label={t('tools.menuAria')}
              >
                <p
                  class="px-3 pb-2 pt-1 text-[0.68rem] font-semibold uppercase tracking-wider text-muted"
                >
                  {t('tools.menuTitle')}
                </p>
                <div class="space-y-3">
                  {#each internalTools as tool (tool.id)}
                    <div style={`--cat: ${tool.color}`}>
                      <p class="flex items-center gap-2 px-3 pb-1.5 pt-1 text-xs font-semibold text-ink">
                        <span style={`color: ${tool.color}`}>
                          <Icon name={tool.icon} size={14} />
                        </span>
                        {internalToolName(tool.id)}
                      </p>
                      <ul class="space-y-1">
                        {#each tool.subtools as sub (sub.id)}
                          <li>
                            <button
                              type="button"
                              onclick={() => (activeTool = sub.id)}
                              aria-current={activeTool === sub.id ? 'page' : undefined}
                              class={`flex w-full items-center gap-2 rounded-xl py-2 pl-7 pr-3 text-left text-sm transition ${
                                activeTool === sub.id
                                  ? 'bg-[color-mix(in_srgb,var(--cat)_14%,transparent)] font-semibold text-ink'
                                  : 'text-muted hover:bg-surface-2 hover:text-ink'
                              }`}
                            >
                              <span
                                class={`size-1.5 shrink-0 rounded-full ${
                                  activeTool === sub.id ? 'bg-[var(--cat)]' : 'bg-line'
                                }`}
                              ></span>
                              {internalSubToolName(sub.id)}
                            </button>
                          </li>
                        {/each}
                      </ul>
                    </div>
                  {/each}
                </div>
              </nav>
            </aside>

            <div class="min-w-0">
              <div class="mb-4 lg:hidden">
                <label
                  for="internal-tool-select"
                  class="mb-1.5 block text-[0.68rem] font-semibold uppercase tracking-wider text-muted"
                >
                  {t('tools.mobileLabel')}
                </label>
                <select
                  id="internal-tool-select"
                  value={activeTool}
                  onchange={(event) => {
                    activeTool = (event.currentTarget as HTMLSelectElement).value as InternalToolId
                  }}
                  class="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm font-medium text-ink outline-none transition focus:border-indigo-400/60 focus:ring-2 focus:ring-indigo-400/15"
                >
                  {#each internalTools as tool (tool.id)}
                    <optgroup label={internalToolName(tool.id)}>
                      {#each tool.subtools as sub (sub.id)}
                        <option value={sub.id}>{internalToolName(tool.id)} · {internalSubToolName(sub.id)}</option>
                      {/each}
                    </optgroup>
                  {/each}
                </select>
              </div>

              <div class="mb-3 flex justify-end">
                <button
                  type="button"
                  onclick={() => (toolModalOpen = true)}
                  class="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-3 py-2 text-xs font-semibold text-muted transition hover:border-indigo-400/40 hover:text-ink sm:w-auto sm:py-1.5"
                >
                  <Icon name="maximize" size={13} />
                  {t('tools.openFullscreen')}
                </button>
              </div>

              <InternalToolView
                id={activeTool}
                onSelectTool={(id) => {
                  activeTool = id
                }}
              />
            </div>
          </div>
        </div>
      {/if}
    </main>
  </div>

  <CommandPalette
    bind:open={paletteOpen}
    bind:query={paletteQuery}
    onOpenInternal={openInternalTool}
    {isMac}
  />

  {#if toolModalOpen && activeToolEntry}
    <div
      class="fixed inset-0 z-50 flex items-stretch justify-center bg-slate-950/60 p-0 backdrop-blur-sm dark:bg-black/75 sm:p-3"
      role="presentation"
      onclick={(event) => {
        if (event.target === event.currentTarget) toolModalOpen = false
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('tools.fullscreenAria', {
          tool: `${internalToolName(activeToolEntry.parent.id)} · ${internalSubToolName(activeToolEntry.id)}`,
        })}
        class="flex h-full w-full flex-col overflow-hidden border border-line bg-canvas shadow-2xl shadow-black/30 sm:rounded-3xl"
      >
        <div
          class="flex shrink-0 items-center justify-between gap-2 border-b border-line bg-surface/90 px-3 py-2.5 backdrop-blur-xl sm:gap-3 sm:px-6 sm:py-3"
        >
          <div class="flex min-w-0 items-center gap-3">
            <span
              class="flex size-9 shrink-0 items-center justify-center rounded-xl border"
              style={`color: ${activeToolEntry.parent.color}; border-color: ${activeToolEntry.parent.color}33; background: ${activeToolEntry.parent.color}18`}
            >
              <Icon name={activeToolEntry.parent.icon} size={17} />
            </span>
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-ink">
                {internalToolName(activeToolEntry.parent.id)} · {internalSubToolName(activeToolEntry.id)}
              </p>
              <p class="truncate text-[0.7rem] text-muted">
                {t('tools.fullscreenSubtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onclick={() => (toolModalOpen = false)}
            class="flex size-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-muted transition hover:text-ink"
            aria-label={t('tools.closeFullscreen')}
          >
            <Icon name="x" size={17} />
          </button>
        </div>

        <div class="min-h-0 flex-1 overflow-auto p-2 sm:p-5">
          <div class="mx-auto w-full max-w-[1600px]">
            <InternalToolView
              id={activeTool}
              onSelectTool={(id) => {
                activeTool = id
              }}
            />
          </div>
        </div>
      </div>
    </div>
  {/if}

  <footer class="border-t border-line bg-surface/40">
    <div
      class="mx-auto flex max-w-7xl flex-col gap-5 px-3 py-8 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8"
    >
      <div class="flex items-center gap-3">
        <span
          class="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 text-white"
        >
          <Icon name="code" size={16} strokeWidth={2.5} />
        </span>
        <div>
          <p class="text-sm font-bold tracking-tight text-ink">ForDev</p>
          <p class="text-xs text-muted">{t('footer.tagline')}</p>
        </div>
      </div>

      <div
        class="flex flex-col gap-2 text-xs text-muted sm:flex-row sm:items-center sm:gap-4"
      >
        <span>{t('footer.stats', { tools: TOTAL_TOOLS, categories: TOTAL_CATEGORIES })}</span>
        <span class="hidden text-line sm:inline">•</span>
        <button
          type="button"
          onclick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          class="inline-flex items-center gap-1 self-start font-medium text-muted transition hover:text-ink sm:self-auto"
        >
          {t('footer.backToTop')}
          <Icon name="arrow-up-right" size={13} className="-rotate-45" />
        </button>
        <span class="hidden text-line sm:inline">•</span>
        <a
          href="https://github.com/Oda2/fordev"
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('footer.githubAria')}
          class="inline-flex items-center gap-1.5 self-start font-medium text-muted transition hover:text-ink sm:self-auto"
        >
          <Icon name="github" size={14} />
          {t('footer.github')}
        </a>
      </div>
    </div>
  </footer>
</div>
